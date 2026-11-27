/** @type {import('tailwindcss').Config} */
module.exports = {
  // tailwind.css 自身也进 content：@layer components 里的组件类会被按"是否被引用"裁剪，
  // 不扫描它的话，模板还没写到的新类会静默丢失（构建仍然通过）。
  content: ["./src/**/*.{vue,js,ts,jsx,tsx}", "./src/assets/tailwind.css"],
  // 暗色由 <html data-theme="dark"> 驱动（见 src/utils/theme.js），不依赖系统偏好类名
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      // 语义色层：全部指向 --gt-* 变量，亮暗两套由 tailwind.css 切换。
      // 不能对这些颜色用透明度修饰符（/50 之类），需要浅色底时用对应的 -bg 变量。
      colors: {
        // 主操作色：亮色近黑、暗色近白（beUI 语言）
        primary: {
          DEFAULT: "var(--gt-primary)",
          hover: "var(--gt-primary-hover)",
          fg: "var(--gt-primary-fg)",
        },
        // 品牌蓝，只做点缀：下拉选中勾、焦点环
        accent: {
          DEFAULT: "var(--gt-accent)",
          text: "var(--gt-accent-text)",
        },
        gt: {
          bg: "var(--gt-bg)",
          surface: {
            DEFAULT: "var(--gt-surface)",
            2: "var(--gt-surface-2)",
            3: "var(--gt-surface-3)",
          },
          chip: {
            DEFAULT: "var(--gt-chip)",
            hover: "var(--gt-chip-hover)",
          },
          text: {
            DEFAULT: "var(--gt-text)",
            2: "var(--gt-text-2)",
            3: "var(--gt-text-3)",
          },
          line: {
            DEFAULT: "var(--gt-border)",
            strong: "var(--gt-border-strong)",
          },
          success: {
            DEFAULT: "var(--gt-success)",
            text: "var(--gt-success-text)",
            bg: "var(--gt-success-bg)",
          },
          warning: {
            DEFAULT: "var(--gt-warning)",
            text: "var(--gt-warning-text)",
            bg: "var(--gt-warning-bg)",
          },
          danger: {
            DEFAULT: "var(--gt-danger)",
            text: "var(--gt-danger-text)",
            bg: "var(--gt-danger-bg)",
          },
          ring: "var(--gt-ring)",
        },
      },
      fontFamily: {
        sans: [
          "Segoe UI Variable Text",
          "Segoe UI",
          "-apple-system",
          "SF Pro Text",
          "PingFang SC",
          "Hiragino Sans GB",
          "Microsoft YaHei UI",
          "Microsoft YaHei",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "Cascadia Code",
          "SF Mono",
          "JetBrains Mono",
          "Consolas",
          "Liberation Mono",
          "monospace",
        ],
      },
      // 圆角沿用 Tailwind 刻度：控件 rounded-full、面板 rounded-2xl(16)、菜单项 rounded-lg(8)
      boxShadow: {
        float: "var(--gt-shadow-float)",
      },
      // 键名是 Tailwind 的主题键（out / in-out），类名才是 ease-out / ease-in-out；
      // 写成 "ease-out" 会被当成新键，真正的 ease-out 仍是默认曲线。
      transitionTimingFunction: {
        out: "cubic-bezier(0.16, 1, 0.3, 1)",
        "in-out": "cubic-bezier(0.77, 0, 0.175, 1)",
      },
    },
  },
  plugins: [],
};
