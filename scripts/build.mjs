/**
 * 生产构建：先输出到 dist-next，构建成功后用目录重命名原子换入 dist。
 *
 * 为什么不直接 build 到 dist：Chrome 通常就从 dist/ 加载这个扩展（Load unpacked），
 * Vite 默认会先清空输出目录再写入，中间有约 1.5 s 文件缺失；Service Worker 在这个
 * 窗口被唤醒就会加载失败、注册卡在坏状态（crbug 1316588 / 40805401），只能手动重载。
 * 两次 rename 之间 dist/ 不存在的时间是毫秒级。
 *
 * 用法：npm run build（等价于 node scripts/build.mjs）
 * 回滚：上一版产物保留在 dist-old/，直到下一次构建开始时才删除。
 */
import { spawnSync } from "node:child_process";
import { existsSync, renameSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = resolve(ROOT, "dist");
const NEXT = resolve(ROOT, "dist-next");
const OLD = resolve(ROOT, "dist-old");

const log = (msg) => console.log(`[build] ${msg}`);
const fail = (msg, err) => {
  console.error(`[build] ${msg}`);
  if (err) console.error(`[build] ${err?.code || ""} ${err?.message || err}`.trim());
  process.exit(1);
};

// 用当前 node 直接跑 vite 的 JS 入口，避开 Windows 上 .cmd 包装与 shell 转义问题
const viteBin = resolve(ROOT, "node_modules/vite/bin/vite.js");
if (!existsSync(viteBin)) fail("找不到 node_modules/vite/bin/vite.js，请先 npm install");

log("vite build → dist-next");
const result = spawnSync(
  process.execPath,
  [viteBin, "build", "--outDir", "dist-next", "--emptyOutDir"],
  { cwd: ROOT, stdio: "inherit" }
);
if (result.error) fail("启动 vite 失败", result.error);
if (result.status !== 0) fail(`vite build 退出码 ${result.status}，dist/ 保持不变`);
if (!existsSync(resolve(NEXT, "manifest.json"))) {
  fail("dist-next/ 里没有 manifest.json，dist/ 保持不变");
}

// 上一次构建留下的 dist-old 到这里才删：它是上一个版本的回滚副本
try {
  rmSync(OLD, { recursive: true, force: true });
} catch (err) {
  fail("无法清理 dist-old/（里面的文件被占用）。dist/ 未动；关掉占用它的程序后重试", err);
}

const hadDist = existsSync(DIST);
if (hadDist) {
  try {
    renameSync(DIST, OLD);
  } catch (err) {
    fail(
      "无法把 dist/ 改名为 dist-old/（通常是被占用：关掉正在显示的扩展页面后重试）。新产物仍在 dist-next/，dist/ 未动",
      err
    );
  }
}

try {
  renameSync(NEXT, DIST);
} catch (err) {
  // 换入失败就把旧目录放回去，保证 dist/ 仍然是可加载的
  if (hadDist) {
    try {
      renameSync(OLD, DIST);
    } catch (rollbackErr) {
      fail("换入 dist-next/ 失败，且回滚 dist-old/ 也失败；请手动把 dist-old/ 改名为 dist/", rollbackErr);
    }
  }
  fail("无法把 dist-next/ 换入 dist/，已回滚到上一版", err);
}

log(`完成：dist/ 已更新${hadDist ? "，上一版保留在 dist-old/" : ""}`);
