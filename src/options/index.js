import { createApp } from "vue";
import Options from "./Options.vue";
import "../assets/tailwind.css";
import { applyThemeEarly, initTheme } from "../utils/theme";

// 先用本地镜像上色，再读 storage 校正；读取失败也要挂载
applyThemeEarly();
initTheme().finally(() => createApp(Options).mount("#app"));
