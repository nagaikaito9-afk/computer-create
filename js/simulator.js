/**
 * コンピュータークリエイト - 論理回路シミュレーションエンジン
 * ブロック群と電線(wires)を管理し、ティックごとに信号伝播・状態更新を行う。
 */
(function (global) {
  'use strict';

  global.ComputerCreate = global.ComputerCreate || {};

  class CircuitSimulator {
    constructor() {
      this.blocks = [];
      this.wires = []; // { id, fromBlockId, fromPin, toBlockId, toPin }
      this.variables = new Map(); // varName -> { value, creatorBlockId }
      this.nextId = 1;
      this.tick = 0;
      this.soundEnabled = true;
      this.audioCtx = null;
    }

    ensureVariable(name, creatorBlockId) {
      if (!name) return;
      if (!this.variables.has(name)) {
        this.variables.set(name, { value: 0, creatorBlockId });
      } else {
        const entry = this.variables.get(name);
        if (!entry.creatorBlockId) entry.creatorBlockId = creatorBlockId;
      }
    }

    hasVariable(name) {
      return this.variables.has(name);
    }

    getVariableNames() {
      return Array.from(this.variables.keys());
    }

    getVariableValue(name) {
      const entry = this.variables.get(name);
      return entry ? entry.value : 0;
    }

    setVariableValue(name, value) {
      const entry = this.variables.get(name);
      if (entry) {
        entry.value = value;
      }
    }

    deleteVariableByCreator(creatorBlockId, varName) {
      if (varName && this.variables.has(varName)) {
        const entry = this.variables.get(varName);
        if (entry.creatorBlockId === creatorBlockId) {
          this.variables.delete(varName);
        }
      }
      Array.from(this.variables.entries()).forEach(([k, v]) => {
        if (v.creatorBlockId === creatorBlockId) {
          this.variables.delete(k);
        }
      });
    }

    clear() {
      // 全消去時にもオンラインブロックに紐づくルームをDBから削除
      const svc = global.ComputerCreate.onlineService;
      if (svc) {
        const roomsToDelete = new Set();
        this.blocks.forEach((b) => {
          const def = global.ComputerCreate.BLOCK_MAP[b.type];
          if (def && def.category === 'online') {
            const rid = (b.state && (b.state.roomId || b.state.lastRoomId)) || null;
            if (rid) roomsToDelete.add(rid);
          }
        });
        roomsToDelete.forEach((rid) => svc.deleteRoom(rid));
      }
      this.blocks = [];
      this.wires = [];
      this.variables.clear();
      this.nextId = 1;
      this.tick = 0;
    }

    addBlock(type, x, y, customId) {
      const def = global.ComputerCreate.BLOCK_MAP[type];
      if (!def) return null;

      const id = customId || ('b_' + this.nextId++);
      const numMatch = /^b_(\d+)$/.exec(id);
      if (numMatch) {
        this.nextId = Math.max(this.nextId, parseInt(numMatch[1], 10) + 1);
      }

      const block = {
        id: id,
        type: type,
        x: Math.round(x),
        y: Math.round(y),
        state: def.initState ? def.initState() : {},
        inputValues: {},
        outputValues: {}
      };
      def.inputs.forEach((p) => { block.inputValues[p.id] = 0; });
      def.outputs.forEach((p) => { block.outputValues[p.id] = 0; });

      this.blocks.push(block);
      return block;
    }

    getBlock(id) {
      return this.blocks.find((b) => b.id === id) || null;
    }

    removeBlock(id) {
      const target = this.getBlock(id);
      if (target) {
        if (target.type === 'var_create') {
          this.deleteVariableByCreator(target.id, target.state && target.state.varName);
        }
        const def = global.ComputerCreate.BLOCK_MAP[target.type];
        if (def && def.category === 'online') {
          const rid =
            (target.state && (target.state.roomId || target.state.lastRoomId)) ||
            (target.inputValues && target.inputValues.conn && target.inputValues.conn.roomId) ||
            null;
          const svc = global.ComputerCreate.onlineService;
          if (rid && svc) {
            svc.deleteRoom(rid);
          }
        }
      }
      this.blocks = this.blocks.filter((b) => b.id !== id);
      this.wires = this.wires.filter((w) => w.fromBlockId !== id && w.toBlockId !== id);
    }

    duplicateBlock(id) {
      const orig = this.getBlock(id);
      if (!orig) return null;
      const copy = this.addBlock(orig.type, orig.x + 30, orig.y + 30);
      if (copy && orig.state) {
        copy.state = JSON.parse(JSON.stringify(orig.state));
      }
      return copy;
    }

    duplicateBlocks(ids) {
      if (!Array.isArray(ids) || ids.length === 0) return [];
      const idSet = new Set(ids);
      const idMap = new Map();
      const created = [];

      ids.forEach((id) => {
        const orig = this.getBlock(id);
        if (!orig) return;
        const copy = this.addBlock(orig.type, orig.x + 40, orig.y + 40);
        if (copy && orig.state) {
          copy.state = JSON.parse(JSON.stringify(orig.state));
        }
        if (copy) {
          idMap.set(orig.id, copy.id);
          created.push(copy);
        }
      });

      // 選択範囲内のブロック同士をつなぐ電線も複製
      const wiresToClone = this.wires.filter((w) => idSet.has(w.fromBlockId) && idSet.has(w.toBlockId));
      wiresToClone.forEach((w) => {
        const newFrom = idMap.get(w.fromBlockId);
        const newTo = idMap.get(w.toBlockId);
        if (newFrom && newTo) {
          this.addWire(newFrom, w.fromPin, newTo, w.toPin);
        }
      });

      return created;
    }

    validateWireConnection(fromB, fromPin, toB, toPin) {
      const passThrough = ['buffer', 'blocker', 'var_ref', 'selector_val', 'branch_if', 'net_recv'];
      const ft = fromB.type;
      const tt = toB.type;

      // ブロック状態コピーはどのブロックの入力・出力ピンとも自由にリンク可能
      if (ft === 'block_mirror' || tt === 'block_mirror') {
        return { ok: true };
      }

      // テキスト画面の「入力(num)」ピンはどんな出力ピンでも接続可能
      if (tt === 'text_screen' && toPin === 'num') {
        return { ok: true };
      }

      // 変数内容変更の「変数(target)」ピンには変数ブロックのみ接続可能
      if (tt === 'var_set' && toPin === 'target' && ft !== 'var_ref') {
        return { ok: false, reason: '変数内容変更の「変数」ピンには「変数」ブロックを接続してください' };
      }

      // 画面文字表示と画面画素数は接続禁止
      if ((ft === 'scr_res' && tt === 'scr_text') || (ft === 'scr_text' && tt === 'scr_res')) {
        return { ok: false, reason: '画面文字表示ブロックと画面画素数ブロックは接続できません' };
      }

      if (tt === 'scr_bg' && toPin === 'in' && ft !== 'scr_prep' && !passThrough.includes(ft)) {
        return { ok: false, reason: '画面背景ブロックは「画面準備」に接続してください' };
      }
      if (tt === 'scr_res' && toPin === 'in' && ft !== 'scr_bg' && !passThrough.includes(ft)) {
        return { ok: false, reason: '画面画素数ブロックは「画面背景」に接続してください' };
      }
      if (tt === 'scr_text' && toPin === 'in' && ft !== 'scr_bg' && !passThrough.includes(ft)) {
        return { ok: false, reason: '画面文字表示ブロックは「画面背景」に接続してください' };
      }
      if ((tt === 'scr_ctrl' || tt === 'scr_move') && toPin === 'in' && ft !== 'scr_res' && !passThrough.includes(ft)) {
        return { ok: false, reason: '画面操作・画面移動ブロックは「画面画素数」に接続してください' };
      }
      if (tt === 'scr_image' && toPin === 'in' && ft !== 'scr_prep' && !passThrough.includes(ft)) {
        return { ok: false, reason: '画像ブロックは「画面準備」に接続してください' };
      }
      if (tt === 'scr_compose') {
        const allowed = ['scr_bg', 'scr_text', 'scr_ctrl', 'scr_move', 'scr_image', 'buffer', 'blocker', 'selector_val', 'branch_if', 'var_ref', 'net_recv'];
        if (!allowed.includes(ft)) {
          return { ok: false, reason: '画面完成ブロックには画面背景・文字表示・操作・移動・画面画像ブロックを接続してください' };
        }
      }
      if (tt === 'scr_display' && toPin === 'in' && ft !== 'scr_compose' && !passThrough.includes(ft)) {
        return { ok: false, reason: '画面ブロックは「画面完成」に接続してください' };
      }

      return { ok: true };
    }

    addWire(fromBlockId, fromPin, toBlockId, toPin) {
      this.lastWireError = null;
      if (fromBlockId === toBlockId) return null;
      const fromB = this.getBlock(fromBlockId);
      const toB = this.getBlock(toBlockId);
      if (!fromB || !toB) return null;

      const fromDef = global.ComputerCreate.BLOCK_MAP[fromB.type];
      const toDef = global.ComputerCreate.BLOCK_MAP[toB.type];
      if (!fromDef.outputs.some((p) => p.id === fromPin)) return null;
      if (!toDef.inputs.some((p) => p.id === toPin)) return null;

      const check = this.validateWireConnection(fromB, fromPin, toB, toPin);
      if (!check.ok) {
        this.lastWireError = check.reason;
        return null;
      }

      // 既に同じ配線がある場合は重複させない
      const dup = this.wires.find(
        (w) =>
          w.fromBlockId === fromBlockId &&
          w.fromPin === fromPin &&
          w.toBlockId === toBlockId &&
          w.toPin === toPin
      );
      if (dup) return dup;

      // 同じ入力ピンには1本の電線のみ接続（既存があれば置換）
      this.wires = this.wires.filter((w) => !(w.toBlockId === toBlockId && w.toPin === toPin));

      const wire = {
        id: 'w_' + this.nextId++,
        fromBlockId,
        fromPin,
        toBlockId,
        toPin
      };
      this.wires.push(wire);
      return wire;
    }

    removeWire(wireId) {
      this.wires = this.wires.filter((w) => w.id !== wireId);
    }

    playBeep() {
      if (!this.soundEnabled || typeof window === 'undefined') return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.audioCtx) this.audioCtx = new AudioCtx();
        if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.value = 660;
        gain.gain.setValueAtTime(0.06, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.12);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.12);
      } catch (e) {
        // AudioContext制限時は静かに無視
      }
    }

    /**
     * 1ステップ分のシミュレーションを実行
     */
    step() {
      this.tick += 1;

      // 1. 全入力ピンを0クリアし、前ティックの出力から電線経由で信号を集約
      const blockMap = {};
      for (let i = 0; i < this.blocks.length; i++) {
        const b = this.blocks[i];
        blockMap[b.id] = b;
        const def = global.ComputerCreate.BLOCK_MAP[b.type];
        for (let j = 0; j < def.inputs.length; j++) {
          b.inputValues[def.inputs[j].id] = 0;
        }
      }

      for (let i = 0; i < this.wires.length; i++) {
        const w = this.wires[i];
        const src = blockMap[w.fromBlockId];
        const dst = blockMap[w.toBlockId];
        if (src && dst) {
          const val = src.outputValues[w.fromPin];
          if (val !== undefined && val !== 0 && val !== null) {
            dst.inputValues[w.toPin] = val;
          }
        }
      }

      // 2. 各ブロックを評価して次出力を計算
      const getSourceBlock = (toBlockId, toPin) => {
        const w = this.wires.find((wire) => wire.toBlockId === toBlockId && wire.toPin === toPin);
        return w ? blockMap[w.fromBlockId] || null : null;
      };
      const getTargetBlock = (fromBlockId, fromPin) => {
        const w = this.wires.find((wire) => wire.fromBlockId === fromBlockId && wire.fromPin === fromPin);
        return w ? blockMap[w.toBlockId] || null : null;
      };

      const nextOutputs = new Map();
      for (let i = 0; i < this.blocks.length; i++) {
        const b = this.blocks[i];
        const def = global.ComputerCreate.BLOCK_MAP[b.type];
        const ctx = {
          tick: this.tick,
          blockId: b.id,
          sim: this,
          getSourceBlock: getSourceBlock,
          getTargetBlock: getTargetBlock,
          getBlockById: (id) => blockMap[id] || null,
          playBeep: () => this.playBeep()
        };
        const res = def.evaluate(b.inputValues, b.state, ctx) || {};
        nextOutputs.set(b.id, res);
      }

      // 3. 出力を一括反映（デジタル0/1に加え、数値・画面オブジェクト信号もそのまま保持）
      for (let i = 0; i < this.blocks.length; i++) {
        const b = this.blocks[i];
        const def = global.ComputerCreate.BLOCK_MAP[b.type];
        const res = nextOutputs.get(b.id) || {};
        for (let j = 0; j < def.outputs.length; j++) {
          const pid = def.outputs[j].id;
          const outVal = res[pid];
          if (outVal && typeof outVal === 'object') {
            b.outputValues[pid] = outVal;
          } else {
            b.outputValues[pid] = outVal ? 1 : 0;
          }
        }
      }
    }

    serialize() {
      return {
        version: 1,
        blocks: this.blocks.map((b) => ({
          id: b.id,
          type: b.type,
          x: b.x,
          y: b.y,
          state: JSON.parse(JSON.stringify(b.state))
        })),
        wires: this.wires.map((w) => ({
          fromBlockId: w.fromBlockId,
          fromPin: w.fromPin,
          toBlockId: w.toBlockId,
          toPin: w.toPin
        }))
      };
    }

    deserialize(data) {
      if (!data || !Array.isArray(data.blocks)) return false;
      this.clear();
      data.blocks.forEach((b) => {
        const added = this.addBlock(b.type, b.x, b.y, b.id);
        if (added && b.state) {
          added.state = Object.assign(added.state, b.state);
        }
      });
      if (Array.isArray(data.wires)) {
        data.wires.forEach((w) => {
          this.addWire(w.fromBlockId, w.fromPin, w.toBlockId, w.toPin);
        });
      }
      // 変数作成→変数参照→変数変更→出力の順で初期出力を確実に同期させるため4ステップ回す
      this.step();
      this.step();
      this.step();
      this.step();
      return true;
    }
  }

  global.ComputerCreate.CircuitSimulator = CircuitSimulator;
})(window);
