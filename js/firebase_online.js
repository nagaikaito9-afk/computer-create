/**
 * コンピュータークリエイト 2.0 - Firebase Realtime Database オンライン通信サービス
 * ・DB URLは本番固定（Object.freezeによる改ざん防止・ユーザー編集不可）
 * ・厳格なペイロード検証・レート制限・文字数制限
 * ・オンラインブロック削除時に該当ルーム(/channels/{roomId})をDBから即座に完全削除
 * ・一時チャットは1発言最大20文字・履歴最大10件のみ保持（古い履歴はDBから削除）
 */
(function (global) {
  'use strict';

  global.ComputerCreate = global.ComputerCreate || {};

  // 不変の本番用Firebase設定（公開環境での改ざんを防止）
  const FIREBASE_CONFIG = Object.freeze({
    apiKey: 'AIzaSyBuezUiuVAW1x54scefLY0GVcstYqZ6jkI',
    authDomain: 'computer-create.firebaseapp.com',
    databaseURL: 'https://computer-create-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'computer-create',
    storageBucket: 'computer-create.firebasestorage.app',
    messagingSenderId: '553923885184',
    appId: '1:553923885184:web:277164676779804bc74e65'
  });

  function sanitizeKey(str, fallback) {
    const cleaned = String(str || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    return cleaned.slice(0, 20) || fallback;
  }

  function sanitizeSignalValue(value) {
    if (value === null || value === undefined || value === 0 || value === false) return 0;
    if (value === 1 || value === true) return 1;
    if (typeof value === 'object') {
      if (value.__kind === 'num') {
        const n = Number(value.value);
        return { __kind: 'num', value: Number.isFinite(n) ? Math.max(-999999, Math.min(999999, n)) : 0 };
      }
      if (value.__kind === 'color') {
        const c = /^#[0-9a-fA-F]{6}$/.test(String(value.color || '')) ? value.color : '#38bdf8';
        return { __kind: 'color', color: c };
      }
      if (value.__kind === 'text') {
        return { __kind: 'text', text: String(value.text || '').slice(0, 50) };
      }
    }
    return 1;
  }

  class OnlineService {
    constructor() {
      this.app = null;
      this.auth = null;
      this.db = null;
      this.status = 'idle'; // idle | connecting | connected | local_only
      this.errorMsg = '';
      this.uid = null;

      this.signalCache = new Map();
      this.messageCache = new Map();
      this.blockSnapCache = new Map();
      this.tempChatCache = new Map(); // key -> Array<{ text, ts, sender }>
      this.activeListeners = new Map();
      this.lastSentMap = new Map();
      this.lastWriteAt = new Map();

      // 同一ブラウザ別タブ間リアルタイム同期用
      this.bc = (typeof BroadcastChannel !== 'undefined')
        ? new BroadcastChannel('computer_create_online_bus_v2')
        : null;

      if (this.bc) {
        this.bc.onmessage = (ev) => {
          const msg = ev.data;
          if (!msg) return;
          if (msg.kind === 'delete_room' && msg.roomId) {
            this._purgeLocalRoomCaches(msg.roomId);
            return;
          }
          if (!msg.key) return;
          if (msg.kind === 'signal') {
            this.signalCache.set(msg.key, { value: msg.value, ts: msg.ts });
          } else if (msg.kind === 'chat') {
            this.messageCache.set(msg.key, { text: msg.text, ts: msg.ts });
          } else if (msg.kind === 'block_snap') {
            this.blockSnapCache.set(msg.key, msg.snap);
          } else if (msg.kind === 'temp_chat') {
            this.tempChatCache.set(msg.key, Array.isArray(msg.list) ? msg.list.slice(-10) : []);
          }
        };
      }
    }

    _canWrite(rateKey, minIntervalMs) {
      const now = Date.now();
      const prev = this.lastWriteAt.get(rateKey) || 0;
      if (now - prev < minIntervalMs) return false;
      this.lastWriteAt.set(rateKey, now);
      return true;
    }

    ensureConnected() {
      if (this.status === 'connected' || this.status === 'connecting') return;
      if (typeof global.firebase === 'undefined') {
        this.status = 'local_only';
        this.errorMsg = 'Firebase SDK未読込';
        return;
      }

      this.status = 'connecting';
      try {
        if (!global.firebase.apps || global.firebase.apps.length === 0) {
          this.app = global.firebase.initializeApp(FIREBASE_CONFIG);
        } else {
          this.app = global.firebase.app();
        }
        this.auth = global.firebase.auth();
        this.db = global.firebase.database();

        this.auth.signInAnonymously()
          .then((cred) => {
            this.uid = cred && cred.user ? cred.user.uid : 'anon';
            this.status = 'connected';
            this.errorMsg = '';
            this.activeListeners.forEach((info, mapKey) => {
              if (!info.attached) {
                this._attachDbListener(mapKey, info.key, info.kind);
              }
            });
          })
          .catch((err) => {
            console.warn('Firebase Auth error:', err);
            this.status = 'local_only';
            this.errorMsg = err && err.message ? err.message : '認証エラー';
          });
      } catch (e) {
        console.warn('Firebase Init error:', e);
        this.status = 'local_only';
        this.errorMsg = e && e.message ? e.message : '初期化エラー';
      }
    }

    _attachDbListener(mapKey, key, kind) {
      if (!this.db || this.status !== 'connected') return;
      const info = this.activeListeners.get(mapKey);
      if (info && info.attached) return;

      const pathMap = {
        signal: `channels/${key}/signal`,
        chat: `channels/${key}/chat`,
        block_snap: `channels/${key}/blockSnap`,
        temp_chat: `channels/${key}/tempChat`
      };
      const path = pathMap[kind];
      if (!path) return;

      const ref = this.db.ref(path);
      const handler = (snap) => {
        const val = snap.val();
        if (val === null || val === undefined) {
          // ルーム削除を検知してキャッシュを即クリア
          if (kind === 'signal') this.signalCache.delete(key);
          else if (kind === 'chat') this.messageCache.delete(key);
          else if (kind === 'block_snap') this.blockSnapCache.delete(key);
          else if (kind === 'temp_chat') this.tempChatCache.set(key, []);
          return;
        }
        if (kind === 'chat') {
          this.messageCache.set(key, { text: String(val.text || '').slice(0, 50), ts: val.ts || Date.now() });
        } else if (kind === 'signal') {
          this.signalCache.set(key, { value: sanitizeSignalValue(val.value), ts: val.ts || Date.now() });
        } else if (kind === 'block_snap') {
          this.blockSnapCache.set(key, val);
        } else if (kind === 'temp_chat') {
          const arr = Array.isArray(val) ? val : Object.values(val);
          const clean = arr
            .filter((item) => item && typeof item.text === 'string')
            .sort((a, b) => (a.ts || 0) - (b.ts || 0))
            .slice(-10)
            .map((item) => ({ text: item.text.slice(0, 20), ts: item.ts || 0 }));
          this.tempChatCache.set(key, clean);
        }
      };
      ref.on('value', handler, (err) => {
        console.warn('Firebase DB listen error:', err);
        this.errorMsg = err && err.message ? err.message : 'DB権限エラー';
      });
      this.activeListeners.set(mapKey, { key, kind, attached: true, ref, handler });
    }

    _purgeLocalRoomCaches(roomId) {
      const r = sanitizeKey(roomId, 'room1');
      const prefix = r + '/';
      [this.signalCache, this.messageCache, this.blockSnapCache, this.tempChatCache].forEach((map) => {
        Array.from(map.keys()).forEach((k) => {
          if (k.startsWith(prefix)) map.delete(k);
        });
      });
      Array.from(this.lastSentMap.keys()).forEach((k) => {
        if (k.includes(prefix)) this.lastSentMap.delete(k);
      });
    }

    /**
     * オンラインブロック削除時にデータベースから該当ルームを完全削除する
     */
    deleteRoom(roomId) {
      const r = sanitizeKey(roomId, 'room1');
      this._purgeLocalRoomCaches(r);

      // 該当ルームに紐づくリスナーをデタッチ
      Array.from(this.activeListeners.entries()).forEach(([mapKey, info]) => {
        if (info.key && info.key.startsWith(r + '/')) {
          if (info.ref && info.handler) {
            try { info.ref.off('value', info.handler); } catch (e) {}
          }
          this.activeListeners.delete(mapKey);
        }
      });

      if (this.bc) {
        this.bc.postMessage({ kind: 'delete_room', roomId: r });
      }
      if (this.db && this.status === 'connected') {
        this.db.ref(`channels/${r}`).remove().catch((err) => {
          console.warn('Room delete error:', err);
        });
      }
    }

    // --- 信号送受信 ---
    subscribeSignal(roomId, channel) {
      const key = `${sanitizeKey(roomId, 'room1')}/${sanitizeKey(channel, 'ch1')}`;
      const mapKey = 'sig:' + key;
      if (!this.activeListeners.has(mapKey)) {
        this.activeListeners.set(mapKey, { key, kind: 'signal', attached: false });
      }
      if (this.status === 'connected') this._attachDbListener(mapKey, key, 'signal');
      const entry = this.signalCache.get(key);
      return entry ? entry.value : 0;
    }

    publishSignal(roomId, channel, value) {
      const key = `${sanitizeKey(roomId, 'room1')}/${sanitizeKey(channel, 'ch1')}`;
      const cleanVal = sanitizeSignalValue(value);
      const serialized = JSON.stringify(cleanVal);
      if (this.lastSentMap.get('sig:' + key) === serialized) return;
      if (!this._canWrite('sig:' + key, 60)) return;
      this.lastSentMap.set('sig:' + key, serialized);

      const payload = { value: cleanVal, ts: Date.now() };
      this.signalCache.set(key, payload);

      if (this.bc) this.bc.postMessage({ kind: 'signal', key, value: cleanVal, ts: payload.ts });
      if (this.db && this.status === 'connected') {
        this.db.ref(`channels/${key}/signal`).set(payload).catch(() => {});
      }
    }

    // --- 文字送受信 ---
    subscribeChat(roomId, channel) {
      const key = `${sanitizeKey(roomId, 'room1')}/${sanitizeKey(channel, 'chat1')}`;
      const mapKey = 'chat:' + key;
      if (!this.activeListeners.has(mapKey)) {
        this.activeListeners.set(mapKey, { key, kind: 'chat', attached: false });
      }
      if (this.status === 'connected') this._attachDbListener(mapKey, key, 'chat');
      return this.messageCache.get(key) || { text: '', ts: 0 };
    }

    publishChat(roomId, channel, text) {
      const key = `${sanitizeKey(roomId, 'room1')}/${sanitizeKey(channel, 'chat1')}`;
      if (!this._canWrite('chat:' + key, 150)) return;
      const cleanText = String(text || '').slice(0, 50);
      const payload = { text: cleanText, ts: Date.now() };
      this.messageCache.set(key, payload);

      if (this.bc) this.bc.postMessage({ kind: 'chat', key, text: cleanText, ts: payload.ts });
      if (this.db && this.status === 'connected') {
        this.db.ref(`channels/${key}/chat`).set(payload).catch(() => {});
      }
    }

    // --- オンラインブロック状態送受信 ---
    subscribeBlockSnapshot(roomId, channel) {
      const key = `${sanitizeKey(roomId, 'room1')}/${sanitizeKey(channel, 'blk1')}`;
      const mapKey = 'blk:' + key;
      if (!this.activeListeners.has(mapKey)) {
        this.activeListeners.set(mapKey, { key, kind: 'block_snap', attached: false });
      }
      if (this.status === 'connected') this._attachDbListener(mapKey, key, 'block_snap');
      return this.blockSnapCache.get(key) || null;
    }

    publishBlockSnapshot(roomId, channel, snapshot) {
      const key = `${sanitizeKey(roomId, 'room1')}/${sanitizeKey(channel, 'blk1')}`;
      const sanitizeClone = (obj, maxChars) => {
        if (!obj || typeof obj !== 'object') return {};
        try {
          const json = JSON.stringify(obj);
          if (!json || json.length > maxChars) return {};
          return JSON.parse(json);
        } catch (e) {
          return {};
        }
      };

      const safeSnap = snapshot ? {
        type: String(snapshot.type || '').slice(0, 24),
        name: String(snapshot.name || '').slice(0, 24),
        color: /^#[0-9a-fA-F]{6}$/.test(String(snapshot.color || '')) ? snapshot.color : '#0284c7',
        summary: String(snapshot.summary || '').slice(0, 32),
        active: !!snapshot.active,
        state: sanitizeClone(snapshot.state, 65000),
        inputValues: sanitizeClone(snapshot.inputValues, 8000),
        outputValues: sanitizeClone(snapshot.outputValues, 8000),
        ts: Date.now()
      } : null;

      const sig = JSON.stringify(safeSnap ? {
        t: safeSnap.type,
        s: safeSnap.summary,
        a: safeSnap.active,
        st: safeSnap.state,
        iv: safeSnap.inputValues,
        ov: safeSnap.outputValues
      } : null);
      if (this.lastSentMap.get('blk:' + key) === sig) return;
      if (!this._canWrite('blk:' + key, 100)) return;
      this.lastSentMap.set('blk:' + key, sig);

      this.blockSnapCache.set(key, safeSnap);
      if (this.bc) this.bc.postMessage({ kind: 'block_snap', key, snap: safeSnap });
      if (this.db && this.status === 'connected') {
        this.db.ref(`channels/${key}/blockSnap`).set(safeSnap).catch(() => {});
      }
    }

    // --- オンライン一時チャット（1発言最大20文字・履歴最大10件のみ保存、それ以前は削除） ---
    subscribeTempChat(roomId, channel) {
      const key = `${sanitizeKey(roomId, 'room1')}/${sanitizeKey(channel, 'tchat1')}`;
      const mapKey = 'tchat:' + key;
      if (!this.activeListeners.has(mapKey)) {
        this.activeListeners.set(mapKey, { key, kind: 'temp_chat', attached: false });
      }
      if (this.status === 'connected') this._attachDbListener(mapKey, key, 'temp_chat');
      return this.tempChatCache.get(key) || [];
    }

    postTempChat(roomId, channel, rawText) {
      const cleanText = String(rawText || '').trim().slice(0, 20);
      if (!cleanText) return false;
      const key = `${sanitizeKey(roomId, 'room1')}/${sanitizeKey(channel, 'tchat1')}`;
      if (!this._canWrite('tchat:' + key, 150)) return false;

      const prev = this.tempChatCache.get(key) || [];
      // 最大10件のみ保持し、11件目以降は古い履歴を削除
      const next = prev.concat([{ text: cleanText, ts: Date.now() }]).slice(-10);
      this.tempChatCache.set(key, next);

      if (this.bc) this.bc.postMessage({ kind: 'temp_chat', key, list: next });
      if (this.db && this.status === 'connected') {
        // 配列ごと上書きすることで10件以前の履歴をDBからも完全削除
        this.db.ref(`channels/${key}/tempChat`).set(next).catch(() => {});
      }
      return true;
    }
  }

  global.ComputerCreate.onlineService = new OnlineService();
})(window);
