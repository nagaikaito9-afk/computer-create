/**
 * コンピュータークリエイト - インタラクティブ回路キャンバスエディタ
 * ブロック描画・ドラッグ配置・両方向ピン配線・パン/ズーム・リアルタイム通電アニメーションを担当。
 */
(function (global) {
  'use strict';

  global.ComputerCreate = global.ComputerCreate || {};

  // 7セグメント点灯パターン (0〜F) [a,b,c,d,e,f,g]
  const SEG7_PATTERNS = [
    [1, 1, 1, 1, 1, 1, 0], // 0
    [0, 1, 1, 0, 0, 0, 0], // 1
    [1, 1, 0, 1, 1, 0, 1], // 2
    [1, 1, 1, 1, 0, 0, 1], // 3
    [0, 1, 1, 0, 0, 1, 1], // 4
    [1, 0, 1, 1, 0, 1, 1], // 5
    [1, 0, 1, 1, 1, 1, 1], // 6
    [1, 1, 1, 0, 0, 0, 0], // 7
    [1, 1, 1, 1, 1, 1, 1], // 8
    [1, 1, 1, 1, 0, 1, 1], // 9
    [1, 1, 1, 0, 1, 1, 1], // A
    [0, 0, 1, 1, 1, 1, 1], // b
    [1, 0, 0, 1, 1, 1, 0], // C
    [0, 1, 1, 1, 1, 0, 1], // d
    [1, 0, 0, 1, 1, 1, 1], // E
    [1, 0, 0, 0, 1, 1, 1]  // F
  ];

  // 7種 電流カラー定義
  const WIRE_COLORS = {
    green:  { main: '#00e676', glow: '#00e676', pulse: '#b9f6ca', outline: null },
    red:    { main: '#ff1744', glow: '#ff1744', pulse: '#ff8a80', outline: null },
    blue:   { main: '#2979ff', glow: '#2979ff', pulse: '#82b1ff', outline: null },
    yellow: { main: '#ffd600', glow: '#ffd600', pulse: '#ffff8d', outline: null },
    black:  { main: '#111827', glow: '#64748b', pulse: '#9ca3af', outline: '#e2e8f0' },
    white:  { main: '#ffffff', glow: '#e2e8f0', pulse: '#94a3b8', outline: '#475569' },
    purple: { main: '#d500f9', glow: '#d500f9', pulse: '#ea80fc', outline: null }
  };

  // 3種 テーマ別 キャンバス＆ブロック配色定義
  const THEME_STYLES = {
    dark: {
      bg: '#0f131c',
      grid: 'rgba(255, 255, 255, 0.045)',
      wireOff: '#4a5568',
      wireSel: '#4fc3f7',
      blockBg: '#1b2130',
      blockBorder: '#354058',
      blockSel: '#4fc3f7',
      headerText: '#ffffff',
      headerAccentLine: null,
      pinInOff: '#263238',
      pinInBorder: '#90a4ae',
      pinOutOff: '#1e2738',
      pinOutBorder: '#4fc3f7',
      pinLabelIn: '#b0bec5',
      pinLabelOut: '#cfd8dc',
      innerWellBg: '#0e141f',
      textValColor: '#fde047',
      numValColor: '#ffd54f',
      catColors: null // 標準色を使用
    },
    light: {
      bg: '#e9eff7',
      grid: 'rgba(15, 23, 42, 0.085)',
      wireOff: '#94a3b8',
      wireSel: '#0284c7',
      blockBg: '#ffffff',
      blockBorder: '#94a3b8',
      blockSel: '#0284c7',
      headerText: '#ffffff',
      headerAccentLine: 'rgba(15, 23, 42, 0.12)',
      pinInOff: '#e2e8f0',
      pinInBorder: '#64748b',
      pinOutOff: '#dbeafe',
      pinOutBorder: '#0284c7',
      pinLabelIn: '#334155',
      pinLabelOut: '#1e293b',
      innerWellBg: '#f1f5f9',
      textValColor: '#b45309',
      numValColor: '#c2410c',
      catColors: {
        input: '#f59e0b',
        gate: '#3b82f6',
        math: '#0ea5e9',
        memory: '#10b981',
        control: '#8b5cf6',
        output: '#f43f5e',
        screen: '#ec4899',
        var: '#06b6d4',
        online: '#2563eb'
      }
    },
    cyber: {
      bg: '#061510',
      grid: 'rgba(16, 185, 129, 0.12)',
      wireOff: '#134e4a',
      wireSel: '#34d399',
      blockBg: '#071f18',
      blockBorder: '#10b981',
      blockSel: '#6ee7b7',
      headerText: '#ecfdf5',
      headerAccentLine: '#34d399',
      pinInOff: '#042f2e',
      pinInBorder: '#2dd4bf',
      pinOutOff: '#064e3b',
      pinOutBorder: '#34d399',
      pinLabelIn: '#6ee7b7',
      pinLabelOut: '#a7f3d0',
      innerWellBg: '#03120d',
      textValColor: '#5eead4',
      numValColor: '#34d399',
      catColors: {
        input: '#b45309',
        gate: '#047857',
        math: '#0f766e',
        memory: '#15803d',
        control: '#6d28d9',
        output: '#be123c',
        screen: '#a21caf',
        var: '#0e7490',
        online: '#0369a1'
      }
    }
  };

  class CircuitCanvasEditor {
    constructor(canvas, simulator, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.sim = simulator;
      this.callbacks = callbacks || {};

      // カメラ状態（パン・ズーム）
      this.camX = 0;
      this.camY = 0;
      this.zoom = 1.0;

      // 選択・操作状態
      this.selectedBlockId = null;
      this.selectedBlockIds = new Set();
      this.selectedWireId = null;
      this.hoverPin = null;

      this.draggingBlock = null;
      this.dragGroupOffsets = null;
      this.dragOffsetX = 0;
      this.dragOffsetY = 0;
      this.dragStartScreenX = 0;
      this.dragStartScreenY = 0;
      this.dragMoved = false;

      // 右クリック長押し範囲選択マーキー
      this.rightDrag = null;
      // タッチ操作状態（ピンチズーム＆2指ダブルクリック右クリック＆長押し範囲選択/ロック枠）
      this.touchPinch = null;
      this.longPressTimer = null;
      this.twoFingerTapCandidate = null; // { time, midSX, midSY, startDist, moved }
      this.lastTwoFingerTap = null;      // { time, midSX, midSY }
      this.touchRightGesture = null;     // { startWX, startWY, curWX, curWY, startSX, startSY, startClientX, startClientY, lastClientX, lastClientY, longPressReady, moved }
      this.touchRightHoldTimer = null;

      this.wiringStart = null; // { blockId, pinId, side: 'out' | 'in' }
      this.mouseWorldX = 0;
      this.mouseWorldY = 0;

      this.panning = false;
      this.panStartX = 0;
      this.panStartY = 0;
      this.panCamStartX = 0;
      this.panCamStartY = 0;

      this.activeMomentaryBlock = null;
      this.activePadControl = null; // { block, dir }
      this.activeSlider = null;     // { targetBlock, trackLeft, trackWidth }
      this.animPhase = 0;
      this.imageCache = new Map();
      this.theme = 'dark'; // 'dark' | 'light' | 'cyber'
      this.wireColor = 'green'; // 'green' | 'red' | 'blue' | 'yellow' | 'black' | 'white' | 'purple'

      // 右クリック設定（範囲選択 / ロック枠）＆ロック枠リスト
      this.rightClickMode = 'select'; // 'select' | 'lock'
      this.lockTransparent = false;
      this.lockZones = []; // { id, x, y, w, h }
      this.nextLockId = 1;

      this._bindEvents();
    }

    setTheme(themeName) {
      this.theme = THEME_STYLES[themeName] ? themeName : 'dark';
    }

    setWireColor(colorKey) {
      this.wireColor = WIRE_COLORS[colorKey] ? colorKey : 'green';
    }

    getThemeStyle() {
      return THEME_STYLES[this.theme] || THEME_STYLES.dark;
    }

    getWireColorStyle() {
      return WIRE_COLORS[this.wireColor] || WIRE_COLORS.green;
    }

    setRightClickMode(mode) {
      this.rightClickMode = mode === 'lock' ? 'lock' : 'select';
    }

    setLockTransparent(flag) {
      this.lockTransparent = !!flag;
    }

    addLockZone(x, y, w, h) {
      const zone = {
        id: 'lz_' + this.nextLockId++,
        x: Math.round(x),
        y: Math.round(y),
        w: Math.round(w),
        h: Math.round(h)
      };
      this.lockZones.push(zone);
      return zone;
    }

    removeLockZone(zoneId) {
      this.lockZones = this.lockZones.filter((z) => z.id !== zoneId);
    }

    findLockZoneAt(wx, wy) {
      for (let i = this.lockZones.length - 1; i >= 0; i--) {
        const z = this.lockZones[i];
        if (wx >= z.x && wx <= z.x + z.w && wy >= z.y && wy <= z.y + z.h) {
          return z;
        }
      }
      return null;
    }

    isPointLocked(wx, wy) {
      return !!this.findLockZoneAt(wx, wy);
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth || window.innerWidth;
      const h = parent.clientHeight || window.innerHeight;
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    screenToWorld(sx, sy) {
      return {
        x: (sx - this.camX) / this.zoom,
        y: (sy - this.camY) / this.zoom
      };
    }

    getViewCenterWorld() {
      return this.screenToWorld(this.canvas.width / 2, this.canvas.height / 2);
    }

    resetCamera() {
      this.camX = 0;
      this.camY = 0;
      this.zoom = 1.0;
    }

    getBlockPins(block, side) {
      const def = global.ComputerCreate.BLOCK_MAP[block.type];
      if (!def) return [];
      if (side === 'in') {
        return typeof def.getInputs === 'function' ? def.getInputs(block) : def.inputs;
      }
      return typeof def.getOutputs === 'function' ? def.getOutputs(block) : def.outputs;
    }

    getPinWorldPos(block, side, pinIndex) {
      const def = global.ComputerCreate.BLOCK_MAP[block.type];
      const list = this.getBlockPins(block, side);
      const count = list.length;
      const headerH = 22;
      const usableH = def.height - headerH;
      const spacing = usableH / (count + 1);
      return {
        x: side === 'in' ? block.x : block.x + def.width,
        y: block.y + headerH + spacing * (pinIndex + 1)
      };
    }

    findPinAt(wx, wy, isTouch) {
      const baseR = isTouch ? 18 : 11;
      const hitR = baseR / Math.max(0.6, this.zoom);
      for (let i = this.sim.blocks.length - 1; i >= 0; i--) {
        const b = this.sim.blocks[i];
        const outPins = this.getBlockPins(b, 'out');
        const inPins = this.getBlockPins(b, 'in');

        for (let j = 0; j < outPins.length; j++) {
          const p = this.getPinWorldPos(b, 'out', j);
          if (Math.hypot(wx - p.x, wy - p.y) <= hitR) {
            return { blockId: b.id, pinId: outPins[j].id, side: 'out', x: p.x, y: p.y };
          }
        }
        for (let j = 0; j < inPins.length; j++) {
          const p = this.getPinWorldPos(b, 'in', j);
          if (Math.hypot(wx - p.x, wy - p.y) <= hitR) {
            return { blockId: b.id, pinId: inPins[j].id, side: 'in', x: p.x, y: p.y };
          }
        }
      }
      return null;
    }

    findBlockAt(wx, wy) {
      for (let i = this.sim.blocks.length - 1; i >= 0; i--) {
        const b = this.sim.blocks[i];
        const def = global.ComputerCreate.BLOCK_MAP[b.type];
        if (wx >= b.x && wx <= b.x + def.width && wy >= b.y && wy <= b.y + def.height) {
          return b;
        }
      }
      return null;
    }

    findWireAt(wx, wy) {
      const threshold = 9 / Math.max(0.6, this.zoom);
      for (let i = this.sim.wires.length - 1; i >= 0; i--) {
        const w = this.sim.wires[i];
        const pts = this._getWireCurvePoints(w);
        if (!pts) continue;
        // ベジェ曲線を16分割して点との最短距離を計算
        for (let s = 0; s <= 16; s++) {
          const t = s / 16;
          const mt = 1 - t;
          const px =
            mt * mt * mt * pts.x1 +
            3 * mt * mt * t * pts.cx1 +
            3 * mt * t * t * pts.cx2 +
            t * t * t * pts.x2;
          const py =
            mt * mt * mt * pts.y1 +
            3 * mt * mt * t * pts.cy1 +
            3 * mt * t * t * pts.cy2 +
            t * t * t * pts.y2;
          if (Math.hypot(wx - px, wy - py) <= threshold) {
            return w;
          }
        }
      }
      return null;
    }

    _getWireCurvePoints(wire) {
      const src = this.sim.getBlock(wire.fromBlockId);
      const dst = this.sim.getBlock(wire.toBlockId);
      if (!src || !dst) return null;
      const srcPins = this.getBlockPins(src, 'out');
      const dstPins = this.getBlockPins(dst, 'in');
      const srcIdx = srcPins.findIndex((p) => p.id === wire.fromPin);
      const dstIdx = dstPins.findIndex((p) => p.id === wire.toPin);
      if (srcIdx < 0 || dstIdx < 0) return null;

      const p1 = this.getPinWorldPos(src, 'out', srcIdx);
      const p2 = this.getPinWorldPos(dst, 'in', dstIdx);
      const dx = Math.max(40, Math.abs(p2.x - p1.x) * 0.5);
      return {
        x1: p1.x,
        y1: p1.y,
        cx1: p1.x + dx,
        cy1: p1.y,
        cx2: p2.x - dx,
        cy2: p2.y,
        x2: p2.x,
        y2: p2.y,
        active: !!src.outputValues[wire.fromPin]
      };
    }

    _handlePrimaryDown(sx, sy, isTouch) {
      const w = this.screenToWorld(sx, sy);
      this.mouseWorldX = w.x;
      this.mouseWorldY = w.y;

      // ロック枠内は一切の操作（配線・ブロック移動・ボタン操作）を禁止
      if (this.isPointLocked(w.x, w.y)) {
        this._notifyChange('🔒 この範囲はロック枠で保護されています');
        return;
      }

      // 1. ピン判定（電線配線開始）
      const pin = this.findPinAt(w.x, w.y, isTouch);
      if (pin) {
        this.wiringStart = pin;
        return;
      }

      // 2. ブロック判定
      const blk = this.findBlockAt(w.x, w.y);
      if (blk) {
        if (!this.selectedBlockIds.has(blk.id)) {
          this.selectedBlockIds.clear();
          this.selectedBlockIds.add(blk.id);
        }
        this.selectedBlockId = blk.id;
        this.selectedWireId = null;

        // バー(slider_bar)のスライダー操作判定
        if (blk.type === 'slider_bar') {
          const track = this._getSliderTrack(blk);
          if (w.x >= track.x - 6 && w.x <= track.x + track.w + 6 && w.y >= track.y - 12 && w.y <= track.y + track.h + 12) {
            this.activeSlider = { targetBlock: blk, trackLeft: track.x, trackWidth: track.w };
            this._updateSliderFromWorldX(w.x);
            if (typeof this.callbacks.onSelectionChange === 'function') this.callbacks.onSelectionChange(blk);
            return;
          }
        }

        // 操作ブロック(ctrl_pad)の十字ボタン判定
        if (blk.type === 'ctrl_pad') {
          const dir = this._hitTestCtrlPadButton(blk, w.x, w.y);
          if (dir) {
            this._triggerCtrlPadDir(blk, dir);
            if (typeof this.callbacks.onSelectionChange === 'function') this.callbacks.onSelectionChange(blk);
            return;
          }
        }

        // ブロック状態コピー(block_mirror)からの遠隔操作判定
        if (blk.type === 'block_mirror' && blk.state.targetBlockId) {
          const target = this.sim.getBlock(blk.state.targetBlockId);
          if (target && w.y >= blk.y + 30) {
            if (target.type === 'ctrl_pad') {
              const mDir = this._hitTestMirrorPadButton(blk, w.x, w.y);
              if (mDir) {
                this._triggerCtrlPadDir(target, mDir);
                if (typeof this.callbacks.onSelectionChange === 'function') this.callbacks.onSelectionChange(blk);
                return;
              }
            } else if (target.type === 'slider_bar') {
              const mTrack = this._getMirrorSliderTrack(blk);
              if (w.x >= mTrack.x - 8 && w.x <= mTrack.x + mTrack.w + 8 && w.y >= mTrack.y - 14 && w.y <= mTrack.y + mTrack.h + 14) {
                this.activeSlider = { targetBlock: target, trackLeft: mTrack.x, trackWidth: mTrack.w };
                this._updateSliderFromWorldX(w.x);
                if (typeof this.callbacks.onSelectionChange === 'function') this.callbacks.onSelectionChange(blk);
                return;
              }
            } else {
              const tDef = global.ComputerCreate.BLOCK_MAP[target.type];
              if (tDef && tDef.momentary) {
                target.state.pressed = true;
                this.activeMomentaryBlock = target;
              }
            }
          }
        }

        this.draggingBlock = blk;
        this.dragOffsetX = w.x - blk.x;
        this.dragOffsetY = w.y - blk.y;
        this.dragStartScreenX = sx;
        this.dragStartScreenY = sy;
        this.dragMoved = false;

        // 複数選択時のグループオフセット記録
        this.dragGroupOffsets = new Map();
        this.selectedBlockIds.forEach((id) => {
          const b = this.sim.getBlock(id);
          if (b) this.dragGroupOffsets.set(id, { dx: b.x - blk.x, dy: b.y - blk.y });
        });

        // プッシュボタンは押下中ON
        const def = global.ComputerCreate.BLOCK_MAP[blk.type];
        if (def.momentary) {
          blk.state.pressed = true;
          this.activeMomentaryBlock = blk;
        }
        if (typeof this.callbacks.onSelectionChange === 'function') {
          this.callbacks.onSelectionChange(blk);
        }
        return;
      }

      // 3. 電線選択判定
      const wire = this.findWireAt(w.x, w.y);
      if (wire) {
        this.selectedWireId = wire.id;
        this.selectedBlockId = null;
        this.selectedBlockIds.clear();
        if (typeof this.callbacks.onSelectionChange === 'function') {
          this.callbacks.onSelectionChange(null);
        }
        return;
      }

      // 4. 空白ドラッグでパン
      this.selectedBlockId = null;
      this.selectedBlockIds.clear();
      this.selectedWireId = null;
      if (typeof this.callbacks.onSelectionChange === 'function') {
        this.callbacks.onSelectionChange(null);
      }
      this.panning = true;
      this.panStartX = sx;
      this.panStartY = sy;
      this.panCamStartX = this.camX;
      this.panCamStartY = this.camY;
    }

    _triggerCtrlPadDir(padBlk, dir) {
      padBlk.state[dir] = true;
      if (dir === 'up') {
        padBlk.state.value = (Number(padBlk.state.value) || 0) + 1;
        padBlk.state.lastDelta = 1;
        padBlk.state.seq = (padBlk.state.seq || 0) + 1;
      } else if (dir === 'down') {
        padBlk.state.value = (Number(padBlk.state.value) || 0) - 1;
        padBlk.state.lastDelta = -1;
        padBlk.state.seq = (padBlk.state.seq || 0) + 1;
      }
      this.activePadControl = { block: padBlk, dir };
    }

    _updateSliderFromWorldX(wx) {
      if (!this.activeSlider) return;
      const { targetBlock, trackLeft, trackWidth } = this.activeSlider;
      const ratio = Math.max(0, Math.min(1, (wx - trackLeft) / Math.max(1, trackWidth)));
      targetBlock.state.ratio = ratio;
      targetBlock.state.value = Math.round(targetBlock.state.min + (targetBlock.state.max - targetBlock.state.min) * ratio);
    }

    _handlePrimaryMove(sx, sy, isTouch) {
      const w = this.screenToWorld(sx, sy);
      this.mouseWorldX = w.x;
      this.mouseWorldY = w.y;

      if (this.activeSlider) {
        this._updateSliderFromWorldX(w.x);
        return;
      }

      if (this.panning) {
        this.camX = this.panCamStartX + (sx - this.panStartX);
        this.camY = this.panCamStartY + (sy - this.panStartY);
        return;
      }

      if (this.draggingBlock) {
        if (Math.hypot(sx - this.dragStartScreenX, sy - this.dragStartScreenY) > 5) {
          this.dragMoved = true;
        }
        if (this.dragMoved) {
          if (!this._moveUndoSaved && typeof this.callbacks.onBeforeAction === 'function') {
            this._moveUndoSaved = true;
            this.callbacks.onBeforeAction();
          }
          const baseX = Math.round((w.x - this.dragOffsetX) / 10) * 10;
          const baseY = Math.round((w.y - this.dragOffsetY) / 10) * 10;
          if (this.dragGroupOffsets && this.dragGroupOffsets.size > 1) {
            this.dragGroupOffsets.forEach((off, id) => {
              const b = this.sim.getBlock(id);
              if (b) {
                b.x = baseX + off.dx;
                b.y = baseY + off.dy;
              }
            });
          } else {
            this.draggingBlock.x = baseX;
            this.draggingBlock.y = baseY;
          }
        }
        return;
      }

      this.hoverPin = this.findPinAt(w.x, w.y, isTouch);
    }

    _handlePrimaryUp(isTouch) {
      if (this.activeSlider) {
        this.activeSlider = null;
        this._notifyChange();
      }
      if (this.activeMomentaryBlock) {
        this.activeMomentaryBlock.state.pressed = false;
        this.activeMomentaryBlock = null;
      }
      if (this.activePadControl) {
        this.activePadControl.block.state[this.activePadControl.dir] = false;
        this.activePadControl = null;
      }

      if (this.wiringStart) {
        const endPin = this.findPinAt(this.mouseWorldX, this.mouseWorldY, isTouch);
        if (endPin && endPin.side !== this.wiringStart.side && endPin.blockId !== this.wiringStart.blockId) {
          if (typeof this.callbacks.onBeforeAction === 'function') {
            this.callbacks.onBeforeAction();
          }
          const outPin = this.wiringStart.side === 'out' ? this.wiringStart : endPin;
          const inPin = this.wiringStart.side === 'in' ? this.wiringStart : endPin;
          const added = this.sim.addWire(outPin.blockId, outPin.pinId, inPin.blockId, inPin.pinId);
          if (added) {
            this._notifyChange('電線を接続しました');
          } else if (this.sim.lastWireError) {
            this._notifyChange('⚠️ ' + this.sim.lastWireError);
          }
        }
        this.wiringStart = null;
      }

      if (this.draggingBlock) {
        if (!this.dragMoved) {
          const blk = this.draggingBlock;
          const def = global.ComputerCreate.BLOCK_MAP[blk.type];
          if (blk.type === 'block_mirror' && blk.state.targetBlockId) {
            // コピー元ブロックのクリック操作を遠隔実行
            const target = this.sim.getBlock(blk.state.targetBlockId);
            const tDef = target ? global.ComputerCreate.BLOCK_MAP[target.type] : null;
            if (tDef && tDef.onClick) {
              tDef.onClick(target.state);
              this._notifyChange();
            }
          } else if (def.onClick) {
            def.onClick(blk.state);
            this._notifyChange();
          }
        } else {
          this._notifyChange();
        }
        this.draggingBlock = null;
        this.dragGroupOffsets = null;
        this._moveUndoSaved = false;
      }

      this.panning = false;
    }

    _finishRightClickGesture(rd, clientX, clientY) {
      if (rd.moved) {
        const minX = Math.min(rd.startWX, rd.curWX);
        const maxX = Math.max(rd.startWX, rd.curWX);
        const minY = Math.min(rd.startWY, rd.curWY);
        const maxY = Math.max(rd.startWY, rd.curWY);

        if (this.rightClickMode === 'lock') {
          // ロック枠モード：ドラッグ範囲に赤いアニメーションロック枠を作成
          const rw = maxX - minX;
          const rh = maxY - minY;
          if (rw >= 20 && rh >= 20) {
            if (typeof this.callbacks.onBeforeAction === 'function') {
              this.callbacks.onBeforeAction();
            }
            this.addLockZone(minX, minY, rw, rh);
            this._notifyChange('🔒 ロック枠を設置しました');
          }
          return;
        }

        // 範囲選択モード：範囲内のブロックをすべて選択してメニュー表示
        this.selectedBlockIds.clear();
        const hits = [];
        this.sim.blocks.forEach((b) => {
          const def = global.ComputerCreate.BLOCK_MAP[b.type];
          if (b.x + def.width >= minX && b.x <= maxX && b.y + def.height >= minY && b.y <= maxY) {
            if (!this.isPointLocked(b.x + def.width / 2, b.y + def.height / 2)) {
              this.selectedBlockIds.add(b.id);
              hits.push(b);
            }
          }
        });
        this.selectedBlockId = hits.length === 1 ? hits[0].id : null;
        this.selectedWireId = null;
        if (hits.length > 0 && typeof this.callbacks.onContextMenu === 'function') {
          this.callbacks.onContextMenu({
            clientX,
            clientY,
            blocks: hits,
            block: hits.length === 1 ? hits[0] : null,
            wire: null,
            lockZone: null
          });
        }
        return;
      }

      // 単体右クリック：ロック枠上なら解除メニュー優先
      const lz = this.findLockZoneAt(rd.startWX, rd.startWY);
      if (lz) {
        if (typeof this.callbacks.onContextMenu === 'function') {
          this.callbacks.onContextMenu({
            clientX,
            clientY,
            blocks: null,
            block: null,
            wire: null,
            lockZone: lz
          });
        }
        return;
      }

      // 通常の単体右クリックメニュー
      const blk = this.findBlockAt(rd.startWX, rd.startWY);
      const wire = blk ? null : this.findWireAt(rd.startWX, rd.startWY);
      if (blk) {
        if (!this.selectedBlockIds.has(blk.id)) {
          this.selectedBlockIds.clear();
          this.selectedBlockIds.add(blk.id);
        }
        this.selectedBlockId = blk.id;
        this.selectedWireId = null;
        if (typeof this.callbacks.onSelectionChange === 'function') {
          this.callbacks.onSelectionChange(blk);
        }
      } else if (wire) {
        this.selectedWireId = wire.id;
        this.selectedBlockId = null;
        this.selectedBlockIds.clear();
      }
      const multiBlocks = blk && this.selectedBlockIds.size > 1
        ? Array.from(this.selectedBlockIds).map((id) => this.sim.getBlock(id)).filter(Boolean)
        : null;
      if ((blk || wire) && typeof this.callbacks.onContextMenu === 'function') {
        this.callbacks.onContextMenu({
          clientX,
          clientY,
          blocks: multiBlocks,
          block: blk,
          wire: wire,
          lockZone: null
        });
      }
    }

    _bindEvents() {
      // ブラウザ標準右クリックメニューを抑止（mouseup側で単体メニューor範囲選択メニューを表示）
      this.canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
      });

      this.canvas.addEventListener('mousedown', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const w = this.screenToWorld(sx, sy);

        // 右クリック長押しドラッグで範囲選択開始
        if (e.button === 2) {
          this.rightDrag = {
            startWX: w.x,
            startWY: w.y,
            curWX: w.x,
            curWY: w.y,
            startSX: sx,
            startSY: sy,
            moved: false
          };
          return;
        }

        // 中クリックでパン
        if (e.button === 1) {
          this.panning = true;
          this.panStartX = sx;
          this.panStartY = sy;
          this.panCamStartX = this.camX;
          this.panCamStartY = this.camY;
          return;
        }
        if (e.button !== 0) return;

        this._handlePrimaryDown(sx, sy, false);
      });

      window.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;

        if (this.rightDrag) {
          const w = this.screenToWorld(sx, sy);
          this.rightDrag.curWX = w.x;
          this.rightDrag.curWY = w.y;
          if (Math.hypot(sx - this.rightDrag.startSX, sy - this.rightDrag.startSY) > 6) {
            this.rightDrag.moved = true;
          }
          return;
        }

        this._handlePrimaryMove(sx, sy, false);
      });

      window.addEventListener('mouseup', (e) => {
        if (this.rightDrag && e.button === 2) {
          const rd = this.rightDrag;
          this.rightDrag = null;
          this._finishRightClickGesture(rd, e.clientX, e.clientY);
          return;
        }

        this._handlePrimaryUp(false);
      });

      // iPad・スマホ超完全タッチ操作 (v2.8.5)
      // ・1本指: クリック / 移動 / 配線 / スライダー / ボタン操作 / 空白パン
      // ・2指同時クリック×2（2指ダブルクリック）: 右クリック判定（メニュー表示・ロック枠解除）
      // ・2指ダブルクリック後にそのまま長押し＆ドラッグ: 範囲選択 / ロック枠作成
      // ・2本指ドラッグ/ピンチ: 拡大縮小＆パン
      const clearLongPress = () => {
        if (this.longPressTimer) {
          clearTimeout(this.longPressTimer);
          this.longPressTimer = null;
        }
      };
      const clearTouchRightHold = () => {
        if (this.touchRightHoldTimer) {
          clearTimeout(this.touchRightHoldTimer);
          this.touchRightHoldTimer = null;
        }
      };

      this.canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        clearLongPress();
        clearTouchRightHold();
        const rect = this.canvas.getBoundingClientRect();

        if (e.touches.length === 2) {
          this.draggingBlock = null;
          this.wiringStart = null;
          this.panning = false;
          this.activeMomentaryBlock = null;
          this.activePadControl = null;
          this.activeSlider = null;

          const t0 = e.touches[0];
          const t1 = e.touches[1];
          const midClientX = (t0.clientX + t1.clientX) / 2;
          const midClientY = (t0.clientY + t1.clientY) / 2;
          const midX = midClientX - rect.left;
          const midY = midClientY - rect.top;
          const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
          const now = Date.now();

          // 2指同時クリック×2（2指ダブルクリック: 450ms以内・中点65px以内）→ 右クリック判定モードへ
          if (
            this.lastTwoFingerTap &&
            (now - this.lastTwoFingerTap.time) <= 450 &&
            Math.hypot(midX - this.lastTwoFingerTap.midSX, midY - this.lastTwoFingerTap.midSY) <= 65
          ) {
            this.lastTwoFingerTap = null;
            this.twoFingerTapCandidate = null;
            this.touchPinch = null;
            const w = this.screenToWorld(midX, midY);
            this.touchRightGesture = {
              startWX: w.x,
              startWY: w.y,
              curWX: w.x,
              curWY: w.y,
              startSX: midX,
              startSY: midY,
              startClientX: midClientX,
              startClientY: midClientY,
              lastClientX: midClientX,
              lastClientY: midClientY,
              longPressReady: false,
              moved: false
            };

            // 2指ダブルクリック後にそのまま長押し（250ms）で範囲選択/ロック枠モード準備完了
            this.touchRightHoldTimer = setTimeout(() => {
              if (!this.touchRightGesture) return;
              this.touchRightGesture.longPressReady = true;
              if (navigator && typeof navigator.vibrate === 'function') {
                try { navigator.vibrate(18); } catch (_) { /* ignore */ }
              }
            }, 250);
            return;
          }

          // 1回目の2指同時クリック候補を記録（ピンチズームと両立）
          this.touchRightGesture = null;
          this.twoFingerTapCandidate = {
            time: now,
            midSX: midX,
            midSY: midY,
            startDist: dist,
            moved: false
          };
          this.touchPinch = {
            dist: dist,
            startZoom: this.zoom,
            worldMid: this.screenToWorld(midX, midY)
          };
          return;
        }

        if (e.touches.length === 1) {
          if (this.touchRightGesture) return;
          const t = e.touches[0];
          const sx = t.clientX - rect.left;
          const sy = t.clientY - rect.top;
          this._handlePrimaryDown(sx, sy, true);
        }
      }, { passive: false });

      this.canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();

        // 2指ダブルクリック後のドラッグ（2本指のままでも片指にしても追従）
        if (this.touchRightGesture && e.touches.length >= 1) {
          const g = this.touchRightGesture;
          let clientX, clientY;
          if (e.touches.length >= 2) {
            clientX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            clientY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          } else {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
          }
          const sx = clientX - rect.left;
          const sy = clientY - rect.top;
          const w = this.screenToWorld(sx, sy);
          g.curWX = w.x;
          g.curWY = w.y;
          g.lastClientX = clientX;
          g.lastClientY = clientY;
          if (Math.hypot(sx - g.startSX, sy - g.startSY) > 8) {
            g.longPressReady = true;
            g.moved = true;
            clearTouchRightHold();
          }
          return;
        }

        if (e.touches.length === 2 && this.touchPinch) {
          clearLongPress();
          clearTouchRightHold();
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          const newDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
          const midX = (t0.clientX + t1.clientX) / 2 - rect.left;
          const midY = (t0.clientY + t1.clientY) / 2 - rect.top;

          if (this.twoFingerTapCandidate) {
            const c = this.twoFingerTapCandidate;
            if (Math.hypot(midX - c.midSX, midY - c.midSY) > 16 || Math.abs(newDist - c.startDist) > 16) {
              c.moved = true;
            }
          }

          const scale = newDist / Math.max(10, this.touchPinch.dist);
          this.zoom = Math.max(0.4, Math.min(2.2, this.touchPinch.startZoom * scale));
          this.camX = midX - this.touchPinch.worldMid.x * this.zoom;
          this.camY = midY - this.touchPinch.worldMid.y * this.zoom;
          return;
        }

        if (e.touches.length === 1) {
          const t = e.touches[0];
          const sx = t.clientX - rect.left;
          const sy = t.clientY - rect.top;
          this._handlePrimaryMove(sx, sy, true);
        }
      }, { passive: false });

      const onTouchEnd = (e) => {
        clearLongPress();
        if (e.touches.length < 2) this.touchPinch = null;
        if (e.touches.length === 0) {
          clearTouchRightHold();
          if (this.touchRightGesture) {
            const g = this.touchRightGesture;
            this.touchRightGesture = null;
            this._finishRightClickGesture(g, g.lastClientX, g.lastClientY);
            return;
          }

          if (this.twoFingerTapCandidate) {
            const cand = this.twoFingerTapCandidate;
            this.twoFingerTapCandidate = null;
            if (!cand.moved && (Date.now() - cand.time) <= 340) {
              this.lastTwoFingerTap = { time: Date.now(), midSX: cand.midSX, midSY: cand.midSY };
            } else {
              this.lastTwoFingerTap = null;
            }
            return;
          }

          this._handlePrimaryUp(true);
        }
      };
      this.canvas.addEventListener('touchend', onTouchEnd, { passive: false });
      this.canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });

      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const before = this.screenToWorld(sx, sy);

        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        this.zoom = Math.max(0.4, Math.min(2.2, this.zoom * factor));

        this.camX = sx - before.x * this.zoom;
        this.camY = sy - before.y * this.zoom;
      }, { passive: false });

      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (e.key === 'Delete' || e.key === 'Backspace') {
          if (this.selectedBlockIds.size > 0) {
            if (typeof this.callbacks.onBeforeAction === 'function') this.callbacks.onBeforeAction();
            const count = this.selectedBlockIds.size;
            this.selectedBlockIds.forEach((id) => this.sim.removeBlock(id));
            this.selectedBlockIds.clear();
            this.selectedBlockId = null;
            this._notifyChange(count > 1 ? `${count}個のブロックを削除しました` : 'ブロックを削除しました');
          } else if (this.selectedWireId) {
            if (typeof this.callbacks.onBeforeAction === 'function') this.callbacks.onBeforeAction();
            this.sim.removeWire(this.selectedWireId);
            this.selectedWireId = null;
            this._notifyChange('電線を切断しました');
          }
        }
      });
    }

    _notifyChange(toastMsg) {
      if (typeof this.callbacks.onCircuitChange === 'function') {
        this.callbacks.onCircuitChange(toastMsg);
      }
    }

    render() {
      this.resize();
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      this.animPhase = (this.animPhase + 0.6) % 24;

      // 3種背景テーマカラー
      const themeStyle = this.getThemeStyle();
      ctx.fillStyle = themeStyle.bg;
      ctx.fillRect(0, 0, w, h);

      // グリッド描画
      this._drawGrid(ctx, w, h);

      ctx.save();
      ctx.translate(this.camX, this.camY);
      ctx.scale(this.zoom, this.zoom);

      // 電線描画
      for (let i = 0; i < this.sim.wires.length; i++) {
        this._drawWire(ctx, this.sim.wires[i]);
      }

      // 配線中の仮電線
      if (this.wiringStart) {
        ctx.save();
        ctx.strokeStyle = '#4fc3f7';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(this.wiringStart.x, this.wiringStart.y);
        ctx.lineTo(this.mouseWorldX, this.mouseWorldY);
        ctx.stroke();
        ctx.restore();
      }

      // ブロック描画
      for (let i = 0; i < this.sim.blocks.length; i++) {
        this._drawBlock(ctx, this.sim.blocks[i]);
      }

      // ロック枠描画（赤いアニメーション幕・透ける設定対応）
      for (let i = 0; i < this.lockZones.length; i++) {
        this._drawLockZone(ctx, this.lockZones[i]);
      }

      // 右クリック／ダブルタップ長押し 範囲選択・ロック枠プレビュー描画
      const activeMarquee = (this.rightDrag && this.rightDrag.moved)
        ? this.rightDrag
        : (this.touchRightGesture && this.touchRightGesture.moved ? this.touchRightGesture : null);
      if (activeMarquee) {
        const rx = Math.min(activeMarquee.startWX, activeMarquee.curWX);
        const ry = Math.min(activeMarquee.startWY, activeMarquee.curWY);
        const rw = Math.abs(activeMarquee.curWX - activeMarquee.startWX);
        const rh = Math.abs(activeMarquee.curWY - activeMarquee.startWY);
        const isLock = this.rightClickMode === 'lock';
        ctx.save();
        ctx.fillStyle = isLock ? 'rgba(239, 68, 68, 0.25)' : 'rgba(56, 189, 248, 0.16)';
        ctx.strokeStyle = isLock ? '#ef4444' : '#38bdf8';
        ctx.lineWidth = 2 / this.zoom;
        ctx.setLineDash([6 / this.zoom, 4 / this.zoom]);
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.restore();
      } else if (this.touchRightGesture && this.touchRightGesture.longPressReady) {
        // タッチ：ダブルタップ長押し成立時のパルスリング表示
        const g = this.touchRightGesture;
        const isLock = this.rightClickMode === 'lock';
        const pulse = (18 + Math.sin(this.animPhase * 0.45) * 4) / this.zoom;
        ctx.save();
        ctx.strokeStyle = isLock ? '#ef4444' : '#38bdf8';
        ctx.fillStyle = isLock ? 'rgba(239, 68, 68, 0.18)' : 'rgba(56, 189, 248, 0.18)';
        ctx.lineWidth = 2.5 / this.zoom;
        ctx.beginPath();
        ctx.arc(g.startWX, g.startWY, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = `bold ${Math.round(12 / this.zoom)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = isLock ? '#fca5a5' : '#bae6fd';
        ctx.fillText(
          isLock ? '🔒 ドラッグでロック枠' : '🖱️ ドラッグで範囲選択',
          g.startWX,
          g.startWY - pulse - 8 / this.zoom
        );
        ctx.restore();
      }

      ctx.restore();
    }

    _drawGrid(ctx, w, h) {
      const step = 20 * this.zoom;
      if (step < 8) return;
      const offsetX = ((this.camX % step) + step) % step;
      const offsetY = ((this.camY % step) + step) % step;

      const themeStyle = this.getThemeStyle();
      ctx.strokeStyle = themeStyle.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = offsetX; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = offsetY; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    }

    _drawWire(ctx, wire) {
      const pts = this._getWireCurvePoints(wire);
      if (!pts) return;
      const isSelected = wire.id === this.selectedWireId;
      const themeStyle = this.getThemeStyle();
      const wireStyle = this.getWireColorStyle();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts.x1, pts.y1);
      ctx.bezierCurveTo(pts.cx1, pts.cy1, pts.cx2, pts.cy2, pts.x2, pts.y2);

      if (pts.active) {
        // 黒・白などの電流カラーが背景に埋もれないようコントラスト縁取り
        if (wireStyle.outline) {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = wireStyle.outline;
          ctx.lineWidth = isSelected ? 7 : 5.5;
          ctx.stroke();
        }
        ctx.shadowColor = wireStyle.glow;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = wireStyle.main;
        ctx.lineWidth = isSelected ? 5 : 3.5;
        ctx.stroke();

        // 通電パルスアニメーション
        ctx.shadowBlur = 0;
        ctx.strokeStyle = wireStyle.pulse;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 18]);
        ctx.lineDashOffset = -this.animPhase;
        ctx.stroke();
      } else {
        ctx.strokeStyle = isSelected ? themeStyle.wireSel : themeStyle.wireOff;
        ctx.lineWidth = isSelected ? 4 : 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawBlock(ctx, b) {
      const def = global.ComputerCreate.BLOCK_MAP[b.type];
      const isSelected = b.id === this.selectedBlockId || this.selectedBlockIds.has(b.id);
      const themeStyle = this.getThemeStyle();
      const wireStyle = this.getWireColorStyle();
      const headerColor = (themeStyle.catColors && themeStyle.catColors[def.category]) || def.color;

      // 本体カード
      ctx.save();
      ctx.fillStyle = themeStyle.blockBg;
      ctx.strokeStyle = isSelected ? themeStyle.blockSel : themeStyle.blockBorder;
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      this._roundRect(ctx, b.x, b.y, def.width, def.height, 8);
      ctx.fill();
      ctx.stroke();

      // ヘッダー帯（テーマカラー連動）
      ctx.fillStyle = headerColor;
      this._roundRectTop(ctx, b.x, b.y, def.width, 22, 8);
      ctx.fill();

      if (themeStyle.headerAccentLine) {
        ctx.strokeStyle = themeStyle.headerAccentLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y + 22);
        ctx.lineTo(b.x + def.width, b.y + 22);
        ctx.stroke();
      }

      // ヘッダー文字
      ctx.fillStyle = themeStyle.headerText;
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.name, b.x + def.width / 2, b.y + 11);

      // ブロック固有の中身表示
      this._drawBlockInner(ctx, b, def);

      // ピン描画（動的ピン対応）
      ctx.font = '10px monospace';
      const inPins = this.getBlockPins(b, 'in');
      const outPins = this.getBlockPins(b, 'out');
      for (let i = 0; i < inPins.length; i++) {
        const pin = inPins[i];
        const pos = this.getPinWorldPos(b, 'in', i);
        const val = b.inputValues[pin.id];
        const isHover = this.hoverPin && this.hoverPin.blockId === b.id && this.hoverPin.pinId === pin.id && this.hoverPin.side === 'in';

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isHover ? 6.5 : 5, 0, Math.PI * 2);
        ctx.fillStyle = val ? wireStyle.main : themeStyle.pinInOff;
        ctx.fill();
        ctx.strokeStyle = isHover ? '#ffffff' : val ? (wireStyle.outline || wireStyle.pulse) : themeStyle.pinInBorder;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = themeStyle.pinLabelIn;
        ctx.textAlign = 'left';
        ctx.fillText(pin.label, pos.x + 8, pos.y + 0.5);
      }

      for (let i = 0; i < outPins.length; i++) {
        const pin = outPins[i];
        const pos = this.getPinWorldPos(b, 'out', i);
        const val = b.outputValues[pin.id];
        const isHover = this.hoverPin && this.hoverPin.blockId === b.id && this.hoverPin.pinId === pin.id && this.hoverPin.side === 'out';

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isHover ? 6.5 : 5, 0, Math.PI * 2);
        ctx.fillStyle = val ? wireStyle.main : themeStyle.pinOutOff;
        ctx.fill();
        ctx.strokeStyle = isHover ? '#ffffff' : val ? (wireStyle.outline || wireStyle.pulse) : themeStyle.pinOutBorder;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = themeStyle.pinLabelOut;
        ctx.textAlign = 'right';
        ctx.fillText(pin.label, pos.x - 8, pos.y + 0.5);
      }

      ctx.restore();
    }

    _drawBlockInner(ctx, b, def) {
      const cx = b.x + def.width / 2;
      const cy = b.y + 22 + (def.height - 22) / 2;
      const themeStyle = this.getThemeStyle();
      const wireStyle = this.getWireColorStyle();

      if (b.type === 'switch') {
        ctx.fillStyle = b.state.on ? wireStyle.main : '#37474f';
        this._roundRect(ctx, cx - 22, cy - 10, 44, 20, 10);
        ctx.fill();
        ctx.fillStyle = b.state.on && this.wireColor === 'white' ? '#1e293b' : '#ffffff';
        ctx.beginPath();
        ctx.arc(b.state.on ? cx + 11 : cx - 11, cy, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.type === 'button') {
        ctx.fillStyle = b.state.pressed ? '#ff7043' : '#546e7a';
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.pressed ? 'ON' : 'PUSH', cx, cy + 0.5);
      } else if (b.type === 'keyboard_key') {
        const pressed = !!b.state.pressed;
        const keyLabel = String(b.state.key || 'Space').slice(0, 10);
        ctx.fillStyle = pressed ? wireStyle.main : themeStyle.innerWellBg;
        this._roundRect(ctx, b.x + 12, cy - 14, def.width - 44, 28, 6);
        ctx.fill();
        ctx.strokeStyle = pressed ? (wireStyle.outline || wireStyle.pulse) : '#64748b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = pressed ? '#0b1220' : themeStyle.numValColor;
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`⌨️ ${keyLabel}`, b.x + 12 + (def.width - 44) / 2, cy + 1);
      } else if (b.type === 'clock') {
        ctx.fillStyle = b.state.out ? wireStyle.main : themeStyle.pinLabelIn;
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${b.state.effSpeed || b.state.speed}x`, cx + 2, cy + 1);
      } else if (b.type === 'number_val') {
        ctx.fillStyle = themeStyle.innerWellBg;
        this._roundRect(ctx, cx - 26, cy - 14, 52, 28, 6);
        ctx.fill();
        ctx.fillStyle = themeStyle.numValColor;
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(b.state.value ?? 0), cx, cy + 1);
      } else if (b.type === 'text_val') {
        ctx.fillStyle = themeStyle.innerWellBg;
        this._roundRect(ctx, b.x + 34, cy - 15, def.width - 68, 30, 5);
        ctx.fill();
        ctx.fillStyle = themeStyle.textValColor;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((b.state.text || '').slice(0, 7) || '""', cx, cy + 1);
      } else if (b.type === 'color_val') {
        const col = b.state.color || '#38bdf8';
        ctx.fillStyle = col;
        this._roundRect(ctx, cx - 28, cy - 13, 56, 26, 6);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (b.type === 'text_file') {
        const content = (b.state.content || '').slice(0, 500);
        const fname = b.state.fileName || '未選択';
        ctx.fillStyle = '#0d1512';
        this._roundRect(ctx, b.x + 8, b.y + 28, def.width - 16, def.height - 36, 6);
        ctx.fill();
        ctx.strokeStyle = '#2e7d32';
        ctx.stroke();

        ctx.fillStyle = '#81c784';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`📄 ${fname.slice(0, 18)} (${content.length}/500)`, b.x + 14, b.y + 42);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '10px "Segoe UI", sans-serif';
        const display = content || '左下パネルからテキストファイル(.txt)を読み込んでください';
        const lineLen = 20;
        const maxLines = 11;
        let lineIdx = 0;
        const paragraphs = display.split(/\r?\n/);
        for (let p = 0; p < paragraphs.length && lineIdx < maxLines; p++) {
          const para = paragraphs[p];
          if (para.length === 0) { lineIdx++; continue; }
          for (let pos = 0; pos < para.length && lineIdx < maxLines; pos += lineLen) {
            ctx.fillText(para.slice(pos, pos + lineLen), b.x + 14, b.y + 58 + lineIdx * 13);
            lineIdx++;
          }
        }
      } else if (b.type === 'comment_box') {
        const txt = (b.state.comment || '').slice(0, 50);
        ctx.fillStyle = '#fef08a';
        this._roundRect(ctx, b.x + 6, b.y + 26, def.width - 12, def.height - 32, 6);
        ctx.fill();
        ctx.fillStyle = '#422006';
        ctx.font = 'bold 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        const lineLen = 15;
        for (let i = 0; i < 4; i++) {
          const seg = txt.slice(i * lineLen, (i + 1) * lineLen);
          if (!seg) break;
          ctx.fillText(seg, b.x + 12, b.y + 40 + i * 14);
        }
      } else if (b.type === 'random_gen') {
        ctx.fillStyle = '#0e141f';
        this._roundRect(ctx, cx - 20, cy - 18, 40, 36, 6);
        ctx.fill();
        ctx.fillStyle = '#ffb74d';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(b.state.value ?? 0), cx, cy + 1);
      } else if (b.type === 'blocker') {
        const cut = !!b.state.activeCut;
        ctx.fillStyle = cut ? '#ef5350' : '#00e676';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(cut ? '⛔ 遮断中' : '⚡ 通電中', cx + 4, cy + 1);
      } else if (b.type === 'buffer') {
        const has = !!b.state.savedVal;
        ctx.fillStyle = has ? '#69f0ae' : '#94a3b8';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(has ? '⚡ 保存ON' : '待機 (0)', cx + 2, cy - 6);
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '9px sans-serif';
        ctx.fillText('クリックで解除', cx + 2, cy + 12);
      } else if (b.type === 'var_create') {
        ctx.fillStyle = b.state.active ? '#f472b6' : '#94a3b8';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.varName ? `$${b.state.varName.slice(0, 8)}` : '(未設定)', cx + 6, cy - 6);
        ctx.fillStyle = b.state.active ? '#69f0ae' : '#64748b';
        ctx.font = '9px sans-serif';
        ctx.fillText(b.state.active ? '作成済' : '電源/名前待ち', cx + 6, cy + 11);
      } else if (b.type === 'var_ref') {
        ctx.fillStyle = b.state.exists ? '#f472b6' : '#94a3b8';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.varName ? `$${b.state.varName.slice(0, 8)}` : '未選択', cx - 4, cy - 7);
        ctx.fillStyle = b.state.exists ? '#fde047' : '#64748b';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(String(b.state.preview || '0').slice(0, 10), cx - 4, cy + 11);
      } else if (b.type === 'var_set') {
        ctx.fillStyle = b.state.targetName ? '#f472b6' : '#94a3b8';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.targetName ? `→$${b.state.targetName.slice(0, 7)}` : '変数未接続', cx + 4, cy - 6);
        ctx.fillStyle = b.state.updated ? '#69f0ae' : '#64748b';
        ctx.font = '9px sans-serif';
        ctx.fillText(b.state.updated ? '書込済' : '待機', cx + 4, cy + 12);
      } else if (b.type === 'var_add') {
        ctx.fillStyle = b.state.targetName ? '#f472b6' : '#94a3b8';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.targetName ? `$${b.state.targetName.slice(0, 7)}±` : '変数未接続', cx + 4, cy - 8);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`=${b.state.lastResult ?? 0}`, cx + 4, cy + 11);
      } else if (b.type === 'var_copy') {
        ctx.fillStyle = (b.state.srcName && b.state.dstName) ? '#f472b6' : '#94a3b8';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        const s = b.state.srcName ? `$${b.state.srcName.slice(0, 4)}` : '?';
        const d = b.state.dstName ? `$${b.state.dstName.slice(0, 4)}` : '?';
        ctx.fillText(`${s}→${d}`, cx + 4, cy - 6);
        ctx.fillStyle = b.state.copied ? '#69f0ae' : '#64748b';
        ctx.font = '9px sans-serif';
        ctx.fillText(b.state.copied ? 'コピー済' : '待機', cx + 4, cy + 11);
      } else if (b.type === 'var_cmp') {
        ctx.fillStyle = '#e879f9';
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.symbol || '=', cx, cy - 8);
        ctx.fillStyle = '#fde047';
        ctx.font = '9px monospace';
        ctx.fillText(`${String(b.state.previewA || '0').slice(0, 5)} ${b.state.symbol || '='} ${String(b.state.previewB || '0').slice(0, 5)}`, cx, cy + 12);
      } else if (b.type === 'loop_block') {
        ctx.fillStyle = b.state.running ? '#69f0ae' : '#94a3b8';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.running ? '🔄 LOOP中' : '⏹ 停止', cx + 8, cy - 8);
        ctx.fillStyle = '#ffd54f';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`#${b.state.loops || 0}`, cx + 8, cy + 10);
      } else if (b.type === 'num_compare') {
        ctx.fillStyle = '#e1bee7';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.symbol || '=', cx, cy - 8);
        ctx.fillStyle = '#ffd54f';
        ctx.font = '10px monospace';
        ctx.fillText(`${b.state.a ?? 0} ${b.state.symbol || '='} ${b.state.b ?? 0}`, cx, cy + 12);
      } else if (b.type === 'selector_val') {
        ctx.fillStyle = '#80deea';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`→ ${b.state.selected || 'A'}`, cx + 2, cy + 1);
      } else if (b.type === 'repeat_n') {
        ctx.fillStyle = b.state.finished ? '#69f0ae' : '#ffd54f';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${b.state.current || 0} / ${b.state.target || 5}`, cx + 4, cy - 6);
        ctx.fillStyle = b.state.finished ? '#69f0ae' : '#94a3b8';
        ctx.font = '9px sans-serif';
        ctx.fillText(b.state.finished ? '完了' : '繰り返し', cx + 4, cy + 12);
      } else if (b.type === 'branch_if') {
        ctx.fillStyle = b.state.branch === 'A' ? '#69f0ae' : '#ffb74d';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`→ ${b.state.branch || 'B'}`, cx + 2, cy + 1);
      } else if (b.type === 'timer_block') {
        const el = (b.state.elapsedSec || 0).toFixed(1);
        const tg = (b.state.targetSec || 3).toFixed(1);
        ctx.fillStyle = b.state.done ? '#69f0ae' : '#7dd3fc';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${el}s / ${tg}s`, cx + 4, cy - 8);
        const barW = 62;
        const pct = Math.min(1, (b.state.elapsedSec || 0) / Math.max(0.1, b.state.targetSec || 3));
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cx - barW / 2 + 4, cy + 4, barW, 7);
        ctx.fillStyle = b.state.done ? '#00e676' : '#38bdf8';
        ctx.fillRect(cx - barW / 2 + 4, cy + 4, barW * pct, 7);
      } else if (b.type === 'list_block') {
        const len = Array.isArray(b.state.items) ? b.state.items.length : 0;
        ctx.fillStyle = '#f472b6';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`[${b.state.curIdx || 0}] (${len}件)`, cx + 6, cy - 10);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(String(b.state.preview || '空').slice(0, 10), cx + 6, cy + 10);
      } else if (b.type === 'image_val') {
        ctx.fillStyle = b.state.imageDataUrl ? '#69f0ae' : '#94a3b8';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.imageDataUrl ? `🖼️ ${String(b.state.imageName || 'IMG').slice(0, 7)}` : '🖼️ 未選択', cx - 4, cy + 1);
      } else if (b.type === 'num_to_text') {
        ctx.fillStyle = '#a7f3d0';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`"${String(b.state.text ?? '0').slice(0, 8)}"`, cx + 2, cy + 1);
      } else if (b.type === 'python_exec') {
        ctx.fillStyle = themeStyle.innerWellBg;
        this._roundRect(ctx, b.x + 38, cy - 22, def.width - 76, 44, 6);
        ctx.fill();
        ctx.strokeStyle = b.state.error ? '#ef4444' : (b.state.powered ? '#38bdf8' : '#334155');
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = b.state.powered ? '#ffd43b' : '#64748b';
        ctx.fillText(b.state.powered ? '🐍 RUN' : '🐍 OFF', cx, cy - 9);

        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = b.state.error ? '#fca5a5' : (b.state.powered ? '#69f0ae' : '#64748b');
        const disp = b.state.powered ? (b.state.lastOutput || '---') : '待機';
        ctx.fillText(String(disp).slice(0, 10), cx, cy + 9);
      } else if (b.type === 'slider_bar') {
        this._drawSliderBar(ctx, b, this._getSliderTrack(b));
      } else if (b.type === 'block_mirror') {
        this._drawBlockMirror(ctx, b);
      } else if (b.type === 'ctrl_pad') {
        this._drawCtrlPad(ctx, b);
      } else if (b.type === 'math_add' || b.type === 'math_sub' || b.type === 'math_mul' || b.type === 'math_div' || b.type === 'math_mod') {
        ctx.fillStyle = '#e1bee7';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(def.short, cx, cy - 10);
        ctx.fillStyle = '#ffd54f';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(`=${b.state.result ?? 0}`, cx, cy + 14);
      } else if (b.type === 'scr_prep') {
        ctx.fillStyle = b.state.ready ? '#69f0ae' : '#90a4ae';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.ready ? 'READY' : 'OFF', cx, cy + 1);
      } else if (b.type === 'scr_bg') {
        ctx.fillStyle = b.state.effColor || b.state.bgColor || '#1e293b';
        this._roundRect(ctx, cx - 18, cy - 12, 36, 24, 5);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (b.type === 'scr_res') {
        const r = b.state.res || 9;
        ctx.fillStyle = '#ffcc80';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${r}×${r}`, cx, cy + 1);
      } else if (b.type === 'scr_obj_create') {
        const rx = b.x + 92;
        if (b.state.error) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
          this._roundRect(ctx, rx - 24, cy - 26, 98, 52, 6);
          ctx.fill();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#fca5a5';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⚠️ ERROR', rx + 25, cy - 8);
          ctx.fillText(String(b.state.error).replace(/^エラー:\s*/, '').slice(0, 12), rx + 25, cy + 10);
        } else {
          const typeLabels = { 0: '0:文字', 1: '1:操作', 2: '2:移動' };
          const tLabel = typeLabels[b.state.objType] || `T:${b.state.objType}`;
          ctx.fillStyle = b.state.effColor || '#38bdf8';
          this._roundRect(ctx, rx + 8, cy - 32, 26, 20, 4);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText((b.state.effName || b.state.objName || 'obj1').slice(0, 9), rx + 21, cy + 4);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '9px sans-serif';
          ctx.fillText(tLabel, rx + 21, cy + 18);
          ctx.fillText(b.state.objType === 0 ? `"${(b.state.text || '').slice(0, 6)}"` : `(${b.state.x},${b.state.y}) Sz:${b.state.size}`, rx + 21, cy + 31);
          if (b.state.objType === 1 || b.state.objType === 2) {
            ctx.fillStyle = '#7dd3fc';
            ctx.fillText(`⚡${b.state.effSpeed || b.state.speed || 5}回/秒`, rx + 21, cy + 44);
          }
        }
      } else if (b.type === 'scr_obj') {
        ctx.fillStyle = b.state.exists ? (b.state.visible ? '#69f0ae' : '#f59e0b') : '#64748b';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText((b.state.objectName || '未選択').slice(0, 10), cx + 4, cy - 6);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '9px sans-serif';
        ctx.fillText(!b.state.exists ? '未作成' : (b.state.visible ? '👁️ 表示中' : '🙈 非表示'), cx + 4, cy + 11);
      } else if (b.type === 'scr_obj_hit') {
        ctx.fillStyle = b.state.hit ? '#ff5252' : '#475569';
        ctx.beginPath();
        ctx.arc(cx + 2, cy - 4, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.hit ? 'HIT!' : '---', cx + 2, cy - 3);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '9px monospace';
        ctx.fillText(`${(b.state.nameA || '?').slice(0, 4)}×${(b.state.nameB || '?').slice(0, 4)}`, cx + 2, cy + 18);
      } else if (b.type === 'scr_image') {
        ctx.fillStyle = b.state.hasImage ? '#69f0ae' : '#90a4ae';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.hasImage ? '🖼️ 接続済' : '🖼️ 未接続', cx + 4, cy + 1);
      } else if (b.type === 'scr_display') {
        this._drawScreenMonitor(ctx, b);
      } else if (b.type === 'net_connect') {
        const st = b.state.status || 'off';
        const label =
          st === 'connected' ? '🟢 Firebase' :
            st === 'connecting' ? '🟡 接続中' :
              st === 'local_only' ? '🔵 タブ同期' : '⚪ OFF';
        ctx.fillStyle = st === 'connected' ? '#69f0ae' : st === 'local_only' ? '#7dd3fc' : '#94a3b8';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, cx, cy - 6);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '10px monospace';
        ctx.fillText(`Room:${(b.state.roomId || 'room1').slice(0, 8)}`, cx, cy + 10);
      } else if (b.type === 'net_send') {
        ctx.fillStyle = b.state.active ? '#38bdf8' : '#64748b';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`CH:${(b.state.channel || 'ch1').slice(0, 8)}`, cx + 4, cy - 4);
        ctx.fillStyle = b.state.active ? '#69f0ae' : '#94a3b8';
        ctx.font = '10px sans-serif';
        ctx.fillText(b.state.active ? '📡 送信中' : '待機中', cx + 4, cy + 12);
      } else if (b.type === 'net_recv') {
        ctx.fillStyle = b.state.active ? '#7dd3fc' : '#64748b';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`CH:${(b.state.channel || 'ch1').slice(0, 8)}`, cx - 2, cy - 6);
        const lv = b.state.lastVal;
        const valText =
          lv && typeof lv === 'object' && lv.__kind === 'num' ? `NUM:${lv.value}` :
            lv && typeof lv === 'object' && lv.__kind === 'color' ? `COL:${lv.color}` :
              `VAL:${lv ? 1 : 0}`;
        lv && typeof lv === 'object' && lv.__kind === 'color' ? `COL:${lv.color}` :
          lv && typeof lv === 'object' && lv.__kind === 'text' ? `"${String(lv.text || '').slice(0, 6)}"` :
            `VAL:${lv ? 1 : 0}`;
        ctx.fillStyle = lv ? '#69f0ae' : '#94a3b8';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(valText, cx - 2, cy + 11);
      } else if (b.type === 'net_chat_send') {
        ctx.fillStyle = b.state.sentFlash > 0 ? '#69f0ae' : '#cbd5e1';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`CH:${(b.state.channel || 'chat1').slice(0, 8)}`, cx + 2, cy - 8);
        ctx.fillStyle = '#fde047';
        ctx.font = '10px sans-serif';
        ctx.fillText((b.state.message || '').slice(0, 10), cx + 2, cy + 10);
      } else if (b.type === 'net_chat_recv') {
        ctx.fillStyle = '#09131e';
        this._roundRect(ctx, b.x + 36, b.y + 28, def.width - 72, def.height - 36, 6);
        ctx.fill();
        ctx.strokeStyle = b.state.active ? '#38bdf8' : '#334155';
        ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`CH:${(b.state.channel || 'chat1').slice(0, 8)}`, b.x + 42, b.y + 40);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '11px "Segoe UI", sans-serif';
        const m = (b.state.text || '(受信待ち)').slice(0, 50);
        for (let i = 0; i < 4; i++) {
          const line = m.slice(i * 11, (i + 1) * 11);
          if (!line) break;
          ctx.fillText(line, b.x + 42, b.y + 56 + i * 14);
        }
      } else if (b.type === 'net_block_send') {
        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`CH:${(b.state.channel || 'blk1').slice(0, 8)}`, cx + 4, cy - 8);
        ctx.fillStyle = b.state.active ? '#69f0ae' : '#94a3b8';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(`対象:${(b.state.targetName || '未接続').slice(0, 8)}`, cx + 4, cy + 10);
      } else if (b.type === 'net_block_recv') {
        const mx = b.x + 38;
        const my = b.y + 28;
        const mw = def.width - 76;
        const mh = def.height - 36;
        ctx.fillStyle = '#09111b';
        this._roundRect(ctx, mx, my, mw, mh, 6);
        ctx.fill();
        ctx.strokeStyle = b.state.active ? '#38bdf8' : '#334155';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const snap = b.state.snap;
        if (snap && snap.type && global.ComputerCreate.BLOCK_MAP[snap.type]) {
          // 受信したブロックの状態と見た目をそのまま実体描画
          const virtualBlk = {
            id: '__remote_preview__',
            type: snap.type,
            x: 0,
            y: 0,
            state: snap.state || {},
            inputValues: snap.inputValues || {},
            outputValues: snap.outputValues || {}
          };
          this._drawExactBlockPreview(ctx, virtualBlk, mx, my, mw, mh, {
            badgePrefix: '🌐 ',
            accentColor: snap.active ? '#38bdf8' : '#64748b'
          });
        } else if (snap && snap.name) {
          ctx.fillStyle = '#7dd3fc';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(snap.name.slice(0, 12), mx + mw / 2, my + mh / 2 - 8);
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 11px monospace';
          ctx.fillText((snap.summary || '').slice(0, 14), mx + mw / 2, my + mh / 2 + 10);
        } else {
          ctx.fillStyle = '#64748b';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('ブロック受信待ち', mx + mw / 2, my + mh / 2 - 6);
          ctx.font = '9px monospace';
          ctx.fillText(`CH:${(b.state.channel || 'blk1').slice(0, 10)}`, mx + mw / 2, my + mh / 2 + 10);
        }
      } else if (b.type === 'net_temp_chat') {
        const mx = b.x + 42;
        const my = b.y + 28;
        const mw = def.width - 80;
        const mh = def.height - 36;
        ctx.fillStyle = '#08111c';
        this._roundRect(ctx, mx, my, mw, mh, 6);
        ctx.fill();
        ctx.strokeStyle = b.state.active ? '#38bdf8' : '#334155';
        ctx.stroke();

        const msgs = Array.isArray(b.state.messages) ? b.state.messages : [];
        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`CH:${(b.state.channel || 'tchat1').slice(0, 8)} (${msgs.length}/10)`, mx + 6, my + 12);

        ctx.font = '10px "Segoe UI", sans-serif';
        if (msgs.length === 0) {
          ctx.fillStyle = '#64748b';
          ctx.fillText('一時チャット(最大20字)', mx + 6, my + 32);
        } else {
          msgs.forEach((item, idx) => {
            ctx.fillStyle = idx === msgs.length - 1 ? '#fde047' : '#e2e8f0';
            ctx.fillText(`• ${String(item.text || '').slice(0, 14)}`, mx + 6, my + 28 + idx * 14);
          });
        }
      } else if (b.type === 'keypad4') {
        ctx.fillStyle = '#111622';
        this._roundRect(ctx, b.x + 12, cy - 22, 56, 44, 6);
        ctx.fill();
        ctx.fillStyle = '#ffd54f';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(b.state.value), b.x + 40, cy - 2);
        ctx.fillStyle = '#90a4ae';
        ctx.font = '9px monospace';
        ctx.fillText(b.state.value.toString(2).padStart(4, '0'), b.x + 40, cy + 14);
      } else if (b.type === 'led') {
        ctx.save();
        if (b.state.on) {
          ctx.shadowColor = '#00e676';
          ctx.shadowBlur = 16;
          ctx.fillStyle = '#00e676';
        } else {
          ctx.fillStyle = '#263238';
        }
        ctx.beginPath();
        ctx.arc(cx + 4, cy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#546e7a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      } else if (b.type === 'rgb_led') {
        const col = `rgb(${b.state.r ? 255 : 35}, ${b.state.g ? 255 : 35}, ${b.state.b ? 255 : 35})`;
        const anyOn = b.state.r || b.state.g || b.state.b;
        ctx.save();
        if (anyOn) {
          ctx.shadowColor = col;
          ctx.shadowBlur = 18;
        }
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(cx + 8, cy, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#607d8b';
        ctx.stroke();
        ctx.restore();
      } else if (b.type === 'seg7') {
        this._drawSevenSegment(ctx, b.x + 56, cy - 28, 44, 56, b.state.value || 0);
      } else if (b.type === 'bin_to_char') {
        ctx.fillStyle = '#0d141d';
        this._roundRect(ctx, b.x + 54, b.y + 34, 72, 84, 6);
        ctx.fill();
        ctx.strokeStyle = '#2e7d32';
        ctx.stroke();
        ctx.fillStyle = '#69f0ae';
        ctx.font = 'bold 42px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.state.char || '·', b.x + 90, b.y + 74);
        ctx.fillStyle = '#90a4ae';
        ctx.font = '10px monospace';
        ctx.fillText(`DEC:${b.state.code || 0}`, b.x + 90, b.y + 106);
        ctx.fillText((b.state.code || 0).toString(2).padStart(7, '0'), b.x + 90, b.y + 136);
      } else if (b.type === 'text_screen') {
        const sx = b.x + 52;
        const sy = b.y + 30;
        const sw = 146;
        const sh = 194;
        ctx.save();
        ctx.fillStyle = '#08120c';
        this._roundRect(ctx, sx, sy, sw, sh, 6);
        ctx.fill();
        ctx.strokeStyle = b.state.cleared ? '#ef5350' : '#43a047';
        ctx.stroke();

        ctx.beginPath();
        ctx.rect(sx + 2, sy + 2, sw - 4, sh - 4);
        ctx.clip();

        ctx.fillStyle = '#69f0ae';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'left';
        const txt = (b.state.text || '').slice(0, 50);
        for (let idx = 0; idx < 5; idx++) {
          const line = txt.slice(idx * 10, (idx + 1) * 10);
          if (line) ctx.fillText(line, sx + 6, sy + 20 + idx * 19);
        }

        if (b.state.liveStatus !== null && b.state.liveStatus !== undefined) {
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 11px monospace';
          const stStr = String(b.state.liveStatus);
          ctx.fillText(stStr.slice(0, 13), sx + 6, sy + 132);
          if (stStr.length > 13) {
            ctx.fillText(stStr.slice(13, 26), sx + 6, sy + 148);
          }
        }

        if (b.state.hasBinInput) {
          ctx.fillStyle = '#7dd3fc';
          ctx.font = 'bold 10px monospace';
          const chDisp = b.state.binChar ? `'${b.state.binChar}'` : '(無効)';
          ctx.fillText(`BIN:${b.state.binCode} ${chDisp}`, sx + 6, sy + 167);
        }

        ctx.fillStyle = '#4caf50';
        ctx.font = '9px monospace';
        ctx.fillText(b.state.cleared ? '🧹 消去中 (0/50)' : `${txt.length}/50 chars`, sx + 6, sy + 183);
        ctx.restore();
      } else if (b.type === 'counter_dec') {
          ctx.fillStyle = '#0e141f';
          this._roundRect(ctx, cx - 18, cy - 16, 36, 32, 5);
          ctx.fill();
          ctx.fillStyle = '#4dd0e1';
          ctx.font = 'bold 17px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(String(b.state.count || 0).padStart(2, '0'), cx, cy + 1);
        } else if (b.type === 'counter_bin') {
          const val = b.state.count || 0;
          ctx.fillStyle = '#0e141f';
          this._roundRect(ctx, cx - 22, cy - 20, 44, 40, 5);
          ctx.fill();
          ctx.fillStyle = '#64ffda';
          ctx.font = 'bold 15px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(String(val), cx, cy - 4);
          ctx.fillStyle = '#90a4ae';
          ctx.font = '10px monospace';
          ctx.fillText(val.toString(2).padStart(4, '0'), cx, cy + 11);
        } else if (b.type === 'reg4') {
          const val = b.state.val || 0;
          ctx.fillStyle = '#80cbc4';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(val.toString(2).padStart(4, '0'), cx, cy);
        } else if (b.type === 'ram4') {
          const addr = b.state.addr || 0;
          const v = (b.state.mem && b.state.mem[addr]) || 0;
          ctx.fillStyle = '#80deea';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`@${addr}: ${v.toString(16).toUpperCase()}`, cx + 4, cy);
        } else if (b.type === 'buzzer') {
          ctx.fillStyle = b.state.on ? '#ffee58' : '#78909c';
          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(b.state.on ? '🔊' : '🔈', cx + 4, cy + 1);
        } else {
          // 汎用ショートラベル
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(def.short, cx, cy + 1);
        }
      }

    _getSliderTrack(b) {
      return { x: b.x + 42, y: b.y + 52, w: 112, h: 10 };
    }

    _getMirrorSliderTrack(mirrorBlk) {
      return { x: mirrorBlk.x + 54, y: mirrorBlk.y + 122, w: 128, h: 12 };
    }

    _drawSliderBar(ctx, b, track) {
      const ratio = Math.max(0, Math.min(1, Number(b.state.ratio) || 0));
      ctx.fillStyle = '#ffd54f';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${b.state.value ?? 0} (${b.state.min ?? 0}〜${b.state.max ?? 100})`, track.x + track.w / 2, track.y - 12);

      // トラック
      ctx.fillStyle = '#0f172a';
      this._roundRect(ctx, track.x, track.y, track.w, track.h, 5);
      ctx.fill();
      // 進捗バー
      ctx.fillStyle = '#f59e0b';
      this._roundRect(ctx, track.x, track.y, Math.max(8, track.w * ratio), track.h, 5);
      ctx.fill();
      // つまみ
      const kx = track.x + track.w * ratio;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(kx, track.y + track.h / 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    _getMirrorPadRects(mirrorBlk) {
      const bx = mirrorBlk.x + 73;
      const by = mirrorBlk.y + 66;
      const s = 30;
      return {
        up:    { x: bx + s,     y: by,          w: s, h: s, label: '▲' },
        left:  { x: bx,         y: by + s,      w: s, h: s, label: '◀' },
        right: { x: bx + s * 2, y: by + s,      w: s, h: s, label: '▶' },
        down:  { x: bx + s,     y: by + s * 2,  w: s, h: s, label: '▼' }
      };
    }

    _hitTestMirrorPadButton(mirrorBlk, wx, wy) {
      const rects = this._getMirrorPadRects(mirrorBlk);
      for (const dir of ['up', 'down', 'left', 'right']) {
        const r = rects[dir];
        if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
          return dir;
        }
      }
      return null;
    }

    /**
     * 任意のブロック（ローカルまたはオンライン受信スナップショット）を
     * 指定矩形 (mx, my, mw, mh) 内に本物そのままの見た目＆状態で高精度描画する共通レンダラー
     */
    _drawExactBlockPreview(ctx, target, mx, my, mw, mh, options) {
      const opts = options || {};
      const tDef = global.ComputerCreate.BLOCK_MAP[target.type];
      if (!tDef) return;

      // 上部対象名バー
      ctx.fillStyle = opts.accentColor || '#2dd4bf';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${opts.badgePrefix || '🔗 '}${tDef.name}`, mx + mw / 2, my + 11);

      const innerX = mx + 4;
      const innerY = my + 20;
      const innerW = mw - 8;
      const innerH = mh - (opts.footerHint ? 36 : 24);

      // 画面ブロックはモニター領域いっぱいに鮮明描画
      if (target.type === 'scr_display') {
        this._drawScreenMonitor(ctx, target, { x: innerX, y: innerY, w: innerW, h: innerH });
      } else if (target.type === 'image_val') {
        const fakeScreen = {
          state: {
            screenData: target.state && target.state.imageDataUrl
              ? { ready: true, bgColor: '#0b1220', res: null, layers: [{ kind: 'image', dataUrl: target.state.imageDataUrl }] }
              : null
          }
        };
        this._drawScreenMonitor(ctx, fakeScreen, { x: innerX, y: innerY, w: innerW, h: innerH });
      } else {
        // 無限再帰ガード（mirror→mirror / rx→rx）
        this._mirrorDepth = (this._mirrorDepth || 0) + 1;
        if (this._mirrorDepth <= 2) {
          const pad = 6;
          const scale = Math.min(
            (innerW - pad * 2) / Math.max(1, tDef.width),
            (innerH - pad * 2) / Math.max(1, tDef.height),
            1.45
          );
          const drawW = tDef.width * scale;
          const drawH = tDef.height * scale;
          const ox = innerX + (innerW - drawW) / 2;
          const oy = innerY + (innerH - drawH) / 2;

          const virtualBlk = {
            id: '__exact_preview__',
            type: target.type,
            x: 0,
            y: 0,
            state: target.state || {},
            inputValues: target.inputValues || {},
            outputValues: target.outputValues || {}
          };

          ctx.save();
          ctx.beginPath();
          ctx.rect(innerX, innerY, innerW, innerH);
          ctx.clip();
          ctx.translate(ox, oy);
          ctx.scale(scale, scale);
          this._drawBlock(ctx, virtualBlk);
          ctx.restore();
        }
        this._mirrorDepth -= 1;
      }

      if (opts.footerHint) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(opts.footerHint, mx + mw / 2, my + mh - 8);
      }
    }

    _drawBlockMirror(ctx, b) {
      const mx = b.x + 42;
      const my = b.y + 28;
      const mw = 152;
      const mh = 184;
      const target = b.state.targetBlockId ? this.sim.getBlock(b.state.targetBlockId) : null;

      if (!target) {
        ctx.fillStyle = '#09111b';
        this._roundRect(ctx, mx, my, mw, mh, 6);
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.stroke();
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('対象ブロック未接続', mx + mw / 2, my + mh / 2 - 8);
        ctx.font = '9px sans-serif';
        ctx.fillText('入力または出力ピンに接続', mx + mw / 2, my + mh / 2 + 10);
        return;
      }

      // 枠背景
      ctx.fillStyle = '#0d1522';
      this._roundRect(ctx, mx, my, mw, mh, 6);
      ctx.fill();
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const tDef = global.ComputerCreate.BLOCK_MAP[target.type];
      const cx = mx + mw / 2;

      // 操作パッドとバーは直接指で操作しやすい専用拡大UIを維持
      if (target.type === 'ctrl_pad') {
        ctx.fillStyle = '#2dd4bf';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🔗 ${tDef ? tDef.name : target.type}`, cx, my + 12);

        const rects = this._getMirrorPadRects(b);
        const wireStyle = this.getWireColorStyle();
        for (const dir of ['up', 'down', 'left', 'right']) {
          const r = rects[dir];
          const pressed = !!target.state[dir];
          ctx.fillStyle = pressed ? wireStyle.main : '#263248';
          this._roundRect(ctx, r.x, r.y, r.w, r.h, 5);
          ctx.fill();
          ctx.strokeStyle = pressed ? (wireStyle.outline || wireStyle.pulse) : '#475569';
          ctx.stroke();
          ctx.fillStyle = pressed ? '#0b1220' : '#f8fafc';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2 + 1);
        }
        ctx.fillStyle = '#ffd54f';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`VAL: ${target.state.value ?? 0}`, cx, my + mh - 14);
        return;
      }

      if (target.type === 'slider_bar') {
        ctx.fillStyle = '#2dd4bf';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🔗 ${tDef ? tDef.name : target.type}`, cx, my + 12);
        this._drawSliderBar(ctx, target, this._getMirrorSliderTrack(b));
        ctx.fillStyle = '#94a3b8';
        ctx.font = '9px sans-serif';
        ctx.fillText('👆 ドラッグで遠隔操作', cx, my + mh - 12);
        return;
      }

      // その他すべてのブロック（画面・画像・LED・スイッチ・7セグ・テキスト画面・演算・変数など全種）を実体そのまま高精度描画
      const isInteractive = !!(tDef && (tDef.onClick || tDef.momentary));
      this._drawExactBlockPreview(ctx, target, mx, my, mw, mh, {
        badgePrefix: '🔗 ',
        accentColor: '#2dd4bf',
        footerHint: isInteractive ? '👆 タップで遠隔操作' : ''
      });
    }

    _getCtrlPadRects(b) {
      const bx = b.x + 12;
      const by = b.y + 30;
      const s = 26;
      return {
        up:    { x: bx + s,     y: by,          w: s, h: s, label: '▲' },
        left:  { x: bx,         y: by + s,      w: s, h: s, label: '◀' },
        right: { x: bx + s * 2, y: by + s,      w: s, h: s, label: '▶' },
        down:  { x: bx + s,     y: by + s * 2,  w: s, h: s, label: '▼' }
      };
    }

    _hitTestCtrlPadButton(b, wx, wy) {
      const rects = this._getCtrlPadRects(b);
      for (const dir of ['up', 'down', 'left', 'right']) {
        const r = rects[dir];
        if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
          return dir;
        }
      }
      return null;
    }

    _drawCtrlPad(ctx, b) {
      const rects = this._getCtrlPadRects(b);
      for (const dir of ['up', 'down', 'left', 'right']) {
        const r = rects[dir];
        const pressed = !!b.state[dir];
        ctx.fillStyle = pressed ? '#00e676' : '#263248';
        this._roundRect(ctx, r.x, r.y, r.w, r.h, 5);
        ctx.fill();
        ctx.strokeStyle = pressed ? '#b9f6ca' : '#475569';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = pressed ? '#0b1220' : '#f8fafc';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2 + 0.5);
      }

      // 中央に現在数値を小さく表示
      const cx = b.x + 12 + 39;
      const cy = b.y + 30 + 39;
      ctx.fillStyle = '#ffd54f';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(b.state.value ?? 0), cx, cy + 0.5);
    }

    _drawLockZone(ctx, z) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(z.x, z.y, z.w, z.h);
      ctx.clip();

      ctx.fillStyle = this.lockTransparent ? 'rgba(220, 38, 38, 0.24)' : 'rgba(69, 10, 10, 0.96)';
      ctx.fillRect(z.x, z.y, z.w, z.h);

      const stripeGap = 24;
      const shift = (this.animPhase * 1.5) % stripeGap;
      ctx.strokeStyle = this.lockTransparent ? 'rgba(248, 113, 113, 0.35)' : 'rgba(239, 68, 68, 0.45)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      for (let d = -z.h - stripeGap; d < z.w + z.h + stripeGap; d += stripeGap) {
        ctx.moveTo(z.x + d + shift, z.y);
        ctx.lineTo(z.x + d + shift - z.h, z.y + z.h);
      }
      ctx.stroke();

      const cx = z.x + z.w / 2;
      const cy = z.y + z.h / 2;
      ctx.fillStyle = this.lockTransparent ? 'rgba(127, 29, 29, 0.72)' : 'rgba(153, 27, 27, 0.92)';
      this._roundRect(ctx, cx - 46, cy - 15, 92, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#fecaca';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔒 LOCKED', cx, cy + 0.5);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(z.x, z.y, z.w, z.h);
      ctx.restore();
    }

    _drawScreenMonitor(ctx, b, customRect) {
        const mx = customRect ? customRect.x : (b.x + 40);
        const my = customRect ? customRect.y : (b.y + 30);
        const mw = customRect ? customRect.w : 160;
        const mh = customRect ? customRect.h : 180;
        const sd = b.state && b.state.screenData;

        ctx.save();
        ctx.beginPath();
        ctx.rect(mx, my, mw, mh);
        ctx.clip();

        if (!sd || !sd.ready) {
          ctx.fillStyle = '#070a0f';
          ctx.fillRect(mx, my, mw, mh);
          ctx.fillStyle = '#475569';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('NO SIGNAL', mx + mw / 2, my + mh / 2);
          ctx.restore();
          ctx.strokeStyle = '#334155';
          ctx.strokeRect(mx, my, mw, mh);
          return;
        }

        // 背景色
        ctx.fillStyle = sd.bgColor || '#111827';
        ctx.fillRect(mx, my, mw, mh);

        // 画像レイヤー
        const layers = sd.layers || [];
        layers.forEach((l) => {
          if (l.kind === 'image' && l.dataUrl) {
            let img = this.imageCache.get(l.dataUrl);
            if (!img) {
              img = new Image();
              img.src = l.dataUrl;
              this.imageCache.set(l.dataUrl, img);
            }
            if (img.complete && img.naturalWidth > 0) {
              ctx.drawImage(img, mx, my, mw, mh);
            }
          }
        });

        // 画素数グリッド（3x3〜25x25）
        if (sd.res) {
          const res = sd.res;
          const cellW = mw / res;
          const cellH = mh / res;

          ctx.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          for (let i = 1; i < res; i++) {
            ctx.moveTo(mx + i * cellW, my);
            ctx.lineTo(mx + i * cellW, my + mh);
            ctx.moveTo(mx, my + i * cellH);
            ctx.lineTo(mx + mw, my + i * cellH);
          }
          ctx.stroke();

          // ピクセル（操作・移動）レイヤー
          layers.forEach((l) => {
            if (l.kind === 'pixel') {
              ctx.fillStyle = l.color || '#38bdf8';
              ctx.fillRect(
                mx + l.x * cellW + 1,
                my + l.y * cellH + 1,
                l.size * cellW - 2,
                l.size * cellH - 2
              );
            }
          });
        }

        // 文字レイヤー
        layers.forEach((l) => {
          if (l.kind === 'text') {
            const pxSize = 8 + (l.size || 5) * 4;
            ctx.fillStyle = l.color || '#ffffff';
            ctx.font = `bold ${pxSize}px "Segoe UI", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(l.text || '', mx + mw / 2, my + mh / 2);
          }
        });

        ctx.restore();
        ctx.strokeStyle = '#ff8a65';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mx, my, mw, mh);
      }

      _drawSevenSegment(ctx, x, y, w, h, value) {
        ctx.fillStyle = '#0a0e14';
        this._roundRect(ctx, x, y, w, h, 5);
        ctx.fill();
        const pat = SEG7_PATTERNS[value & 15] || SEG7_PATTERNS[0];
        const pad = 7;
        const segW = w - pad * 2;
        const segH = (h - pad * 2) / 2;
        const segs = [
          [x + pad, y + pad, x + pad + segW, y + pad],                             // a
          [x + pad + segW, y + pad, x + pad + segW, y + pad + segH],               // b
          [x + pad + segW, y + pad + segH, x + pad + segW, y + pad + segH * 2],    // c
          [x + pad, y + pad + segH * 2, x + pad + segW, y + pad + segH * 2],       // d
          [x + pad, y + pad + segH, x + pad, y + pad + segH * 2],                  // e
          [x + pad, y + pad, x + pad, y + pad + segH],                             // f
          [x + pad, y + pad + segH, x + pad + segW, y + pad + segH]                // g
        ];
        ctx.lineCap = 'round';
        ctx.lineWidth = 4;
        for (let i = 0; i < 7; i++) {
          ctx.strokeStyle = pat[i] ? '#ff5252' : '#26181c';
          ctx.beginPath();
          ctx.moveTo(segs[i][0], segs[i][1]);
          ctx.lineTo(segs[i][2], segs[i][3]);
          ctx.stroke();
        }
      }

      _roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      }

      _roundRectTop(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x, y + h);
        ctx.lineTo(x, y + r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      }
    }

  global.ComputerCreate.CircuitCanvasEditor = CircuitCanvasEditor;
})(window);
