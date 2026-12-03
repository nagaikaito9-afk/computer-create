/**
 * コンピュータークリエイト - アプリケーションコントローラ
 * パレット構築・シミュレーションループ・チュートリアル進行・保存/読込・サンプル回路ロードを統合。
 */
(function (global) {
  'use strict';

  const CC = global.ComputerCreate;
  const STORAGE_KEY = 'computer_create_circuit_v1';

  function initApp() {
    const canvas = document.getElementById('circuitCanvas');
    const sim = new CC.CircuitSimulator();

    // DOM参照
    const btnPlayPause = document.getElementById('btnPlayPause');
    const btnStep = document.getElementById('btnStep');
    const selectSpeed = document.getElementById('selectSpeed');
    const btnTutorial = document.getElementById('btnTutorial');
    const btnSamples = document.getElementById('btnSamples');
    const btnSave = document.getElementById('btnSave');
    const btnLoad = document.getElementById('btnLoad');
    const btnResetView = document.getElementById('btnResetView');
    const btnClear = document.getElementById('btnClear');

    const blockTotalBadge = document.getElementById('blockTotalBadge');
    const paletteSearch = document.getElementById('paletteSearch');
    const paletteCatTabs = document.getElementById('paletteCatTabs');
    const paletteList = document.getElementById('paletteList');
    const inspectorBody = document.getElementById('inspectorBody');
    const inspectorControls = document.getElementById('inspectorControls');
    const inspectorContent = document.getElementById('inspectorContent');
    const btnToggleInspector = document.getElementById('btnToggleInspector');
    const statusCounts = document.getElementById('statusCounts');

    if (btnToggleInspector && inspectorContent) {
      btnToggleInspector.addEventListener('click', () => {
        const collapsed = inspectorContent.classList.toggle('hidden');
        btnToggleInspector.textContent = collapsed ? '▴' : '▾';
      });
    }

    // 右クリックメニューUI
    const contextMenu = document.getElementById('contextMenu');
    const ctxDuplicate = document.getElementById('ctxDuplicate');
    const ctxDelete = document.getElementById('ctxDelete');
    let ctxTarget = null; // { block, wire }

    function hideContextMenu() {
      contextMenu.classList.add('hidden');
      ctxTarget = null;
    }

    window.addEventListener('mousedown', (e) => {
      if (!contextMenu.classList.contains('hidden') && !contextMenu.contains(e.target)) {
        hideContextMenu();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideContextMenu();
    });

    ctxDuplicate.addEventListener('click', () => {
      if (ctxTarget && ctxTarget.block) {
        const copy = sim.duplicateBlock(ctxTarget.block.id);
        if (copy) {
          editor.selectedBlockId = copy.id;
          showInspector(CC.BLOCK_MAP[copy.type], copy);
          updateStatusCounts();
          showToast(`「${CC.BLOCK_MAP[copy.type].name}」を複製しました`);
        }
      }
      hideContextMenu();
    });

    ctxDelete.addEventListener('click', () => {
      if (ctxTarget) {
        if (ctxTarget.block) {
          sim.removeBlock(ctxTarget.block.id);
          if (editor.selectedBlockId === ctxTarget.block.id) editor.selectedBlockId = null;
          inspectorControls.innerHTML = '';
          updateStatusCounts();
          showToast('ブロックを削除しました');
        } else if (ctxTarget.wire) {
          sim.removeWire(ctxTarget.wire.id);
          if (editor.selectedWireId === ctxTarget.wire.id) editor.selectedWireId = null;
          updateStatusCounts();
          showToast('電線を削除しました');
        }
      }
      hideContextMenu();
    });

    // チュートリアルUI
    const tutorialPanel = document.getElementById('tutorialPanel');
    const btnCloseTutorial = document.getElementById('btnCloseTutorial');
    const tutProgress = document.getElementById('tutProgress');
    const tutTitle = document.getElementById('tutTitle');
    const tutSummary = document.getElementById('tutSummary');
    const tutHint = document.getElementById('tutHint');
    const tutClearBanner = document.getElementById('tutClearBanner');
    const btnTutPrev = document.getElementById('btnTutPrev');
    const btnTutHint = document.getElementById('btnTutHint');
    const btnTutSolution = document.getElementById('btnTutSolution');
    const btnTutNext = document.getElementById('btnTutNext');

    // モーダル・トースト
    const samplesModal = document.getElementById('samplesModal');
    const btnCloseSamples = document.getElementById('btnCloseSamples');
    const samplesList = document.getElementById('samplesList');
    const confirmModal = document.getElementById('confirmModal');
    const confirmTitle = document.getElementById('confirmTitle');
    const confirmMsg = document.getElementById('confirmMsg');
    const btnConfirmCancel = document.getElementById('btnConfirmCancel');
    const btnConfirmOk = document.getElementById('btnConfirmOk');
    const toastContainer = document.getElementById('toastContainer');

    let isRunning = true;
    let simIntervalMs = parseInt(selectSpeed.value, 10) || 70;
    let lastSimTime = performance.now();
    let currentLessonIdx = 0;
    let lessonCleared = false;
    let pendingConfirm = null;

    // パレットからのドラッグ配置状態
    let paletteDrag = null; // { def, ghostEl, startX, startY, moved }

    function cleanupPaletteDrag() {
      if (paletteDrag && paletteDrag.ghostEl) {
        paletteDrag.ghostEl.remove();
      }
      paletteDrag = null;
    }

    window.addEventListener('mousemove', (e) => {
      if (!paletteDrag) return;
      if (!paletteDrag.moved && Math.hypot(e.clientX - paletteDrag.startX, e.clientY - paletteDrag.startY) > 4) {
        paletteDrag.moved = true;
        paletteDrag.ghostEl.style.display = 'block';
      }
      if (paletteDrag.moved) {
        paletteDrag.ghostEl.style.left = `${e.clientX + 10}px`;
        paletteDrag.ghostEl.style.top = `${e.clientY + 10}px`;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (!paletteDrag) return;
      const drag = paletteDrag;
      cleanupPaletteDrag();
      if (!drag.moved) return;

      const rect = canvas.getBoundingClientRect();
      const insideCanvas =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (insideCanvas) {
        const w = editor.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        const x = Math.round((w.x - drag.def.width / 2) / 10) * 10;
        const y = Math.round((w.y - drag.def.height / 2) / 10) * 10;
        const added = sim.addBlock(drag.def.type, x, y);
        if (added) {
          editor.selectedBlockId = added.id;
          showInspector(drag.def, added);
          updateStatusCounts();
          showToast(`「${drag.def.name}」を配置しました`);
        }
      }
    });

    function showToast(msg) {
      if (!msg) return;
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      toastContainer.appendChild(el);
      setTimeout(() => el.remove(), 2200);
    }

    function openConfirm(title, message, onOk) {
      confirmTitle.textContent = title;
      confirmMsg.textContent = message;
      pendingConfirm = onOk;
      confirmModal.classList.remove('hidden');
    }

    btnConfirmCancel.addEventListener('click', () => {
      confirmModal.classList.add('hidden');
      pendingConfirm = null;
    });

    btnConfirmOk.addEventListener('click', () => {
      confirmModal.classList.add('hidden');
      if (typeof pendingConfirm === 'function') pendingConfirm();
      pendingConfirm = null;
    });

    const editor = new CC.CircuitCanvasEditor(canvas, sim, {
      onCircuitChange: (msg) => {
        updateStatusCounts();
        if (msg) showToast(msg);
      },
      onSelectionChange: (blk) => {
        if (!blk) {
          inspectorControls.innerHTML = '';
          return;
        }
        const def = CC.BLOCK_MAP[blk.type];
        showInspector(def, blk);
      },
      onContextMenu: ({ clientX, clientY, block, wire }) => {
        if (!block && !wire) {
          hideContextMenu();
          return;
        }
        ctxTarget = { block, wire };
        ctxDuplicate.style.display = block ? 'block' : 'none';
        ctxDelete.textContent = block ? '🗑️ 削除' : '✂️ 電線を削除';
        contextMenu.style.left = `${Math.min(window.innerWidth - 160, clientX)}px`;
        contextMenu.style.top = `${Math.min(window.innerHeight - 90, clientY)}px`;
        contextMenu.classList.remove('hidden');
      }
    });

    function showInspector(def, blk) {
      if (!def) return;
      inspectorBody.innerHTML = `
        <strong style="color:#edf2f7;">${def.name} (${def.short})</strong><br>
        ${def.description}<br>
        <span style="color:#64748b;">入力: ${def.inputs.length} / 出力: ${def.outputs.length}</span>
      `;
      renderInspectorControls(blk);
    }

    function renderInspectorControls(blk) {
      inspectorControls.innerHTML = '';
      if (!blk) return;

      const addRow = (labelText, inputEl) => {
        const row = document.createElement('label');
        row.className = 'ctrl-row';
        const span = document.createElement('span');
        span.textContent = labelText;
        row.appendChild(span);
        row.appendChild(inputEl);
        inspectorControls.appendChild(row);
      };

      if (blk.type === 'number_val') {
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.value = blk.state.value ?? 0;
        inp.addEventListener('input', () => { blk.state.value = Number(inp.value) || 0; });
        addRow('数値:', inp);
      } else if (blk.type === 'text_val') {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.maxLength = 50;
        inp.value = (blk.state.text || '').slice(0, 50);
        inp.placeholder = '最大50文字まで';
        inp.addEventListener('input', () => { blk.state.text = inp.value.slice(0, 50); });
        addRow('出力する文字:', inp);
      } else if (blk.type === 'color_val') {
        const inp = document.createElement('input');
        inp.type = 'color';
        inp.value = blk.state.color || '#38bdf8';
        inp.addEventListener('input', () => { blk.state.color = inp.value; });
        addRow('出力する色:', inp);
      } else if (blk.type === 'text_file') {
        const fileInp = document.createElement('input');
        fileInp.type = 'file';
        fileInp.accept = '.txt,.md,.csv,.json,.js,.html,.css,text/plain';
        fileInp.style.width = '165px';
        fileInp.style.fontSize = '0.74rem';
        fileInp.addEventListener('change', () => {
          const file = fileInp.files && fileInp.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const rawText = String(reader.result || '');
            blk.state.fileName = file.name;
            blk.state.content = rawText.slice(0, 500);
            showToast(`「${file.name}」を読み込みました (${blk.state.content.length}/500文字)`);
          };
          reader.readAsText(file, 'utf-8');
        });
        addRow('ファイル読込:', fileInp);
      } else if (blk.type === 'comment_box') {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.maxLength = 50;
        inp.value = (blk.state.comment || '').slice(0, 50);
        inp.placeholder = '最大50文字まで入力';
        inp.addEventListener('input', () => {
          blk.state.comment = inp.value.slice(0, 50);
        });
        addRow('コメント(50字):', inp);
      } else if (blk.type === 'scr_bg') {
        const inp = document.createElement('input');
        inp.type = 'color';
        inp.value = blk.state.bgColor || '#1e293b';
        inp.addEventListener('input', () => { blk.state.bgColor = inp.value; });
        addRow('背景色:', inp);
      } else if (blk.type === 'scr_res') {
        const inp = document.createElement('input');
        inp.type = 'range';
        inp.min = '3';
        inp.max = '25';
        inp.value = blk.state.res || 9;
        const valSpan = document.createElement('span');
        valSpan.textContent = `${inp.value}×${inp.value}`;
        inp.addEventListener('input', () => {
          blk.state.res = parseInt(inp.value, 10);
          valSpan.textContent = `${blk.state.res}×${blk.state.res}`;
        });
        const wrap = document.createElement('div');
        wrap.style.display = 'flex';
        wrap.style.alignItems = 'center';
        wrap.style.gap = '6px';
        wrap.appendChild(inp);
        wrap.appendChild(valSpan);
        addRow('画素数:', wrap);
      } else if (blk.type === 'scr_text') {
        const txt = document.createElement('input');
        txt.type = 'text';
        txt.value = blk.state.text || '';
        txt.addEventListener('input', () => { blk.state.text = txt.value; });
        addRow('表示文字:', txt);

        const sz = document.createElement('input');
        sz.type = 'number';
        sz.min = '1';
        sz.max = '10';
        sz.value = blk.state.size || 5;
        sz.addEventListener('input', () => { blk.state.size = Math.max(1, Math.min(10, parseInt(sz.value, 10) || 1)); });
        addRow('大きさ(1-10):', sz);

        const col = document.createElement('input');
        col.type = 'color';
        col.value = blk.state.color || '#ffffff';
        col.addEventListener('input', () => { blk.state.color = col.value; });
        addRow('文字色:', col);
      } else if (blk.type === 'scr_ctrl' || blk.type === 'scr_move') {
        const col = document.createElement('input');
        col.type = 'color';
        col.value = blk.state.color || '#38bdf8';
        col.addEventListener('input', () => { blk.state.color = col.value; });
        addRow('色:', col);

        const sz = document.createElement('input');
        sz.type = 'number';
        sz.min = '1';
        sz.max = '10';
        sz.value = blk.state.size || 1;
        sz.addEventListener('input', () => { blk.state.size = Math.max(1, Math.min(10, parseInt(sz.value, 10) || 1)); });
        addRow('大きさ:', sz);

        if (blk.type === 'scr_move') {
          const sel = document.createElement('select');
          [
            ['horizontal', '左右往復'],
            ['vertical', '上下往復'],
            ['bounce', '跳ね返り'],
            ['orbit', '回転周回']
          ].forEach(([val, label]) => {
            const opt = document.createElement('option');
            opt.value = val;
            opt.textContent = label;
            if (blk.state.pattern === val) opt.selected = true;
            sel.appendChild(opt);
          });
          sel.addEventListener('change', () => { blk.state.pattern = sel.value; });
          addRow('移動パターン:', sel);
        }
      } else if (blk.type === 'scr_image') {
        const fileInp = document.createElement('input');
        fileInp.type = 'file';
        fileInp.accept = 'image/*';
        fileInp.style.width = '145px';
        fileInp.style.fontSize = '0.72rem';
        fileInp.addEventListener('change', () => {
          const file = fileInp.files && fileInp.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            blk.state.imageDataUrl = reader.result;
            blk.state.imageName = file.name;
            showToast(`画像「${file.name}」を読み込みました`);
          };
          reader.readAsDataURL(file);
        });
        addRow('画像読込:', fileInp);
      } else if (blk.type === 'net_connect') {
        const roomInp = document.createElement('input');
        roomInp.type = 'text';
        roomInp.maxLength = 20;
        roomInp.value = blk.state.roomId || 'room1';
        roomInp.addEventListener('input', () => { blk.state.roomId = roomInp.value.trim().slice(0, 20) || 'room1'; });
        addRow('ルームID:', roomInp);
      } else if (
        blk.type === 'net_send' ||
        blk.type === 'net_recv' ||
        blk.type === 'net_chat_recv' ||
        blk.type === 'net_block_send' ||
        blk.type === 'net_block_recv'
      ) {
        const chInp = document.createElement('input');
        chInp.type = 'text';
        chInp.maxLength = 20;
        chInp.value = blk.state.channel || 'ch1';
        chInp.addEventListener('input', () => { blk.state.channel = chInp.value.trim().slice(0, 20) || 'ch1'; });
        addRow('チャンネル:', chInp);
      } else if (blk.type === 'net_chat_send') {
        const chInp = document.createElement('input');
        chInp.type = 'text';
        chInp.maxLength = 20;
        chInp.value = blk.state.channel || 'chat1';
        chInp.addEventListener('input', () => { blk.state.channel = chInp.value.trim().slice(0, 20) || 'chat1'; });
        addRow('チャンネル:', chInp);

        const msgInp = document.createElement('input');
        msgInp.type = 'text';
        msgInp.maxLength = 50;
        msgInp.value = (blk.state.message || '').slice(0, 50);
        msgInp.addEventListener('input', () => { blk.state.message = msgInp.value.slice(0, 50); });
        addRow('送信文字(50字):', msgInp);
      } else if (blk.type === 'net_temp_chat') {
        const chInp = document.createElement('input');
        chInp.type = 'text';
        chInp.maxLength = 20;
        chInp.value = blk.state.channel || 'tchat1';
        chInp.addEventListener('input', () => { blk.state.channel = chInp.value.trim().slice(0, 20) || 'tchat1'; });
        addRow('チャンネル:', chInp);

        const msgInp = document.createElement('input');
        msgInp.type = 'text';
        msgInp.maxLength = 20;
        msgInp.placeholder = '最大20文字まで';
        msgInp.value = (blk.state.draft || '').slice(0, 20);
        msgInp.addEventListener('input', () => { blk.state.draft = msgInp.value.slice(0, 20); });
        addRow('発言(20字迄):', msgInp);

        const sendBtn = document.createElement('button');
        sendBtn.className = 'btn btn-primary';
        sendBtn.style.width = '100%';
        sendBtn.textContent = '📨 発言する（最新10件のみ保存）';
        sendBtn.addEventListener('click', () => {
          const rid = blk.state.lastRoomId || (blk.inputValues.conn && blk.inputValues.conn.roomId);
          if (!rid || !blk.state.active) {
            showToast('先に「オンライン接続」ブロックに繋いでください');
            return;
          }
          const txt = (msgInp.value || '').trim().slice(0, 20);
          if (!txt) return;
          if (CC.onlineService && CC.onlineService.postTempChat(rid, blk.state.channel || 'tchat1', txt)) {
            msgInp.value = '';
            blk.state.draft = '';
            showToast('一時チャットに発言しました');
          }
        });
        inspectorControls.appendChild(sendBtn);
      }
    }

    function updateStatusCounts() {
      statusCounts.textContent = `ブロック: ${sim.blocks.length} / 電線: ${sim.wires.length}`;
    }

    // パレット構築（2.0 一新：カテゴリフィルタータブ＋バッジ付きモダンカード）
    blockTotalBadge.textContent = `${CC.BLOCK_DEFS.length}種`;
    let activeCategoryFilter = 'all';

    function renderCategoryTabs() {
      if (!paletteCatTabs) return;
      paletteCatTabs.innerHTML = '';
      const tabs = [{ id: 'all', name: 'すべて' }].concat(
        CC.CATEGORIES.map((c) => ({ id: c.id, name: c.name.replace(/^[^\s]+\s/, '').slice(0, 5) }))
      );
      tabs.forEach((t) => {
        const pill = document.createElement('button');
        pill.className = 'cat-pill' + (activeCategoryFilter === t.id ? ' active' : '');
        pill.textContent = t.name;
        pill.addEventListener('click', () => {
          activeCategoryFilter = t.id;
          renderCategoryTabs();
          renderPalette(paletteSearch.value);
        });
        paletteCatTabs.appendChild(pill);
      });
    }

    function renderPalette(query) {
      const q = (query || '').trim().toLowerCase();
      paletteList.innerHTML = '';

      CC.CATEGORIES.forEach((cat) => {
        if (!q && activeCategoryFilter !== 'all' && activeCategoryFilter !== cat.id) return;
        const items = CC.BLOCK_DEFS.filter((d) => {
          if (d.category !== cat.id) return false;
          if (!q) return true;
          return (
            d.name.toLowerCase().includes(q) ||
            d.short.toLowerCase().includes(q) ||
            d.description.toLowerCase().includes(q)
          );
        });
        if (items.length === 0) return;

        const sec = document.createElement('div');
        sec.className = 'cat-section';
        sec.innerHTML = `
          <div class="cat-header" style="color:${cat.color}">
            <span>${cat.name}</span>
            <span>${items.length}</span>
          </div>
          <div class="block-btn-grid"></div>
        `;

        const grid = sec.querySelector('.block-btn-grid');
        items.forEach((def) => {
          const btn = document.createElement('button');
          btn.className = 'block-item';
          btn.innerHTML = `
            <div class="block-chip-badge" style="background:${def.color}">${def.short.slice(0, 4)}</div>
            <div class="block-item-text">
              <span class="block-item-name">${def.name}</span>
              <span class="block-item-sub">IN:${def.inputs.length} / OUT:${def.outputs.length}</span>
            </div>
          `;
          btn.addEventListener('mouseenter', () => showInspector(def));
          btn.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            showInspector(def);
            cleanupPaletteDrag();
            const ghost = document.createElement('div');
            ghost.textContent = def.name;
            ghost.style.position = 'fixed';
            ghost.style.zIndex = '300';
            ghost.style.pointerEvents = 'none';
            ghost.style.display = 'none';
            ghost.style.padding = '6px 12px';
            ghost.style.borderRadius = '7px';
            ghost.style.fontSize = '0.82rem';
            ghost.style.fontWeight = '700';
            ghost.style.color = '#ffffff';
            ghost.style.background = def.color;
            ghost.style.boxShadow = '0 8px 20px rgba(0,0,0,0.45)';
            ghost.style.opacity = '0.9';
            document.body.appendChild(ghost);
            paletteDrag = {
              def: def,
              ghostEl: ghost,
              startX: e.clientX,
              startY: e.clientY,
              moved: false
            };
          });
          grid.appendChild(btn);
        });

        paletteList.appendChild(sec);
      });
    }

    paletteSearch.addEventListener('input', (e) => renderPalette(e.target.value));
    renderCategoryTabs();
    renderPalette('');

    // チュートリアル制御
    function renderTutorial() {
      const tut = CC.TUTORIALS[currentLessonIdx];
      lessonCleared = false;
      tutProgress.textContent = `Page ${tut.id} / ${CC.TUTORIALS.length}`;
      tutTitle.textContent = tut.title;
      tutSummary.textContent = tut.summary;
      tutHint.textContent = tut.hint;
      tutHint.classList.add('hidden');
      tutClearBanner.classList.add('hidden');
      btnTutPrev.disabled = currentLessonIdx === 0;
      btnTutNext.disabled = currentLessonIdx === CC.TUTORIALS.length - 1;
      btnTutSolution.style.display = tut.solution ? '' : 'none';
    }

    btnTutorial.addEventListener('click', () => {
      tutorialPanel.classList.toggle('hidden');
    });

    btnCloseTutorial.addEventListener('click', () => {
      tutorialPanel.classList.add('hidden');
    });

    btnTutHint.addEventListener('click', () => {
      tutHint.classList.toggle('hidden');
    });

    btnTutSolution.addEventListener('click', () => {
      const tut = CC.TUTORIALS[currentLessonIdx];
      if (!tut || !tut.solution) return;
      sim.deserialize(tut.solution);
      editor.resetCamera();
      updateStatusCounts();
      showToast('お手本回路を配置しました！');
    });

    btnTutPrev.addEventListener('click', () => {
      if (currentLessonIdx > 0) {
        currentLessonIdx -= 1;
        renderTutorial();
      }
    });

    btnTutNext.addEventListener('click', () => {
      if (currentLessonIdx < CC.TUTORIALS.length - 1) {
        currentLessonIdx += 1;
        renderTutorial();
      }
    });

    renderTutorial();

    // サンプル回路モーダル
    CC.SAMPLES.forEach((sample) => {
      const btn = document.createElement('button');
      btn.className = 'sample-card';
      btn.innerHTML = `
        <div class="sample-card-title">${sample.name}</div>
        <div class="sample-card-desc">${sample.description}</div>
      `;
      btn.addEventListener('click', () => {
        sim.deserialize(sample.data);
        editor.resetCamera();
        updateStatusCounts();
        samplesModal.classList.add('hidden');
        showToast(`サンプル「${sample.name}」を読み込みました`);
      });
      samplesList.appendChild(btn);
    });

    btnSamples.addEventListener('click', () => samplesModal.classList.remove('hidden'));
    btnCloseSamples.addEventListener('click', () => samplesModal.classList.add('hidden'));

    // ツールバー操作
    btnPlayPause.addEventListener('click', () => {
      isRunning = !isRunning;
      btnPlayPause.textContent = isRunning ? '⏸️ 実行中' : '▶️ 一時停止中';
      btnPlayPause.className = isRunning ? 'btn btn-primary' : 'btn btn-secondary';
    });

    btnStep.addEventListener('click', () => {
      sim.step();
      checkTutorialClear();
    });

    selectSpeed.addEventListener('change', () => {
      simIntervalMs = parseInt(selectSpeed.value, 10) || 70;
    });

    btnResetView.addEventListener('click', () => {
      editor.resetCamera();
      showToast('視点をリセットしました');
    });

    btnSave.addEventListener('click', () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sim.serialize()));
        showToast('💾 現在の回路をローカルに保存しました');
      } catch (e) {
        showToast('保存に失敗しました');
      }
    });

    btnLoad.addEventListener('click', () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          showToast('保存された回路データがありません');
          return;
        }
        sim.deserialize(JSON.parse(raw));
        editor.resetCamera();
        updateStatusCounts();
        showToast('📂 保存していた回路を読み込みました');
      } catch (e) {
        showToast('読み込みに失敗しました');
      }
    });

    btnClear.addEventListener('click', () => {
      openConfirm('ボードを全消去', '配置したすべてのブロックと電線を消去しますか？', () => {
        sim.clear();
        editor.selectedBlockId = null;
        editor.selectedWireId = null;
        updateStatusCounts();
        showToast('ボードをクリアしました');
      });
    });

    function checkTutorialClear() {
      if (tutorialPanel.classList.contains('hidden') || lessonCleared) return;
      const tut = CC.TUTORIALS[currentLessonIdx];
      if (tut && typeof tut.check === 'function' && tut.check(sim)) {
        lessonCleared = true;
        tutClearBanner.classList.remove('hidden');
        showToast(`🎉 ${tut.title} クリア！`);
      }
    }

    // メインループ
    function loop(now) {
      if (isRunning && now - lastSimTime >= simIntervalMs) {
        sim.step();
        lastSimTime = now;
        checkTutorialClear();
      }
      editor.render();
      requestAnimationFrame(loop);
    }

    updateStatusCounts();
    requestAnimationFrame(loop);
  }

  window.addEventListener('DOMContentLoaded', initApp);
})(window);
