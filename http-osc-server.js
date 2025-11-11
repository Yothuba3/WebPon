// ============================================
// HTTP OSCサーバー
// ブラウザ（HTTP POST） → このサーバー → OSC（UDP）
// ============================================

import express from 'express';
import cors from 'cors';
import osc from 'osc';

const app = express();

// 📚 解説：
// - 最もシンプルなアプローチ
// - HTTPで受け取ってOSC UDPに転送
// - 証明書不要、設定不要

const config = {
  httpPort: 8000,         // HTTPポート
  oscHost: '127.0.0.1',   // OSC送信先
  oscPort: 9000,          // OSC送信先ポート
};

console.log('🚀 HTTP OSCサーバーを起動中...');
console.log(`📡 HTTP: http://localhost:${config.httpPort}`);
console.log(`📤 OSC送信先: ${config.oscHost}:${config.oscPort}`);

// OSC UDPクライアント
const oscUdp = new osc.UDPPort({
  localAddress: '0.0.0.0',
  localPort: 0,
  remoteAddress: config.oscHost,
  remotePort: config.oscPort,
  metadata: true
});

oscUdp.open();

oscUdp.on('ready', () => {
  console.log('✅ OSC UDPクライアント準備完了');
});

oscUdp.on('error', (error) => {
  console.error('❌ OSC UDPエラー:', error);
});

// ミドルウェア
app.use(cors()); // CORSを許可
app.use(express.json()); // JSON bodyをパース

// OSCメッセージ送信エンドポイント
app.post('/osc', (req, res) => {
  try {
    const { address, value } = req.body;

    if (!address) {
      return res.status(400).json({ error: 'address is required' });
    }

    console.log(`📨 OSCメッセージ受信: ${address} = ${value}`);

    // OSCメッセージを送信
    oscUdp.send({
      address,
      args: [
        {
          type: typeof value === 'number' ?
            (Number.isInteger(value) ? 'i' : 'f') : 's',
          value: value
        }
      ]
    });

    console.log(`✅ OSCメッセージを送信: ${address} = ${value}`);

    res.json({ success: true });
  } catch (error) {
    console.error('❌ エラー:', error);
    res.status(500).json({ error: error.message });
  }
});

// ヘルスチェック
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// サーバー起動
app.listen(config.httpPort, () => {
  console.log('✅ HTTP OSCサーバーが起動しました！');
  console.log('');
  console.log('💡 使い方:');
  console.log(`   1. ブラウザで http://localhost:5173 を開く`);
  console.log('   2. VRChatなどのOSCアプリケーションを起動');
  console.log('   3. ボタンをクリックしてOSCメッセージを送信');
  console.log('');
  console.log('⚡ 特徴:');
  console.log('   - 証明書不要');
  console.log('   - 設定不要');
  console.log('   - シンプルで確実');
  console.log('');
  console.log('🛑 終了するには Ctrl+C を押してください');
  console.log('');
});

// プロセス終了時のクリーンアップ
process.on('SIGINT', () => {
  console.log('');
  console.log('👋 HTTP OSCサーバーを終了します...');
  oscUdp.close();
  process.exit();
});
