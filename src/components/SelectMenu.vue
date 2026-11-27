<script setup>
/**
 * 通用选择器：药丸触发器 + 浮层（beUI select）。
 *
 * 原生 <select> 的选项面板无法随主题着色，做不出暗色，所以用 button + listbox 自绘。
 * 键盘：上下方向键 / Home / End 移动，Enter / Space 选中，Esc 或 Tab 关闭并把焦点还给触发器。
 * 关闭时先播 120ms 退场，再从 DOM 移除。
 */
import { computed, nextTick, onBeforeUnmount, ref } from "vue";

const props = defineProps({
  /** 选中的值 */
  modelValue: {
    type: [String, Number],
    default: null,
  },
  /**
   * 选项，按显示顺序排列：{ value, label, meta?, groupLabel?, disabled? }
   * groupLabel 只需标在每组第一项上，同组连续项不会重复出标题。
   */
  options: {
    type: Array,
    default: () => [],
  },
  /** 无障碍名称；不传时用触发器里的文字 */
  label: { type: String, default: "" },
  placeholder: { type: String, default: "" },
  disabled: { type: Boolean, default: false },
  /** md = 40px（表单），sm = 36px（设置行） */
  size: { type: String, default: "md" },
  /**
   * 替换触发器的默认药丸外观（例如弹窗方向条里的两行语言触发器）。
   * 传入后不再套用 .input，调用方自己负责触发器的布局与文字样式。
   */
  triggerClass: { type: String, default: "" },
  /** 触发器自带箭头时关闭默认的右侧箭头 */
  hideChevron: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue", "change"]);

const menuId = `select-menu-${Math.random().toString(36).slice(2, 8)}`;
const open = ref(false);
const closing = ref(false);
const activeValue = ref(null);
// 每次关闭递增；退场期间若被重新打开，上一次关闭挂起的 animationend 回调据此失效
const closeToken = ref(0);
const trigger = ref(null);
const menuEl = ref(null);

const selected = computed(
  () => props.options.find((option) => option.value === props.modelValue) || null
);
const enabled = computed(() => props.options.filter((option) => !option.disabled));
const items = computed(() =>
  props.options.map((option, index) => {
    const previous = props.options[index - 1];
    const showGroup =
      Boolean(option.groupLabel) &&
      (index === 0 || previous.groupLabel !== option.groupLabel);
    return { ...option, showGroup };
  })
);

function focusActive() {
  const target = menuEl.value?.querySelector(
    `[data-value="${CSS.escape(String(activeValue.value))}"]`
  );
  target?.focus();
}

function openMenu() {
  if (props.disabled) return;
  // 只有「完全打开」时才无需处理；退场动画期间调用要取消退场、保持打开
  if (open.value && !closing.value) return;
  closeToken.value += 1;
  closing.value = false;
  open.value = true;
  // 选中项不可用时落到第一个可用项，否则焦点会留在触发器上、键盘失效
  activeValue.value =
    enabled.value.find((option) => option.value === selected.value?.value)?.value ??
    enabled.value[0]?.value ??
    null;
  document.addEventListener("mousedown", onOutside);
  nextTick(focusActive);
}

function closeMenu({ restoreFocus = true } = {}) {
  if (!open.value) return;
  const token = ++closeToken.value;
  closing.value = true;
  document.removeEventListener("mousedown", onOutside);
  // 焦点立刻回到触发器，不等退场结束：那 120ms 里菜单项正在消失，键盘事件不该再落在它上面
  if (restoreFocus) trigger.value?.focus();
  const finish = () => {
    // 期间被重新打开（token 已变）或已不在退场：保持现状
    if (token !== closeToken.value || !closing.value) return;
    closing.value = false;
    open.value = false;
  };
  const el = menuEl.value;
  if (!el) {
    finish();
    return;
  }
  el.addEventListener("animationend", finish, { once: true });
}

function onOutside(event) {
  const target = event.target;
  if (menuEl.value?.contains(target) || trigger.value?.contains(target)) return;
  closeMenu({ restoreFocus: false });
}

function choose(option) {
  if (option.disabled) return;
  if (option.value !== props.modelValue) {
    emit("update:modelValue", option.value);
    emit("change", option.value);
  }
  closeMenu();
}

function onTriggerKeydown(event) {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    openMenu();
    return;
  }
  if (event.key === "Escape" && open.value) {
    event.preventDefault();
    closeMenu();
  }
}

function onMenuKeydown(event) {
  const list = enabled.value;
  const index = list.findIndex((option) => option.value === activeValue.value);
  let next = null;
  switch (event.key) {
    case "ArrowDown":
      next = list[Math.min(list.length - 1, index + 1)];
      break;
    case "ArrowUp":
      next = list[Math.max(0, index - 1)];
      break;
    case "Home":
      next = list[0];
      break;
    case "End":
      next = list[list.length - 1];
      break;
    case "Escape":
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
      return;
    case "Tab":
      closeMenu({ restoreFocus: false });
      return;
    default:
      return;
  }
  if (next) {
    event.preventDefault();
    activeValue.value = next.value;
    focusActive();
  }
}

onBeforeUnmount(() => document.removeEventListener("mousedown", onOutside));
</script>

<template>
  <div class="relative">
    <button
      ref="trigger"
      type="button"
      :class="triggerClass || `input inline-flex cursor-pointer items-center gap-2 pr-11 text-left ${size === 'sm' ? 'h-9' : 'h-10'}`"
      :disabled="disabled"
      aria-haspopup="listbox"
      :aria-expanded="open && !closing ? 'true' : 'false'"
      :aria-controls="open ? menuId : undefined"
      :aria-label="label || undefined"
      @click="open ? closeMenu() : openMenu()"
      @keydown="onTriggerKeydown"
    >
      <slot name="value" :option="selected" :label="selected ? selected.label : placeholder">
        <span class="min-w-0 flex-1 truncate">{{ selected ? selected.label : placeholder }}</span>
        <span v-if="selected && selected.meta" class="shrink-0 text-xs text-gt-text-3">{{ selected.meta }}</span>
      </slot>
      <svg v-if="!hideChevron" class="chevron absolute right-3.5 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>

    <ul
      v-if="open"
      :id="menuId"
      ref="menuEl"
      class="menu left-0 right-0 top-full mt-2"
      :class="closing ? 'menu-closing' : ''"
      role="listbox"
      :aria-label="label || undefined"
      @keydown="onMenuKeydown"
    >
      <template v-for="option in items" :key="option.value">
        <li v-if="option.showGroup" class="menu-group" role="presentation">{{ option.groupLabel }}</li>
        <li role="presentation">
          <button
            type="button"
            role="option"
            class="menu-item"
            :class="[
              option.value === activeValue ? 'bg-gt-chip-hover' : '',
              option.disabled ? 'pointer-events-none opacity-50' : '',
            ]"
            :data-value="option.value"
            :aria-selected="option.value === modelValue ? 'true' : 'false'"
            :tabindex="option.value === activeValue ? 0 : -1"
            :disabled="option.disabled"
            @click="choose(option)"
            @mousemove="activeValue = option.value"
          >
            <slot name="option" :option="option" :selected="option.value === modelValue">
              <span class="min-w-0 flex-1 truncate">{{ option.label }}</span>
              <span v-if="option.meta" class="ml-auto shrink-0 text-xs font-normal text-gt-text-3">{{ option.meta }}</span>
            </slot>
            <svg v-if="option.value === modelValue" class="menu-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </button>
        </li>
      </template>
    </ul>
  </div>
</template>
