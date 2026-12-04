/**
 * コンピュータークリエイト - インタラクティブチュートリアル & サンプル回路集
 */
(function (global) {
  'use strict';

  global.ComputerCreate = global.ComputerCreate || {};

  const TUTORIALS = [
    // =========================================================
    // Page 1〜5：操作方法の説明
    // =========================================================
    {
      id: 1,
      title: '【操作1/5】ブロックの出し方（ドラッグ＆ドロップ）',
      summary: '左側にある「ブロック一覧」から好きなブロックを左クリックしたまま右側のボードへ引っ張って（ドラッグして）離すと、その場所にブロックを配置できます。検索ボックスでブロック名を探すこともできます！',
      hint: '押しただけでは配置されません。左パレットからボード上まで引っ張って離してみましょう。読み終えたら「次へ ▶」を押してください。',
      check: () => false,
      solution: null
    },
    {
      id: 2,
      title: '【操作2/5】電線のつなぎ方',
      summary: 'ブロックの右側にある丸が「出力ピン」、左側にある丸が「入力ピン」です。出力ピンから入力ピン（または逆方向）へドラッグすると電線でつながります。電気が流れると電線が緑色に光ります！',
      hint: '1つの出力ピンから複数のブロックへ分岐してつなぐこともできます。ピンにカーソルを合わせると白く光ります。',
      check: () => false,
      solution: null
    },
    {
      id: 3,
      title: '【操作3/5】右クリックメニュー・画面移動・拡大縮小',
      summary: 'ブロックの上で右クリックするとメニューが開き「📋 複製」「🗑️ 削除」ができます。電線の右クリックやDeleteキーでも削除可能。何もない場所をドラッグすると画面移動、マウスホイールで拡大・縮小できます。',
      hint: '迷子になったら上部の「🎯 視点」ボタンで中央に戻れます。ブロック本体をドラッグすれば自由に位置を動かせます。',
      check: () => false,
      solution: null
    },
    {
      id: 4,
      title: '【操作4/5】左下の「ブロック情報・設定」パネル',
      summary: 'ボード上のブロックをクリックして選択すると、左下のパネルに専用の設定が表示されます。「数値」「色ブロック」「画面画素数」「画面文字表示」「コメント」「テキストファイル」「画像ブロック」などはここで細かく設定できます。',
      hint: 'スイッチ・クロック・数値・色ブロックなどは、ブロック本体をクリックすることでも素早く値を切り替えられます。',
      check: () => false,
      solution: null
    },
    {
      id: 5,
      title: '【操作5/5】実行・速度変更・保存・サンプル回路',
      summary: '上部ツールバーから「⏸️ 実行/一時停止」「⏭️ 1ステップ」「低速/標準/高速」を切り替えられます。「💾 保存」「📂 読込」で回路を保存でき、「📦 サンプル回路」から完成例をすぐ試すこともできます！',
      hint: '操作説明はこれで完了です！「次へ ▶」を押して、実践レッスンに挑戦しましょう！',
      check: () => false,
      solution: null
    },

    // =========================================================
    // Page 6〜20：実践レッスン
    // =========================================================
    {
      id: 6,
      title: '実践1：電源とLEDを電線でつなごう',
      summary: '左のパレットから「電源」と「LEDランプ」を引っ張って配置し、出力ピン(1)から入力ピン(IN)へ電線でつないでLEDを点灯させましょう。',
      hint: '①「電源」をドラッグ配置 → ②「LEDランプ」をドラッグ配置 → ③電源の右側丸ピンからLEDの左側丸ピンへドラッグ！',
      check: (sim) => {
        const hasPower = sim.blocks.some((b) => b.type === 'power');
        const litLed = sim.blocks.some((b) => b.type === 'led' && b.state.on);
        return hasPower && litLed && sim.wires.length >= 1;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 140, y: 180 },
          { id: 'b_2', type: 'led', x: 360, y: 178 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'in' }
        ]
      }
    },
    {
      id: 7,
      title: '実践2：ANDゲートで条件判定を作ろう',
      summary: '「スイッチ」2つ、「AND」1つ、「LEDランプ」1つをつなぎ、両方のスイッチをクリックしてONにしてLEDを点灯させましょう。',
      hint: 'ANDは入力AとBが両方1(ON)のときだけ1を出力します。',
      check: (sim) => {
        const hasAnd = sim.blocks.some((b) => b.type === 'and' && b.outputValues.out === 1);
        const litLed = sim.blocks.some((b) => b.type === 'led' && b.state.on);
        return hasAnd && litLed;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'switch', x: 100, y: 120, state: { on: true } },
          { id: 'b_2', type: 'switch', x: 100, y: 220, state: { on: true } },
          { id: 'b_3', type: 'and', x: 290, y: 165 },
          { id: 'b_4', type: 'led', x: 470, y: 170 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'a' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'b' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'in' }
        ]
      }
    },
    {
      id: 8,
      title: '実践3：NOTゲートで信号を反転しよう',
      summary: '「スイッチ」(OFFのまま) →「NOT」→「LEDランプ」をつないで、入力が0のときにLEDが点灯する反転回路を作りましょう。',
      hint: 'NOTは0を1に、1を0に変えます。スイッチをOFFにするとLEDが光ります。',
      check: (sim) => {
        const notOn = sim.blocks.some((b) => b.type === 'not' && b.outputValues.out === 1);
        const litLed = sim.blocks.some((b) => b.type === 'led' && b.state.on);
        return notOn && litLed;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'switch', x: 100, y: 170, state: { on: false } },
          { id: 'b_2', type: 'not', x: 280, y: 170 },
          { id: 'b_3', type: 'led', x: 450, y: 170 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'a' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'in' }
        ]
      }
    },
    {
      id: 9,
      title: '実践4：XORゲートをマスターしよう',
      summary: '「XOR」は2つの入力が違うときだけ1になります。スイッチ2つとXOR、LEDをつなぎ、片方だけONにしてLEDを光らせましょう。',
      hint: '片方ON・片方OFFならLEDが点灯し、両方ONにすると消えます。',
      check: (sim) => {
        const hasXorOn = sim.blocks.some((b) => b.type === 'xor' && b.outputValues.out === 1);
        const litLed = sim.blocks.some((b) => b.type === 'led' && b.state.on);
        return hasXorOn && litLed;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'switch', x: 100, y: 120, state: { on: true } },
          { id: 'b_2', type: 'switch', x: 100, y: 220, state: { on: false } },
          { id: 'b_3', type: 'xor', x: 290, y: 165 },
          { id: 'b_4', type: 'led', x: 470, y: 170 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'a' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'b' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'in' }
        ]
      }
    },
    {
      id: 10,
      title: '実践5：遮断ブロックで電気を止めよう',
      summary: '「電源」→「遮断」→「LEDランプ」をつなぎ、遮断ブロックで電気を止めてLEDを消灯させましょう（本体クリックで通電/遮断切替）。',
      hint: '遮断ブロックが「⛔ 遮断中」の状態で電源とLEDがつながっていればクリアです。',
      check: (sim) => {
        const hasPower = sim.blocks.some((b) => b.type === 'power');
        const cut = sim.blocks.some((b) => b.type === 'blocker' && b.state.activeCut);
        const ledOff = sim.blocks.some((b) => b.type === 'led' && !b.state.on);
        return hasPower && cut && ledOff && sim.wires.length >= 2;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 80, y: 175 },
          { id: 'b_2', type: 'blocker', x: 260, y: 165, state: { blocked: true } },
          { id: 'b_3', type: 'led', x: 450, y: 172 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'in' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'in' }
        ]
      }
    },
    {
      id: 11,
      title: '実践6：2進数カウントと7セグ数値表示',
      summary: '「クロック」→「2進数カウント」→「7セグ数値表示」のB0〜B3をつないで、自動で0〜Fまでカウントアップさせましょう！',
      hint: 'B0→B0、B1→B1、B2→B2、B3→B3 と4本つなぐと赤い7セグ数字が増え始めます。',
      check: (sim) => {
        const cnt = sim.blocks.find((b) => b.type === 'counter_bin' && b.state.count >= 2);
        const seg = sim.blocks.find((b) => b.type === 'seg7' && b.state.value >= 2);
        return !!(cnt && seg);
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'clock', x: 80, y: 160, state: { speed: 2, out: 0 } },
          { id: 'b_2', type: 'counter_bin', x: 260, y: 150 },
          { id: 'b_3', type: 'seg7', x: 480, y: 150 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'clk' },
          { fromBlockId: 'b_2', fromPin: 'b0', toBlockId: 'b_3', toPin: 'b0' },
          { fromBlockId: 'b_2', fromPin: 'b1', toBlockId: 'b_3', toPin: 'b1' },
          { fromBlockId: 'b_2', fromPin: 'b2', toBlockId: 'b_3', toPin: 'b2' },
          { fromBlockId: 'b_2', fromPin: 'b3', toBlockId: 'b_3', toPin: 'b3' }
        ]
      }
    },
    {
      id: 12,
      title: '実践7：2進数文字変換で「A」を表示しよう',
      summary: '「2進数文字変換」の B6(64) と B0(1) に「電源」をつないで、64+1=65（ASCII文字「A」）を表示させましょう！',
      hint: '電源から B0(1) と B6(64) へ2本の電線をつなぎます。',
      check: (sim) => {
        return sim.blocks.some((b) => b.type === 'bin_to_char' && b.state.char === 'A');
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 120, y: 190 },
          { id: 'b_2', type: 'bin_to_char', x: 330, y: 130 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'b0' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'b6' }
        ]
      }
    },
    {
      id: 13,
      title: '実践8：数値ブロックと足し算(+)で計算しよう',
      summary: '「数値」2つを「足し算 (+)」の「数A」「数B」につなぎ、「結果」を「テキスト画面（最大50文字）」の「数値」ピンへつないで計算結果を表示しましょう！',
      hint: '数値ブロックを選択すると左下パネルで好きな数字を入力できます。',
      check: (sim) => {
        const add = sim.blocks.some((b) => b.type === 'math_add' && b.state.result > 0);
        const disp = sim.blocks.some((b) => b.type === 'text_screen' && b.state.liveNum !== null && b.state.liveNum > 0);
        return add && disp;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'number_val', x: 60, y: 100, state: { value: 7 } },
          { id: 'b_2', type: 'number_val', x: 60, y: 200, state: { value: 5 } },
          { id: 'b_3', type: 'math_add', x: 240, y: 90 },
          { id: 'b_4', type: 'text_screen', x: 450, y: 80 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'val', toBlockId: 'b_3', toPin: 'numA' },
          { fromBlockId: 'b_2', fromPin: 'val', toBlockId: 'b_3', toPin: 'numB' },
          { fromBlockId: 'b_3', fromPin: 'numOut', toBlockId: 'b_4', toPin: 'num' }
        ]
      }
    },
    {
      id: 14,
      title: '実践9：計算ブロックでクロック速度を操ろう',
      summary: '「数値」2つ →「掛け算 (×)」→「クロック(数値)」→「LEDランプ」をつないで、計算結果でクロックの点滅速度を変えてみましょう！',
      hint: '掛け算(×)の「結果」ピンをクロックの「数値」ピンへつなぎます。',
      check: (sim) => {
        const mul = sim.blocks.some((b) => b.type === 'math_mul' && b.state.result >= 2);
        const clk = sim.blocks.some((b) => b.type === 'clock' && b.state.effSpeed >= 2);
        const hasWire = sim.wires.some((w) => {
          const dst = sim.getBlock(w.toBlockId);
          return dst && dst.type === 'clock' && w.toPin === 'spd';
        });
        return mul && clk && hasWire;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'number_val', x: 40, y: 100, state: { value: 2 } },
          { id: 'b_2', type: 'number_val', x: 40, y: 200, state: { value: 3 } },
          { id: 'b_3', type: 'math_mul', x: 210, y: 90 },
          { id: 'b_4', type: 'clock', x: 420, y: 140 },
          { id: 'b_5', type: 'led', x: 600, y: 144 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'val', toBlockId: 'b_3', toPin: 'numA' },
          { fromBlockId: 'b_2', fromPin: 'val', toBlockId: 'b_3', toPin: 'numB' },
          { fromBlockId: 'b_3', fromPin: 'numOut', toBlockId: 'b_4', toPin: 'spd' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_5', toPin: 'in' }
        ]
      }
    },
    {
      id: 15,
      title: '実践10：色ブロックで画面の色を指定しよう',
      summary: '「色ブロック」を「画面背景」の「色」ピンにつないで背景色を設定しましょう！色ブロックは画面操作・画面移動・画面文字表示の「色」ピンにも使えます。',
      hint: '色ブロックを選んで左下のカラーピッカーで好きな色に変え、画面背景の「色」ピンへつなぎます。',
      check: (sim) => {
        return sim.wires.some((w) => {
          const src = sim.getBlock(w.fromBlockId);
          const dst = sim.getBlock(w.toBlockId);
          return src && dst && src.type === 'color_val' && w.toPin === 'col';
        });
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 40, y: 120 },
          { id: 'b_2', type: 'scr_prep', x: 180, y: 116 },
          { id: 'b_3', type: 'color_val', x: 180, y: 210, state: { color: '#ec4899' } },
          { id: 'b_4', type: 'scr_bg', x: 350, y: 140 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_4', toPin: 'in' },
          { fromBlockId: 'b_3', fromPin: 'col', toBlockId: 'b_4', toPin: 'col' }
        ]
      }
    },
    {
      id: 16,
      title: '実践11：画面に文字を表示しよう（文字・数値・色ピン）',
      summary: '「画面文字表示」には「文字」「数値」「色」ブロックをそれぞれの専用ピンへ接続して表示内容・大きさ・色を指定します！',
      hint: '電源→文字ブロック→画面文字表示(文字)とつなぎ、さらに数値ブロック(大きさ)・色ブロック(色)をつなぐと画面に表示されます。',
      check: (sim) => {
        return sim.blocks.some(
          (b) =>
            b.type === 'scr_display' &&
            b.state.screenData &&
            b.state.screenData.layers.some((l) => l.kind === 'text' && l.text)
        );
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 20, y: 120 },
          { id: 'b_2', type: 'scr_prep', x: 140, y: 116 },
          { id: 'b_3', type: 'color_val', x: 140, y: 210, state: { color: '#1e3a8a' } },
          { id: 'b_4', type: 'scr_bg', x: 290, y: 130 },
          { id: 'b_5', type: 'text_val', x: 290, y: 230, state: { text: 'HELLO!' } },
          { id: 'b_6', type: 'number_val', x: 290, y: 315, state: { value: 6 } },
          { id: 'b_7', type: 'color_val', x: 290, y: 395, state: { color: '#fde047' } },
          { id: 'b_8', type: 'scr_text', x: 470, y: 160 },
          { id: 'b_9', type: 'scr_compose', x: 650, y: 140 },
          { id: 'b_10', type: 'scr_display', x: 820, y: 80 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_5', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_4', toPin: 'in' },
          { fromBlockId: 'b_3', fromPin: 'col', toBlockId: 'b_4', toPin: 'col' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_8', toPin: 'in' },
          { fromBlockId: 'b_5', fromPin: 'out', toBlockId: 'b_8', toPin: 'txt' },
          { fromBlockId: 'b_6', fromPin: 'val', toBlockId: 'b_8', toPin: 'sizeNum' },
          { fromBlockId: 'b_7', fromPin: 'col', toBlockId: 'b_8', toPin: 'col' },
          { fromBlockId: 'b_8', fromPin: 'out', toBlockId: 'b_9', toPin: 'in1' },
          { fromBlockId: 'b_9', fromPin: 'out', toBlockId: 'b_10', toPin: 'in' }
        ]
      }
    },
    {
      id: 17,
      title: '実践12：画面画素数と画面移動でアニメーション',
      summary: '「画面背景」→「画面画素数」(3x3〜25x25)→「画面移動」→「画面完成」→「画面」をつないでドットを動かしましょう！',
      hint: '画面移動を選択すると左下パネルで色・大きさ・移動パターン（左右/上下/跳ね返り/周回）を変更できます。',
      check: (sim) => {
        return sim.blocks.some(
          (b) =>
            b.type === 'scr_display' &&
            b.state.screenData &&
            b.state.screenData.res >= 3 &&
            b.state.screenData.layers.some((l) => l.kind === 'pixel')
        );
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 20, y: 160 },
          { id: 'b_2', type: 'scr_prep', x: 140, y: 156 },
          { id: 'b_3', type: 'scr_bg', x: 280, y: 154, state: { bgColor: '#0f172a' } },
          { id: 'b_4', type: 'scr_res', x: 430, y: 154, state: { res: 11 } },
          { id: 'b_5', type: 'scr_move', x: 590, y: 146, state: { color: '#facc15', size: 2, pattern: 'bounce', x: 1, y: 2, dx: 1, dy: 1, prevClk: 0, lastTick: 0 } },
          { id: 'b_6', type: 'scr_compose', x: 750, y: 130 },
          { id: 'b_7', type: 'scr_display', x: 910, y: 80 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'in' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'in' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_5', toPin: 'in' },
          { fromBlockId: 'b_5', fromPin: 'out', toBlockId: 'b_6', toPin: 'in1' },
          { fromBlockId: 'b_6', fromPin: 'out', toBlockId: 'b_7', toPin: 'in' }
        ]
      }
    },
    {
      id: 18,
      title: '実践13：画面操作でドットを操作しよう',
      summary: '「画面画素数」→「画面操作」→「画面完成」→「画面」をつなぎ、上下左右ピンにプッシュボタンをつないでドットを動かしましょう！',
      hint: '「画面操作」と「画面移動」の両方を「画面完成」の入力1・入力2につなぐとミニゲームも作れます！',
      check: (sim) => {
        const hasCtrl = sim.blocks.some((b) => b.type === 'scr_ctrl');
        const hasDisp = sim.blocks.some(
          (b) =>
            b.type === 'scr_display' &&
            b.state.screenData &&
            b.state.screenData.layers.some((l) => l.kind === 'pixel')
        );
        return hasCtrl && hasDisp;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 20, y: 100 },
          { id: 'b_2', type: 'scr_prep', x: 140, y: 96 },
          { id: 'b_3', type: 'scr_bg', x: 280, y: 94, state: { bgColor: '#14532d' } },
          { id: 'b_4', type: 'scr_res', x: 430, y: 94, state: { res: 9 } },
          { id: 'b_5', type: 'button', x: 430, y: 190 },
          { id: 'b_6', type: 'button', x: 430, y: 260 },
          { id: 'b_7', type: 'scr_ctrl', x: 600, y: 120, state: { color: '#38bdf8', size: 1, x: 4, y: 4, stepTick: 0 } },
          { id: 'b_8', type: 'scr_compose', x: 760, y: 120 },
          { id: 'b_9', type: 'scr_display', x: 920, y: 70 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'in' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'in' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_7', toPin: 'in' },
          { fromBlockId: 'b_5', fromPin: 'out', toBlockId: 'b_7', toPin: 'left' },
          { fromBlockId: 'b_6', fromPin: 'out', toBlockId: 'b_7', toPin: 'right' },
          { fromBlockId: 'b_7', fromPin: 'out', toBlockId: 'b_8', toPin: 'in1' },
          { fromBlockId: 'b_8', fromPin: 'out', toBlockId: 'b_9', toPin: 'in' }
        ]
      }
    },
    {
      id: 19,
      title: '実践14：コメントブロックで回路にメモを残そう',
      summary: '「コメント」ブロックをボードに配置してみましょう！何にも接続できないメモ専用ブロックで、最大50文字まで書き込めます。長文は「テキストファイル」ブロック(最大500文字)が便利です。',
      hint: '「コメント」ブロックをパレットからボードへドラッグして配置し、左下パネルでメモを書いてみましょう。',
      check: (sim) => {
        return sim.blocks.some((b) => b.type === 'comment_box');
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'comment_box', x: 200, y: 150, state: { comment: 'ここに回路のメモを書けます！' } }
        ],
        wires: []
      }
    },
    {
      id: 20,
      title: '実践15：「バッファ / 分岐」で電気の状態を保存＆4分岐',
      summary: '「バッファ / 分岐」は入力に電気が入ると状態を保存しながら4つの出力ピンへ同時に分岐します！電源→バッファ/分岐→LED×2をつないで試しましょう。',
      hint: '入力が切れても状態が保存され続けます。本体をクリックすると保存がリセットされます。',
      check: (sim) => {
        const buf = sim.blocks.some((b) => b.type === 'buffer' && b.state.savedVal);
        const litCount = sim.blocks.filter((b) => b.type === 'led' && b.state.on).length;
        return buf && litCount >= 2;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 60, y: 150 },
          { id: 'b_2', type: 'buffer', x: 220, y: 130 },
          { id: 'b_3', type: 'led', x: 420, y: 110 },
          { id: 'b_4', type: 'led', x: 420, y: 190 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'a' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'in' },
          { fromBlockId: 'b_2', fromPin: 'o2', toBlockId: 'b_4', toPin: 'in' }
        ]
      }
    },
    {
      id: 21,
      title: '実践16：オンライン接続・送信・受信の基本',
      summary: '「電源」→「オンライン接続」をつなぎ、「オンライン送信」と「オンライン受信」を接続してみましょう！同じルームID＆チャンネル同士で電気・数値・色・文字を送受信できます。',
      hint: 'オンラインブロックを削除すると、セキュリティと整理のためデータベースから該当ルームが自動削除されます。',
      check: (sim) => {
        const tx = sim.blocks.some((b) => b.type === 'net_send' && b.state.active);
        const rx = sim.blocks.some((b) => b.type === 'net_recv' && b.state.active && b.outputValues.out);
        return tx && rx;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 40, y: 120 },
          { id: 'b_2', type: 'net_connect', x: 180, y: 110, state: { roomId: 'tut_room' } },
          { id: 'b_3', type: 'switch', x: 180, y: 215, state: { on: true } },
          { id: 'b_4', type: 'net_send', x: 380, y: 110, state: { channel: 'ch1' } },
          { id: 'b_5', type: 'net_recv', x: 380, y: 220, state: { channel: 'ch1' } },
          { id: 'b_6', type: 'led', x: 570, y: 230 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'conn', toBlockId: 'b_4', toPin: 'conn' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'in' },
          { fromBlockId: 'b_2', fromPin: 'conn', toBlockId: 'b_5', toPin: 'conn' },
          { fromBlockId: 'b_5', fromPin: 'out', toBlockId: 'b_6', toPin: 'in' }
        ]
      }
    },
    {
      id: 22,
      title: '実践17：オンラインブロック送信・受信で状態共有',
      summary: '「オンラインブロック送信」の「対象」ピンにスイッチや数値ブロックをつなぎ、「オンラインブロック受信」で相手ブロックの見た目と状態をそのまま表示させましょう！',
      hint: 'オンラインブロック受信のモニターに相手のブロック名とリアルタイム状態（ON/OFFや数値）が表示されます。',
      check: (sim) => {
        return sim.blocks.some((b) => b.type === 'net_block_recv' && b.state.snap && b.state.snap.name);
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 30, y: 110 },
          { id: 'b_2', type: 'net_connect', x: 160, y: 100, state: { roomId: 'tut_blk' } },
          { id: 'b_3', type: 'switch', x: 160, y: 210, state: { on: true } },
          { id: 'b_4', type: 'net_block_send', x: 350, y: 100, state: { channel: 'blk1' } },
          { id: 'b_5', type: 'net_block_recv', x: 560, y: 100, state: { channel: 'blk1' } }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'conn', toBlockId: 'b_4', toPin: 'conn' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'blk' },
          { fromBlockId: 'b_2', fromPin: 'conn', toBlockId: 'b_5', toPin: 'conn' }
        ]
      }
    },
    {
      id: 23,
      title: '実践18：オンライン一時チャット（文字＋電力で発言）',
      summary: '「オンライン一時チャット」は「文字」ブロックで発言内容（最大20文字）を決め、「電力」ピンへ電気を流すと発言します。履歴は最新10件のみ保存されます！',
      hint: '電源→文字ブロック→一時チャット(文字)、さらに電源/ボタン→一時チャット(電力)をつなぐと発言が記録されます。',
      check: (sim) => {
        return sim.blocks.some((b) => b.type === 'net_temp_chat' && Array.isArray(b.state.messages) && b.state.messages.length >= 1);
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 30, y: 120 },
          { id: 'b_2', type: 'net_connect', x: 170, y: 80, state: { roomId: 'tut_chat' } },
          { id: 'b_3', type: 'text_val', x: 170, y: 200, state: { text: 'ヤッホー!' } },
          { id: 'b_4', type: 'net_temp_chat', x: 370, y: 80, state: { channel: 'tchat1' } }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'conn', toBlockId: 'b_4', toPin: 'conn' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_4', toPin: 'pwr' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'txt' }
        ]
      }
    },
    {
      id: 24,
      title: '実践19：使いにくい上級ブロックのコツ（MUX・RAM・レジスタ）',
      summary: '「マルチプレクサ (2:1)」は SEL=0でA、SEL=1でBを選ぶ切替器です。スイッチでSELを切り替え、A(電源)とB(GND)の信号を選んでLEDに出力してみましょう！',
      hint: 'ミニRAMは「A0,A1で番地を選び、WE=1の瞬間だけD0〜D3を保存」、4bitレジスタは「CLKが0→1になる瞬間にD0〜D3を記憶」するのがコツです。',
      check: (sim) => {
        const mux = sim.blocks.some((b) => b.type === 'mux2' && b.outputValues.out === 1);
        const led = sim.blocks.some((b) => b.type === 'led' && b.state.on);
        return mux && led;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 60, y: 90 },
          { id: 'b_2', type: 'ground', x: 60, y: 165 },
          { id: 'b_3', type: 'switch', x: 60, y: 240, state: { on: false } },
          { id: 'b_4', type: 'mux2', x: 250, y: 140 },
          { id: 'b_5', type: 'led', x: 440, y: 155 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_4', toPin: 'a' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_4', toPin: 'b' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'sel' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_5', toPin: 'in' }
        ]
      }
    },
    {
      id: 25,
      title: '実践20：ループブロックで繰り返し処理を作ろう',
      summary: '「ループ」は電源につながれている間、スタート→回路→フィニッシュの順で繰り返し実行します！電源→ループ→カウントをつないで自動でカウントアップさせましょう。',
      hint: '電源→ループ(電源)、ループ(スタート)→カウント(CLK)＆ループ(フィニッシュ)へつなぐと繰り返し動きます。',
      check: (sim) => {
        const lp = sim.blocks.some((b) => b.type === 'loop_block' && b.state.loops >= 2);
        const cnt = sim.blocks.some((b) => b.type === 'counter_dec' && b.state.count >= 2);
        return lp && cnt;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 50, y: 140 },
          { id: 'b_2', type: 'loop_block', x: 200, y: 130 },
          { id: 'b_3', type: 'counter_dec', x: 410, y: 130 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'start', toBlockId: 'b_3', toPin: 'clk' },
          { fromBlockId: 'b_2', fromPin: 'start', toBlockId: 'b_2', toPin: 'finish' }
        ]
      }
    },
    {
      id: 26,
      title: '実践21：操作ブロックで上下左右＆数値加減をしよう',
      summary: '「操作」ブロックには上下左右ボタンがついています。画面操作ブロックへ繋ぐほか、「数値」ピンを数値系ブロックに繋ぐと▲で+1・▼で-1になります！',
      hint: '操作(数値) → テキスト画面(値/文) または 数値(操作) に繋いで、ブロック上の▲・▼ボタンを押してみましょう。',
      check: (sim) => {
        return sim.blocks.some((b) => b.type === 'ctrl_pad') && sim.wires.some((w) => {
          const src = sim.getBlock(w.fromBlockId);
          return src && src.type === 'ctrl_pad';
        });
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'ctrl_pad', x: 80, y: 120, state: { up: false, down: false, left: false, right: false, value: 3, seq: 3, lastDelta: 1 } },
          { id: 'b_2', type: 'number_val', x: 300, y: 150 },
          { id: 'b_3', type: 'text_screen', x: 480, y: 80 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'num', toBlockId: 'b_2', toPin: 'ctrl' },
          { fromBlockId: 'b_2', fromPin: 'val', toBlockId: 'b_3', toPin: 'num' }
        ]
      }
    },
    {
      id: 27,
      title: '実践22：変数シリーズ①「変数作成」で変数を作ろう',
      summary: '「変数作成」に電源と文字ブロック(変数名)をつないで変数を作りましょう！このブロックを削除すると、作った変数も自動で削除されます。',
      hint: '電源→文字ブロック(名前例: score)→変数作成(変数名)、さらに電源→変数作成(電源)へつなぎます。',
      check: (sim) => {
        return sim.blocks.some((b) => b.type === 'var_create' && b.state.active && b.state.varName);
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 50, y: 120 },
          { id: 'b_2', type: 'text_val', x: 190, y: 200, state: { text: 'score' } },
          { id: 'b_3', type: 'var_create', x: 390, y: 120 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'pwr' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'nameTxt' }
        ]
      }
    },
    {
      id: 28,
      title: '実践23：変数シリーズ②「変数」＆「変数内容変更」',
      summary: '「変数」ブロックは電源不要で、右下設定から作成済み変数を呼び出せます。「変数内容変更」を「変数」につなぎ、数値や文字を書き込んでテキスト画面に表示しましょう！',
      hint: '変数ブロック → 変数内容変更(変数)、数値ブロック → 変数内容変更(内容) とつなぐと、変数の中身が維持され他の場所でも使えます。',
      check: (sim) => {
        const setOk = sim.blocks.some((b) => b.type === 'var_set' && b.state.updated);
        const refOk = sim.blocks.some((b) => b.type === 'var_ref' && b.state.exists);
        return setOk && refOk;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 30, y: 60 },
          { id: 'b_2', type: 'text_val', x: 160, y: 130, state: { text: 'hp' } },
          { id: 'b_3', type: 'var_create', x: 350, y: 60 },
          { id: 'b_4', type: 'var_ref', x: 30, y: 240, state: { varName: 'hp' } },
          { id: 'b_5', type: 'number_val', x: 30, y: 340, state: { value: 99 } },
          { id: 'b_6', type: 'var_set', x: 240, y: 250 },
          { id: 'b_7', type: 'text_screen', x: 460, y: 210 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'pwr' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'nameTxt' },
          { fromBlockId: 'b_4', fromPin: 'val', toBlockId: 'b_6', toPin: 'target' },
          { fromBlockId: 'b_5', fromPin: 'val', toBlockId: 'b_6', toPin: 'val' },
          { fromBlockId: 'b_4', fromPin: 'val', toBlockId: 'b_7', toPin: 'num' }
        ]
      }
    },
    {
      id: 29,
      title: '実践24：変数×ループ×画面シリーズの活用テクニック',
      summary: '変数は値がずっと維持されるため、ループ内のスコア保存や、画面シリーズの色・文字・画素数の切り替えスイッチとしても活躍します！複数箇所に「変数」ブロックを置いて共有できます。',
      hint: '「変数作成」は1つだけでOK。同じ変数名を選んだ「変数」ブロックを何個でも置いて回路のあちこちへ値を配れます。',
      check: () => false,
      solution: null
    },
    {
      id: 30,
      title: '実践25：コンピュータークリエイト 2.5 マスター！（最終ページ）',
      summary: '全30ページ完走おめでとうございます！論理ゲート・四則演算・バッファ/分岐・ループ・操作・変数シリーズ・画面シリーズ・オンラインシリーズを組み合わせて、あなただけのコンピューターを完成させましょう！',
      hint: 'チュートリアルは全30ページ固定です。いつでも「🎓 チュートリアル」ボタンから復習できます。',
      check: () => false,
      solution: null
    }
  ];

  const SAMPLES = [
    {
      id: 'half_adder_gates',
      name: '🧮 XOR＋ANDで作る半加算器',
      description: 'XORとANDを組み合わせて1bitの足し算（和と繰り上がり）を実現する基本計算回路。',
      data: {
        blocks: [
          { id: 'b_1', type: 'switch', x: 80, y: 120, state: { on: true } },
          { id: 'b_2', type: 'switch', x: 80, y: 240, state: { on: true } },
          { id: 'b_3', type: 'xor', x: 280, y: 115 },
          { id: 'b_4', type: 'and', x: 280, y: 235 },
          { id: 'b_5', type: 'led', x: 470, y: 120 },
          { id: 'b_6', type: 'led', x: 470, y: 240 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'a' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'b' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_4', toPin: 'a' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_4', toPin: 'b' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_5', toPin: 'in' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_6', toPin: 'in' }
        ]
      }
    },
    {
      id: 'binary_counter_system',
      name: '⏱️ 2進数カウント＋10進カウント＋7セグ',
      description: 'クロックで2進数カウントと10進カウントを同時に動かし、7セグとLEDへリアルタイム表示。',
      data: {
        blocks: [
          { id: 'b_1', type: 'clock', x: 60, y: 170, state: { speed: 2, out: 0 } },
          { id: 'b_2', type: 'button', x: 60, y: 270 },
          { id: 'b_3', type: 'counter_bin', x: 250, y: 120 },
          { id: 'b_4', type: 'counter_dec', x: 250, y: 275 },
          { id: 'b_5', type: 'seg7', x: 470, y: 120 },
          { id: 'b_6', type: 'led', x: 470, y: 285 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'clk' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'rst' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_4', toPin: 'clk' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_4', toPin: 'rst' },
          { fromBlockId: 'b_3', fromPin: 'b0', toBlockId: 'b_5', toPin: 'b0' },
          { fromBlockId: 'b_3', fromPin: 'b1', toBlockId: 'b_5', toPin: 'b1' },
          { fromBlockId: 'b_3', fromPin: 'b2', toBlockId: 'b_5', toPin: 'b2' },
          { fromBlockId: 'b_3', fromPin: 'b3', toBlockId: 'b_5', toPin: 'b3' },
          { fromBlockId: 'b_4', fromPin: 'carry', toBlockId: 'b_6', toPin: 'in' }
        ]
      }
    },
    {
      id: 'ascii_text_computer',
      name: '🖥️ 自動アルファベット表示コンピューター',
      description: '電源(64)＋2進数カウント(0〜15)を「2進数文字変換」と「テキスト画面」につなぎ、文字を自動生成して画面に打ち出す！',
      data: {
        blocks: [
          { id: 'b_1', type: 'clock', x: 50, y: 130, state: { speed: 2, out: 0 } },
          { id: 'b_2', type: 'power', x: 50, y: 260 },
          { id: 'b_3', type: 'counter_bin', x: 220, y: 120 },
          { id: 'b_4', type: 'bin_to_char', x: 430, y: 80 },
          { id: 'b_5', type: 'text_screen', x: 650, y: 120 },
          { id: 'b_6', type: 'button', x: 440, y: 290 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'clk' },
          { fromBlockId: 'b_3', fromPin: 'b0', toBlockId: 'b_4', toPin: 'b0' },
          { fromBlockId: 'b_3', fromPin: 'b1', toBlockId: 'b_4', toPin: 'b1' },
          { fromBlockId: 'b_3', fromPin: 'b2', toBlockId: 'b_4', toPin: 'b2' },
          { fromBlockId: 'b_3', fromPin: 'b3', toBlockId: 'b_4', toPin: 'b3' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_4', toPin: 'b6' },
          { fromBlockId: 'b_3', fromPin: 'b0', toBlockId: 'b_5', toPin: 'b0' },
          { fromBlockId: 'b_3', fromPin: 'b1', toBlockId: 'b_5', toPin: 'b1' },
          { fromBlockId: 'b_3', fromPin: 'b2', toBlockId: 'b_5', toPin: 'b2' },
          { fromBlockId: 'b_3', fromPin: 'b3', toBlockId: 'b_5', toPin: 'b3' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_5', toPin: 'b6' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_5', toPin: 'clk' },
          { fromBlockId: 'b_6', fromPin: 'out', toBlockId: 'b_5', toPin: 'clr' }
        ]
      }
    },
    {
      id: 'nor_memory',
      name: '🧠 NORゲートで作る1bitメモリ回路',
      description: 'NORゲート2つをたすき掛けに接続して、ボタンを離しても状態を記憶し続けるフリップフロップ。',
      data: {
        blocks: [
          { id: 'b_1', type: 'button', x: 80, y: 120 },
          { id: 'b_2', type: 'button', x: 80, y: 240 },
          { id: 'b_3', type: 'nor', x: 280, y: 120 },
          { id: 'b_4', type: 'nor', x: 280, y: 240 },
          { id: 'b_5', type: 'led', x: 470, y: 124 },
          { id: 'b_6', type: 'led', x: 470, y: 244 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'a' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_3', toPin: 'b' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'a' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_4', toPin: 'b' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_5', toPin: 'in' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_6', toPin: 'in' }
        ]
      }
    }
  ];

  // チュートリアルは30ページ固定（30以上は増やさない）
  global.ComputerCreate.TUTORIALS = TUTORIALS.slice(0, 30);
  global.ComputerCreate.SAMPLES = SAMPLES;
})(window);
