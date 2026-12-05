/**
 * コンピュータークリエイト - 全36種類ブロック定義マスター
 * カテゴリ別に論理ゲート・演算器・カウンタ・メモリ・変換器・入出力を定義
 */
(function (global) {
  'use strict';

  global.ComputerCreate = global.ComputerCreate || {};

  const CATEGORIES = [
    { id: 'input',   name: '⚡ 入力・電源',         color: '#ffb74d' },
    { id: 'logic',   name: '⚙️ 基本論理ゲート',     color: '#4fc3f7' },
    { id: 'math',    name: '🧮 演算・算術',         color: '#ba68c8' },
    { id: 'memory',  name: '⏱️ カウンタ・メモリ',   color: '#4db6ac' },
    { id: 'routing', name: '🔀 配線・タイミング',   color: '#90a4ae' },
    { id: 'output',   name: '📺 出力・表示・変換',   color: '#81c784' },
    { id: 'screen',   name: '🖥️ 画面',               color: '#ff8a65' },
    { id: 'variable', name: '📦 変数',               color: '#f472b6' },
    { id: 'online',   name: '🌐 オンライン',         color: '#38bdf8' }
  ];

  // 安全な1行Pythonインタープリタ（eval不使用・トークナイザー＋再帰下降パーサー）
  function pyFormatValue(val) {
    if (val === null || val === undefined) return 'None';
    if (val === true) return 'True';
    if (val === false) return 'False';
    if (Array.isArray(val)) {
      return '[' + val.map((v) => (typeof v === 'string' ? `'${v}'` : pyFormatValue(v))).join(', ') + ']';
    }
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) return String(val);
      return String(Math.round(val * 1e10) / 1e10);
    }
    return String(val);
  }

  function runSafePythonLine(rawCode) {
    const line = String(rawCode || '').split(/\r?\n/)[0].trim();
    if (!line || line.startsWith('#')) return { ok: true, output: '' };

    // 1. トークナイズ
    const tokens = [];
    let i = 0;
    const len = line.length;
    while (i < len) {
      const ch = line[i];
      if (ch === ' ' || ch === '\t') { i++; continue; }
      if (ch === '#') break; // 行末コメント
      if (ch === '"' || ch === "'") {
        const quote = ch;
        i++;
        let str = '';
        let closed = false;
        while (i < len) {
          if (line[i] === '\\' && i + 1 < len) {
            const nxt = line[i + 1];
            str += nxt === 'n' ? '\n' : nxt === 't' ? '\t' : nxt;
            i += 2;
          } else if (line[i] === quote) {
            closed = true;
            i++;
            break;
          } else {
            str += line[i++];
          }
        }
        if (!closed) return { ok: false, output: 'SyntaxError: 文字列未閉じ' };
        tokens.push({ t: 'str', v: str });
        continue;
      }
      if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < len && line[i + 1] >= '0' && line[i + 1] <= '9')) {
        let start = i;
        let dot = false;
        while (i < len && ((line[i] >= '0' && line[i] <= '9') || (!dot && line[i] === '.'))) {
          if (line[i] === '.') dot = true;
          i++;
        }
        tokens.push({ t: 'num', v: Number(line.slice(start, i)) });
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let start = i;
        while (i < len && /[A-Za-z0-9_]/.test(line[i])) i++;
        const word = line.slice(start, i);
        tokens.push({ t: 'id', v: word });
        continue;
      }
      const two = line.slice(i, i + 2);
      if (['**', '//', '==', '!=', '<=', '>='].includes(two)) {
        tokens.push({ t: 'op', v: two });
        i += 2;
        continue;
      }
      if ('+-*/%()[].,<>'.includes(ch)) {
        tokens.push({ t: 'op', v: ch });
        i++;
        continue;
      }
      return { ok: false, output: `SyntaxError: '${ch}'` };
    }

    if (tokens.length === 0) return { ok: true, output: '' };

    // 2. 再帰下降パーサー＆安全評価
    let pos = 0;
    let steps = 0;
    let printed = null;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];
    const guard = () => { if (++steps > 200) throw new Error('LimitError'); };

    const BUILTINS = {
      print: (args) => {
        printed = args.map((a) => pyFormatValue(a)).join(' ');
        return null;
      },
      len: (args) => {
        if (args.length !== 1) throw new Error('TypeError');
        const a = args[0];
        if (typeof a === 'string' || Array.isArray(a)) return a.length;
        throw new Error('TypeError');
      },
      abs: (args) => Math.abs(Number(args[0]) || 0),
      int: (args) => {
        const n = parseInt(args[0], 10);
        if (Number.isNaN(n)) throw new Error('ValueError');
        return n;
      },
      float: (args) => {
        const n = parseFloat(args[0]);
        if (Number.isNaN(n)) throw new Error('ValueError');
        return n;
      },
      str: (args) => (args.length === 0 ? '' : pyFormatValue(args[0])),
      bool: (args) => Boolean(args[0]),
      round: (args) => {
        const n = Number(args[0]) || 0;
        const d = args.length > 1 ? Math.max(0, Math.min(8, Number(args[1]) || 0)) : 0;
        const f = Math.pow(10, d);
        return Math.round(n * f) / f;
      },
      pow: (args) => Math.pow(Number(args[0]) || 0, Number(args[1]) || 0),
      max: (args) => {
        const flat = (args.length === 1 && Array.isArray(args[0])) ? args[0] : args;
        return Math.max.apply(null, flat.map(Number));
      },
      min: (args) => {
        const flat = (args.length === 1 && Array.isArray(args[0])) ? args[0] : args;
        return Math.min.apply(null, flat.map(Number));
      },
      sum: (args) => {
        const arr = Array.isArray(args[0]) ? args[0] : args;
        return arr.reduce((acc, x) => acc + (Number(x) || 0), 0);
      },
      range: (args) => {
        let start = 0, stop = 0, step = 1;
        if (args.length === 1) stop = Number(args[0]) || 0;
        else if (args.length >= 2) { start = Number(args[0]) || 0; stop = Number(args[1]) || 0; }
        if (args.length >= 3) step = Number(args[2]) || 1;
        if (step === 0) throw new Error('ValueError');
        const out = [];
        for (let k = start; (step > 0 ? k < stop : k > stop) && out.length < 30; k += step) out.push(k);
        return out;
      }
    };

    function parseOr() {
      guard();
      let left = parseAnd();
      while (peek() && peek().t === 'id' && peek().v === 'or') {
        consume();
        const right = parseAnd();
        left = left || right;
      }
      return left;
    }

    function parseAnd() {
      guard();
      let left = parseNot();
      while (peek() && peek().t === 'id' && peek().v === 'and') {
        consume();
        const right = parseNot();
        left = left && right;
      }
      return left;
    }

    function parseNot() {
      guard();
      if (peek() && peek().t === 'id' && peek().v === 'not') {
        consume();
        return !parseNot();
      }
      return parseCmp();
    }

    function parseCmp() {
      guard();
      let left = parseAdd();
      while (peek() && peek().t === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(peek().v)) {
        const op = consume().v;
        const right = parseAdd();
        if (op === '==') left = left === right;
        else if (op === '!=') left = left !== right;
        else if (op === '<') left = left < right;
        else if (op === '<=') left = left <= right;
        else if (op === '>') left = left > right;
        else if (op === '>=') left = left >= right;
      }
      return left;
    }

    function parseAdd() {
      guard();
      let left = parseMul();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = consume().v;
        const right = parseMul();
        if (op === '+') {
          if (typeof left === 'string' || typeof right === 'string') left = String(left) + String(right);
          else if (Array.isArray(left) && Array.isArray(right)) left = left.concat(right);
          else left = Number(left) + Number(right);
        } else {
          left = Number(left) - Number(right);
        }
      }
      return left;
    }

    function parseMul() {
      guard();
      let left = parseUnary();
      while (peek() && peek().t === 'op' && ['*', '/', '//', '%'].includes(peek().v)) {
        const op = consume().v;
        const right = parseUnary();
        if (op === '*') {
          if (typeof left === 'string' && typeof right === 'number') left = left.repeat(Math.max(0, Math.min(30, Math.floor(right))));
          else if (typeof right === 'string' && typeof left === 'number') left = right.repeat(Math.max(0, Math.min(30, Math.floor(left))));
          else left = Number(left) * Number(right);
        } else if (op === '/') {
          if (Number(right) === 0) throw new Error('ZeroDivisionError');
          left = Number(left) / Number(right);
        } else if (op === '//') {
          if (Number(right) === 0) throw new Error('ZeroDivisionError');
          left = Math.floor(Number(left) / Number(right));
        } else if (op === '%') {
          if (Number(right) === 0) throw new Error('ZeroDivisionError');
          left = Number(left) % Number(right);
        }
      }
      return left;
    }

    function parseUnary() {
      guard();
      if (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = consume().v;
        const val = parseUnary();
        return op === '-' ? -Number(val) : +Number(val);
      }
      return parsePow();
    }

    function parsePow() {
      guard();
      let base = parsePrimary();
      if (peek() && peek().t === 'op' && peek().v === '**') {
        consume();
        const exp = parseUnary();
        return Math.pow(Number(base), Number(exp));
      }
      return base;
    }

    function parsePrimary() {
      guard();
      const tok = peek();
      if (!tok) throw new Error('SyntaxError');
      if (tok.t === 'num' || tok.t === 'str') {
        consume();
        return tok.v;
      }
      if (tok.t === 'op' && tok.v === '(') {
        consume();
        const val = parseOr();
        if (!peek() || peek().v !== ')') throw new Error('SyntaxError: )不足');
        consume();
        return val;
      }
      if (tok.t === 'op' && tok.v === '[') {
        consume();
        const arr = [];
        if (peek() && peek().v !== ']') {
          arr.push(parseOr());
          while (peek() && peek().v === ',') {
            consume();
            if (peek() && peek().v === ']') break;
            arr.push(parseOr());
          }
        }
        if (!peek() || peek().v !== ']') throw new Error('SyntaxError: ]不足');
        consume();
        return arr;
      }
      if (tok.t === 'id') {
        consume();
        if (tok.v === 'True') return true;
        if (tok.v === 'False') return false;
        if (tok.v === 'None') return null;
        if (peek() && peek().t === 'op' && peek().v === '(') {
          consume();
          const args = [];
          if (peek() && peek().v !== ')') {
            args.push(parseOr());
            while (peek() && peek().v === ',') {
              consume();
              if (peek() && peek().v === ')') break;
              args.push(parseOr());
            }
          }
          if (!peek() || peek().v !== ')') throw new Error('SyntaxError: )不足');
          consume();
          const fn = BUILTINS[tok.v];
          if (!fn) throw new Error(`NameError: ${tok.v}`);
          return fn(args);
        }
        throw new Error(`NameError: ${tok.v}`);
      }
      throw new Error('SyntaxError');
    }

    try {
      const result = parseOr();
      if (pos < tokens.length) return { ok: false, output: 'SyntaxError' };
      const finalText = printed !== null ? printed : (result === null || result === undefined ? '' : pyFormatValue(result));
      return { ok: true, output: String(finalText).slice(0, 50) };
    } catch (err) {
      return { ok: false, output: String(err && err.message ? err.message : 'Error').slice(0, 50) };
    }
  }

  // ピン構造: { id, label }
  // 各ブロックの evaluate(inputs, state, ctx) は出力オブジェクト { [outPinId]: 0 | 1 } を返す
  const BLOCK_DEFS = [
    // =========================================================
    // 1. 入力・電源 (6種)
    // =========================================================
    {
      type: 'power',
      name: '電源',
      short: 'VCC',
      category: 'input',
      color: '#ef6c00',
      width: 96,
      height: 54,
      inputs: [],
      outputs: [{ id: 'out', label: '1' }],
      description: '常にON(1)の電力を供給する基本電源。',
      evaluate: () => ({ out: 1 })
    },
    {
      type: 'ground',
      name: 'GND (0)',
      short: 'GND',
      category: 'input',
      color: '#546e7a',
      width: 96,
      height: 54,
      inputs: [],
      outputs: [{ id: 'out', label: '0' }],
      description: '常にOFF(0)を出力する基準グラウンド。',
      evaluate: () => ({ out: 0 })
    },
    {
      type: 'switch',
      name: 'スイッチ',
      short: 'SW',
      category: 'input',
      color: '#f57c00',
      width: 104,
      height: 58,
      interactive: true,
      inputs: [],
      outputs: [{ id: 'out', label: 'OUT' }],
      description: 'クリックするたびにON(1)とOFF(0)を切り替える。',
      initState: () => ({ on: false }),
      onClick: (st) => { st.on = !st.on; },
      evaluate: (inp, st) => ({ out: st.on ? 1 : 0 })
    },
    {
      type: 'button',
      name: 'プッシュボタン',
      short: 'BTN',
      category: 'input',
      color: '#fb8c00',
      width: 110,
      height: 58,
      interactive: true,
      momentary: true,
      inputs: [],
      outputs: [{ id: 'out', label: 'OUT' }],
      description: '押している間だけON(1)を出力するボタン。',
      initState: () => ({ pressed: false }),
      evaluate: (inp, st) => ({ out: st.pressed ? 1 : 0 })
    },
    {
      type: 'keyboard_key',
      name: 'キーボード',
      short: 'KEY',
      category: 'input',
      color: '#ff6f00',
      width: 128,
      height: 70,
      inputs: [],
      outputs: [{ id: 'out', label: 'OUT' }],
      description: '入力ピンなし。右下設定で指定したキーボードのキーを押している間だけ電力(1)が発生する。',
      initState: () => ({ key: 'Space', pressed: false }),
      evaluate: (inp, st, ctx) => {
        const active = !!(ctx && ctx.sim && typeof ctx.sim.isKeyPressed === 'function' && ctx.sim.isKeyPressed(st.key || 'Space'));
        st.pressed = active;
        return { out: active ? 1 : 0 };
      }
    },
    {
      type: 'clock',
      name: 'クロック',
      short: 'CLK',
      category: 'input',
      color: '#ffa000',
      width: 122,
      height: 66,
      interactive: true,
      inputs: [{ id: 'spd', label: '数値' }],
      outputs: [{ id: 'out', label: 'CLK' }],
      description: '一定間隔で0と1を交互に出力。クリックで速度切替、または計算/数値ブロック接続で速度制御。',
      initState: () => ({ speed: 1, out: 0, effSpeed: 1 }),
      onClick: (st) => {
        st.speed = st.speed === 1 ? 2 : st.speed === 2 ? 4 : 1;
      },
      evaluate: (inp, st, ctx) => {
        const ext = (inp.spd && typeof inp.spd === 'object' && inp.spd.__kind === 'num')
          ? Math.max(1, Math.min(16, Math.abs(inp.spd.value) || 1))
          : null;
        const spd = ext !== null ? ext : st.speed;
        st.effSpeed = spd;
        const period = Math.max(2, Math.round(16 / spd));
        st.out = Math.floor(ctx.tick / period) % 2;
        return { out: st.out };
      }
    },
    {
      type: 'number_val',
      name: '数値',
      short: 'NUM',
      category: 'input',
      color: '#ff8f00',
      width: 118,
      height: 68,
      interactive: true,
      inputs: [{ id: 'ctrl', label: '操作' }],
      outputs: [{ id: 'val', label: '値' }],
      description: '計算ブロック(+,-,×,÷,%)やクロック・テキスト画面に使う数値を出力。操作ブロックを繋ぐと上=+1・下=-1で増減。',
      initState: () => ({ value: 5, prevDeltaTick: 0 }),
      onClick: (st) => { st.value = (Number(st.value) || 0) + 1; },
      evaluate: (inp, st) => {
        if (inp.ctrl && typeof inp.ctrl === 'object' && inp.ctrl.__kind === 'num_ctrl') {
          if (inp.ctrl.seq && inp.ctrl.seq !== st.prevDeltaTick) {
            st.prevDeltaTick = inp.ctrl.seq;
            st.value = (Number(st.value) || 0) + (inp.ctrl.delta || 0);
          }
        } else if (inp.ctrl && typeof inp.ctrl === 'object' && inp.ctrl.__kind === 'num') {
          st.value = inp.ctrl.value;
        }
        return { val: { __kind: 'num', value: Number(st.value) || 0 } };
      }
    },
    {
      type: 'slider_bar',
      name: 'バー',
      short: 'BAR',
      category: 'input',
      color: '#f57c00',
      width: 186,
      height: 86,
      inputs: [
        { id: 'minNum', label: '下限' },
        { id: 'maxNum', label: '上限' }
      ],
      outputs: [{ id: 'val', label: '値' }],
      description: '下限と上限を数値ブロックで設定し、ブロック上のバーをドラッグ/タッチで動かして数値を出力する。',
      initState: () => ({ min: 0, max: 100, ratio: 0.5, value: 50 }),
      evaluate: (inp, st) => {
        const mn = (inp.minNum && typeof inp.minNum === 'object' && inp.minNum.__kind === 'num') ? Number(inp.minNum.value) : 0;
        const mx = (inp.maxNum && typeof inp.maxNum === 'object' && inp.maxNum.__kind === 'num') ? Number(inp.maxNum.value) : 100;
        st.min = Math.min(mn, mx);
        st.max = Math.max(mn, mx);
        const r = Math.max(0, Math.min(1, Number(st.ratio) || 0));
        st.ratio = r;
        st.value = Math.round(st.min + (st.max - st.min) * r);
        return { val: { __kind: 'num', value: st.value } };
      }
    },
    {
      type: 'ctrl_pad',
      name: '操作',
      short: 'PAD',
      category: 'input',
      color: '#ef6c00',
      width: 158,
      height: 136,
      inputs: [],
      outputs: [
        { id: 'up', label: '上' },
        { id: 'down', label: '下' },
        { id: 'left', label: '左' },
        { id: 'right', label: '右' },
        { id: 'num', label: '数値' }
      ],
      description: '上下左右ボタン付きの操作ブロック。画面操作ブロックへ接続でき、数値系ブロックへ「数値」ピンを繋ぐと上=+1・下=-1になる。',
      initState: () => ({ up: false, down: false, left: false, right: false, value: 0, seq: 0, lastDelta: 0 }),
      evaluate: (inp, st) => ({
        up: st.up ? 1 : 0,
        down: st.down ? 1 : 0,
        left: st.left ? 1 : 0,
        right: st.right ? 1 : 0,
        num: { __kind: 'num', value: st.value, __delta: st.lastDelta, seq: st.seq }
      })
    },
    {
      type: 'text_val',
      name: '文字',
      short: 'STR',
      category: 'input',
      color: '#f57f17',
      width: 138,
      height: 74,
      inputs: [
        { id: 'inTxt', label: '変換入力' }
      ],
      outputs: [{ id: 'out', label: '文字' }],
      description: '数値ブロックの文章版。電気不要で文章(最大50文字)をそのまま出力。「数値→文字変換」を変換入力へ繋ぐと数値が文字へ移行される。',
      initState: () => ({ text: 'HELLO' }),
      evaluate: (inp, st) => {
        const hasExt = inp.inTxt && typeof inp.inTxt === 'object' && inp.inTxt.__kind === 'text';
        if (hasExt) {
          st.text = String(inp.inTxt.text || '').slice(0, 50);
        }
        return { out: { __kind: 'text', text: String(st.text || '').slice(0, 50) } };
      }
    },
    {
      type: 'image_val',
      name: '画像',
      short: 'PIC',
      category: 'input',
      color: '#d84315',
      width: 158,
      height: 82,
      inputs: [],
      outputs: [
        { id: 'img', label: '画像' },
        { id: 'mirrorOut', label: 'ブロック状態コピー' }
      ],
      description: '右下設定で画像を読み込み、画面画像・画面背景・ブロック状態コピー・オンラインブロック送信へ接続して使用する。',
      initState: () => ({ imageDataUrl: '', imageName: '未選択' }),
      evaluate: (inp, st) => {
        if (!st.imageDataUrl) return { img: 0, mirrorOut: 0 };
        const payload = { __kind: 'image', dataUrl: st.imageDataUrl, name: st.imageName || 'image' };
        return { img: payload, mirrorOut: payload };
      }
    },
    {
      type: 'color_val',
      name: '色ブロック',
      short: 'COL',
      category: 'input',
      color: '#ec407a',
      width: 116,
      height: 66,
      interactive: true,
      inputs: [],
      outputs: [{ id: 'col', label: '色' }],
      description: '左下の設定で色を指定し、画面背景・画面文字表示・画面操作・画面移動の色ピンへ接続して使う。',
      initState: () => ({ color: '#38bdf8' }),
      onClick: (st) => {
        const presets = ['#38bdf8', '#facc15', '#4ade80', '#f472b6', '#fb923c', '#a78bfa', '#ffffff', '#ef4444'];
        const idx = presets.indexOf(st.color);
        st.color = presets[(idx + 1) % presets.length];
      },
      evaluate: (inp, st) => ({ col: { __kind: 'color', color: st.color || '#38bdf8' } })
    },
    {
      type: 'random_gen',
      name: '乱数生成',
      short: 'RNG',
      category: 'input',
      color: '#ff6f00',
      width: 126,
      height: 118,
      interactive: true,
      inputs: [{ id: 'clk', label: 'CLK' }],
      outputs: [
        { id: 'val', label: '値' },
        { id: 'b0', label: 'B0' },
        { id: 'b1', label: 'B1' },
        { id: 'b2', label: 'B2' },
        { id: 'b3', label: 'B3' }
      ],
      description: '便利ブロック：CLK立ち上がりまたはクリックで0〜15のランダムな数値と4bit信号を出力。',
      initState: () => ({ value: 0, prevClk: 0 }),
      onClick: (st) => { st.value = Math.floor(Math.random() * 16); },
      evaluate: (inp, st) => {
        const clk = inp.clk ? 1 : 0;
        if (clk && !st.prevClk) {
          st.value = Math.floor(Math.random() * 16);
        }
        st.prevClk = clk;
        return {
          val: { __kind: 'num', value: st.value },
          b0: (st.value >> 0) & 1,
          b1: (st.value >> 1) & 1,
          b2: (st.value >> 2) & 1,
          b3: (st.value >> 3) & 1
        };
      }
    },
    {
      type: 'keypad4',
      name: '4bit数値入力',
      short: 'NUM4',
      category: 'input',
      color: '#e65100',
      width: 122,
      height: 112,
      interactive: true,
      inputs: [],
      outputs: [
        { id: 'b0', label: '1' },
        { id: 'b1', label: '2' },
        { id: 'b2', label: '4' },
        { id: 'b3', label: '8' }
      ],
      description: 'クリックで0〜15の数値を切り替え、4本の2進数ピンへ出力。',
      initState: () => ({ value: 0 }),
      onClick: (st) => { st.value = (st.value + 1) % 16; },
      evaluate: (inp, st) => ({
        b0: (st.value >> 0) & 1,
        b1: (st.value >> 1) & 1,
        b2: (st.value >> 2) & 1,
        b3: (st.value >> 3) & 1
      })
    },

    // =========================================================
    // 2. 基本論理ゲート (8種)
    // =========================================================
    {
      type: 'and',
      name: 'AND',
      short: 'AND',
      category: 'logic',
      color: '#0288d1',
      width: 102,
      height: 66,
      inputs: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
      outputs: [{ id: 'out', label: 'Y' }],
      description: '入力AとBが両方1のときだけ1を出力。',
      evaluate: (inp) => ({ out: (inp.a && inp.b) ? 1 : 0 })
    },
    {
      type: 'or',
      name: 'OR',
      short: 'OR',
      category: 'logic',
      color: '#0277bd',
      width: 102,
      height: 66,
      inputs: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
      outputs: [{ id: 'out', label: 'Y' }],
      description: '入力AとBのどちらかが1なら1を出力。',
      evaluate: (inp) => ({ out: (inp.a || inp.b) ? 1 : 0 })
    },
    {
      type: 'not',
      name: 'NOT',
      short: 'NOT',
      category: 'logic',
      color: '#039be5',
      width: 98,
      height: 56,
      inputs: [{ id: 'a', label: 'A' }],
      outputs: [{ id: 'out', label: '!A' }],
      description: '入力を反転する（0→1、1→0）。',
      evaluate: (inp) => ({ out: inp.a ? 0 : 1 })
    },
    {
      type: 'nand',
      name: 'NAND',
      short: 'NAND',
      category: 'logic',
      color: '#01579b',
      width: 106,
      height: 66,
      inputs: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
      outputs: [{ id: 'out', label: 'Y' }],
      description: 'ANDの否定。両方1のときだけ0を出力（万能ゲート）。',
      evaluate: (inp) => ({ out: (inp.a && inp.b) ? 0 : 1 })
    },
    {
      type: 'nor',
      name: 'NOR',
      short: 'NOR',
      category: 'logic',
      color: '#1565c0',
      width: 102,
      height: 66,
      inputs: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
      outputs: [{ id: 'out', label: 'Y' }],
      description: 'ORの否定。両方0のときだけ1を出力（万能ゲート）。',
      evaluate: (inp) => ({ out: (inp.a || inp.b) ? 0 : 1 })
    },
    {
      type: 'xor',
      name: 'XOR',
      short: 'XOR',
      category: 'logic',
      color: '#00838f',
      width: 102,
      height: 66,
      inputs: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
      outputs: [{ id: 'out', label: 'Y' }],
      description: '入力AとBが異なるときだけ1を出力（排他的論理和）。',
      evaluate: (inp) => ({ out: (inp.a ? 1 : 0) !== (inp.b ? 1 : 0) ? 1 : 0 })
    },
    {
      type: 'xnor',
      name: 'XNOR',
      short: 'XNOR',
      category: 'logic',
      color: '#00695c',
      width: 106,
      height: 66,
      inputs: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
      outputs: [{ id: 'out', label: 'Y' }],
      description: '入力AとBが同じ値のときだけ1を出力。',
      evaluate: (inp) => ({ out: (inp.a ? 1 : 0) === (inp.b ? 1 : 0) ? 1 : 0 })
    },
    {
      type: 'buffer',
      name: 'バッファ / 分岐',
      short: 'BUF',
      category: 'logic',
      color: '#00838f',
      width: 128,
      height: 114,
      interactive: true,
      inputs: [{ id: 'a', label: 'IN' }],
      outputs: [
        { id: 'out', label: '1' },
        { id: 'o2', label: '2' },
        { id: 'o3', label: '3' },
        { id: 'o4', label: '4' }
      ],
      description: '電気・数値・文字・画面などの入力状態を保存しながら4つに分岐出力する。本体クリックで保存をリセット。',
      initState: () => ({ savedVal: 0 }),
      onClick: (st) => { st.savedVal = 0; },
      evaluate: (inp, st) => {
        if (inp.a !== undefined && inp.a !== 0 && inp.a !== null) {
          st.savedVal = inp.a;
        }
        const v = st.savedVal || 0;
        return { out: v, o2: v, o3: v, o4: v };
      }
    },

    // =========================================================
    // 3. 演算・算術 (5種)
    // =========================================================
    {
      type: 'half_adder',
      name: '半加算器',
      short: 'HA',
      category: 'math',
      color: '#8e24aa',
      width: 118,
      height: 76,
      inputs: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
      outputs: [{ id: 'sum', label: 'S' }, { id: 'carry', label: 'C' }],
      description: '1bit同士の足し算。和(S)と繰り上がり(C)を出力。',
      evaluate: (inp) => {
        const s = (inp.a ? 1 : 0) + (inp.b ? 1 : 0);
        return { sum: s & 1, carry: (s >> 1) & 1 };
      }
    },
    {
      type: 'full_adder',
      name: '全加算器',
      short: 'FA',
      category: 'math',
      color: '#7b1fa2',
      width: 122,
      height: 94,
      inputs: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'cin', label: 'Cin' }
      ],
      outputs: [
        { id: 'sum', label: 'S' },
        { id: 'cout', label: 'Cout' }
      ],
      description: '繰り上がり入力(Cin)込みで1bit足し算を行う。',
      evaluate: (inp) => {
        const s = (inp.a ? 1 : 0) + (inp.b ? 1 : 0) + (inp.cin ? 1 : 0);
        return { sum: s & 1, cout: (s >> 1) & 1 };
      }
    },
    {
      type: 'adder4',
      name: '4bit加算器',
      short: 'ADD4',
      category: 'math',
      color: '#6a1b9a',
      width: 136,
      height: 186,
      inputs: [
        { id: 'a0', label: 'A0' }, { id: 'a1', label: 'A1' }, { id: 'a2', label: 'A2' }, { id: 'a3', label: 'A3' },
        { id: 'b0', label: 'B0' }, { id: 'b1', label: 'B1' }, { id: 'b2', label: 'B2' }, { id: 'b3', label: 'B3' }
      ],
      outputs: [
        { id: 's0', label: 'S0' }, { id: 's1', label: 'S1' }, { id: 's2', label: 'S2' }, { id: 's3', label: 'S3' },
        { id: 'cout', label: 'OVF' }
      ],
      description: '4bitの2進数AとBを加算し、結果S0〜S3と繰り上がりOVFを出力。',
      evaluate: (inp) => {
        const a = (inp.a0 ? 1 : 0) | ((inp.a1 ? 1 : 0) << 1) | ((inp.a2 ? 1 : 0) << 2) | ((inp.a3 ? 1 : 0) << 3);
        const b = (inp.b0 ? 1 : 0) | ((inp.b1 ? 1 : 0) << 1) | ((inp.b2 ? 1 : 0) << 2) | ((inp.b3 ? 1 : 0) << 3);
        const sum = a + b;
        return {
          s0: (sum >> 0) & 1,
          s1: (sum >> 1) & 1,
          s2: (sum >> 2) & 1,
          s3: (sum >> 3) & 1,
          cout: (sum >> 4) & 1
        };
      }
    },
    {
      type: 'comparator',
      name: '比較器 (CMP)',
      short: 'CMP',
      category: 'math',
      color: '#9c27b0',
      width: 122,
      height: 94,
      inputs: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
      outputs: [
        { id: 'gt', label: 'A>B' },
        { id: 'eq', label: 'A=B' },
        { id: 'lt', label: 'A<B' }
      ],
      description: '入力AとB(0/1)を比較し、大小・一致を出力。',
      evaluate: (inp) => {
        const a = inp.a ? 1 : 0;
        const b = inp.b ? 1 : 0;
        return { gt: a > b ? 1 : 0, eq: a === b ? 1 : 0, lt: a < b ? 1 : 0 };
      }
    },
    {
      type: 'num_compare',
      name: '数値比較',
      short: 'NCMP',
      category: 'math',
      color: '#8e24aa',
      width: 132,
      height: 102,
      inputs: [
        { id: 'numA', label: '数A' },
        { id: 'numB', label: '数B' }
      ],
      outputs: [
        { id: 'gt', label: 'A>B' },
        { id: 'eq', label: 'A=B' },
        { id: 'lt', label: 'A<B' }
      ],
      description: '便利ブロック：数値・計算結果・操作・変数の数値を直接比較し、A>B / A=B / A<B を1/0で出力。',
      initState: () => ({ a: 0, b: 0, symbol: '=' }),
      evaluate: (inp, st) => {
        const a = (inp.numA && typeof inp.numA === 'object' && inp.numA.__kind === 'num') ? inp.numA.value : (inp.numA ? 1 : 0);
        const b = (inp.numB && typeof inp.numB === 'object' && inp.numB.__kind === 'num') ? inp.numB.value : (inp.numB ? 1 : 0);
        st.a = a;
        st.b = b;
        st.symbol = a > b ? '>' : a < b ? '<' : '=';
        return { gt: a > b ? 1 : 0, eq: a === b ? 1 : 0, lt: a < b ? 1 : 0 };
      }
    },
    {
      type: 'alu1',
      name: '1bit ALU',
      short: 'ALU',
      category: 'math',
      color: '#ab47bc',
      width: 126,
      height: 112,
      inputs: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'op0', label: 'OP0' },
        { id: 'op1', label: 'OP1' }
      ],
      outputs: [{ id: 'out', label: 'OUT' }, { id: 'carry', label: 'CRY' }],
      description: 'OP(00:AND, 01:OR, 10:XOR, 11:加算)で演算を切り替える1bit ALU。',
      evaluate: (inp) => {
        const a = inp.a ? 1 : 0;
        const b = inp.b ? 1 : 0;
        const op = (inp.op0 ? 1 : 0) | ((inp.op1 ? 1 : 0) << 1);
        if (op === 0) return { out: a & b, carry: 0 };
        if (op === 1) return { out: a | b, carry: 0 };
        if (op === 2) return { out: a ^ b, carry: 0 };
        return { out: a ^ b, carry: a & b };
      }
    },
    {
      type: 'math_add',
      name: '足し算 (+)',
      short: '+',
      category: 'math',
      color: '#8e24aa',
      width: 144,
      height: 212,
      inputs: [
        { id: 'numA', label: '数A' }, { id: 'numB', label: '数B' },
        { id: 'a0', label: 'A0' }, { id: 'a1', label: 'A1' }, { id: 'a2', label: 'A2' }, { id: 'a3', label: 'A3' },
        { id: 'b0', label: 'B0' }, { id: 'b1', label: 'B1' }, { id: 'b2', label: 'B2' }, { id: 'b3', label: 'B3' }
      ],
      outputs: [
        { id: 'numOut', label: '結果' },
        { id: 'r0', label: 'R0' }, { id: 'r1', label: 'R1' }, { id: 'r2', label: 'R2' }, { id: 'r3', label: 'R3' },
        { id: 'ovf', label: 'OVF' }
      ],
      description: '数値A + B（または4bit A+B）を計算。結果はクロックやテキスト画面にも接続可能。',
      initState: () => ({ result: 0 }),
      evaluate: (inp, st) => {
        const hasNumA = inp.numA && typeof inp.numA === 'object' && inp.numA.__kind === 'num';
        const hasNumB = inp.numB && typeof inp.numB === 'object' && inp.numB.__kind === 'num';
        const a = hasNumA ? inp.numA.value : ((inp.a0 ? 1 : 0) | ((inp.a1 ? 1 : 0) << 1) | ((inp.a2 ? 1 : 0) << 2) | ((inp.a3 ? 1 : 0) << 3));
        const b = hasNumB ? inp.numB.value : ((inp.b0 ? 1 : 0) | ((inp.b1 ? 1 : 0) << 1) | ((inp.b2 ? 1 : 0) << 2) | ((inp.b3 ? 1 : 0) << 3));
        const res = a + b;
        st.result = res;
        const intRes = Math.floor(Math.abs(res));
        return {
          numOut: { __kind: 'num', value: res },
          r0: (intRes >> 0) & 1,
          r1: (intRes >> 1) & 1,
          r2: (intRes >> 2) & 1,
          r3: (intRes >> 3) & 1,
          ovf: res > 15 ? 1 : 0
        };
      }
    },
    {
      type: 'math_sub',
      name: '引き算 (-)',
      short: '-',
      category: 'math',
      color: '#7b1fa2',
      width: 144,
      height: 212,
      inputs: [
        { id: 'numA', label: '数A' }, { id: 'numB', label: '数B' },
        { id: 'a0', label: 'A0' }, { id: 'a1', label: 'A1' }, { id: 'a2', label: 'A2' }, { id: 'a3', label: 'A3' },
        { id: 'b0', label: 'B0' }, { id: 'b1', label: 'B1' }, { id: 'b2', label: 'B2' }, { id: 'b3', label: 'B3' }
      ],
      outputs: [
        { id: 'numOut', label: '結果' },
        { id: 'r0', label: 'R0' }, { id: 'r1', label: 'R1' }, { id: 'r2', label: 'R2' }, { id: 'r3', label: 'R3' },
        { id: 'neg', label: 'NEG' }
      ],
      description: '数値A - B（または4bit A-B）を計算。結果はクロックやテキスト画面にも接続可能。',
      initState: () => ({ result: 0 }),
      evaluate: (inp, st) => {
        const hasNumA = inp.numA && typeof inp.numA === 'object' && inp.numA.__kind === 'num';
        const hasNumB = inp.numB && typeof inp.numB === 'object' && inp.numB.__kind === 'num';
        const a = hasNumA ? inp.numA.value : ((inp.a0 ? 1 : 0) | ((inp.a1 ? 1 : 0) << 1) | ((inp.a2 ? 1 : 0) << 2) | ((inp.a3 ? 1 : 0) << 3));
        const b = hasNumB ? inp.numB.value : ((inp.b0 ? 1 : 0) | ((inp.b1 ? 1 : 0) << 1) | ((inp.b2 ? 1 : 0) << 2) | ((inp.b3 ? 1 : 0) << 3));
        const diff = a - b;
        st.result = diff;
        const absVal = Math.floor(Math.abs(diff));
        return {
          numOut: { __kind: 'num', value: diff },
          r0: (absVal >> 0) & 1,
          r1: (absVal >> 1) & 1,
          r2: (absVal >> 2) & 1,
          r3: (absVal >> 3) & 1,
          neg: diff < 0 ? 1 : 0
        };
      }
    },
    {
      type: 'math_mul',
      name: '掛け算 (×)',
      short: '×',
      category: 'math',
      color: '#6a1b9a',
      width: 144,
      height: 212,
      inputs: [
        { id: 'numA', label: '数A' }, { id: 'numB', label: '数B' },
        { id: 'a0', label: 'A0' }, { id: 'a1', label: 'A1' }, { id: 'a2', label: 'A2' }, { id: 'a3', label: 'A3' },
        { id: 'b0', label: 'B0' }, { id: 'b1', label: 'B1' }, { id: 'b2', label: 'B2' }, { id: 'b3', label: 'B3' }
      ],
      outputs: [
        { id: 'numOut', label: '結果' },
        { id: 'r0', label: 'R0' }, { id: 'r1', label: 'R1' }, { id: 'r2', label: 'R2' }, { id: 'r3', label: 'R3' },
        { id: 'ovf', label: 'OVF' }
      ],
      description: '数値A × B（または4bit A×B）を計算。結果はクロックやテキスト画面にも接続可能。',
      initState: () => ({ result: 0 }),
      evaluate: (inp, st) => {
        const hasNumA = inp.numA && typeof inp.numA === 'object' && inp.numA.__kind === 'num';
        const hasNumB = inp.numB && typeof inp.numB === 'object' && inp.numB.__kind === 'num';
        const a = hasNumA ? inp.numA.value : ((inp.a0 ? 1 : 0) | ((inp.a1 ? 1 : 0) << 1) | ((inp.a2 ? 1 : 0) << 2) | ((inp.a3 ? 1 : 0) << 3));
        const b = hasNumB ? inp.numB.value : ((inp.b0 ? 1 : 0) | ((inp.b1 ? 1 : 0) << 1) | ((inp.b2 ? 1 : 0) << 2) | ((inp.b3 ? 1 : 0) << 3));
        const res = a * b;
        st.result = res;
        const intRes = Math.floor(Math.abs(res));
        return {
          numOut: { __kind: 'num', value: res },
          r0: (intRes >> 0) & 1,
          r1: (intRes >> 1) & 1,
          r2: (intRes >> 2) & 1,
          r3: (intRes >> 3) & 1,
          ovf: res > 15 ? 1 : 0
        };
      }
    },
    {
      type: 'math_div',
      name: '割り算 (÷)',
      short: '÷',
      category: 'math',
      color: '#9c27b0',
      width: 144,
      height: 212,
      inputs: [
        { id: 'numA', label: '数A' }, { id: 'numB', label: '数B' },
        { id: 'a0', label: 'A0' }, { id: 'a1', label: 'A1' }, { id: 'a2', label: 'A2' }, { id: 'a3', label: 'A3' },
        { id: 'b0', label: 'B0' }, { id: 'b1', label: 'B1' }, { id: 'b2', label: 'B2' }, { id: 'b3', label: 'B3' }
      ],
      outputs: [
        { id: 'numOut', label: '結果' },
        { id: 'r0', label: 'R0' }, { id: 'r1', label: 'R1' }, { id: 'r2', label: 'R2' }, { id: 'r3', label: 'R3' },
        { id: 'err', label: 'ERR' }
      ],
      description: '数値A ÷ B（整数商）を計算。B=0でERR=1。結果はクロックやテキスト画面にも接続可能。',
      initState: () => ({ result: 0 }),
      evaluate: (inp, st) => {
        const hasNumA = inp.numA && typeof inp.numA === 'object' && inp.numA.__kind === 'num';
        const hasNumB = inp.numB && typeof inp.numB === 'object' && inp.numB.__kind === 'num';
        const a = hasNumA ? inp.numA.value : ((inp.a0 ? 1 : 0) | ((inp.a1 ? 1 : 0) << 1) | ((inp.a2 ? 1 : 0) << 2) | ((inp.a3 ? 1 : 0) << 3));
        const b = hasNumB ? inp.numB.value : ((inp.b0 ? 1 : 0) | ((inp.b1 ? 1 : 0) << 1) | ((inp.b2 ? 1 : 0) << 2) | ((inp.b3 ? 1 : 0) << 3));
        if (b === 0) {
          st.result = 0;
          return { numOut: { __kind: 'num', value: 0 }, r0: 0, r1: 0, r2: 0, r3: 0, err: 1 };
        }
        const q = Math.floor(a / b);
        st.result = q;
        const intRes = Math.floor(Math.abs(q));
        return {
          numOut: { __kind: 'num', value: q },
          r0: (intRes >> 0) & 1,
          r1: (intRes >> 1) & 1,
          r2: (intRes >> 2) & 1,
          r3: (intRes >> 3) & 1,
          err: 0
        };
      }
    },
    {
      type: 'math_mod',
      name: '余り (%)',
      short: '%',
      category: 'math',
      color: '#ad1457',
      width: 144,
      height: 212,
      inputs: [
        { id: 'numA', label: '数A' }, { id: 'numB', label: '数B' },
        { id: 'a0', label: 'A0' }, { id: 'a1', label: 'A1' }, { id: 'a2', label: 'A2' }, { id: 'a3', label: 'A3' },
        { id: 'b0', label: 'B0' }, { id: 'b1', label: 'B1' }, { id: 'b2', label: 'B2' }, { id: 'b3', label: 'B3' }
      ],
      outputs: [
        { id: 'numOut', label: '結果' },
        { id: 'r0', label: 'R0' }, { id: 'r1', label: 'R1' }, { id: 'r2', label: 'R2' }, { id: 'r3', label: 'R3' },
        { id: 'err', label: 'ERR' }
      ],
      description: '数値A % B（余り）を計算。B=0でERR=1。結果はクロックやテキスト画面にも接続可能。',
      initState: () => ({ result: 0 }),
      evaluate: (inp, st) => {
        const hasNumA = inp.numA && typeof inp.numA === 'object' && inp.numA.__kind === 'num';
        const hasNumB = inp.numB && typeof inp.numB === 'object' && inp.numB.__kind === 'num';
        const a = hasNumA ? inp.numA.value : ((inp.a0 ? 1 : 0) | ((inp.a1 ? 1 : 0) << 1) | ((inp.a2 ? 1 : 0) << 2) | ((inp.a3 ? 1 : 0) << 3));
        const b = hasNumB ? inp.numB.value : ((inp.b0 ? 1 : 0) | ((inp.b1 ? 1 : 0) << 1) | ((inp.b2 ? 1 : 0) << 2) | ((inp.b3 ? 1 : 0) << 3));
        if (b === 0) {
          st.result = 0;
          return { numOut: { __kind: 'num', value: 0 }, r0: 0, r1: 0, r2: 0, r3: 0, err: 1 };
        }
        const m = a % b;
        st.result = m;
        const intRes = Math.floor(Math.abs(m));
        return {
          numOut: { __kind: 'num', value: m },
          r0: (intRes >> 0) & 1,
          r1: (intRes >> 1) & 1,
          r2: (intRes >> 2) & 1,
          r3: (intRes >> 3) & 1,
          err: 0
        };
      }
    },

    // =========================================================
    // 4. カウンタ・メモリ・フリップフロップ (7種)
    // =========================================================
    {
      type: 'counter_dec',
      name: 'カウント',
      short: 'CNT',
      category: 'memory',
      color: '#00897b',
      width: 126,
      height: 82,
      inputs: [
        { id: 'clk', label: 'CLK' },
        { id: 'rst', label: 'RST' }
      ],
      outputs: [
        { id: 'carry', label: '10進C' },
        { id: 'nz', label: '>0' }
      ],
      description: 'CLKがONになるたびに数字をカウント(0〜99)。10ごとにキャリー出力。RSTで0に戻す。',
      initState: () => ({ count: 0, prevClk: 0, carry: 0 }),
      evaluate: (inp, st) => {
        const clk = inp.clk ? 1 : 0;
        const rst = inp.rst ? 1 : 0;
        st.carry = 0;
        if (rst) {
          st.count = 0;
        } else if (clk && !st.prevClk) {
          st.count = (st.count + 1) % 100;
          if (st.count % 10 === 0) st.carry = 1;
        }
        st.prevClk = clk;
        return { carry: st.carry, nz: st.count > 0 ? 1 : 0 };
      }
    },
    {
      type: 'counter_bin',
      name: '2進数カウント',
      short: 'BIN4',
      category: 'memory',
      color: '#00796b',
      width: 136,
      height: 114,
      inputs: [
        { id: 'clk', label: 'CLK' },
        { id: 'rst', label: 'RST' }
      ],
      outputs: [
        { id: 'b0', label: 'B0(1)' },
        { id: 'b1', label: 'B1(2)' },
        { id: 'b2', label: 'B2(4)' },
        { id: 'b3', label: 'B3(8)' }
      ],
      description: 'CLKのたびに0000〜1111(0〜15)を2進数でカウントし4本のピンに出力。',
      initState: () => ({ count: 0, prevClk: 0 }),
      evaluate: (inp, st) => {
        const clk = inp.clk ? 1 : 0;
        const rst = inp.rst ? 1 : 0;
        if (rst) {
          st.count = 0;
        } else if (clk && !st.prevClk) {
          st.count = (st.count + 1) & 15;
        }
        st.prevClk = clk;
        return {
          b0: (st.count >> 0) & 1,
          b1: (st.count >> 1) & 1,
          b2: (st.count >> 2) & 1,
          b3: (st.count >> 3) & 1
        };
      }
    },
    {
      type: 'sr_latch',
      name: 'SRラッチ',
      short: 'SR',
      category: 'memory',
      color: '#009688',
      width: 112,
      height: 74,
      inputs: [{ id: 's', label: 'S' }, { id: 'r', label: 'R' }],
      outputs: [{ id: 'q', label: 'Q' }, { id: 'nq', label: '!Q' }],
      description: 'Sで1を記憶、Rで0にリセットする1bit基本メモリ。',
      initState: () => ({ q: 0 }),
      evaluate: (inp, st) => {
        if (inp.r) st.q = 0;
        else if (inp.s) st.q = 1;
        return { q: st.q, nq: st.q ? 0 : 1 };
      }
    },
    {
      type: 'd_ff',
      name: 'Dフリップフロップ',
      short: 'D-FF',
      category: 'memory',
      color: '#00695c',
      width: 120,
      height: 78,
      inputs: [{ id: 'd', label: 'D' }, { id: 'clk', label: 'CLK' }],
      outputs: [{ id: 'q', label: 'Q' }, { id: 'nq', label: '!Q' }],
      description: 'CLK立ち上がりの瞬間にDの値を記憶する。',
      initState: () => ({ q: 0, prevClk: 0 }),
      evaluate: (inp, st) => {
        const clk = inp.clk ? 1 : 0;
        if (clk && !st.prevClk) st.q = inp.d ? 1 : 0;
        st.prevClk = clk;
        return { q: st.q, nq: st.q ? 0 : 1 };
      }
    },
    {
      type: 't_ff',
      name: 'Tフリップフロップ',
      short: 'T-FF',
      category: 'memory',
      color: '#004d40',
      width: 120,
      height: 78,
      inputs: [{ id: 't', label: 'T' }, { id: 'clk', label: 'CLK' }],
      outputs: [{ id: 'q', label: 'Q' }, { id: 'nq', label: '!Q' }],
      description: 'T=1のときCLK立ち上がりごとに出力を反転（2分周）。',
      initState: () => ({ q: 0, prevClk: 0 }),
      evaluate: (inp, st) => {
        const clk = inp.clk ? 1 : 0;
        if (clk && !st.prevClk && inp.t) st.q = st.q ? 0 : 1;
        st.prevClk = clk;
        return { q: st.q, nq: st.q ? 0 : 1 };
      }
    },
    {
      type: 'reg4',
      name: '4bitレジスタ',
      short: 'REG4',
      category: 'memory',
      color: '#26a69a',
      width: 136,
      height: 148,
      inputs: [
        { id: 'd0', label: 'D0' }, { id: 'd1', label: 'D1' },
        { id: 'd2', label: 'D2' }, { id: 'd3', label: 'D3' },
        { id: 'clk', label: 'CLK' }, { id: 'rst', label: 'RST' }
      ],
      outputs: [
        { id: 'q0', label: 'Q0' }, { id: 'q1', label: 'Q1' },
        { id: 'q2', label: 'Q2' }, { id: 'q3', label: 'Q3' }
      ],
      description: 'CLK立ち上がりで4bitデータ(D0〜D3)を一括記憶するCPU用レジスタ。',
      initState: () => ({ val: 0, prevClk: 0 }),
      evaluate: (inp, st) => {
        const clk = inp.clk ? 1 : 0;
        if (inp.rst) {
          st.val = 0;
        } else if (clk && !st.prevClk) {
          st.val = (inp.d0 ? 1 : 0) | ((inp.d1 ? 1 : 0) << 1) | ((inp.d2 ? 1 : 0) << 2) | ((inp.d3 ? 1 : 0) << 3);
        }
        st.prevClk = clk;
        return {
          q0: (st.val >> 0) & 1,
          q1: (st.val >> 1) & 1,
          q2: (st.val >> 2) & 1,
          q3: (st.val >> 3) & 1
        };
      }
    },
    {
      type: 'ram4',
      name: 'ミニRAM (4×4bit)',
      short: 'RAM',
      category: 'memory',
      color: '#00838f',
      width: 146,
      height: 170,
      inputs: [
        { id: 'a0', label: 'A0' }, { id: 'a1', label: 'A1' },
        { id: 'd0', label: 'D0' }, { id: 'd1', label: 'D1' },
        { id: 'd2', label: 'D2' }, { id: 'd3', label: 'D3' },
        { id: 'we', label: 'WE' }
      ],
      outputs: [
        { id: 'q0', label: 'Q0' }, { id: 'q1', label: 'Q1' },
        { id: 'q2', label: 'Q2' }, { id: 'q3', label: 'Q3' }
      ],
      description: 'アドレス(A0,A1)で0〜3番地を選択。WE=1でD0〜D3を書き込み、常時読み出し。',
      initState: () => ({ mem: [0, 0, 0, 0], addr: 0 }),
      evaluate: (inp, st) => {
        const addr = (inp.a0 ? 1 : 0) | ((inp.a1 ? 1 : 0) << 1);
        st.addr = addr;
        if (inp.we) {
          st.mem[addr] = (inp.d0 ? 1 : 0) | ((inp.d1 ? 1 : 0) << 1) | ((inp.d2 ? 1 : 0) << 2) | ((inp.d3 ? 1 : 0) << 3);
        }
        const v = st.mem[addr] || 0;
        return {
          q0: (v >> 0) & 1,
          q1: (v >> 1) & 1,
          q2: (v >> 2) & 1,
          q3: (v >> 3) & 1
        };
      }
    },

    // =========================================================
    // 5. 配線・制御・タイミング (4種)
    // =========================================================
    {
      type: 'mux2',
      name: 'マルチプレクサ (2:1)',
      short: 'MUX',
      category: 'routing',
      color: '#546e7a',
      width: 120,
      height: 92,
      inputs: [
        { id: 'a', label: 'A(0)' },
        { id: 'b', label: 'B(1)' },
        { id: 'sel', label: 'SEL' }
      ],
      outputs: [{ id: 'out', label: 'Y' }],
      description: 'SELが0ならA、1ならBの電気信号(0/1)を出力する切替スイッチ。',
      evaluate: (inp) => ({ out: inp.sel ? (inp.b ? 1 : 0) : (inp.a ? 1 : 0) })
    },
    {
      type: 'selector_val',
      name: '値切替',
      short: 'SEL',
      category: 'routing',
      color: '#0097a7',
      width: 126,
      height: 96,
      inputs: [
        { id: 'a', label: 'A(0)' },
        { id: 'b', label: 'B(1)' },
        { id: 'sel', label: '切替' }
      ],
      outputs: [{ id: 'out', label: '出力' }],
      description: '便利ブロック：切替が0ならA、1ならBをそのまま出力。文字・数値・色・画面データ・電気すべてに対応。',
      initState: () => ({ selected: 'A' }),
      evaluate: (inp, st) => {
        const useB = !!inp.sel;
        st.selected = useB ? 'B' : 'A';
        return { out: useB ? (inp.b || 0) : (inp.a || 0) };
      }
    },
    {
      type: 'demux2',
      name: 'デマルチプレクサ',
      short: 'DMUX',
      category: 'routing',
      color: '#455a64',
      width: 122,
      height: 78,
      inputs: [{ id: 'in', label: 'IN' }, { id: 'sel', label: 'SEL' }],
      outputs: [{ id: 'y0', label: 'Y0' }, { id: 'y1', label: 'Y1' }],
      description: 'SELが0ならY0、1ならY1へ入力信号を振り分ける。',
      evaluate: (inp) => {
        const v = inp.in ? 1 : 0;
        return inp.sel ? { y0: 0, y1: v } : { y0: v, y1: 0 };
      }
    },
    {
      type: 'delay',
      name: '遅延 (ディレイ)',
      short: 'DLY',
      category: 'routing',
      color: '#607d8b',
      width: 112,
      height: 58,
      inputs: [{ id: 'in', label: 'IN' }],
      outputs: [{ id: 'out', label: 'OUT' }],
      description: '入力信号を数ティック遅らせて出力する。',
      initState: () => ({ queue: [0, 0, 0, 0, 0, 0] }),
      evaluate: (inp, st) => {
        st.queue.push(inp.in ? 1 : 0);
        const out = st.queue.shift() || 0;
        return { out: out };
      }
    },
    {
      type: 'edge_det',
      name: '立ち上がり検出',
      short: 'EDGE',
      category: 'routing',
      color: '#37474f',
      width: 118,
      height: 58,
      inputs: [{ id: 'in', label: 'IN' }],
      outputs: [{ id: 'out', label: 'PLS' }],
      description: '入力が0から1に変わった瞬間だけ短い1パルスを出力。',
      initState: () => ({ prev: 0 }),
      evaluate: (inp, st) => {
        const cur = inp.in ? 1 : 0;
        const pulse = (cur === 1 && st.prev === 0) ? 1 : 0;
        st.prev = cur;
        return { out: pulse };
      }
    },
    {
      type: 'blocker',
      name: '遮断',
      short: 'CUT',
      category: 'routing',
      color: '#c62828',
      width: 126,
      height: 76,
      inputs: [
        { id: 'in', label: 'IN' },
        { id: 'pwr', label: '電力' }
      ],
      outputs: [{ id: 'out', label: 'OUT' }],
      description: '「電力」ピンに電力が供給されている場合だけINの信号を遮断する。電力がないときはそのまま通電する。',
      initState: () => ({ activeCut: false }),
      evaluate: (inp, st) => {
        const isCut = !!inp.pwr;
        st.activeCut = isCut;
        return { out: isCut ? 0 : (inp.in || 0) };
      }
    },
    {
      type: 'loop_block',
      name: 'ループ',
      short: 'LOOP',
      category: 'routing',
      color: '#00695c',
      width: 138,
      height: 76,
      inputs: [
        { id: 'pwr', label: '電源' }
      ],
      outputs: [
        { id: 'start', label: 'スタート' }
      ],
      description: '電源につながれている限り、スタートピンへ繰り返しパルスを送り続けるループブロック。',
      initState: () => ({ running: false, phase: 'idle', waitTicks: 0, loops: 0 }),
      evaluate: (inp, st) => {
        if (!inp.pwr) {
          st.running = false;
          st.phase = 'idle';
          st.waitTicks = 0;
          return { start: 0 };
        }
        st.running = true;
        if (st.phase === 'idle') {
          st.phase = 'pulse';
          st.loops += 1;
          return { start: 1 };
        }
        if (st.phase === 'pulse') {
          st.phase = 'wait';
          st.waitTicks = 0;
          return { start: 0 };
        }
        st.waitTicks += 1;
        if (st.waitTicks >= 6) {
          st.phase = 'pulse';
          st.loops += 1;
          return { start: 1 };
        }
        return { start: 0 };
      }
    },
    {
      type: 'repeat_n',
      name: '繰り返し回数指定',
      short: 'REP',
      category: 'routing',
      color: '#00796b',
      width: 148,
      height: 92,
      inputs: [
        { id: 'pwr', label: '開始' },
        { id: 'countNum', label: '回数' }
      ],
      outputs: [
        { id: 'step', label: '実行' },
        { id: 'done', label: '完了' }
      ],
      description: '指定した回数（回数ピンに数値ブロック接続、未接続は5回）だけ実行パルスを出し、終わると完了=1になる。',
      initState: () => ({ target: 5, current: 0, phase: 'idle', waitTicks: 0, finished: false }),
      evaluate: (inp, st) => {
        const extCnt = (inp.countNum && typeof inp.countNum === 'object' && inp.countNum.__kind === 'num')
          ? Math.max(1, Math.min(999, Math.floor(inp.countNum.value)))
          : 5;
        st.target = extCnt;
        if (!inp.pwr) {
          st.current = 0;
          st.phase = 'idle';
          st.waitTicks = 0;
          st.finished = false;
          return { step: 0, done: 0 };
        }
        if (st.finished) {
          return { step: 0, done: 1 };
        }
        if (st.phase === 'idle' || (st.phase === 'wait' && st.waitTicks >= 4)) {
          if (st.current >= st.target) {
            st.finished = true;
            return { step: 0, done: 1 };
          }
          st.current += 1;
          st.phase = 'pulse';
          st.waitTicks = 0;
          return { step: 1, done: 0 };
        }
        if (st.phase === 'pulse') {
          st.phase = 'wait';
          st.waitTicks = 0;
          return { step: 0, done: 0 };
        }
        st.waitTicks += 1;
        return { step: 0, done: 0 };
      }
    },
    {
      type: 'branch_if',
      name: '条件分岐',
      short: 'IF',
      category: 'routing',
      color: '#00838f',
      width: 132,
      height: 86,
      inputs: [
        { id: 'sig', label: '信号' },
        { id: 'cond', label: '条件' }
      ],
      outputs: [
        { id: 'outA', label: 'A(ON)' },
        { id: 'outB', label: 'B(OFF)' }
      ],
      description: '条件がONならA、OFFならBへ入力信号（電気・数値・文字・色・画像・画面）を流す。',
      initState: () => ({ branch: 'B' }),
      evaluate: (inp, st) => {
        const on = !!inp.cond;
        st.branch = on ? 'A' : 'B';
        const v = inp.sig || 0;
        return on ? { outA: v, outB: 0 } : { outA: 0, outB: v };
      }
    },
    {
      type: 'timer_block',
      name: 'タイマー',
      short: 'TMR',
      category: 'routing',
      color: '#0277bd',
      width: 144,
      height: 88,
      inputs: [
        { id: 'pwr', label: '開始' },
        { id: 'secNum', label: '秒数' }
      ],
      outputs: [
        { id: 'out', label: '完了ON' }
      ],
      description: '開始がONになってから指定秒数（数値ブロック接続、未接続は3秒）が経過すると出力をONにする。',
      initState: () => ({ targetSec: 3, elapsedSec: 0, startTime: 0, done: false }),
      evaluate: (inp, st) => {
        const sec = (inp.secNum && typeof inp.secNum === 'object' && inp.secNum.__kind === 'num')
          ? Math.max(0.5, Math.min(300, Number(inp.secNum.value) || 3))
          : 3;
        st.targetSec = sec;
        if (!inp.pwr) {
          st.startTime = 0;
          st.elapsedSec = 0;
          st.done = false;
          return { out: 0 };
        }
        const now = Date.now();
        if (!st.startTime) st.startTime = now;
        st.elapsedSec = Math.min(sec, (now - st.startTime) / 1000);
        st.done = st.elapsedSec >= sec;
        return { out: st.done ? 1 : 0 };
      }
    },

    // =========================================================
    // 6. 出力・表示・変換 (6種)
    // =========================================================
    {
      type: 'led',
      name: 'LEDランプ',
      short: 'LED',
      category: 'output',
      color: '#2e7d32',
      width: 96,
      height: 58,
      inputs: [{ id: 'in', label: 'IN' }],
      outputs: [],
      description: '入力が1のとき明るく光るLEDランプ。',
      initState: () => ({ on: false }),
      evaluate: (inp, st) => {
        st.on = !!inp.in;
        return {};
      }
    },
    {
      type: 'rgb_led',
      name: 'RGBランプ',
      short: 'RGB',
      category: 'output',
      color: '#388e3c',
      width: 108,
      height: 92,
      inputs: [
        { id: 'r', label: 'R' },
        { id: 'g', label: 'G' },
        { id: 'b', label: 'B' }
      ],
      outputs: [],
      description: 'R・G・Bの3入力の組み合わせで7色に光るランプ。',
      initState: () => ({ r: 0, g: 0, b: 0 }),
      evaluate: (inp, st) => {
        st.r = inp.r ? 1 : 0;
        st.g = inp.g ? 1 : 0;
        st.b = inp.b ? 1 : 0;
        return {};
      }
    },
    {
      type: 'seg7',
      name: '7セグ数値表示',
      short: '7SEG',
      category: 'output',
      color: '#1b5e20',
      width: 126,
      height: 116,
      inputs: [
        { id: 'b0', label: 'B0(1)' },
        { id: 'b1', label: 'B1(2)' },
        { id: 'b2', label: 'B2(4)' },
        { id: 'b3', label: 'B3(8)' }
      ],
      outputs: [],
      description: '4bitの2進数入力を0〜9・A〜Fの16進数で表示する。',
      initState: () => ({ value: 0 }),
      evaluate: (inp, st) => {
        st.value =
          (inp.b0 ? 1 : 0) |
          ((inp.b1 ? 1 : 0) << 1) |
          ((inp.b2 ? 1 : 0) << 2) |
          ((inp.b3 ? 1 : 0) << 3);
        return {};
      }
    },
    {
      type: 'bin_to_char',
      name: '2進数文字変換',
      short: 'ASCII',
      category: 'output',
      color: '#2e7d32',
      width: 152,
      height: 170,
      inputs: [
        { id: 'b0', label: 'B0(1)' },
        { id: 'b1', label: 'B1(2)' },
        { id: 'b2', label: 'B2(4)' },
        { id: 'b3', label: 'B3(8)' },
        { id: 'b4', label: 'B4(16)' },
        { id: 'b5', label: 'B5(32)' },
        { id: 'b6', label: 'B6(64)' }
      ],
      outputs: [
        { id: 'valid', label: '有効' }
      ],
      description: '7bitの2進数(ASCIIコード)を文字に変換して表示する。例: 65(B6+B0)=「A」。',
      initState: () => ({ code: 0, char: '·' }),
      evaluate: (inp, st) => {
        const code =
          (inp.b0 ? 1 : 0) |
          ((inp.b1 ? 1 : 0) << 1) |
          ((inp.b2 ? 1 : 0) << 2) |
          ((inp.b3 ? 1 : 0) << 3) |
          ((inp.b4 ? 1 : 0) << 4) |
          ((inp.b5 ? 1 : 0) << 5) |
          ((inp.b6 ? 1 : 0) << 6);
        st.code = code;
        const printable = code >= 32 && code <= 126;
        st.char = printable ? String.fromCharCode(code) : '·';
        return { valid: printable ? 1 : 0 };
      }
    },
    {
      type: 'text_screen',
      name: 'テキスト画面',
      short: 'DISP',
      category: 'output',
      color: '#33691e',
      width: 214,
      height: 236,
      inputs: [
        { id: 'num', label: '入力' },
        { id: 'b0', label: 'B0' }, { id: 'b1', label: 'B1' },
        { id: 'b2', label: 'B2' }, { id: 'b3', label: 'B3' },
        { id: 'b4', label: 'B4' }, { id: 'b5', label: 'B5' },
        { id: 'b6', label: 'B6' },
        { id: 'clk', label: '書込' },
        { id: 'clr', label: '消去' }
      ],
      outputs: [],
      description: '最大50文字。「入力」ピンで文字・数値・状態をリアルタイム表示。B0〜B6(7bit ASCII)や入力ピンを「書込」立ち上がりで追記、「消去」でクリア（B0〜B6=8で1文字削除）。',
      initState: () => ({ text: '', prevClk: 0, liveNum: null, liveText: null, liveStatus: null, binCode: 0, binChar: '', hasBinInput: false, cleared: false }),
      evaluate: (inp, st, ctx) => {
        const clr = !!inp.clr;
        st.cleared = clr;

        // B0〜B6 (7bit ASCII) の接続＆値を常に評価
        const binPins = ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
        let hasBinWire = false;
        if (ctx && ctx.getSourceBlock) {
          for (let i = 0; i < binPins.length; i++) {
            if (ctx.getSourceBlock(ctx.blockId, binPins[i])) {
              hasBinWire = true;
              break;
            }
          }
        }
        const binCode =
          (inp.b0 ? 1 : 0) |
          ((inp.b1 ? 1 : 0) << 1) |
          ((inp.b2 ? 1 : 0) << 2) |
          ((inp.b3 ? 1 : 0) << 3) |
          ((inp.b4 ? 1 : 0) << 4) |
          ((inp.b5 ? 1 : 0) << 5) |
          ((inp.b6 ? 1 : 0) << 6);
        st.hasBinInput = hasBinWire || binCode > 0;
        st.binCode = binCode;
        st.binChar = (binCode >= 32 && binCode <= 126) ? String.fromCharCode(binCode) : (binCode === 8 ? 'BS' : '');

        // 消去ピンON時はテキスト・ライブ表示を完全クリアし、同時書き込みを防止
        if (clr) {
          st.text = '';
          st.liveNum = null;
          st.liveText = null;
          st.liveStatus = null;
          st.prevClk = inp.clk ? 1 : 0;
          return {};
        }

        const srcBlk = ctx && ctx.getSourceBlock ? ctx.getSourceBlock(ctx.blockId, 'num') : null;
        const raw = inp.num;
        const hasNum = raw && typeof raw === 'object' && raw.__kind === 'num';
        const hasText = raw && typeof raw === 'object' && raw.__kind === 'text';
        const hasColor = raw && typeof raw === 'object' && raw.__kind === 'color';
        const hasScreen = raw && typeof raw === 'object' && raw.__kind === 'screen';
        const hasOnline = raw && typeof raw === 'object' && raw.__kind === 'online';

        st.liveNum = hasNum ? raw.value : null;
        st.liveText = hasText ? String(raw.text || '').slice(0, 50) : null;

        if (hasText) {
          st.liveStatus = st.liveText;
        } else if (hasNum) {
          st.liveStatus = `NUM: ${raw.value}`;
        } else if (hasColor) {
          st.liveStatus = `色: ${raw.color}`;
        } else if (hasScreen) {
          st.liveStatus = `画面: ${raw.res ? raw.res + 'x' + raw.res : 'TEXT'} (${(raw.layers || []).length}層)`;
        } else if (hasOnline) {
          st.liveStatus = `NET:${raw.roomId} (${raw.status})`;
        } else if (srcBlk) {
          const sDef = global.ComputerCreate.BLOCK_MAP[srcBlk.type];
          const sName = sDef ? sDef.short : srcBlk.type;
          st.liveStatus = `${sName}: ${raw ? 'ON (1)' : 'OFF (0)'}`;
        } else {
          st.liveStatus = null;
        }

        // 書込(CLK)の立ち上がり (0→1) でテキスト追記
        const clk = inp.clk ? 1 : 0;
        if (clk && !st.prevClk) {
          if (st.hasBinInput) {
            if (binCode === 8) {
              // ASCII 8 (BS): 末尾1文字削除
              st.text = st.text.slice(0, -1);
            } else if (binCode >= 32 && binCode <= 126) {
              st.text = (st.text + String.fromCharCode(binCode)).slice(-50);
            }
          } else if (hasText) {
            st.text = (st.text + st.liveText).slice(-50);
          } else if (hasNum) {
            st.text = (st.text + String(raw.value) + ' ').slice(-50);
          } else if (st.liveStatus) {
            st.text = (st.text + st.liveStatus + ' ').slice(-50);
          }
        }
        st.prevClk = clk;
        return {};
      }
    },
    {
      type: 'text_file',
      name: 'テキストファイル',
      short: 'FILE',
      category: 'output',
      color: '#2e7d32',
      width: 240,
      height: 210,
      inputs: [],
      outputs: [],
      description: 'テキストファイル(.txt等)を読み込み、最大500文字までの文章を表示するブロック。',
      initState: () => ({ fileName: '未選択', content: '' }),
      evaluate: () => ({})
    },
    {
      type: 'comment_box',
      name: 'コメント',
      short: 'MEMO',
      category: 'output',
      color: '#ca8a04',
      width: 196,
      height: 92,
      inputs: [],
      outputs: [],
      description: '何にも接続できないメモ専用ブロック。最大50文字までのコメントを書き込める。',
      initState: () => ({ comment: 'ここにコメント(最大50文字)' }),
      evaluate: () => ({})
    },
    {
      type: 'num_to_text',
      name: '数値→文字変換',
      short: 'N→T',
      category: 'output',
      color: '#2e7d32',
      width: 142,
      height: 68,
      inputs: [{ id: 'num', label: '数値' }],
      outputs: [{ id: 'txt', label: '文字' }],
      description: '入力ピンに数値系ブロック、出力ピンを「文字」ブロック（またはテキスト画面等）に接続し、数値を文字へ移行する。',
      initState: () => ({ text: '0' }),
      evaluate: (inp, st) => {
        const val = (inp.num && typeof inp.num === 'object' && inp.num.__kind === 'num')
          ? inp.num.value
          : (inp.num ? 1 : 0);
        st.text = String(val);
        return { txt: { __kind: 'text', text: st.text } };
      }
    },
    {
      type: 'python_exec',
      name: 'python',
      short: 'PY',
      category: 'output',
      color: '#3776ab',
      width: 174,
      height: 92,
      inputs: [
        { id: 'pwr', label: '電源' },
        { id: 'code', label: '文字' }
      ],
      outputs: [{ id: 'out', label: '出力' }],
      description: '文字ブロック(1行のPythonコード)と電源を接続し、テキスト画面へつなぐと実行結果を出力する（例: print(100) → 100）。',
      initState: () => ({ powered: false, lastCode: '', lastOutput: '', error: false }),
      evaluate: (inp, st) => {
        const powered = !!inp.pwr;
        st.powered = powered;
        if (!powered) {
          st.error = false;
          return { out: 0 };
        }
        const codeStr = (inp.code && typeof inp.code === 'object' && inp.code.__kind === 'text')
          ? String(inp.code.text || '')
          : '';
        st.lastCode = codeStr.split(/\r?\n/)[0].trim();
        if (!st.lastCode) {
          st.lastOutput = '';
          st.error = false;
          return { out: 0 };
        }
        const res = runSafePythonLine(st.lastCode);
        st.lastOutput = res.output;
        st.error = !res.ok;
        return { out: { __kind: 'text', text: res.output } };
      }
    },
    {
      type: 'block_mirror',
      name: 'ブロック状態コピー',
      short: 'COPY',
      category: 'output',
      color: '#00897b',
      width: 236,
      height: 224,
      inputs: [{ id: 'linkIn', label: '対象IN' }],
      outputs: [{ id: 'linkOut', label: '対象OUT' }],
      description: '対象ブロックの入力または出力ピンに繋ぎ、そのブロックの見た目と状態を高精度にコピー表示＆遠隔操作できる（裏回路を隠すのに便利）。',
      initState: () => ({ targetBlockId: null, targetType: null, targetName: '未接続', linkedViaIn: false }),
      evaluate: (inp, st, ctx) => {
        let target = null;
        let viaIn = false;
        if (ctx && ctx.getSourceBlock) {
          target = ctx.getSourceBlock(ctx.blockId, 'linkIn');
          if (target) viaIn = true;
        }
        if (!target && ctx && ctx.getTargetBlock) {
          target = ctx.getTargetBlock(ctx.blockId, 'linkOut');
        }
        // 別の block_mirror に繋がっている場合は元ブロックを最大3ホップまで追跡
        let hops = 0;
        while (target && target.type === 'block_mirror' && target.state && target.state.targetBlockId && hops < 3) {
          const next = ctx && ctx.getBlockById ? ctx.getBlockById(target.state.targetBlockId) : null;
          if (!next || next.id === ctx.blockId || next.id === target.id) break;
          target = next;
          hops++;
        }
        if (target && target.id !== ctx.blockId) {
          const tDef = global.ComputerCreate.BLOCK_MAP[target.type];
          st.targetBlockId = target.id;
          st.targetType = target.type;
          st.targetName = tDef ? tDef.name : target.type;
          st.linkedViaIn = viaIn;
          // linkIn接続時は対象ブロックの出力信号をlinkOutへもミラー伝播
          if (viaIn && tDef && tDef.outputs && tDef.outputs.length > 0) {
            const firstOut = target.outputValues ? target.outputValues[tDef.outputs[0].id] : 0;
            return { linkOut: firstOut !== undefined ? firstOut : 0 };
          }
        } else {
          st.targetBlockId = null;
          st.targetType = null;
          st.targetName = '未接続';
          st.linkedViaIn = false;
        }
        return { linkOut: 0 };
      }
    },
    {
      type: 'buzzer',
      name: 'ブザー',
      short: 'BEEP',
      category: 'output',
      color: '#558b2f',
      width: 102,
      height: 60,
      inputs: [{ id: 'in', label: 'IN' }],
      outputs: [],
      description: '入力が1になると電子音を鳴らすスピーカー。',
      initState: () => ({ on: false, prevOn: false }),
      evaluate: (inp, st, ctx) => {
        st.on = !!inp.in;
        if (st.on && !st.prevOn && ctx && typeof ctx.playBeep === 'function') {
          ctx.playBeep();
        }
        st.prevOn = st.on;
        return {};
      }
    },

    // =========================================================
    // 7. 画面ブロックシリーズ (9種)
    // =========================================================
    {
      type: 'scr_prep',
      name: '画面準備',
      short: 'PREP',
      category: 'screen',
      color: '#d84315',
      width: 118,
      height: 62,
      inputs: [{ id: 'pwr', label: '電源' }],
      outputs: [{ id: 'out', label: '準備' }],
      description: '電源に接続し画面を準備する。画面背景ブロックまたは画像ブロックへ接続。',
      initState: () => ({ ready: false }),
      evaluate: (inp, st) => {
        st.ready = !!inp.pwr;
        if (!st.ready) return { out: 0 };
        return { out: { __kind: 'screen', ready: true, bgColor: '#111827', res: null, layers: [] } };
      }
    },
    {
      type: 'scr_bg',
      name: '画面背景',
      short: 'BG',
      category: 'screen',
      color: '#e64a19',
      width: 132,
      height: 82,
      inputs: [
        { id: 'in', label: '準備' },
        { id: 'col', label: '色/画像' }
      ],
      outputs: [{ id: 'out', label: '背景' }],
      description: '画面準備に接続。「色」または「画像」ブロックを接続して背景を設定。そのまま画面完成にも接続可能。',
      initState: () => ({ bgColor: '#1e293b', effColor: '#1e293b', hasBgImage: false }),
      evaluate: (inp, st) => {
        const extCol = (inp.col && typeof inp.col === 'object' && inp.col.__kind === 'color') ? inp.col.color : null;
        const extImg = (inp.col && typeof inp.col === 'object' && inp.col.__kind === 'image') ? inp.col.dataUrl : null;
        const activeColor = extCol || st.bgColor || '#1e293b';
        st.effColor = activeColor;
        st.hasBgImage = !!extImg;
        if (!inp.in || inp.in.__kind !== 'screen' || !inp.in.ready) return { out: 0 };
        const layers = inp.in.layers.slice();
        if (extImg) {
          layers.push({ kind: 'image', dataUrl: extImg });
        }
        return {
          out: {
            __kind: 'screen',
            ready: true,
            bgColor: activeColor,
            res: inp.in.res,
            layers: layers
          }
        };
      }
    },
    {
      type: 'scr_res',
      name: '画面画素数',
      short: 'RES',
      category: 'screen',
      color: '#f4511e',
      width: 134,
      height: 78,
      inputs: [
        { id: 'in', label: '背景' },
        { id: 'num', label: '数値' }
      ],
      outputs: [{ id: 'out', label: '画素' }],
      description: '画面背景に接続。「数値」ピンに数値ブロックを接続して画素数(3x3〜50x50)を設定。オブジェクト作成ブロックへ接続する。',
      initState: () => ({ res: 9 }),
      evaluate: (inp, st) => {
        const extNum = (inp.num && typeof inp.num === 'object' && inp.num.__kind === 'num') ? inp.num.value : null;
        const res = Math.max(3, Math.min(50, Math.round(extNum !== null ? extNum : (st.res || 9))));
        st.res = res;
        if (!inp.in || inp.in.__kind !== 'screen' || !inp.in.ready) return { out: 0 };
        return {
          out: {
            __kind: 'screen',
            ready: true,
            bgColor: inp.in.bgColor,
            res: res,
            layers: inp.in.layers.slice()
          }
        };
      }
    },
    {
      type: 'scr_obj_create',
      name: 'オブジェクト作成',
      short: 'OBJ+',
      category: 'screen',
      color: '#ff5722',
      width: 196,
      height: 232,
      inputs: [
        { id: 'in', label: '画素' },
        { id: 'objType', label: 'オブジェクトタイプ' },
        { id: 'nameTxt', label: '名前' },
        { id: 'col', label: '色' },
        { id: 'sizeNum', label: '大きさ' },
        { id: 'speedNum', label: 'スピード' },
        { id: 'txt', label: '文字' },
        { id: 'up', label: '上' },
        { id: 'down', label: '下' },
        { id: 'left', label: '左' },
        { id: 'right', label: '右' },
        { id: 'clk', label: 'CLK' }
      ],
      getInputs: (block) => {
        const base = [
          { id: 'in', label: '画素' },
          { id: 'objType', label: 'オブジェクトタイプ' },
          { id: 'nameTxt', label: '名前' },
          { id: 'col', label: '色' },
          { id: 'sizeNum', label: '大きさ' }
        ];
        const t = block && block.state ? block.state.objType : 1;
        if (t === 0) {
          return base.concat([{ id: 'txt', label: '文字' }]);
        }
        if (t === 1) {
          return base.concat([
            { id: 'speedNum', label: 'スピード' },
            { id: 'up', label: '上' },
            { id: 'down', label: '下' },
            { id: 'left', label: '左' },
            { id: 'right', label: '右' }
          ]);
        }
        if (t === 2) {
          return base.concat([
            { id: 'speedNum', label: 'スピード' },
            { id: 'clk', label: 'CLK' }
          ]);
        }
        return base;
      },
      outputs: [{ id: 'out', label: '作成' }],
      description: '画面画素数に接続。オブジェクトタイプに数値(0=文字 / 1=操作 / 2=移動 / 3以上=エラー)を接続。操作・移動タイプは1秒に{スピード}回移動する。',
      initState: () => ({
        objName: 'obj1',
        objType: 1,
        text: 'HELLO',
        color: '#38bdf8',
        effColor: '#38bdf8',
        size: 1,
        speed: 5,
        effSpeed: 5,
        pattern: 'bounce',
        x: 4,
        y: 4,
        dx: 1,
        dy: 1,
        lastMoveTime: 0,
        prevAnyDir: false,
        prevClk: 0,
        orbitStep: 0,
        error: '',
        active: false,
        lastRegisteredName: ''
      }),
      evaluate: (inp, st, ctx) => {
        // オブジェクトタイプ判定（数値ブロック接続時はその値を使用）
        const hasTypeNum = inp.objType && typeof inp.objType === 'object' && inp.objType.__kind === 'num';
        const rawType = hasTypeNum ? Math.round(Number(inp.objType.value)) : (st.objType ?? 1);
        st.objType = rawType;

        const extName = (inp.nameTxt && typeof inp.nameTxt === 'object' && inp.nameTxt.__kind === 'text')
          ? String(inp.nameTxt.text || '').trim().slice(0, 16)
          : '';
        const objName = extName || String(st.objName || 'obj1').trim().slice(0, 16) || 'obj1';
        st.effName = objName;

        const extCol = (inp.col && typeof inp.col === 'object' && inp.col.__kind === 'color') ? inp.col.color : null;
        const activeColor = extCol || st.color || '#38bdf8';
        st.effColor = activeColor;

        // タイプが3以上（または負数）はエラー
        if (rawType < 0 || rawType >= 3 || !Number.isFinite(rawType)) {
          st.error = `エラー: タイプ${rawType}は無効(0〜2)`;
          st.active = false;
          if (ctx && ctx.sim && st.lastRegisteredName) {
            ctx.sim.deleteScreenObjectByCreator(ctx.blockId, st.lastRegisteredName);
            st.lastRegisteredName = '';
          }
          return { out: 0 };
        }

        if (!inp.in || inp.in.__kind !== 'screen' || !inp.in.ready) {
          st.error = '';
          st.active = false;
          return { out: 0 };
        }

        const res = inp.in.res || 9;
        const extSize = (inp.sizeNum && typeof inp.sizeNum === 'object' && inp.sizeNum.__kind === 'num')
          ? Math.round(Number(inp.sizeNum.value))
          : null;
        const reqSize = extSize !== null ? extSize : (st.size || 1);

        // 画素数 > オブジェクトの大きさ チェック
        if (reqSize < 1 || reqSize >= res) {
          st.error = `エラー: 画素数(${res}) > 大きさ(${reqSize})`;
          st.active = false;
          if (ctx && ctx.sim && st.lastRegisteredName) {
            ctx.sim.deleteScreenObjectByCreator(ctx.blockId, st.lastRegisteredName);
            st.lastRegisteredName = '';
          }
          return { out: 0 };
        }

        st.error = '';
        st.size = reqSize;
        st.active = true;
        const maxPos = Math.max(0, res - reqSize);

        // スピード（1秒に{スピード}回移動、1〜30回/秒）
        const extSpeed = (inp.speedNum && typeof inp.speedNum === 'object' && inp.speedNum.__kind === 'num')
          ? Number(inp.speedNum.value)
          : null;
        const speed = Math.max(1, Math.min(30, Math.round(extSpeed !== null ? extSpeed : (st.speed || 5))));
        st.effSpeed = speed;
        const moveIntervalMs = 1000 / speed;
        const now = Date.now();

        if (rawType === 0) {
          // 0: 文字タイプ
          const extText = (inp.txt && typeof inp.txt === 'object' && inp.txt.__kind === 'text') ? inp.txt.text : null;
          st.text = extText !== null ? String(extText).slice(0, 30) : (st.text || 'HELLO');
          st.x = Math.floor((res - reqSize) / 2);
          st.y = Math.floor((res - reqSize) / 2);
        } else if (rawType === 1) {
          // 1: 操作タイプ（1秒にspeed回移動）
          const anyDir = !!(inp.up || inp.down || inp.left || inp.right);
          if (anyDir && (!st.prevAnyDir || (now - (st.lastMoveTime || 0)) >= moveIntervalMs)) {
            if (inp.up) st.y -= 1;
            if (inp.down) st.y += 1;
            if (inp.left) st.x -= 1;
            if (inp.right) st.x += 1;
            st.lastMoveTime = now;
          }
          st.prevAnyDir = anyDir;
          st.x = Math.max(0, Math.min(maxPos, st.x));
          st.y = Math.max(0, Math.min(maxPos, st.y));
        } else if (rawType === 2) {
          // 2: 移動タイプ（1秒にspeed回移動）
          const clkConnected = !!(ctx && ctx.getSourceBlock && ctx.getSourceBlock(ctx.blockId, 'clk'));
          const clk = inp.clk ? 1 : 0;
          const timeReady = (now - (st.lastMoveTime || 0)) >= moveIntervalMs;
          let trigger = false;
          if (clkConnected) {
            trigger = (clk && !st.prevClk) || (clk && timeReady);
          } else {
            trigger = timeReady;
          }
          st.prevClk = clk;

          if (trigger) {
            st.lastMoveTime = now;
            if (st.pattern === 'horizontal') {
              st.x += (st.dx || 1);
              if (st.x >= maxPos) { st.x = maxPos; st.dx = -1; }
              if (st.x <= 0) { st.x = 0; st.dx = 1; }
              st.y = Math.min(maxPos, Math.floor(res / 2));
            } else if (st.pattern === 'vertical') {
              st.y += (st.dy || 1);
              if (st.y >= maxPos) { st.y = maxPos; st.dy = -1; }
              if (st.y <= 0) { st.y = 0; st.dy = 1; }
              st.x = Math.min(maxPos, Math.floor(res / 2));
            } else if (st.pattern === 'bounce') {
              st.x += (st.dx || 1);
              st.y += (st.dy || 1);
              if (st.x >= maxPos) { st.x = maxPos; st.dx = -1; }
              if (st.x <= 0) { st.x = 0; st.dx = 1; }
              if (st.y >= maxPos) { st.y = maxPos; st.dy = -1; }
              if (st.y <= 0) { st.y = 0; st.dy = 1; }
            } else {
              st.orbitStep = (st.orbitStep || 0) + 1;
              const r = maxPos / 2;
              st.x = Math.round(r + Math.cos(st.orbitStep * 0.5) * r);
              st.y = Math.round(r + Math.sin(st.orbitStep * 0.5) * r);
            }
          }
          st.x = Math.max(0, Math.min(maxPos, st.x));
          st.y = Math.max(0, Math.min(maxPos, st.y));
        }

        if (ctx && ctx.sim) {
          if (st.lastRegisteredName && st.lastRegisteredName !== objName) {
            ctx.sim.deleteScreenObjectByCreator(ctx.blockId, st.lastRegisteredName);
          }
          st.lastRegisteredName = objName;
          ctx.sim.upsertScreenObject(objName, {
            creatorBlockId: ctx.blockId,
            name: objName,
            objType: rawType,
            bgColor: inp.in.bgColor,
            res: res,
            baseLayers: inp.in.layers.slice(),
            color: activeColor,
            size: reqSize,
            x: st.x,
            y: st.y,
            text: st.text || '',
            pattern: st.pattern || 'bounce'
          });
        }

        return { out: 1 };
      }
    },
    {
      type: 'scr_obj',
      name: 'オブジェクト',
      short: 'OBJ',
      category: 'screen',
      color: '#ff7043',
      width: 162,
      height: 86,
      inputs: [{ id: 'showPwr', label: '表示電力' }],
      outputs: [{ id: 'out', label: 'オブジェクト' }],
      description: '画面完成・オブジェクト接触に接続。右下設定でオブジェクトを選択。表示電力がONのときのみ表示される（同じオブジェクトで表示電力を繋げるのは1個まで）。',
      initState: () => ({ objectName: '', exists: false, visible: false, objType: -1 }),
      evaluate: (inp, st, ctx) => {
        const name = String(st.objectName || '').trim();
        const obj = name && ctx && ctx.sim ? ctx.sim.getScreenObject(name) : null;
        if (!obj) {
          st.exists = false;
          st.visible = false;
          st.objType = -1;
          return { out: 0 };
        }
        st.exists = true;
        st.objType = obj.objType;

        // 表示電力(showPwr)が接続されており、かつ電力ONのときだけ表示（未接続・OFFなら非表示）
        const sim = ctx.sim;
        const controllerBlock = sim.getObjectVisibilityController(name);
        const visible = !!(controllerBlock && controllerBlock.inputValues.showPwr);
        st.visible = visible;

        const layers = obj.baseLayers ? obj.baseLayers.slice() : [];
        if (visible) {
          if (obj.objType === 0) {
            layers.push({
              kind: 'text',
              text: obj.text || '',
              size: Math.max(1, Math.min(10, obj.size || 3)),
              color: obj.color || '#ffffff'
            });
          } else {
            layers.push({
              kind: 'pixel',
              x: obj.x,
              y: obj.y,
              size: obj.size,
              color: obj.color || '#38bdf8'
            });
          }
        }

        return {
          out: {
            __kind: 'screen',
            ready: true,
            bgColor: obj.bgColor || '#111827',
            res: obj.res,
            layers: layers,
            objMeta: {
              name: obj.name,
              objType: obj.objType,
              visible: visible,
              x: obj.x,
              y: obj.y,
              size: obj.size,
              res: obj.res,
              text: obj.text || ''
            }
          }
        };
      }
    },
    {
      type: 'scr_obj_hit',
      name: 'オブジェクト接触',
      short: 'HIT',
      category: 'screen',
      color: '#e53935',
      width: 158,
      height: 86,
      inputs: [
        { id: 'objA', label: 'A' },
        { id: 'objB', label: 'B' }
      ],
      outputs: [{ id: 'hit', label: '接触' }],
      description: 'オブジェクトブロックをA・Bピンに接続。AとBが画面内で接触している間だけ電力(1)が発生する。',
      initState: () => ({ hit: false, nameA: '', nameB: '' }),
      evaluate: (inp, st) => {
        const a = inp.objA && typeof inp.objA === 'object' && inp.objA.objMeta ? inp.objA.objMeta : null;
        const b = inp.objB && typeof inp.objB === 'object' && inp.objB.objMeta ? inp.objB.objMeta : null;
        st.nameA = a ? a.name : '';
        st.nameB = b ? b.name : '';
        if (!a || !b || !a.visible || !b.visible) {
          st.hit = false;
          return { hit: 0 };
        }
        // AABB接触判定（画面グリッド座標系）
        const ax1 = a.x;
        const ay1 = a.y;
        const ax2 = a.x + Math.max(1, a.size || 1);
        const ay2 = a.y + Math.max(1, a.size || 1);

        const bx1 = b.x;
        const by1 = b.y;
        const bx2 = b.x + Math.max(1, b.size || 1);
        const by2 = b.y + Math.max(1, b.size || 1);

        const overlap = ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
        st.hit = overlap;
        return { hit: overlap ? 1 : 0 };
      }
    },
    {
      type: 'scr_image',
      name: '画面画像',
      short: 'S-IMG',
      category: 'screen',
      color: '#bf360c',
      width: 136,
      height: 84,
      inputs: [
        { id: 'in', label: '準備' },
        { id: 'img', label: '画像' }
      ],
      outputs: [{ id: 'out', label: '画面' }],
      description: '画面準備ブロックに接続し、「画像」ブロックを画像ピンへ繋いで表示する。',
      initState: () => ({ hasImage: false, imageName: '未接続' }),
      evaluate: (inp, st) => {
        const extImg = (inp.img && typeof inp.img === 'object' && inp.img.__kind === 'image') ? inp.img : null;
        st.hasImage = !!(extImg && extImg.dataUrl);
        st.imageName = extImg ? (extImg.name || 'image') : '未接続';
        if (!inp.in || inp.in.__kind !== 'screen' || !inp.in.ready) return { out: 0 };
        const layers = inp.in.layers.slice();
        if (st.hasImage) {
          layers.push({ kind: 'image', dataUrl: extImg.dataUrl });
        }
        return {
          out: {
            __kind: 'screen',
            ready: true,
            bgColor: inp.in.bgColor,
            res: inp.in.res,
            layers: layers
          }
        };
      }
    },
    {
      type: 'scr_compose',
      name: '画面完成',
      short: 'COMP',
      category: 'screen',
      color: '#d84315',
      width: 136,
      height: 112,
      inputs: [
        { id: 'in1', label: '入力1' },
        { id: 'in2', label: '入力2' },
        { id: 'in3', label: '入力3' },
        { id: 'in4', label: '入力4' }
      ],
      outputs: [{ id: 'out', label: '完成' }],
      description: '画面背景・オブジェクト・画面画像ブロックを接続し、画面を1つにまとめる。',
      evaluate: (inp) => {
        const list = [inp.in1, inp.in2, inp.in3, inp.in4].filter(
          (v) => v && typeof v === 'object' && v.__kind === 'screen' && v.ready
        );
        if (list.length === 0) return { out: 0 };
        let bgColor = '#111827';
        let res = null;
        const layers = [];
        list.forEach((s) => {
          if (s.bgColor) bgColor = s.bgColor;
          if (s.res) res = s.res;
          if (Array.isArray(s.layers)) {
            s.layers.forEach((l) => layers.push(l));
          }
        });
        return {
          out: {
            __kind: 'screen',
            ready: true,
            bgColor: bgColor,
            res: res,
            layers: layers
          }
        };
      }
    },
    {
      type: 'scr_display',
      name: '画面',
      short: 'SCR',
      category: 'screen',
      color: '#e65100',
      width: 312,
      height: 224,
      inputs: [{ id: 'in', label: '完成' }],
      outputs: [{ id: 'mirrorOut', label: 'ブロック状態コピー' }],
      description: '画面完成ブロックに接続して表示。「ブロック状態コピー」出力ピンをブロック状態コピーへ繋ぐと画面を別の場所へ移して表示できる。',
      initState: () => ({ screenData: null }),
      evaluate: (inp, st) => {
        st.screenData =
          inp.in && typeof inp.in === 'object' && inp.in.__kind === 'screen' && inp.in.ready
            ? inp.in
            : null;
        return { mirrorOut: st.screenData || 0 };
      }
    },

    // =========================================================
    // 8. 変数シリーズ (3種)
    // =========================================================
    {
      type: 'var_create',
      name: '変数作成',
      short: 'V-NEW',
      category: 'variable',
      color: '#db2777',
      width: 146,
      height: 82,
      inputs: [
        { id: 'pwr', label: '電源' },
        { id: 'nameTxt', label: '変数名' }
      ],
      outputs: [{ id: 'ok', label: '状態' }],
      description: '電源につなぎ、文字ブロックで変数名を設定して変数を作成。このブロックを削除すると変数も削除される。',
      initState: () => ({ varName: '', active: false }),
      evaluate: (inp, st, ctx) => {
        if (!inp.pwr) {
          if (st.varName && ctx && ctx.sim) {
            ctx.sim.deleteVariableByCreator(ctx.blockId, st.varName);
          }
          st.active = false;
          return { ok: 0 };
        }
        const rawName = (inp.nameTxt && typeof inp.nameTxt === 'object' && inp.nameTxt.__kind === 'text')
          ? String(inp.nameTxt.text || '').trim().slice(0, 20)
          : '';
        if (!rawName) {
          if (st.varName && ctx && ctx.sim) {
            ctx.sim.deleteVariableByCreator(ctx.blockId, st.varName);
            st.varName = '';
          }
          st.active = false;
          return { ok: 0 };
        }
        if (ctx && ctx.sim) {
          if (st.varName && st.varName !== rawName) {
            ctx.sim.deleteVariableByCreator(ctx.blockId, st.varName);
          }
          ctx.sim.ensureVariable(rawName, ctx.blockId);
        }
        st.varName = rawName;
        st.active = true;
        return { ok: 1 };
      }
    },
    {
      type: 'var_ref',
      name: '変数',
      short: 'VAR',
      category: 'variable',
      color: '#ec4899',
      width: 142,
      height: 76,
      inputs: [],
      outputs: [{ id: 'val', label: '値' }],
      description: '変数作成ブロックで作った変数を右下設定で呼び出し、他のブロックに接続する。電源は必要ない。',
      initState: () => ({ varName: '', preview: '未選択', exists: false }),
      evaluate: (inp, st, ctx) => {
        const name = st.varName || '';
        if (!name || !ctx || !ctx.sim || !ctx.sim.hasVariable(name)) {
          st.exists = false;
          st.preview = name ? '(削除済)' : '未選択';
          return { val: 0 };
        }
        st.exists = true;
        const v = ctx.sim.getVariableValue(name);
        if (v && typeof v === 'object' && v.__kind === 'num') st.preview = String(v.value);
        else if (v && typeof v === 'object' && v.__kind === 'text') st.preview = `"${String(v.text).slice(0, 8)}"`;
        else if (v && typeof v === 'object' && v.__kind === 'color') st.preview = v.color;
        else st.preview = String(v || 0);
        return { val: v };
      }
    },
    {
      type: 'var_set',
      name: '変数内容変更',
      short: 'V-SET',
      category: 'variable',
      color: '#be185d',
      width: 152,
      height: 100,
      inputs: [
        { id: 'target', label: '変数' },
        { id: 'val', label: '内容' },
        { id: 'trig', label: '実行' }
      ],
      outputs: [{ id: 'done', label: '完了' }],
      description: '「変数」ブロックにつなぎ、「内容」ピンへ文字や数値などを接続して変数の中身を書き換える（実行ピン未接続なら常時反映）。',
      initState: () => ({ targetName: '', updated: false }),
      evaluate: (inp, st, ctx) => {
        const srcBlk = ctx && ctx.getSourceBlock ? ctx.getSourceBlock(ctx.blockId, 'target') : null;
        if (!srcBlk || srcBlk.type !== 'var_ref' || !srcBlk.state.varName) {
          st.targetName = '';
          st.updated = false;
          return { done: 0 };
        }
        const name = srcBlk.state.varName;
        st.targetName = name;
        if (!ctx.sim || !ctx.sim.hasVariable(name)) {
          st.updated = false;
          return { done: 0 };
        }
        const trigConnected = !!(ctx.getSourceBlock && ctx.getSourceBlock(ctx.blockId, 'trig'));
        const shouldWrite = !trigConnected || !!inp.trig;
        if (shouldWrite && inp.val !== undefined && inp.val !== null) {
          ctx.sim.setVariableValue(name, inp.val);
          st.updated = true;
          return { done: 1 };
        }
        st.updated = false;
        return { done: 0 };
      }
    },
    {
      type: 'var_add',
      name: '変数加算・減算',
      short: 'V±',
      category: 'variable',
      color: '#db2777',
      width: 156,
      height: 102,
      inputs: [
        { id: 'target', label: '変数' },
        { id: 'delta', label: '増減値' },
        { id: 'trig', label: '実行' }
      ],
      outputs: [{ id: 'val', label: '結果' }],
      description: '「変数」ブロックにつなぎ、「実行」ピンへ電気が入った瞬間に変数の数値へ「増減値」（未接続なら+1、負数なら減算）を加算して保存する。',
      initState: () => ({ targetName: '', prevTrig: 0, lastResult: 0 }),
      evaluate: (inp, st, ctx) => {
        const srcBlk = ctx && ctx.getSourceBlock ? ctx.getSourceBlock(ctx.blockId, 'target') : null;
        if (!srcBlk || srcBlk.type !== 'var_ref' || !srcBlk.state.varName || !ctx.sim || !ctx.sim.hasVariable(srcBlk.state.varName)) {
          st.targetName = '';
          st.prevTrig = inp.trig ? 1 : 0;
          return { val: 0 };
        }
        const name = srcBlk.state.varName;
        st.targetName = name;
        const curRaw = ctx.sim.getVariableValue(name);
        const curNum = (curRaw && typeof curRaw === 'object' && curRaw.__kind === 'num')
          ? Number(curRaw.value) || 0
          : (Number(curRaw) || 0);
        const delta = (inp.delta && typeof inp.delta === 'object' && inp.delta.__kind === 'num')
          ? Number(inp.delta.value) || 0
          : 1;
        const trig = inp.trig ? 1 : 0;
        let nextNum = curNum;
        if (trig && !st.prevTrig) {
          nextNum = curNum + delta;
          ctx.sim.setVariableValue(name, { __kind: 'num', value: nextNum });
        }
        st.prevTrig = trig;
        st.lastResult = nextNum;
        return { val: { __kind: 'num', value: nextNum } };
      }
    },
    {
      type: 'var_copy',
      name: '変数コピー',
      short: 'V→V',
      category: 'variable',
      color: '#ec4899',
      width: 158,
      height: 102,
      inputs: [
        { id: 'src', label: '元変数' },
        { id: 'dst', label: '先変数' },
        { id: 'trig', label: '実行' }
      ],
      outputs: [{ id: 'done', label: '完了' }],
      description: '「実行」ピンへ電気が入ると（未接続なら常時）、元変数の中身を先変数へそのままコピー保存する。ハイスコア保存などに便利。',
      initState: () => ({ srcName: '', dstName: '', copied: false, prevTrig: 0 }),
      evaluate: (inp, st, ctx) => {
        const srcBlk = ctx && ctx.getSourceBlock ? ctx.getSourceBlock(ctx.blockId, 'src') : null;
        const dstBlk = ctx && ctx.getSourceBlock ? ctx.getSourceBlock(ctx.blockId, 'dst') : null;
        const sName = srcBlk && srcBlk.type === 'var_ref' ? srcBlk.state.varName : '';
        const dName = dstBlk && dstBlk.type === 'var_ref' ? dstBlk.state.varName : '';
        st.srcName = sName || '';
        st.dstName = dName || '';
        if (!sName || !dName || !ctx.sim || !ctx.sim.hasVariable(sName) || !ctx.sim.hasVariable(dName)) {
          st.copied = false;
          st.prevTrig = inp.trig ? 1 : 0;
          return { done: 0 };
        }
        const trigConnected = !!(ctx.getSourceBlock && ctx.getSourceBlock(ctx.blockId, 'trig'));
        const trig = inp.trig ? 1 : 0;
        const shouldCopy = !trigConnected || (trig && !st.prevTrig);
        st.prevTrig = trig;
        if (shouldCopy) {
          const val = ctx.sim.getVariableValue(sName);
          const cloned = (val && typeof val === 'object') ? JSON.parse(JSON.stringify(val)) : val;
          ctx.sim.setVariableValue(dName, cloned);
          st.copied = true;
          return { done: 1 };
        }
        st.copied = false;
        return { done: 0 };
      }
    },
    {
      type: 'var_cmp',
      name: '変数比較',
      short: 'V?',
      category: 'variable',
      color: '#a21caf',
      width: 158,
      height: 102,
      inputs: [
        { id: 'varA', label: 'A' },
        { id: 'varB', label: 'B' }
      ],
      outputs: [
        { id: 'eq', label: 'A=B' },
        { id: 'gt', label: 'A>B' },
        { id: 'lt', label: 'A<B' }
      ],
      description: '変数Aと変数B（または数値・文字ブロック）を比較し、A=B / A>B / A<B の条件に応じて電力(1)を出力する。',
      initState: () => ({ symbol: '=', previewA: '0', previewB: '0' }),
      evaluate: (inp, st) => {
        const unwrap = (v) => {
          if (v && typeof v === 'object' && v.__kind === 'num') return { kind: 'num', v: Number(v.value) || 0, label: String(v.value) };
          if (v && typeof v === 'object' && v.__kind === 'text') return { kind: 'text', v: String(v.text || ''), label: `"${String(v.text || '').slice(0, 5)}"` };
          if (v && typeof v === 'object' && v.__kind === 'color') return { kind: 'text', v: String(v.color || ''), label: String(v.color || '') };
          return { kind: 'num', v: Number(v) || 0, label: String(Number(v) || 0) };
        };
        const a = unwrap(inp.varA);
        const b = unwrap(inp.varB);
        st.previewA = a.label;
        st.previewB = b.label;
        if (a.kind === 'text' || b.kind === 'text') {
          const sa = String(a.v);
          const sb = String(b.v);
          const eq = sa === sb ? 1 : 0;
          const gt = sa > sb ? 1 : 0;
          const lt = sa < sb ? 1 : 0;
          st.symbol = eq ? '=' : (gt ? '>' : '<');
          return { eq, gt, lt };
        }
        const eq = a.v === b.v ? 1 : 0;
        const gt = a.v > b.v ? 1 : 0;
        const lt = a.v < b.v ? 1 : 0;
        st.symbol = eq ? '=' : (gt ? '>' : '<');
        return { eq, gt, lt };
      }
    },

    {
      type: 'list_block',
      name: '配列・リスト',
      short: 'LIST',
      category: 'variable',
      color: '#9d174d',
      width: 158,
      height: 122,
      inputs: [
        { id: 'addVal', label: '追加値' },
        { id: 'addTrig', label: '追加' },
        { id: 'idxNum', label: '番号' },
        { id: 'clr', label: '消去' }
      ],
      outputs: [
        { id: 'item', label: '要素' },
        { id: 'len', label: '個数' }
      ],
      description: '複数の数値や文字をまとめて保存し、「番号」ピン(0〜)で指定した要素を「要素」ピンから取り出す。',
      initState: () => ({ items: [], prevAdd: 0, curIdx: 0, preview: '空' }),
      evaluate: (inp, st) => {
        if (inp.clr) {
          st.items = [];
        }
        const addTrig = inp.addTrig ? 1 : 0;
        if (addTrig && !st.prevAdd && inp.addVal !== undefined && inp.addVal !== null && inp.addVal !== 0) {
          if (st.items.length < 32) {
            st.items.push(inp.addVal);
          }
        }
        st.prevAdd = addTrig;

        const idx = (inp.idxNum && typeof inp.idxNum === 'object' && inp.idxNum.__kind === 'num')
          ? Math.max(0, Math.floor(inp.idxNum.value))
          : 0;
        st.curIdx = idx;
        const elem = idx < st.items.length ? st.items[idx] : 0;
        if (elem && typeof elem === 'object' && elem.__kind === 'num') st.preview = String(elem.value);
        else if (elem && typeof elem === 'object' && elem.__kind === 'text') st.preview = `"${String(elem.text).slice(0, 7)}"`;
        else st.preview = st.items.length === 0 ? '空' : String(elem);

        return {
          item: elem,
          len: { __kind: 'num', value: st.items.length }
        };
      }
    },

    // =========================================================
    // 9. オンラインブロックシリーズ (5種)
    // =========================================================
    {
      type: 'net_connect',
      name: 'オンライン接続',
      short: 'NET',
      category: 'online',
      color: '#0284c7',
      width: 138,
      height: 76,
      inputs: [{ id: 'pwr', label: '電源' }],
      outputs: [{ id: 'conn', label: '接続' }],
      description: '電源に接続するとFirebaseへ接続し、指定ルームIDでオンライン送受信を開始する。',
      initState: () => ({ roomId: 'room1', status: 'off' }),
      evaluate: (inp, st) => {
        if (!inp.pwr) {
          st.status = 'off';
          return { conn: 0 };
        }
        const svc = global.ComputerCreate.onlineService;
        if (svc) svc.ensureConnected();
        st.status = svc ? svc.status : 'local_only';
        return {
          conn: {
            __kind: 'online',
            roomId: st.roomId || 'room1',
            status: st.status
          }
        };
      }
    },
    {
      type: 'net_send',
      name: 'オンライン送信',
      short: 'SEND',
      category: 'online',
      color: '#0369a1',
      width: 138,
      height: 82,
      inputs: [
        { id: 'conn', label: '接続' },
        { id: 'in', label: '信号' }
      ],
      outputs: [{ id: 'ok', label: '状態' }],
      description: 'オンライン接続に繋ぎ、電気(0/1)・数値・色・文字を同じルーム＆チャンネルへリアルタイム送信。削除するとルームも消去。',
      initState: () => ({ channel: 'ch1', active: false, lastRoomId: null }),
      evaluate: (inp, st) => {
        if (!inp.conn || inp.conn.__kind !== 'online') {
          st.active = false;
          return { ok: 0 };
        }
        st.active = true;
        st.lastRoomId = inp.conn.roomId;
        const svc = global.ComputerCreate.onlineService;
        if (svc) {
          svc.publishSignal(inp.conn.roomId, st.channel || 'ch1', inp.in || 0);
        }
        return { ok: 1 };
      }
    },
    {
      type: 'net_recv',
      name: 'オンライン受信',
      short: 'RECV',
      category: 'online',
      color: '#0ea5e9',
      width: 138,
      height: 82,
      inputs: [{ id: 'conn', label: '接続' }],
      outputs: [{ id: 'out', label: '信号' }],
      description: 'オンライン接続に繋ぎ、同じルーム＆チャンネルから届いた電気・数値・色・文字を出力。削除するとルームも消去。',
      initState: () => ({ channel: 'ch1', lastVal: 0, active: false, lastRoomId: null }),
      evaluate: (inp, st) => {
        if (!inp.conn || inp.conn.__kind !== 'online') {
          st.active = false;
          st.lastVal = 0;
          return { out: 0 };
        }
        st.active = true;
        st.lastRoomId = inp.conn.roomId;
        const svc = global.ComputerCreate.onlineService;
        const val = svc ? svc.subscribeSignal(inp.conn.roomId, st.channel || 'ch1') : 0;
        st.lastVal = val;
        return { out: val };
      }
    },
    {
      type: 'net_chat_send',
      name: 'オンライン文字送信',
      short: 'TX-MSG',
      category: 'online',
      color: '#0284c7',
      width: 156,
      height: 102,
      inputs: [
        { id: 'conn', label: '接続' },
        { id: 'txt', label: '文字' },
        { id: 'send', label: '電力' }
      ],
      outputs: [{ id: 'ok', label: '完了' }],
      description: '「文字」ピンに文字ブロックを接続し、「電力」ピンONでオンライン送信する。',
      initState: () => ({ channel: 'chat1', message: '', prevSend: 0, sentFlash: 0, lastRoomId: null }),
      evaluate: (inp, st) => {
        const isOnline = inp.conn && inp.conn.__kind === 'online';
        if (isOnline) st.lastRoomId = inp.conn.roomId;
        const extText = (inp.txt && typeof inp.txt === 'object' && inp.txt.__kind === 'text') ? inp.txt.text : null;
        if (extText !== null) st.message = extText;
        const trig = inp.send ? 1 : 0;
        let pulsed = 0;
        if (isOnline && trig && !st.prevSend && st.message) {
          const svc = global.ComputerCreate.onlineService;
          if (svc) svc.publishChat(inp.conn.roomId, st.channel || 'chat1', st.message);
          st.sentFlash = 8;
          pulsed = 1;
        }
        if (st.sentFlash > 0) st.sentFlash -= 1;
        st.prevSend = trig;
        return { ok: pulsed };
      }
    },
    {
      type: 'net_chat_recv',
      name: 'オンライン文字受信',
      short: 'RX-MSG',
      category: 'online',
      color: '#0369a1',
      width: 210,
      height: 120,
      inputs: [{ id: 'conn', label: '接続' }],
      outputs: [{ id: 'newMsg', label: '着信' }],
      description: 'オンライン文字送信から届いたメッセージ(最大50文字)を表示。新着時に「着信」ピンが1パルス光る。',
      initState: () => ({ channel: 'chat1', text: '', lastTs: 0, active: false, lastRoomId: null }),
      evaluate: (inp, st) => {
        if (!inp.conn || inp.conn.__kind !== 'online') {
          st.active = false;
          return { newMsg: 0 };
        }
        st.active = true;
        st.lastRoomId = inp.conn.roomId;
        const svc = global.ComputerCreate.onlineService;
        const data = svc ? svc.subscribeChat(inp.conn.roomId, st.channel || 'chat1') : { text: '', ts: 0 };
        let isNew = 0;
        if (data.ts && data.ts !== st.lastTs) {
          st.lastTs = data.ts;
          st.text = data.text || '';
          isNew = 1;
        }
        return { newMsg: isNew };
      }
    },
    {
      type: 'net_block_send',
      name: 'オンラインブロック送信',
      short: 'TX-BLK',
      category: 'online',
      color: '#0284c7',
      width: 158,
      height: 86,
      inputs: [
        { id: 'conn', label: '接続' },
        { id: 'blk', label: '対象' }
      ],
      outputs: [{ id: 'ok', label: '状態' }],
      description: '任意のブロックの出力を「対象」に接続し、そのブロックの種類と現在の状態をオンライン送信する。',
      initState: () => ({ channel: 'blk1', active: false, targetName: '未接続', lastRoomId: null }),
      evaluate: (inp, st, ctx) => {
        if (!inp.conn || inp.conn.__kind !== 'online') {
          st.active = false;
          return { ok: 0 };
        }
        st.active = true;
        st.lastRoomId = inp.conn.roomId;
        const srcBlk = ctx && ctx.getSourceBlock ? ctx.getSourceBlock(ctx.blockId, 'blk') : null;
        if (!srcBlk) {
          st.targetName = '未接続';
          return { ok: 1 };
        }
        const def = global.ComputerCreate.BLOCK_MAP[srcBlk.type];
        st.targetName = def ? def.name : srcBlk.type;

        // 接続元ブロックの現在状態をわかりやすいサマリー＋完全状態クローンに変換
        let summary = '';
        let active = false;
        const s = srcBlk.state || {};
        if (srcBlk.type === 'switch') { summary = s.on ? 'ON (1)' : 'OFF (0)'; active = !!s.on; }
        else if (srcBlk.type === 'number_val') { summary = `値: ${s.value ?? 0}`; active = true; }
        else if (srcBlk.type === 'text_val') { summary = String(s.text || '').slice(0, 20); active = true; }
        else if (srcBlk.type === 'color_val') { summary = s.color || '#38bdf8'; active = true; }
        else if (srcBlk.type === 'image_val') { summary = s.imageDataUrl ? `🖼️ ${String(s.imageName || 'IMG').slice(0, 8)}` : '🖼️ 未選択'; active = !!s.imageDataUrl; }
        else if (srcBlk.type === 'var_ref') { summary = `$${s.varName || '?'}=${s.preview || '0'}`; active = !!s.exists; }
        else if (srcBlk.type === 'ctrl_pad') { summary = `PAD:${s.value ?? 0}`; active = !!(s.up || s.down || s.left || s.right); }
        else if (srcBlk.type === 'slider_bar') { summary = `BAR:${s.value ?? 0}`; active = true; }
        else if (srcBlk.type === 'loop_block') { summary = s.running ? `LOOP #${s.loops || 0}` : '停止'; active = !!s.running; }
        else if (srcBlk.type === 'buffer') { summary = s.savedVal ? '保存ON' : '待機'; active = !!s.savedVal; }
        else if (srcBlk.type === 'counter_dec' || srcBlk.type === 'counter_bin') { summary = `CNT: ${s.count ?? 0}`; active = (s.count || 0) > 0; }
        else if (srcBlk.type === 'clock') { summary = s.out ? `CLK ON (${s.effSpeed || s.speed}x)` : `CLK OFF (${s.effSpeed || s.speed}x)`; active = !!s.out; }
        else if (srcBlk.type === 'scr_display') { summary = s.screenData && s.screenData.ready ? '画面 ON' : '画面 OFF'; active = !!(s.screenData && s.screenData.ready); }
        else if (s.result !== undefined) { summary = `結果: ${s.result}`; active = true; }
        else {
          const val = inp.blk;
          if (val && typeof val === 'object' && val.__kind === 'num') { summary = `値: ${val.value}`; active = true; }
          else if (val && typeof val === 'object' && val.__kind === 'text') { summary = val.text; active = true; }
          else if (val && typeof val === 'object' && val.__kind === 'color') { summary = val.color; active = true; }
          else if (val && typeof val === 'object' && val.__kind === 'screen') { summary = `画面 ${val.res ? val.res + 'x' + val.res : 'TXT'}`; active = !!val.ready; }
          else { summary = val ? 'ON (1)' : 'OFF (0)'; active = !!val; }
        }

        const svc = global.ComputerCreate.onlineService;
        if (svc) {
          svc.publishBlockSnapshot(inp.conn.roomId, st.channel || 'blk1', {
            type: srcBlk.type,
            name: st.targetName,
            color: def ? def.color : '#0284c7',
            summary: summary,
            active: active,
            state: srcBlk.state || {},
            inputValues: srcBlk.inputValues || {},
            outputValues: srcBlk.outputValues || {}
          });
        }
        return { ok: 1 };
      }
    },
    {
      type: 'net_block_recv',
      name: 'オンラインブロック受信',
      short: 'RX-BLK',
      category: 'online',
      color: '#0ea5e9',
      width: 244,
      height: 224,
      inputs: [{ id: 'conn', label: '接続' }],
      outputs: [{ id: 'active', label: '状態' }],
      description: '「オンラインブロック送信」から送られてきたブロックの状態と見た目をそのまま表示する。',
      initState: () => ({ channel: 'blk1', snap: null, active: false, lastRoomId: null }),
      evaluate: (inp, st) => {
        if (!inp.conn || inp.conn.__kind !== 'online') {
          st.active = false;
          st.snap = null;
          return { active: 0 };
        }
        st.active = true;
        st.lastRoomId = inp.conn.roomId;
        const svc = global.ComputerCreate.onlineService;
        const snap = svc ? svc.subscribeBlockSnapshot(inp.conn.roomId, st.channel || 'blk1') : null;
        st.snap = snap;
        return { active: snap && snap.active ? 1 : 0 };
      }
    },
    {
      type: 'net_temp_chat',
      name: 'オンライン一時チャット',
      short: 'T-CHAT',
      category: 'online',
      color: '#0284c7',
      width: 248,
      height: 214,
      inputs: [
        { id: 'conn', label: '接続' },
        { id: 'pwr', label: '電力' },
        { id: 'txt', label: '文字' }
      ],
      outputs: [{ id: 'newMsg', label: '新着' }],
      description: '「文字」ブロックで発言内容を指定し、「電力」ピンへ電気を流すと発言（最大20文字・最新10回まで保存、それ以前は自動削除）。',
      initState: () => ({ channel: 'tchat1', messages: [], prevPwr: 0, lastCountTs: 0, active: false, lastRoomId: null }),
      evaluate: (inp, st) => {
        if (!inp.conn || inp.conn.__kind !== 'online') {
          st.active = false;
          return { newMsg: 0 };
        }
        st.active = true;
        st.lastRoomId = inp.conn.roomId;
        const svc = global.ComputerCreate.onlineService;
        const pwr = inp.pwr ? 1 : 0;
        if (pwr && !st.prevPwr && svc) {
          const extText = (inp.txt && typeof inp.txt === 'object' && inp.txt.__kind === 'text') ? inp.txt.text : '';
          const msg = String(extText || '').trim().slice(0, 20);
          if (msg) {
            svc.postTempChat(inp.conn.roomId, st.channel || 'tchat1', msg);
          }
        }
        st.prevPwr = pwr;

        const list = svc ? svc.subscribeTempChat(inp.conn.roomId, st.channel || 'tchat1') : [];
        st.messages = list;
        const latestTs = list.length > 0 ? list[list.length - 1].ts : 0;
        let isNew = 0;
        if (latestTs && latestTs !== st.lastCountTs) {
          st.lastCountTs = latestTs;
          isNew = 1;
        }
        return { newMsg: isNew };
      }
    }
  ];

  const BLOCK_MAP = {};
  BLOCK_DEFS.forEach((def) => {
    BLOCK_MAP[def.type] = def;
  });

  global.ComputerCreate.CATEGORIES = CATEGORIES;
  global.ComputerCreate.BLOCK_DEFS = BLOCK_DEFS;
  global.ComputerCreate.BLOCK_MAP = BLOCK_MAP;
})(window);
