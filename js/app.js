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
    const btnUndo = document.getElementById('btnUndo');
    const selectSpeed = document.getElementById('selectSpeed');
    const btnSettings = document.getElementById('btnSettings');
    const settingsModal = document.getElementById('settingsModal');
    const btnCloseSettings = document.getElementById('btnCloseSettings');
    const btnSettingsDone = document.getElementById('btnSettingsDone');
    const themeColorChoices = document.getElementById('themeColorChoices');
    const wireColorChoices = document.getElementById('wireColorChoices');
    const selectRightClickMode = document.getElementById('selectRightClickMode');
    const chkLockTransparent = document.getElementById('chkLockTransparent');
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
    window.addEventListener('touchstart', (e) => {
      if (!contextMenu.classList.contains('hidden') && !contextMenu.contains(e.target)) {
        hideContextMenu();
      }
    }, { passive: true });

    // モバイル・タブレット用パレット開閉トグル
    const paletteEl = document.querySelector('.palette');
    const btnTogglePalette = document.getElementById('btnTogglePalette');
    if (btnTogglePalette && paletteEl) {
      btnTogglePalette.addEventListener('click', () => {
        paletteEl.classList.toggle('mobile-open');
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideContextMenu();
    });

    // Ctrl+Z 最大5回までのUndo履歴スタック
    const MAX_UNDO = 5;
    const undoStack = [];

    function pushUndoSnapshot() {
      const snap = {
        circuit: sim.serialize(),
        lockZones: JSON.parse(JSON.stringify(editor.lockZones || []))
      };
      undoStack.push(snap);
      if (undoStack.length > MAX_UNDO) {
        undoStack.shift();
      }
    }

    function performUndo() {
      if (undoStack.length === 0) {
        showToast('これ以上戻せません（最大5回まで）');
        return;
      }
      const prev = undoStack.pop();
      sim.deserialize(prev.circuit);
      editor.lockZones = Array.isArray(prev.lockZones) ? prev.lockZones : [];
      editor.selectedBlockId = null;
      editor.selectedBlockIds.clear();
      editor.selectedWireId = null;
      inspectorControls.innerHTML = '';
      updateStatusCounts();
      showToast(`↩️ 1つ戻しました（残り${undoStack.length}回）`);
    }

    if (btnUndo) {
      btnUndo.addEventListener('click', performUndo);
    }

    // キーボードブロック用リアルタイム押下状態管理＆キー設定キャプチャ
    let capturingKeyboardBlock = null;
    let capturingKeyBtn = null;

    window.addEventListener('keydown', (e) => {
      if (capturingKeyboardBlock) {
        e.preventDefault();
        const keyName = e.key === ' ' ? 'Space' : e.key;
        capturingKeyboardBlock.state.key = keyName;
        if (capturingKeyBtn) {
          capturingKeyBtn.textContent = `⌨️ キーを押して設定 (現在: ${keyName})`;
        }
        showToast(`キーボード指定を「${keyName}」に設定しました`);
        capturingKeyboardBlock = null;
        capturingKeyBtn = null;
        return;
      }
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
      sim.setKeyPressed(e.key, true);
    });

    window.addEventListener('keyup', (e) => {
      sim.setKeyPressed(e.key, false);
    });

    window.addEventListener('blur', () => {
      sim.clearPressedKeys();
    });

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        performUndo();
      }
    });

    ctxDuplicate.addEventListener('click', () => {
      if (ctxTarget) {
        if (Array.isArray(ctxTarget.blocks) && ctxTarget.blocks.length > 1) {
          pushUndoSnapshot();
          const ids = ctxTarget.blocks.map((b) => b.id);
          const copies = sim.duplicateBlocks(ids);
          editor.selectedBlockIds.clear();
          copies.forEach((c) => editor.selectedBlockIds.add(c.id));
          editor.selectedBlockId = null;
          updateStatusCounts();
          showToast(`${copies.length}個のブロックをまとめて複製しました`);
        } else if (ctxTarget.block) {
          pushUndoSnapshot();
          const copy = sim.duplicateBlock(ctxTarget.block.id);
          if (copy) {
            editor.selectedBlockIds.clear();
            editor.selectedBlockIds.add(copy.id);
            editor.selectedBlockId = copy.id;
            showInspector(CC.BLOCK_MAP[copy.type], copy);
            updateStatusCounts();
            showToast(`「${CC.BLOCK_MAP[copy.type].name}」を複製しました`);
          }
        }
      }
      hideContextMenu();
    });

    ctxDelete.addEventListener('click', () => {
      if (ctxTarget) {
        if (ctxTarget.lockZone) {
          pushUndoSnapshot();
          editor.removeLockZone(ctxTarget.lockZone.id);
          showToast('🔓 ロック枠を解除しました');
        } else if (Array.isArray(ctxTarget.blocks) && ctxTarget.blocks.length > 1) {
          pushUndoSnapshot();
          const count = ctxTarget.blocks.length;
          ctxTarget.blocks.forEach((b) => sim.removeBlock(b.id));
          editor.selectedBlockIds.clear();
          editor.selectedBlockId = null;
          inspectorControls.innerHTML = '';
          updateStatusCounts();
          showToast(`${count}個のブロックをまとめて削除しました`);
        } else if (ctxTarget.block) {
          pushUndoSnapshot();
          sim.removeBlock(ctxTarget.block.id);
          editor.selectedBlockIds.delete(ctxTarget.block.id);
          if (editor.selectedBlockId === ctxTarget.block.id) editor.selectedBlockId = null;
          inspectorControls.innerHTML = '';
          updateStatusCounts();
          showToast('ブロックを削除しました');
        } else if (ctxTarget.wire) {
          pushUndoSnapshot();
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

    function startPaletteDrag(def, clientX, clientY) {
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
        startX: clientX,
        startY: clientY,
        moved: false
      };
    }

    function movePaletteDrag(clientX, clientY) {
      if (!paletteDrag) return;
      if (!paletteDrag.moved && Math.hypot(clientX - paletteDrag.startX, clientY - paletteDrag.startY) > 4) {
        paletteDrag.moved = true;
        paletteDrag.ghostEl.style.display = 'block';
      }
      if (paletteDrag.moved) {
        paletteDrag.ghostEl.style.left = `${clientX + 10}px`;
        paletteDrag.ghostEl.style.top = `${clientY + 10}px`;
      }
    }

    function endPaletteDrag(clientX, clientY) {
      if (!paletteDrag) return;
      const drag = paletteDrag;
      cleanupPaletteDrag();
      if (!drag.moved) return;

      const rect = canvas.getBoundingClientRect();
      const insideCanvas =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;

      if (insideCanvas) {
        const w = editor.screenToWorld(clientX - rect.left, clientY - rect.top);
        if (editor.isPointLocked(w.x, w.y)) {
          showToast('🔒 ロック枠内にはブロックを配置できません');
          return;
        }
        pushUndoSnapshot();
        const x = Math.round((w.x - drag.def.width / 2) / 10) * 10;
        const y = Math.round((w.y - drag.def.height / 2) / 10) * 10;
        const added = sim.addBlock(drag.def.type, x, y);
        if (added) {
          editor.selectedBlockIds.clear();
          editor.selectedBlockIds.add(added.id);
          editor.selectedBlockId = added.id;
          showInspector(drag.def, added);
          updateStatusCounts();
          showToast(`「${drag.def.name}」を配置しました`);
          if (paletteEl && window.innerWidth <= 820) {
            paletteEl.classList.remove('mobile-open');
          }
        }
      }
    }

    window.addEventListener('mousemove', (e) => movePaletteDrag(e.clientX, e.clientY));
    window.addEventListener('mouseup', (e) => endPaletteDrag(e.clientX, e.clientY));
    window.addEventListener('touchmove', (e) => {
      if (!paletteDrag || e.touches.length === 0) return;
      e.preventDefault();
      movePaletteDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    window.addEventListener('touchend', (e) => {
      if (!paletteDrag) return;
      const t = e.changedTouches && e.changedTouches[0];
      if (t) endPaletteDrag(t.clientX, t.clientY);
      else cleanupPaletteDrag();
    });
    window.addEventListener('touchcancel', cleanupPaletteDrag);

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
      onBeforeAction: () => {
        pushUndoSnapshot();
      },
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
      onContextMenu: ({ clientX, clientY, blocks, block, wire, lockZone }) => {
        const menuLeft = Math.max(8, Math.min(window.innerWidth - 190, clientX));
        const menuTop = Math.max(8, Math.min(window.innerHeight - 110, clientY));
        if (lockZone) {
          ctxTarget = { lockZone };
          ctxDuplicate.style.display = 'none';
          ctxDelete.textContent = '🔓 ロック枠を解除';
          contextMenu.style.left = `${menuLeft}px`;
          contextMenu.style.top = `${menuTop}px`;
          contextMenu.classList.remove('hidden');
          return;
        }
        const isMulti = Array.isArray(blocks) && blocks.length > 1;
        if (!isMulti && !block && !wire) {
          hideContextMenu();
          return;
        }
        ctxTarget = { blocks, block, wire };
        ctxDuplicate.style.display = (isMulti || block) ? 'block' : 'none';
        ctxDuplicate.textContent = isMulti ? `📋 ${blocks.length}個を複製` : '📋 複製';
        ctxDelete.textContent = isMulti ? `🗑️ ${blocks.length}個を削除` : (block ? '🗑️ 削除' : '✂️ 電線を削除');
        contextMenu.style.left = `${menuLeft}px`;
        contextMenu.style.top = `${menuTop}px`;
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
      } else if (blk.type === 'scr_move') {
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
      } else if (blk.type === 'image_val') {
        const fileInp = document.createElement('input');
        fileInp.type = 'file';
        fileInp.accept = 'image/*';
        fileInp.style.width = '155px';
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
      } else if (blk.type === 'keyboard_key') {
        const keySel = document.createElement('select');
        const presets = [
          'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter',
          'w', 'a', 's', 'd', 'z', 'x', 'q', 'e', '0', '1', '2', '3', '4', '5'
        ];
        const curKey = blk.state.key || 'Space';
        if (!presets.includes(curKey)) presets.unshift(curKey);
        presets.forEach((k) => {
          const opt = document.createElement('option');
          opt.value = k;
          opt.textContent = k;
          if (curKey === k) opt.selected = true;
          keySel.appendChild(opt);
        });
        keySel.addEventListener('change', () => {
          blk.state.key = keySel.value;
          showToast(`指定キーを「${keySel.value}」に変更しました`);
        });
        addRow('指定キー:', keySel);

        const capBtn = document.createElement('button');
        capBtn.className = 'btn btn-secondary';
        capBtn.textContent = `⌨️ キーを押して設定 (現在: ${curKey})`;
        capBtn.addEventListener('click', () => {
          capturingKeyboardBlock = blk;
          capturingKeyBtn = capBtn;
          capBtn.textContent = '⌨️ 割り当てたいキーを押してください...';
        });
        inspectorControls.appendChild(capBtn);
      } else if (blk.type === 'scr_obj_create') {
        const nameInp = document.createElement('input');
        nameInp.type = 'text';
        nameInp.maxLength = 16;
        nameInp.value = blk.state.objName || 'obj1';
        nameInp.addEventListener('input', () => {
          blk.state.objName = nameInp.value.trim().slice(0, 16) || 'obj1';
        });
        addRow('オブジェクト名:', nameInp);

        const spdInp = document.createElement('input');
        spdInp.type = 'number';
        spdInp.min = '1';
        spdInp.max = '30';
        spdInp.value = String(blk.state.speed || 5);
        spdInp.addEventListener('input', () => {
          const v = Math.max(1, Math.min(30, parseInt(spdInp.value, 10) || 5));
          blk.state.speed = v;
        });
        addRow('スピード(回/秒):', spdInp);

        const patSel = document.createElement('select');
        [
          ['horizontal', '左右に往復'],
          ['vertical', '上下に往復'],
          ['bounce', '斜めに跳ね返り'],
          ['orbit', 'ぐるぐる周回']
        ].forEach(([val, label]) => {
          const opt = document.createElement('option');
          opt.value = val;
          opt.textContent = label;
          if ((blk.state.pattern || 'bounce') === val) opt.selected = true;
          patSel.appendChild(opt);
        });
        patSel.addEventListener('change', () => { blk.state.pattern = patSel.value; });
        addRow('移動パターン(型2):', patSel);
      } else if (blk.type === 'scr_obj') {
        const sel = document.createElement('select');
        const names = sim.getScreenObjectNames();
        const emptyOpt = document.createElement('option');
        emptyOpt.value = '';
        emptyOpt.textContent = names.length > 0 ? '-- オブジェクトを選択 --' : '(オブジェクト作成で作成してください)';
        sel.appendChild(emptyOpt);
        names.forEach((n) => {
          const opt = document.createElement('option');
          opt.value = n;
          opt.textContent = n;
          if (blk.state.objectName === n) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener('change', () => {
          const chosen = sel.value;
          blk.state.objectName = chosen;
          // 既に同じオブジェクト名で別ブロックが表示電力(showPwr)を接続している場合、自分のshowPwr線を外す
          if (chosen) {
            const otherCtrl = sim.getObjectVisibilityController(chosen, blk.id);
            const myShowWire = sim.wires.find((w) => w.toBlockId === blk.id && w.toPin === 'showPwr');
            if (otherCtrl && myShowWire) {
              sim.removeWire(myShowWire.id);
              updateStatusCounts();
              showToast(`⚠️ 「${chosen}」の表示電力は別ブロックで設定済みのため電線を解除しました`);
            } else {
              showToast(`オブジェクト「${chosen}」を選択しました`);
            }
          }
        });
        addRow('表示オブジェクト:', sel);
      } else if (blk.type === 'var_ref') {
        const sel = document.createElement('select');
        const names = sim.getVariableNames();
        const emptyOpt = document.createElement('option');
        emptyOpt.value = '';
        emptyOpt.textContent = names.length > 0 ? '-- 変数を選択 --' : '(変数作成で作成してください)';
        sel.appendChild(emptyOpt);
        names.forEach((n) => {
          const opt = document.createElement('option');
          opt.value = n;
          opt.textContent = `$${n}`;
          if (blk.state.varName === n) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener('change', () => {
          blk.state.varName = sel.value;
          if (sel.value) showToast(`変数「$${sel.value}」を呼び出しました`);
        });
        addRow('呼び出す変数:', sel);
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
        blk.type === 'net_chat_send' ||
        blk.type === 'net_chat_recv' ||
        blk.type === 'net_block_send' ||
        blk.type === 'net_block_recv' ||
        blk.type === 'net_temp_chat'
      ) {
        const chInp = document.createElement('input');
        chInp.type = 'text';
        chInp.maxLength = 20;
        chInp.value = blk.state.channel || 'ch1';
        chInp.addEventListener('input', () => { blk.state.channel = chInp.value.trim().slice(0, 20) || 'ch1'; });
        addRow('チャンネル:', chInp);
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
        CC.CATEGORIES.map((c) => ({ id: c.id, name: c.name.replace(/^[^\s]+\s/, '') }))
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
          btn.style.borderTopColor = def.color;
          btn.innerHTML = `
            <span class="block-chip-badge" style="background:${def.color}">${def.short}</span>
            <span class="block-item-name">${def.name}</span>
          `;
          btn.addEventListener('mouseenter', () => showInspector(def));
          btn.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            startPaletteDrag(def, e.clientX, e.clientY);
          });
          btn.addEventListener('touchstart', (e) => {
            if (e.touches.length !== 1) return;
            startPaletteDrag(def, e.touches[0].clientX, e.touches[0].clientY);
          }, { passive: true });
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

    // 設定モーダル（3種テーマカラー＆7種電流カラー）
    const THEME_KEY = 'computer_create_theme_v1';
    const WIRE_COLOR_KEY = 'computer_create_wire_color_v1';
    const THEME_LABELS = { dark: '🌌 ダーク', light: '☀️ ライト', cyber: '💚 サイバー' };
    const WIRE_LABELS = {
      green: '🟢 緑',
      red: '🔴 赤',
      blue: '🔵 青',
      yellow: '🟡 黄色',
      black: '⚫ 黒',
      white: '⚪ 白',
      purple: '🟣 紫'
    };

    function applyTheme(themeName) {
      const valid = ['dark', 'light', 'cyber'].includes(themeName) ? themeName : 'dark';
      document.body.setAttribute('data-theme', valid);
      editor.setTheme(valid);
      if (themeColorChoices) {
        themeColorChoices.querySelectorAll('[data-theme-opt]').forEach((btn) => {
          btn.classList.toggle('active', btn.getAttribute('data-theme-opt') === valid);
        });
      }
      try { localStorage.setItem(THEME_KEY, valid); } catch (e) {}
    }

    function applyWireColor(colorKey) {
      const valid = WIRE_LABELS[colorKey] ? colorKey : 'green';
      editor.setWireColor(valid);
      if (wireColorChoices) {
        wireColorChoices.querySelectorAll('[data-wire-opt]').forEach((btn) => {
          btn.classList.toggle('active', btn.getAttribute('data-wire-opt') === valid);
        });
      }
      try { localStorage.setItem(WIRE_COLOR_KEY, valid); } catch (e) {}
    }

    if (btnSettings && settingsModal) {
      btnSettings.addEventListener('click', () => settingsModal.classList.remove('hidden'));
      const closeSettings = () => settingsModal.classList.add('hidden');
      if (btnCloseSettings) btnCloseSettings.addEventListener('click', closeSettings);
      if (btnSettingsDone) btnSettingsDone.addEventListener('click', closeSettings);
      settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) closeSettings();
      });
    }

    if (themeColorChoices) {
      themeColorChoices.querySelectorAll('[data-theme-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-theme-opt');
          applyTheme(val);
          showToast(`テーマカラーを「${THEME_LABELS[val] || val}」に変更しました`);
        });
      });
    }

    if (wireColorChoices) {
      wireColorChoices.querySelectorAll('[data-wire-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-wire-opt');
          applyWireColor(val);
          showToast(`電流カラーを「${WIRE_LABELS[val] || val}」に変更しました`);
        });
      });
    }

    let savedTheme = 'dark';
    let savedWireColor = 'green';
    try {
      savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
      savedWireColor = localStorage.getItem(WIRE_COLOR_KEY) || 'green';
    } catch (e) {}
    applyTheme(savedTheme);
    applyWireColor(savedWireColor);

    if (selectRightClickMode) {
      selectRightClickMode.addEventListener('change', () => {
        editor.setRightClickMode(selectRightClickMode.value);
        showToast(selectRightClickMode.value === 'lock' ? '🔒 右クリック設定：ロック枠モード' : '🖱️ 右クリック設定：範囲選択モード');
      });
    }
    if (chkLockTransparent) {
      chkLockTransparent.addEventListener('change', () => {
        editor.setLockTransparent(chkLockTransparent.checked);
        showToast(chkLockTransparent.checked ? '👁️ ロック枠：中が透けて見えます（操作不可）' : '🙈 ロック枠：中を隠します（操作不可）');
      });
    }

    btnResetView.addEventListener('click', () => {
      editor.resetCamera();
      showToast('視点をリセットしました');
    });

    btnSave.addEventListener('click', () => {
      try {
        const payload = sim.serialize();
        payload.lockZones = editor.lockZones || [];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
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
        pushUndoSnapshot();
        const parsed = JSON.parse(raw);
        sim.deserialize(parsed);
        editor.lockZones = Array.isArray(parsed.lockZones) ? parsed.lockZones : [];
        editor.resetCamera();
        updateStatusCounts();
        showToast('📂 保存していた回路を読み込みました');
      } catch (e) {
        showToast('読み込みに失敗しました');
      }
    });

    btnClear.addEventListener('click', () => {
      openConfirm('ボードを全消去', '配置したすべてのブロックと電線を消去しますか？', () => {
        pushUndoSnapshot();
        sim.clear();
        editor.lockZones = [];
        editor.selectedBlockId = null;
        editor.selectedBlockIds.clear();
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
