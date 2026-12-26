import { defineConfig } from "vite";

// GitHub Pages では「/リポジトリ名/」の下で公開されるため、
// ビルド時に --base=/リポジトリ名/ を渡す（.github/workflows/deploy.yml 参照）
export default defineConfig({
  server: {
    port: 5173,
    // Docker のファイル共有で変更を拾えないときの保険
    watch: { usePolling: true },
  },
});
