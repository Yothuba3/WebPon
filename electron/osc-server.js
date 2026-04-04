// ============================================
// OSCサーバーモジュール（Electron用）
// Socket.IO → OSC UDP
// ============================================

const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const osc = require('osc');
const net = require('net');

const config = {
  signalPort: 8000,       // Socket.IOサーバーポート
  oscHost: '127.0.0.1',   // デフォルトOSC送信先
  oscPort: 9000,          // デフォルトOSC送信先ポート
  oscReceivePort: 9001,   // OSC受信ポート（デフォルト）
};

// ルーム管理（LAN同期機能）
const rooms = new Map(); // roomCode -> { host: socketId, guests: Set<socketId>, state: {} }

// ランダムなルームコードを生成（6桁の英数字）
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 紛らわしい文字を除外
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function startOSCServer() {
  return new Promise((resolve, reject) => {
    console.log('🚀 OSCサーバーを起動中...');
    console.log(`📡 Socket.IO: http://localhost:${config.signalPort}`);
    console.log(`📤 デフォルトOSC送信先: ${config.oscHost}:${config.oscPort}`);

    const app = express();
    const httpServer = createServer(app);
    const io = new Server(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      }
    });

    // OSC UDPクライアント（送信用 - 複数送信先対応）
    const oscUdp = new osc.UDPPort({
      localAddress: '0.0.0.0',
      localPort: 0,
      metadata: true
    });

    oscUdp.open();

    oscUdp.on('ready', () => {
      console.log('✅ OSC UDPクライアント準備完了');
    });

    oscUdp.on('error', (error) => {
      console.error('❌ OSC UDPエラー:', error);
    });

    // OSC UDPリスナー（受信用）
    let oscReceivePort = config.oscReceivePort;
    const oscListener = new osc.UDPPort({
      localAddress: '0.0.0.0',
      localPort: oscReceivePort,
      metadata: true
    });

    oscListener.open();

    oscListener.on('ready', () => {
      console.log(`📥 OSC受信リスナー起動: ポート ${oscReceivePort}`);
    });

    oscListener.on('message', (oscMsg) => {
      try {
        console.log(`📬 OSC受信: ${oscMsg.address}`, oscMsg.args);

        // Socket.IOで全クライアントに転送
        io.emit('osc-received', {
          address: oscMsg.address,
          args: oscMsg.args
        });
      } catch (error) {
        console.error('❌ OSC受信処理エラー:', error);
      }
    });

    oscListener.on('error', (error) => {
      console.error('❌ OSC受信エラー:', error);
    });

    // Socket.IO接続ハンドラ
    io.on('connection', (socket) => {
      console.log('🔗 クライアントが接続しました:', socket.id);

      // 接続成功を通知
      socket.emit('connected');

      // OSCメッセージ受信（複数送信先対応）
      socket.on('osc', (data) => {
        try {
          const { address, value, host, port } = data;

          // デフォルトの送信先を使用（hostまたはportが指定されていない場合）
          const targetHost = host || config.oscHost;
          const targetPort = port || config.oscPort;

          console.log(`📨 OSC: ${address} = ${value} → ${targetHost}:${targetPort}`);

          // OSCメッセージを指定された送信先に送信
          oscUdp.send(
            {
              address,
              args: [
                {
                  type: typeof value === 'number' ?
                    (Number.isInteger(value) ? 'i' : 'f') : 's',
                  value: value
                }
              ]
            },
            targetHost,
            targetPort
          );

          console.log(`✅ OSC送信完了: ${address} → ${targetHost}:${targetPort}`);
        } catch (error) {
          console.error('❌ メッセージ処理エラー:', error);
        }
      });

      // OSC接続テスト（TCP接続チェック）
      socket.on('test-osc', (data, callback) => {
        const { host, port } = data;
        console.log(`🔍 接続テスト: ${host}:${port}`);

        // ホスト名が空または無効な場合は失敗
        if (!host || host.trim() === '') {
          console.error('❌ ホスト名が無効です');
          callback({ success: false, error: 'invalid_host' });
          return;
        }

        // ポートが無効な場合は失敗
        if (!port || port < 1 || port > 65535) {
          console.error('❌ ポート番号が無効です');
          callback({ success: false, error: 'invalid_port' });
          return;
        }

        // TCP接続テスト（タイムアウト: 2秒）
        const testSocket = new net.Socket();
        const timeout = 2000;
        let timedOut = false;

        const timer = setTimeout(() => {
          timedOut = true;
          testSocket.destroy();
          console.error(`❌ 接続タイムアウト: ${host}:${port}`);
          callback({ success: false, error: 'timeout' });
        }, timeout);

        testSocket.on('connect', () => {
          clearTimeout(timer);
          testSocket.destroy();
          console.log(`✅ 接続成功: ${host}:${port}`);
          callback({ success: true });
        });

        testSocket.on('error', (error) => {
          if (!timedOut) {
            clearTimeout(timer);
            console.error(`❌ 接続エラー: ${host}:${port} - ${error.code}`);
            callback({ success: false, error: error.code || error.message });
          }
        });

        testSocket.connect(port, host);
      });

      // ========================================
      // LAN同期機能のイベントハンドラ
      // ========================================

      // ルーム作成（ホスト）
      socket.on('create-room', (data, callback) => {
        console.log('🔄 create-roomイベントを受信しました:', data);
        try {
          const { deviceName, initialState } = data;

          // 既に他のルームに参加している場合は離脱
          for (const [code, room] of rooms.entries()) {
            if (room.host === socket.id || room.guests.has(socket.id)) {
              if (room.host === socket.id) {
                // ホストが離脱する場合、ルームを削除
                rooms.delete(code);
                io.to(code).emit('room-closed');
              } else {
                // ゲストが離脱する場合、ゲストリストから削除
                room.guests.delete(socket.id);
                io.to(code).emit('guest-left', { guestId: socket.id });
              }
              socket.leave(code);
            }
          }

          // 新しいルームコードを生成（既存と重複しないようにする）
          let roomCode;
          do {
            roomCode = generateRoomCode();
          } while (rooms.has(roomCode));

          // ルームを作成
          rooms.set(roomCode, {
            host: socket.id,
            hostName: deviceName || 'Host',
            guests: new Set(),
            state: initialState || {},
            createdAt: new Date().toISOString()
          });

          socket.join(roomCode);
          console.log(`🏠 ルーム作成: ${roomCode} (ホスト: ${socket.id})`);

          callback({ success: true, roomCode });
        } catch (error) {
          console.error('❌ ルーム作成エラー:', error);
          callback({ success: false, error: error.message });
        }
      });

      // ルーム参加（ゲスト）
      socket.on('join-room', (data, callback) => {
        try {
          const { roomCode, deviceName } = data;

          // ルームが存在するか確認
          if (!rooms.has(roomCode)) {
            callback({ success: false, error: 'ルームが見つかりません' });
            return;
          }

          const room = rooms.get(roomCode);

          // 既に他のルームに参加している場合は離脱
          for (const [code, r] of rooms.entries()) {
            if (r.host === socket.id || r.guests.has(socket.id)) {
              if (r.host === socket.id) {
                // ホストが離脱する場合、ルームを削除
                rooms.delete(code);
                io.to(code).emit('room-closed');
              } else {
                // ゲストが離脱する場合、ゲストリストから削除
                r.guests.delete(socket.id);
                io.to(code).emit('guest-left', { guestId: socket.id });
              }
              socket.leave(code);
            }
          }

          // ルームに参加
          room.guests.add(socket.id);
          socket.join(roomCode);

          console.log(`👥 ゲスト参加: ${roomCode} (ゲスト: ${socket.id})`);

          // ホストに新しいゲストを通知
          io.to(room.host).emit('guest-joined', {
            guestId: socket.id,
            guestName: deviceName || 'Guest',
            timestamp: new Date().toISOString()
          });

          // ゲストに現在の状態を送信
          callback({
            success: true,
            state: room.state,
            hostName: room.hostName
          });
        } catch (error) {
          console.error('❌ ルーム参加エラー:', error);
          callback({ success: false, error: error.message });
        }
      });

      // 状態同期（ホストからゲストへ）
      socket.on('sync-state', (data) => {
        try {
          const { roomCode, syncMessage } = data;

          // ルームが存在し、送信者がホストであることを確認
          if (!rooms.has(roomCode)) {
            console.warn(`⚠️ 同期失敗: ルーム ${roomCode} が見つかりません`);
            return;
          }

          const room = rooms.get(roomCode);
          if (room.host !== socket.id) {
            console.warn(`⚠️ 同期失敗: ${socket.id} はホストではありません`);
            return;
          }

          // 状態を更新
          if (syncMessage.type === 'full-sync') {
            room.state = syncMessage.data;
          } else {
            // 部分的な更新の場合、マージ（簡易実装）
            room.state = { ...room.state, ...syncMessage.data };
          }

          // 全ゲストに配信（ホスト自身を除く）
          socket.to(roomCode).emit('state-synced', {
            syncMessage,
            timestamp: new Date().toISOString()
          });

          console.log(`🔄 状態同期: ${roomCode} (タイプ: ${syncMessage.type})`);
        } catch (error) {
          console.error('❌ 状態同期エラー:', error);
        }
      });

      // ルーム離脱
      socket.on('leave-room', (data) => {
        try {
          const { roomCode } = data;

          if (!rooms.has(roomCode)) {
            return;
          }

          const room = rooms.get(roomCode);

          if (room.host === socket.id) {
            // ホストが離脱する場合、ルームを削除
            rooms.delete(roomCode);
            io.to(roomCode).emit('room-closed');
            console.log(`🏠 ルーム削除: ${roomCode}`);
          } else if (room.guests.has(socket.id)) {
            // ゲストが離脱する場合、ゲストリストから削除
            room.guests.delete(socket.id);
            io.to(roomCode).emit('guest-left', { guestId: socket.id });
            console.log(`👋 ゲスト離脱: ${roomCode} (ゲスト: ${socket.id})`);
          }

          socket.leave(roomCode);
        } catch (error) {
          console.error('❌ ルーム離脱エラー:', error);
        }
      });

      // 切断（自動クリーンアップ）
      socket.on('disconnect', () => {
        console.log('👋 クライアント切断:', socket.id);

        // このクライアントが参加していたルームをクリーンアップ
        for (const [roomCode, room] of rooms.entries()) {
          if (room.host === socket.id) {
            // ホストが切断した場合、ルームを削除
            rooms.delete(roomCode);
            io.to(roomCode).emit('room-closed');
            console.log(`🏠 ルーム削除（ホスト切断）: ${roomCode}`);
          } else if (room.guests.has(socket.id)) {
            // ゲストが切断した場合、ゲストリストから削除
            room.guests.delete(socket.id);
            io.to(roomCode).emit('guest-left', { guestId: socket.id });
            console.log(`👋 ゲスト離脱（切断）: ${roomCode}`);
          }
        }
      });
    });

    // HTTPサーバー起動
    httpServer.listen(config.signalPort, () => {
      console.log('✅ OSCサーバーが起動しました！');
      
      // closeメソッドを持つオブジェクトを返す
      resolve({
        close: () => {
          console.log('👋 OSCサーバーを停止します...');
          oscUdp.close();
          oscListener.close();
          io.close();
          httpServer.close();
        }
      });
    });

    httpServer.on('error', (error) => {
      console.error('❌ サーバー起動エラー:', error);
      reject(error);
    });
  });
}

module.exports = { startOSCServer };
