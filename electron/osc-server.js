// ============================================
// OSCサーバーモジュール（Electron用）
// Socket.IO → OSC UDP
// ============================================

const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const osc = require('osc');

const config = {
  signalPort: 8000,       // Socket.IOサーバーポート
  oscHost: '127.0.0.1',   // デフォルトOSC送信先
  oscPort: 9000,          // デフォルトOSC送信先ポート
};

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

    // OSC UDPクライアント（複数送信先対応）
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

      // OSC接続テスト（Ping）
      socket.on('test-osc', (data, callback) => {
        try {
          const { host, port } = data;
          console.log(`🔍 接続テスト: ${host}:${port}`);

          // テストOSCメッセージを送信（/webpon/pingアドレス）
          oscUdp.send(
            {
              address: '/webpon/ping',
              args: [
                {
                  type: 'i',
                  value: 1
                }
              ]
            },
            host,
            port
          );

          console.log(`✅ テスト送信成功: ${host}:${port}`);
          callback({ success: true });
        } catch (error) {
          console.error('❌ テスト送信エラー:', error);
          callback({ success: false });
        }
      });

      // 切断
      socket.on('disconnect', () => {
        console.log('👋 クライアント切断:', socket.id);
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
