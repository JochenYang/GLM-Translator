import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve, join } from "path";
import { crx } from "@crxjs/vite-plugin";
import manifest from "./manifest.json";
import { mkdirSync, copyFileSync, cpSync, existsSync } from "node:fs";

// 复制额外静态资源（样式与最新图标）。目标目录跟随本次构建的实际 outDir，
// 这样 `npm run build` 可以先输出到 dist-next 再原子换入 dist（见 scripts/build.mjs）
function copyStaticAssets() {
  return {
    name: "copy-static-assets",
    writeBundle(options) {
      const out = resolve(options.dir);
      // 确保目标目录存在
      mkdirSync(join(out, "src/content"), { recursive: true });
      // 复制CSS文件
      copyFileSync("src/content/styles.css", join(out, "src/content/styles.css"));

      // 确保 public/icons 完整同步到 out/icons 和 out/public/icons
      if (existsSync("public/icons")) {
        mkdirSync(join(out, "icons"), { recursive: true });
        cpSync("public/icons", join(out, "icons"), { recursive: true, force: true });
        mkdirSync(join(out, "public/icons"), { recursive: true });
        cpSync("public/icons", join(out, "public/icons"), {
          recursive: true,
          force: true,
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [vue(), crx({ manifest }), copyStaticAssets()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        popup: resolve(__dirname, "src/popup/index.html"),
        options: resolve(__dirname, "src/options/index.html"),
        background: resolve(__dirname, "src/background/index.js"),
        content: resolve(__dirname, "src/content/content.js"),
      },
      output: {
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === "content/styles.css") {
            // 更新路径
            return "assets/content/styles.css"; // 更新路径
          }
          return "assets/[name][extname]";
        },
      },
    },
  },
});
