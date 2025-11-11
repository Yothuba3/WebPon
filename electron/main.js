// ============================================
// Electron Main Process
// WebPon - OSC Pondashi Electron App
// ============================================

const { app, BrowserWindow } = require('electron');
const path = require('path');
const { startOSCServer } = require('./osc-server');

// 📚 解説：
// - Main Process: Electronアプリのバックエンド（Node.js環境）
// - BrowserWindow: Reactアプリを表示するウィンドウ
// - OSCサーバーをここで起動

let mainWindow;
let oscServer;

// 開発モードの判定
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

function createWindow() {
  // メインウィンドウを作成
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'WebPon - OSC Pondashi',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      // セキュリティのためpreloadスクリプトを使用（今回は不要だが推奨設定）
    },
  });

  // 開発モード: Vite dev serverに接続
  if (isDev) {
    console.log('🚀 Development mode: Loading from Vite dev server');
    mainWindow.loadURL('http://localhost:5173');
    // 開発者ツールを自動で開く
    mainWindow.webContents.openDevTools();
  } else {
    // プロダクションモード: ビルドされたファイルを読み込む
    console.log('📦 Production mode: Loading built files');
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // ウィンドウが閉じられた時
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// macOS特有の問題回避
if (process.platform === 'darwin') {
  app.disableHardwareAcceleration(); // GPU加速を無効化（クラッシュ回避）
}

// Electronの初期化が完了したらウィンドウを作成
app.whenReady().then(async () => {
  console.log('✅ Electron app ready');

  // OSCサーバーを起動
  try {
    oscServer = await startOSCServer();
    console.log('✅ OSC Server started');
  } catch (error) {
    console.error('❌ Failed to start OSC server:', error);
  }

  // 少し待ってからウィンドウを作成（タイミング問題回避）
  setTimeout(() => {
    createWindow();
  }, 100);

  // macOS: Dockアイコンをクリックした時の動作
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// すべてのウィンドウが閉じられた時
app.on('window-all-closed', () => {
  // macOS以外ではアプリを終了
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// アプリ終了時のクリーンアップ
app.on('will-quit', () => {
  console.log('👋 Shutting down...');
  // OSCサーバーを停止
  if (oscServer) {
    oscServer.close();
  }
});

// エラーハンドリング
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled rejection:', error);
});
