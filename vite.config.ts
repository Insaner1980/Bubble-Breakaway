import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: mode === 'gamepix' ? [{
    name: 'gamepix-bootstrap',
    transformIndexHtml(html) {
      return html.replace('<head>', `<head>
        <script>window.GamePixConfig = { lifecycle: 'manual' }</script>
        <script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>`)
        .replace('<body>', '<body><progress id="loading" aria-label="Loading" max="100" style="position:fixed;inset:0;margin:auto;z-index:99;accent-color:#ffcf20"></progress>')
    },
  }] : [],
}))
