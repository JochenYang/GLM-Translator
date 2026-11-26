import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve } from "path";
import { crx } from "@crxjs/vite-plugin";
import manifest from "./manifest.json";
import { mkdirSync, copyFileSync, cpSync, existsSync } from "node:fs";

// 复制额外静态资源（样式与最新图标）
function copyStaticAssets() {
  return {
    name: "copy-static-assets",
    writeBundle() {
      // 确保目标目录存在
      mkdirSync("dist/src/content", { recursive: true });
      // 复制CSS文件
      copyFileSync("src/content/styles.css", "dist/src/content/styles.css");

      // 确保 public/icons 完整同步到 dist/icons 和 dist/public/icons
      if (existsSync("public/icons")) {
        mkdirSync("dist/icons", { recursive: true });
        cpSync("public/icons", "dist/icons", { recursive: true, force: true });
        mkdirSync("dist/public/icons", { recursive: true });
        cpSync("public/icons", "dist/public/icons", {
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
