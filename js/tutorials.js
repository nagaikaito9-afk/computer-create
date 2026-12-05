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
      title: '【操作4/5】右下の「ブロック情報・設定」パネル',
      summary: 'ボード上のブロックをクリックして選択すると、右下のパネルに専用設定が表示されます。「数値」「文字」「色ブロック」「変数」「コメント」「テキストファイル」「画像ブロック」などをここで編集できます。',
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
      title: '実践8：数値＋足し算(+)＋テキスト画面（何でも接続OK）',
      summary: '「数値」2つを「足し算 (+)」の「数A」「数B」につなぎ、「結果」を「テキスト画面」の「入力」ピンへつなぎましょう！テキスト画面はどんな出力ピンでも繋いで状態や文章を表示できます。',
      hint: '数値ブロックを選択すると右下パネルで好きな数字を入力できます。テキスト画面の「入力」は文字・数値・色・論理ゲート何でもOK！',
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
      title: '実践11：オブジェクト作成（0=文字）で画面に文字を表示しよう',
      summary: '「画面画素数」(最大50×50)→「オブジェクト作成」をつなぎ、オブジェクトタイプに数値「0」を接続すると文字タイプになります！さらに「オブジェクト」→「画面完成」→「画面」へつなぎましょう。',
      hint: 'オブジェクト作成は「画素数 > オブジェクトの大きさ」が必要です。タイプ0=文字、1=操作、2=移動、3以上はエラーになります！',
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
          { id: 'b_4', type: 'scr_bg', x: 280, y: 120 },
          { id: 'b_5', type: 'number_val', x: 280, y: 220, state: { value: 15 } },
          { id: 'b_6', type: 'scr_res', x: 430, y: 120 },
          { id: 'b_7', type: 'number_val', x: 430, y: 220, state: { value: 0 } },
          { id: 'b_8', type: 'text_val', x: 430, y: 310, state: { text: 'HELLO!' } },
          { id: 'b_9', type: 'number_val', x: 430, y: 400, state: { value: 5 } },
          { id: 'b_10', type: 'color_val', x: 430, y: 485, state: { color: '#fde047' } },
          { id: 'b_11', type: 'scr_obj_create', x: 600, y: 120, state: { objName: 'title', objType: 0, text: 'HELLO!', size: 5, color: '#fde047', effColor: '#fde047' } },
          { id: 'b_12', type: 'scr_obj', x: 830, y: 140, state: { objectName: 'title' } },
          { id: 'b_13', type: 'scr_compose', x: 1020, y: 140 },
          { id: 'b_14', type: 'scr_display', x: 1180, y: 90 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_4', toPin: 'in' },
          { fromBlockId: 'b_3', fromPin: 'col', toBlockId: 'b_4', toPin: 'col' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_6', toPin: 'in' },
          { fromBlockId: 'b_5', fromPin: 'val', toBlockId: 'b_6', toPin: 'num' },
          { fromBlockId: 'b_6', fromPin: 'out', toBlockId: 'b_11', toPin: 'in' },
          { fromBlockId: 'b_7', fromPin: 'val', toBlockId: 'b_11', toPin: 'objType' },
          { fromBlockId: 'b_8', fromPin: 'out', toBlockId: 'b_11', toPin: 'txt' },
          { fromBlockId: 'b_9', fromPin: 'val', toBlockId: 'b_11', toPin: 'sizeNum' },
          { fromBlockId: 'b_10', fromPin: 'col', toBlockId: 'b_11', toPin: 'col' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_12', toPin: 'showPwr' },
          { fromBlockId: 'b_12', fromPin: 'out', toBlockId: 'b_13', toPin: 'in1' },
          { fromBlockId: 'b_13', fromPin: 'out', toBlockId: 'b_14', toPin: 'in' }
        ]
      }
    },
    {
      id: 17,
      title: '実践12：オブジェクト作成（2=移動）でアニメーション',
      summary: 'オブジェクトタイプに数値「2」をつなぐと移動タイプになり、CLKピンが表示されます！作成したオブジェクトを「オブジェクト」ブロックで呼び出して動かしましょう。',
      hint: '画面画素数は最大50×50まで拡大可能！オブジェクトブロックの「表示電力」ピンで表示/非表示を切り替えられます（同じオブジェクトで1つまで）。',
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
          { id: 'b_1', type: 'power', x: 20, y: 120 },
          { id: 'b_2', type: 'scr_prep', x: 140, y: 116 },
          { id: 'b_3', type: 'scr_bg', x: 280, y: 114, state: { bgColor: '#0f172a' } },
          { id: 'b_4', type: 'number_val', x: 280, y: 215, state: { value: 20 } },
          { id: 'b_5', type: 'scr_res', x: 430, y: 114, state: { res: 20 } },
          { id: 'b_6', type: 'number_val', x: 430, y: 215, state: { value: 2 } },
          { id: 'b_7', type: 'number_val', x: 430, y: 300, state: { value: 2 } },
          { id: 'b_8', type: 'scr_obj_create', x: 600, y: 100, state: { objName: 'ball', objType: 2, color: '#facc15', effColor: '#facc15', size: 2, pattern: 'bounce', x: 2, y: 3, dx: 1, dy: 1, prevClk: 0, lastTick: 0 } },
          { id: 'b_9', type: 'scr_obj', x: 830, y: 140, state: { objectName: 'ball' } },
          { id: 'b_10', type: 'scr_compose', x: 1020, y: 140 },
          { id: 'b_11', type: 'scr_display', x: 1180, y: 80 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'in' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_5', toPin: 'in' },
          { fromBlockId: 'b_4', fromPin: 'val', toBlockId: 'b_5', toPin: 'num' },
          { fromBlockId: 'b_5', fromPin: 'out', toBlockId: 'b_8', toPin: 'in' },
          { fromBlockId: 'b_6', fromPin: 'val', toBlockId: 'b_8', toPin: 'objType' },
          { fromBlockId: 'b_7', fromPin: 'val', toBlockId: 'b_8', toPin: 'sizeNum' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_9', toPin: 'showPwr' },
          { fromBlockId: 'b_9', fromPin: 'out', toBlockId: 'b_10', toPin: 'in1' },
          { fromBlockId: 'b_10', fromPin: 'out', toBlockId: 'b_11', toPin: 'in' }
        ]
      }
    },
    {
      id: 18,
      title: '実践13：操作オブジェクト＋キーボード＋オブジェクト接触！',
      summary: 'オブジェクトタイプ「1」の操作オブジェクトに「キーボード」ブロックをつないで動かし、「オブジェクト接触」で2つのオブジェクトの当たり判定を作ってみましょう！',
      hint: '「キーボード」は右下設定で好きなキーを指定でき、押している間だけ電力が発生します。「オブジェクト接触」はA・Bが重なると電力が発生します！',
      check: (sim) => {
        const hasObj = sim.blocks.some((b) => b.type === 'scr_obj_create');
        const hasDisp = sim.blocks.some(
          (b) =>
            b.type === 'scr_display' &&
            b.state.screenData &&
            b.state.screenData.layers.some((l) => l.kind === 'pixel')
        );
        return hasObj && hasDisp;
      },
      solution: {
        blocks: [
          { id: 'b_1', type: 'power', x: 20, y: 90 },
          { id: 'b_2', type: 'scr_prep', x: 140, y: 86 },
          { id: 'b_3', type: 'scr_bg', x: 280, y: 84, state: { bgColor: '#14532d' } },
          { id: 'b_4', type: 'scr_res', x: 430, y: 84, state: { res: 12 } },
          { id: 'b_5', type: 'number_val', x: 430, y: 180, state: { value: 1 } },
          { id: 'b_6', type: 'keyboard_key', x: 430, y: 265, state: { key: 'ArrowLeft' } },
          { id: 'b_7', type: 'keyboard_key', x: 430, y: 350, state: { key: 'ArrowRight' } },
          { id: 'b_8', type: 'scr_obj_create', x: 600, y: 80, state: { objName: 'player', objType: 1, color: '#38bdf8', effColor: '#38bdf8', size: 2, x: 5, y: 5, stepTick: -10 } },
          { id: 'b_9', type: 'scr_obj', x: 830, y: 120, state: { objectName: 'player' } },
          { id: 'b_10', type: 'scr_compose', x: 1020, y: 120 },
          { id: 'b_11', type: 'scr_display', x: 1180, y: 70 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'in' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'in' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_8', toPin: 'in' },
          { fromBlockId: 'b_5', fromPin: 'val', toBlockId: 'b_8', toPin: 'objType' },
          { fromBlockId: 'b_6', fromPin: 'out', toBlockId: 'b_8', toPin: 'left' },
          { fromBlockId: 'b_7', fromPin: 'out', toBlockId: 'b_8', toPin: 'right' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_9', toPin: 'showPwr' },
          { fromBlockId: 'b_9', fromPin: 'out', toBlockId: 'b_10', toPin: 'in1' },
          { fromBlockId: 'b_10', fromPin: 'out', toBlockId: 'b_11', toPin: 'in' }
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
      hint: '文字ブロック(電気不要)→一時チャット(文字)、さらに電源/ボタン→一時チャット(電力)をつなぐと発言が記録されます。',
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
      summary: '「ループ」は電源につながれている間、スタートピンへ繰り返しパルスを送り続けます！電源→ループ→カウントをつないで自動でカウントアップさせましょう。',
      hint: '電源→ループ(電源)、ループ(スタート)→カウント(CLK)へつなぐだけで繰り返し動きます。回数指定したいときは「繰り返し回数指定」ブロックも便利です！',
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
          { fromBlockId: 'b_2', fromPin: 'start', toBlockId: 'b_3', toPin: 'clk' }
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
      hint: '文字ブロック(電気不要・名前例: score)→変数作成(変数名)、さらに電源→変数作成(電源)へつなぎます。',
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
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'nameTxt' },
          { fromBlockId: 'b_4', fromPin: 'val', toBlockId: 'b_6', toPin: 'target' },
          { fromBlockId: 'b_5', fromPin: 'val', toBlockId: 'b_6', toPin: 'val' },
          { fromBlockId: 'b_4', fromPin: 'val', toBlockId: 'b_7', toPin: 'num' }
        ]
      }
    },
    {
      id: 29,
      title: '実践24：便利ブロック「数値比較」＆「値切替」と応用術',
      summary: '「数値比較 (NCMP)」は2つの数値を比べて A>B / A=B / A<B を出力します。「値切替 (SEL)」は切替ピンで文字・数値・色・画面データを切り替えられる万能スイッチ！変数と組み合わせるとIF分岐や画面切替が作れます。',
      hint: '右上の「📦 サンプル回路」にコメント付きの実例が入っています。ぜひロードして仕組みを観察してみてください！',
      check: () => false,
      solution: null
    },
    {
      id: 30,
      title: '実践25：新ブロック群（繰り返し・条件分岐・タイマー・配列・画像・コピー）',
      summary: '「繰り返し回数指定」「条件分岐 (IF)」「タイマー」「配列・リスト」「画像」「数値→文字変換」「バー (BAR)」「ブロック状態コピー」を使うと本格的なゲームやアプリが作れます！文字ブロックも数値と同様に電気不要でそのまま使えます。',
      hint: '「ブロック状態コピー」を画面や画像、スイッチの出力ピンに繋ぐと、配線を隠したまま別場所に表示・操作できます。',
      check: () => false,
      solution: null
    },
    {
      id: 31,
      title: '【iPad・スマホ 1/2】基本タッチ操作・ピンチ拡大・一覧ボタン',
      summary: 'iPad・スマホでは1本指ドラッグでブロックの配置・移動・ピン同士の電線接続・空白パンが行えます。2本指ピンチでボードを自由に拡大縮小でき、画面が狭いスマホでは左上の「🧩 一覧」ボタンからブロック一覧を開閉できます！',
      hint: 'スイッチやバー、操作ブロックの上下左右ボタンも指でそのままタップ＆スライド操作できます。',
      check: () => false,
      solution: null
    },
    {
      id: 32,
      title: '【iPad・スマホ 2/2】2指ダブルクリックで右クリック＆範囲選択・ロック枠',
      summary: 'iPad・スマホでの右クリック代用は「2本の指で同時にトントン（2指同時クリック×2）」です！ブロックや電線の上で2指ダブルクリックすると複製・削除メニューが開き、ロック枠上なら解除できます。さらに2指ダブルクリック後にそのまま長押し＆ドラッグすると範囲選択やロック枠の作成ができます！',
      hint: '長押しが成立すると指の下に青（範囲選択）または赤（ロック枠）のリングが表示されます。そのままドラッグして離しましょう！',
      check: () => false,
      solution: null
    },
    {
      id: 33,
      title: '【v2.8.5】「⚙️ 設定」でテーマカラー＆電流カラーをカスタマイズ',
      summary: '画面上部の「⚙️ 設定」ボタンを押すと、3種類のテーマカラー（🌌 ダーク / ☀️ ライト / 💚 サイバー）と7種類の電流カラー（緑・赤・青・黄色・黒・白・紫）を自由に変更できます。テーマカラーを変えると背景だけでなくブロックの色も切り替わります！',
      hint: '設定は自動保存されるので、次回開いたときも同じテーマ＆電流カラーで遊べます。',
      check: () => false,
      solution: null
    },
    {
      id: 34,
      title: '【v2.8.5】右クリック設定「ロック枠（透ける）」＆「↩️ 戻す」',
      summary: '上部の右クリック設定を「🔒 ロック枠」にして右ドラッグ（スマホは2指ダブルクリック後長押しドラッグ）すると、赤いアニメーション幕で範囲を隠して操作不能に保護できます。「透ける」にチェックを入れると中が見えたまま操作だけ禁止に！また「Ctrl+Z」や上部の「↩️ 戻す」で最大5回まで行動を戻せます。',
      hint: 'ロック枠を解除したいときは、ロック枠の上で右クリック（スマホは2指ダブルクリック）→「🔓 ロック枠を解除」を選びます。',
      check: () => false,
      solution: null
    },
    {
      id: 35,
      title: '【最終ページ】コンピュータークリエイト v2.8.5 マスター！',
      summary: '全35ページ完走おめでとうございます！全80種ブロック、テーマ＆電流カラー設定、ロック枠、オンライン機能、PC＆iPad/スマホ完全対応を活かして、あなただけのコンピューターやゲームを自由に制作しましょう！',
      hint: 'いつでも上部の「🎓 チュートリアル」ボタンから全35ページを復習できます。',
      check: () => false,
      solution: null
    }
  ];

  const SAMPLES = [
    {
      id: 'var_calc_computer',
      name: '🧮 変数＆数値比較付き・操作カウンター計算機',
      description: '操作ブロック(▲▼)→数値→足し算(+)→変数保存→数値比較(10以上判定)→テキスト画面＆LED警告を連携させた複合計算機（コメント解説付き）。',
      data: {
        blocks: [
          { id: 'b_c1', type: 'comment_box', x: 20, y: 15, state: { comment: '①電源と文字で変数「score」を作成！' } },
          { id: 'b_1', type: 'power', x: 30, y: 120 },
          { id: 'b_2', type: 'text_val', x: 160, y: 120, state: { text: 'score' } },
          { id: 'b_3', type: 'var_create', x: 330, y: 110 },

          { id: 'b_c2', type: 'comment_box', x: 20, y: 225, state: { comment: '②操作(▲▼)で数値変更→+5して変数へ保存' } },
          { id: 'b_4', type: 'ctrl_pad', x: 30, y: 330, state: { up: false, down: false, left: false, right: false, value: 6, seq: 6, lastDelta: 1 } },
          { id: 'b_5', type: 'number_val', x: 220, y: 390, state: { value: 5 } },
          { id: 'b_6', type: 'math_add', x: 370, y: 260 },
          { id: 'b_7', type: 'var_ref', x: 550, y: 110, state: { varName: 'score' } },
          { id: 'b_8', type: 'var_set', x: 550, y: 230 },

          { id: 'b_c3', type: 'comment_box', x: 740, y: 15, state: { comment: '③結果が10より大きければLED点灯＆画面表示' } },
          { id: 'b_9', type: 'number_val', x: 560, y: 370, state: { value: 10 } },
          { id: 'b_10', type: 'num_compare', x: 740, y: 130 },
          { id: 'b_11', type: 'led', x: 920, y: 130 },
          { id: 'b_12', type: 'text_screen', x: 740, y: 265 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_3', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'nameTxt' },
          { fromBlockId: 'b_4', fromPin: 'num', toBlockId: 'b_6', toPin: 'numA' },
          { fromBlockId: 'b_5', fromPin: 'val', toBlockId: 'b_6', toPin: 'numB' },
          { fromBlockId: 'b_7', fromPin: 'val', toBlockId: 'b_8', toPin: 'target' },
          { fromBlockId: 'b_6', fromPin: 'numOut', toBlockId: 'b_8', toPin: 'val' },
          { fromBlockId: 'b_7', fromPin: 'val', toBlockId: 'b_10', toPin: 'numA' },
          { fromBlockId: 'b_9', fromPin: 'val', toBlockId: 'b_10', toPin: 'numB' },
          { fromBlockId: 'b_10', fromPin: 'gt', toBlockId: 'b_11', toPin: 'in' },
          { fromBlockId: 'b_7', fromPin: 'val', toBlockId: 'b_12', toPin: 'num' }
        ]
      }
    },
    {
      id: 'screen_minigame_machine',
      name: '🎮 オブジェクト接触＆操作＋移動ミニゲーム機 (v2.9.8)',
      description: 'オブジェクト作成(操作タイプ1＆移動タイプ2)＋オブジェクト＋オブジェクト接触(当たり判定LED)＋画面画素数16×16を使った最新ミニゲーム機（コメント解説付き）。',
      data: {
        blocks: [
          { id: 'b_c1', type: 'comment_box', x: 20, y: 10, state: { comment: '①画面準備→背景→画素数(16×16)を作成' } },
          { id: 'b_1', type: 'power', x: 20, y: 110 },
          { id: 'b_2', type: 'scr_prep', x: 140, y: 106 },
          { id: 'b_3', type: 'scr_bg', x: 280, y: 100, state: { bgColor: '#0f172a' } },
          { id: 'b_4', type: 'number_val', x: 280, y: 200, state: { value: 16 } },
          { id: 'b_5', type: 'scr_res', x: 430, y: 100, state: { res: 16 } },

          { id: 'b_c2', type: 'comment_box', x: 430, y: 10, state: { comment: '②自機(型1:操作)と敵(型2:移動)を作成' } },
          { id: 'b_6', type: 'number_val', x: 430, y: 200, state: { value: 1 } },
          { id: 'b_7', type: 'number_val', x: 430, y: 280, state: { value: 2 } },
          { id: 'b_8', type: 'ctrl_pad', x: 260, y: 310 },
          { id: 'b_9', type: 'color_val', x: 430, y: 360, state: { color: '#38bdf8' } },
          { id: 'b_10', type: 'color_val', x: 430, y: 440, state: { color: '#facc15' } },
          { id: 'b_11', type: 'scr_obj_create', x: 610, y: 80, state: { objName: 'player', objType: 1, color: '#38bdf8', effColor: '#38bdf8', size: 2, x: 7, y: 7, stepTick: -10 } },
          { id: 'b_12', type: 'scr_obj_create', x: 610, y: 320, state: { objName: 'enemy', objType: 2, color: '#facc15', effColor: '#facc15', size: 2, pattern: 'bounce', x: 1, y: 2, dx: 1, dy: 1, prevClk: 0, lastTick: 0 } },

          { id: 'b_c3', type: 'comment_box', x: 840, y: 10, state: { comment: '③オブジェクトを画面完成＆接触判定へ接続！' } },
          { id: 'b_13', type: 'scr_obj', x: 840, y: 110, state: { objectName: 'player' } },
          { id: 'b_14', type: 'scr_obj', x: 840, y: 220, state: { objectName: 'enemy' } },
          { id: 'b_15', type: 'scr_obj_hit', x: 840, y: 340 },
          { id: 'b_16', type: 'led', x: 1040, y: 350 },
          { id: 'b_17', type: 'scr_compose', x: 1030, y: 120 },
          { id: 'b_18', type: 'scr_display', x: 1190, y: 80 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'out', toBlockId: 'b_3', toPin: 'in' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_5', toPin: 'in' },
          { fromBlockId: 'b_4', fromPin: 'val', toBlockId: 'b_5', toPin: 'num' },
          { fromBlockId: 'b_5', fromPin: 'out', toBlockId: 'b_11', toPin: 'in' },
          { fromBlockId: 'b_6', fromPin: 'val', toBlockId: 'b_11', toPin: 'objType' },
          { fromBlockId: 'b_7', fromPin: 'val', toBlockId: 'b_11', toPin: 'sizeNum' },
          { fromBlockId: 'b_9', fromPin: 'col', toBlockId: 'b_11', toPin: 'col' },
          { fromBlockId: 'b_8', fromPin: 'up', toBlockId: 'b_11', toPin: 'up' },
          { fromBlockId: 'b_8', fromPin: 'down', toBlockId: 'b_11', toPin: 'down' },
          { fromBlockId: 'b_8', fromPin: 'left', toBlockId: 'b_11', toPin: 'left' },
          { fromBlockId: 'b_8', fromPin: 'right', toBlockId: 'b_11', toPin: 'right' },
          { fromBlockId: 'b_5', fromPin: 'out', toBlockId: 'b_12', toPin: 'in' },
          { fromBlockId: 'b_7', fromPin: 'val', toBlockId: 'b_12', toPin: 'objType' },
          { fromBlockId: 'b_7', fromPin: 'val', toBlockId: 'b_12', toPin: 'sizeNum' },
          { fromBlockId: 'b_10', fromPin: 'col', toBlockId: 'b_12', toPin: 'col' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_13', toPin: 'showPwr' },
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_14', toPin: 'showPwr' },
          { fromBlockId: 'b_13', fromPin: 'out', toBlockId: 'b_17', toPin: 'in1' },
          { fromBlockId: 'b_14', fromPin: 'out', toBlockId: 'b_17', toPin: 'in2' },
          { fromBlockId: 'b_17', fromPin: 'out', toBlockId: 'b_18', toPin: 'in' },
          { fromBlockId: 'b_13', fromPin: 'out', toBlockId: 'b_15', toPin: 'objA' },
          { fromBlockId: 'b_14', fromPin: 'out', toBlockId: 'b_15', toPin: 'objB' },
          { fromBlockId: 'b_15', fromPin: 'hit', toBlockId: 'b_16', toPin: 'in' }
        ]
      }
    },
    {
      id: 'loop_ascii_computer',
      name: '🔄 ループ×2進数カウント×自動文字出力コンピューター',
      description: 'ループブロックで2進数カウントを自動周回させ、7セグ表示・ASCII文字変換・50文字テキスト画面へ同時出力する自動計算マシン（コメント解説付き）。',
      data: {
        blocks: [
          { id: 'b_c1', type: 'comment_box', x: 20, y: 15, state: { comment: '①スイッチONでループ開始！カウントを回す' } },
          { id: 'b_1', type: 'switch', x: 30, y: 130, state: { on: true } },
          { id: 'b_2', type: 'loop_block', x: 170, y: 120 },
          { id: 'b_3', type: 'power', x: 170, y: 240 },
          { id: 'b_4', type: 'button', x: 170, y: 320 },

          { id: 'b_c2', type: 'comment_box', x: 360, y: 15, state: { comment: '②4bitカウントを7セグ＆ASCII文字へ同時変換' } },
          { id: 'b_5', type: 'counter_bin', x: 360, y: 120 },
          { id: 'b_6', type: 'seg7', x: 540, y: 270 },
          { id: 'b_7', type: 'bin_to_char', x: 540, y: 80 },

          { id: 'b_c3', type: 'comment_box', x: 740, y: 15, state: { comment: '③最大50文字のテキスト画面へ自動記録！' } },
          { id: 'b_8', type: 'text_screen', x: 740, y: 120 }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'start', toBlockId: 'b_5', toPin: 'clk' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_5', toPin: 'rst' },
          { fromBlockId: 'b_5', fromPin: 'b0', toBlockId: 'b_6', toPin: 'b0' },
          { fromBlockId: 'b_5', fromPin: 'b1', toBlockId: 'b_6', toPin: 'b1' },
          { fromBlockId: 'b_5', fromPin: 'b2', toBlockId: 'b_6', toPin: 'b2' },
          { fromBlockId: 'b_5', fromPin: 'b3', toBlockId: 'b_6', toPin: 'b3' },
          { fromBlockId: 'b_5', fromPin: 'b0', toBlockId: 'b_7', toPin: 'b0' },
          { fromBlockId: 'b_5', fromPin: 'b1', toBlockId: 'b_7', toPin: 'b1' },
          { fromBlockId: 'b_5', fromPin: 'b2', toBlockId: 'b_7', toPin: 'b2' },
          { fromBlockId: 'b_5', fromPin: 'b3', toBlockId: 'b_7', toPin: 'b3' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_7', toPin: 'b6' },
          { fromBlockId: 'b_5', fromPin: 'b0', toBlockId: 'b_8', toPin: 'b0' },
          { fromBlockId: 'b_5', fromPin: 'b1', toBlockId: 'b_8', toPin: 'b1' },
          { fromBlockId: 'b_5', fromPin: 'b2', toBlockId: 'b_8', toPin: 'b2' },
          { fromBlockId: 'b_5', fromPin: 'b3', toBlockId: 'b_8', toPin: 'b3' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_8', toPin: 'b6' },
          { fromBlockId: 'b_2', fromPin: 'start', toBlockId: 'b_8', toPin: 'clk' },
          { fromBlockId: 'b_4', fromPin: 'out', toBlockId: 'b_8', toPin: 'clr' }
        ]
      }
    },
    {
      id: 'online_comm_station',
      name: '🌐 オンライン状態共有＆一時チャット通信マシン',
      description: 'オンライン接続からブロック状態送受信・文字＋電力での一時チャット・万能テキスト画面監視をまとめた通信基地（コメント解説付き）。',
      data: {
        blocks: [
          { id: 'b_c1', type: 'comment_box', x: 20, y: 15, state: { comment: '①電源→オンライン接続でルーム(demo)へ参加' } },
          { id: 'b_1', type: 'power', x: 30, y: 130 },
          { id: 'b_2', type: 'net_connect', x: 160, y: 120, state: { roomId: 'demo' } },
          { id: 'b_3', type: 'switch', x: 160, y: 230, state: { on: true } },

          { id: 'b_c2', type: 'comment_box', x: 350, y: 15, state: { comment: '②スイッチの状態をオンラインで送受信＆監視' } },
          { id: 'b_4', type: 'net_block_send', x: 350, y: 120, state: { channel: 'blk1' } },
          { id: 'b_5', type: 'net_block_recv', x: 550, y: 110, state: { channel: 'blk1' } },
          { id: 'b_6', type: 'text_screen', x: 780, y: 110 },

          { id: 'b_c3', type: 'comment_box', x: 350, y: 260, state: { comment: '③ボタンを押すと文字ブロックの文を発言！' } },
          { id: 'b_7', type: 'text_val', x: 160, y: 340, state: { text: 'テスト送信OK!' } },
          { id: 'b_8', type: 'button', x: 160, y: 430 },
          { id: 'b_9', type: 'net_temp_chat', x: 360, y: 360, state: { channel: 'tchat1' } }
        ],
        wires: [
          { fromBlockId: 'b_1', fromPin: 'out', toBlockId: 'b_2', toPin: 'pwr' },
          { fromBlockId: 'b_2', fromPin: 'conn', toBlockId: 'b_4', toPin: 'conn' },
          { fromBlockId: 'b_3', fromPin: 'out', toBlockId: 'b_4', toPin: 'blk' },
          { fromBlockId: 'b_2', fromPin: 'conn', toBlockId: 'b_5', toPin: 'conn' },
          { fromBlockId: 'b_2', fromPin: 'conn', toBlockId: 'b_6', toPin: 'num' },
          { fromBlockId: 'b_2', fromPin: 'conn', toBlockId: 'b_9', toPin: 'conn' },
          { fromBlockId: 'b_8', fromPin: 'out', toBlockId: 'b_9', toPin: 'pwr' },
          { fromBlockId: 'b_7', fromPin: 'out', toBlockId: 'b_9', toPin: 'txt' }
        ]
      }
    }
  ];

  // チュートリアルはv2.8.5版・全35ページ
  global.ComputerCreate.TUTORIALS = TUTORIALS.slice(0, 35);
  global.ComputerCreate.SAMPLES = SAMPLES;
})(window);
