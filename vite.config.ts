import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Electron用: 相対パスに変更（ファイルプロトコルで動作するため）
  base: './',
})
