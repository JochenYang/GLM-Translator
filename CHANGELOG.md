# Changelog

All notable changes to GLM Translator are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.10.0] - 2026-11-29

### Added

- **Tencent Hunyuan Translation (keyless)**: a new free engine next to TranSmart
  in Settings, calling the web API behind Tencent's "Hy Translate" Chrome
  extension (`translate.hunyuan.tencent.com`). It signs in with an anonymous
  device ID (random per session, never stored), streams the result over SSE,
  reports the detected source language with confidence, and supports
  Traditional Chinese (`zh-TW`). No account or API key. Unofficial and may
  change or rate-limit anytime. The upstream accepts about 5,000 characters per
  request and streams slowly on long text, so requests are chunked at 2,000
  characters and the timeout scales with length. In the popup the translation
  is rendered as it streams (first text after ~0.5 s instead of the full
  result after ~1 s).
- Host permission for `https://translate.hunyuan.tencent.com/*`.

### Changed

- The existing "腾讯混元" entry (TokenHub, API key) is unchanged; the free
  engine is a separate provider so the key/no-key choice stays explicit.
- **Popup input is more responsive**: Enter translates immediately
  (Shift+Enter inserts a newline; IME confirmation Enter is ignored), pasting
  text translates immediately, and typing keeps a debounce reduced from 500 ms
  to 300 ms. Previously Enter only inserted a newline and restarted the
  debounce timer.
- Writing the translation history no longer blocks the response; the result is
  sent first and the history entry is saved asynchronously.
- `npm run build` now writes to `dist-next/` and swaps it into `dist/` with two
  directory renames. Vite's default emptyOutDir left `dist/` empty for ~1.5 s
  on every build; when Chrome loads the extension from `dist/`, a Service
  Worker woken in that window fails to start and stays broken until the
  extension is reloaded (crbug 1316588 / 40805401). The previous build is kept
  in `dist-old/` until the next build.
- When the background Service Worker is unavailable (messaging fails with
  "Receiving end does not exist" or the script failed to load), the popup now
  offers a "Reload extension" button that calls `chrome.runtime.reload()`
  instead of a retry that can never succeed.

## [1.9.0] - 2026-11-27

### Added

- **Dark theme**: follows the system preference by default; a button in the
  Settings header switches between light and dark, remembers the choice and
  keeps the popup and Settings in sync. The design system (near-black primary,
  pill controls, 16px panels, one floating shadow) is driven by theme tokens.
- **Theme-aware selectors**: a custom `SelectMenu` component (grouped options,
  arrow-key navigation, Esc to close) replaces native selects so option panels
  follow the theme.
- **Popup model submenu**: a provider with several preset models opens an
  in-place submenu from the engine menu; choosing a model updates that
  provider's saved configuration through the same save path as Settings.
- **Settings confirmations and details**: clearing history asks for
  confirmation in a page dialog; history rows expand to the full text; About
  lists shortcuts and privacy notes.
- **Minimum Chrome version 111** declared in the manifest (`oklch()` and
  `color-mix()` are required for the theme).

### Changed

- **Popup redesigned** at 480px: a direction bar for source and target
  languages, an engine trigger that shows the model in use, a source panel with
  a visible border and a resize handle, and a result panel labelled with the
  target language. The height adapts between 420px and 600px and scrolls as a
  whole instead of nesting a scrollbar inside the result panel.
- **Settings redesigned**: pill tabs; Translation service is a master–detail
  layout with saved configurations and a grouped provider list on the left and
  the configuration card on the right; general settings are rows with switches,
  segmented controls and option cards.
- **Custom API form**: the Base URL sits above the API key and the model comes
  last; the URL field is labelled "Base URL". Placeholders explain how to find
  a model ID instead of naming a specific model.
- **Saved keys are never echoed**: the API key input stays empty and shows a
  "Set" badge; testing and saving fall back to the key stored on this device.
- **Copyright year** follows the current year instead of being hard-coded.
- **Input borders** are visibly grey instead of hairline, so editable areas are
  recognisable.

### Fixed

- Choosing a model for a provider other than the current one no longer writes
  the model to the current provider's configuration.
- Clicking the engine that is already selected no longer re-translates.
- Keyboard: popup menus use a single tab stop, Esc returns focus to the
  trigger, and inputs and menu options show a visible focus ring.
- Extension pages use the design font; the platform's default 12px body font no
  longer overrides it.

### Removed

- The "show all / recommended providers" toggle; the grouped list replaces it.

## [1.8.0] - 2026-11-26

### Added

- **Translation style setting**: faithful is now the default and keeps the
  source tone without adding tone the source lacks; an optional conversational
  style is available for casual chat. Applies to AI engines only.
- **Engine and model visibility in the popup**: the engine dropdown lists each
  configured provider together with its model and shows the model in use.
  Image translation disables the selector and states that Bilibili Translate
  always handles images.
- **Keep translation history toggle**: turning it off stops new entries while
  existing history stays viewable and can still be cleared.
- **First run selects a default engine**: a fresh install writes Microsoft free
  translation as the selected engine, and Settings marks it as in use.
- **Accessibility**: the language and engine selectors are labelled, keyboard
  focus is visible, and translation and connection-test results are announced
  through live regions.
- **Selection translation inside inputs**: text selected in `input`, `textarea`
  and iframes can be translated from the context menu.
- **Localized language names**: language labels follow the interface language
  instead of showing bare language codes, including in the history list.
- **Separate default and last-used languages**: changing languages in the popup
  no longer overwrites the default source/target language saved in Settings,
  and saving other settings no longer overwrites the last-used pair.
- **HTTPS guidance for custom endpoints**: non-HTTPS custom URLs warn that the
  API key is sent in plain text.
- **Password and payment fields are never translated**: selecting text inside a
  password, card or one-time-code field and choosing translate does nothing, so
  credentials are not sent to a translation provider.

### Changed

- **Model lists and endpoints follow the vendors' current documentation**:
  retired model IDs were removed, Tencent Hunyuan moved to the TokenHub
  endpoint, each engine defaults to its single recommended model, and dedicated
  translation models (Hunyuan-MT, Qwen-MT, Hy-MT, Index-Translate) are called
  with their official request format.
- **Faithful-first AI prompt**: the prompt now matches the source register,
  temperature is lowered, `max_tokens` is estimated from the source text and
  the target language, and truncated output is reported instead of being shown
  as a complete translation.
- **Safer preprocessing**: only forged system tags at the start of the input
  are stripped; body text and whitespace are no longer rewritten, and output
  quotes are preserved when the source text has them.
- **Local language detection is no longer sent to the model**: with "Auto"
  selected the model receives an auto-detected marker, so the local guess only
  affects UI labels.
- **Chunking respects abbreviations, decimals, URLs and code fences** (and cuts
  CJK text after sentence punctuation), and merged output restores the original
  separators. Youdao also chunks long text and reports an error instead of
  truncating; Microsoft falls back after retries on 429 are exhausted.
- **Cancellation is scoped to the requesting page or window**: translating in
  one tab is no longer interrupted by actions in another. Cancelling an image
  translation now aborts the network request as well. A text translation and
  an image translation started from the same popup supersede each other, so
  only one request is in flight per popup.
- **Popup request states are distinct**: loading, translating, cancelled and
  failed are shown separately; failures keep the original error and offer
  retry; in-flight translations can be cancelled. Segment progress and streamed
  image text are matched to the request that produced them, so another
  tab's translation cannot leak into the popup.
- **Image translation** caps the upload at 2560 px for faster upload and
  recognition, and only submits images generated on this device.
- **Engine switching no longer mixes keys**: async loads and connection tests
  verify the current selection before applying results; keys, URLs and model
  names are trimmed.
- **Domain blacklist covers context-menu and shortcut paths** and entries are
  normalized by stripping protocol, path and port.
- **Settings page reflects saved state**: cards show "in use" from persisted
  configuration and "selected, save to apply" for unsaved form changes.
  Deleting the configuration in use switches to the next saved one (or the
  default engine) and reports the deletion.
- **Settings no longer shows part of the API key**: the summary only says
  whether a key is set.
- **Provider copy matches the shipped model list** and no longer promises
  "permanently free", fixed response times or "latest flagship" models.
- **Shorter store description** for the extension listing.
- **Secret fields and custom URLs are validated**: `appSecret`/`secret` are
  recognized and migrated; invalid custom URLs produce a clear error.

### Fixed

- Switching the interface language now refreshes the Settings navigation and
  option labels immediately; `<html lang>` and the page title follow the
  interface language.
- The Settings history tab no longer flashes "no history" before the list has
  loaded, and a failed clear is reported.
- Stale results from an earlier language switch no longer replace the latest
  translation.
- Context-menu translation works for selections in inputs and iframes instead
  of reporting "no text selected".
- Pasting an image no longer clears text that was already typed.
- Rejection detection no longer flags legitimate sentences such as
  "He was unable to translate his feelings into words."
- Error messages from a provider no longer echo the API key or a `Bearer`
  token into the UI.
- A denied optional host permission is reported as such for both the
  connection test and saving, instead of a generic failure.
- Configuration read errors surface as errors instead of silently switching
  engines, and a selected engine without configuration is reported explicitly.
- Image history records no longer overwrite one another; the deduplication key
  includes the target language.
- Selection popup: closing it no longer cancels in-flight requests
  unconditionally; swap works when the source is "Auto"; chosen languages
  survive a new selection.
- No user-facing hardcoded Chinese remains in the popup, settings and
  selection popup.
- `Alt+G` is handled only by the extension command; context-menu listeners are
  registered once; message retry recognizes Chrome's
  `message port closed` text.

### Removed

- **Read-aloud (TTS)**: `speak.js`, the background audio proxy, the `voiceMode`
  setting, and the related strings and tests.
- The global cancel singleton; cancellation is now per requester.
- Unused dependencies: `three`, `lodash-es`, `particles.js`,
  `@tweenjs/tween.js`, and `fs-extra` (the build script now uses `node:fs`).
- The unused `https://www.bing.com/*` host permission; the Bing header-rewrite
  rule is narrowed to `cn.bing.com`.
- The background no longer requests optional host permissions, which cannot
  show a prompt without a user gesture. Custom endpoints are granted in
  Settings when saving.
- Dead files `src/common/translate.js` and `src/docs/`, plus unused storage
  helpers. The removed translation module logged configs containing API keys
  to the console.

## [1.7.0] - 2026-11-18

### Added

- **Bilibili Index-Translate**: Keyless translation engine with
  Index-Translate-2B, 9B, and 35B-A3B. Requests follow the public
  chat-completions endpoint and do not send an API key.
- **Origin rewrite for Bilibili**: The extension Origin is replaced
  before the request leaves, because `chrome-extension://` is rejected
  with HTTP 412.
- **Image translation (OCR)**: Pick, paste or drop an image in the popup to
  recognize and translate its text. The image channel is fixed to the
  Bilibili engine regardless of the selected engine, and the translation
  streams back chunk by chunk.

## [1.6.0] - 2026-10-08

### Added

- **Google and Tencent TranSmart free translation engines**: Keyless translation
  providers integrated into the unified translation service. Google provides
  broad global language coverage; Tencent TranSmart offers ultra-fast response
  (around 0.2s) via domestic servers. Both include signature verification,
  LRU caching, and unit test guards.
- **Natural speech system with native human pronunciation**: Integrated Youdao
  native speaker recordings (`dict.youdao.com/dictvoice`) for words and short
  phrases (English US/UK and Chinese) to eliminate robotic synthesis.
- **Popup window speech playback**: Speaker action buttons added to the popup
  input area (source text) and result area (translation), supporting real-time
  playback with animated status indication and click-to-stop.
- **Voice engine mode configuration & preview**: Settings page adds voice engine
  mode selection (Natural Online/Human, Smart Choice, System Offline), plus
  dual preview cards for both native human words and full sentences.
- **Session token isolation for speech**: Thread-safe session token management
  in `speak.js` preventing playback collisions, stale queue retries, and
  unexpected automatic speech upon input changes.

### Changed

- **Clean translation prompt**: AI chat prompt refined to encourage natural,
  colloquial translation style rather than stiff translationese.
- **CSP & network proxy**: Background service worker proxies TTS audio fetching
  to data URLs, bypassing page-level CSP and CORS blocks.

## [1.5.0] - 2026-09-25

### Added

- **Microsoft free translation restored on the new Edge endpoint**: Microsoft
  replaced the retired JWT auth flow with a keyless
  `edge.microsoft.com/translate/translatetext` endpoint (verified live:
  Japanese, long sentences and mixed-language batches all translate).
  `microsoftTranslate.js` is rebuilt around it — no token machinery, with
  429/5xx backoff (Retry-After aware), in-memory LRU cache, abort support and
  a 20k-char limit with 10k chunking for long text.
- **Engine switcher in the popup**: a dropdown under the language selects
  switches engines in place. Keyless engines (Microsoft/Youdao) switch
  instantly; AI engines appear once configured in Settings, with inline
  warning + revert when unconfigured. Switching re-translates pending input.
- **Project conventions**: `AGENTS.md` documents architecture, the engine
  checklist, i18n rules, design tokens and release steps.
- `tests/unit/providerModels.test.mjs` guards model-list sync between
  `providers.js` and i18n (missing keys and orphans both fail the run).

### Changed

- **Settings page redesign** (design-system pass): semantic Tailwind colors
  (`primary/success/danger/warning`) + `--gt-*` CSS tokens + shared component
  classes; Options gets a sidebar navigation with icon tabs; provider cards
  show in-use/configured states; all strings i18n'd (zh/en). Deprecated
  `SettingsPanel.vue`, `AnimatedCard.vue`, `ParticleBackground.vue` removed.
- **Model lists refreshed for translation** (verified against official docs):
  GLM defaults to `glm-4.7-flash` (4.5-flash retires 2026-01-30) and adds
  `glm-5.3`; Volcengine adds the dedicated
  `doubao-seed-translation-250915`; Hunyuan/Qwen-MT/DeepSeek descriptions
  updated to current facts.
- **Toasts unified top-center** (save/success notifications).
- Microsoft four-square logo icon regenerated (`public/icons/microsoft.png`).

### Fixed

- **Model dropdown showed raw i18n keys** for models without translations
  (e.g. `provider.model.hunyuan-turbos-latest`): `t()` returns the key when
  missing, so `|| fallback` never fired. Model labels now fall back to the
  canonical name/description after an explicit key-existence check.

## [1.4.0] - 2026-09-05

### Changed

- **Default engine switched from Microsoft free to Youdao free**: Microsoft
  retired `edge.microsoft.com/translate/auth`, so the Microsoft provider,
  its token/queue machinery (`src/services/microsoftTranslate.js`), usage
  stats, Edge host permissions and `public/icons/microsoft.png` are removed.
  The new default `youdao` provider needs no key (official-dict web channel);
  users with a Youdao AI Cloud `appKey/appSecret` automatically use the
  official OpenAPI instead.

### Fixed

- **Youdao requests 403 inside the extension**: `dict.youdao.com` enforces an
  `Origin` allowlist (no `Origin` or `fanyi.youdao.com` → 200, anything else
  including `chrome-extension://` → 403, reproduced with plain HTTPS). Since
  `fetch` cannot touch the forbidden `Origin` header, static
  `declarativeNetRequest` rules (`public/rules/youdao_headers.json`) now strip
  it for the two Youdao translate hosts before sending.

## [1.3.3] - 2026-08-03

### Fixed

- **Microsoft free auth endpoint shut down**: Microsoft retired
  `edge.microsoft.com/translate/auth` (returns 404 for all clients), so the
  free translate path can no longer obtain a JWT. The token fetch now treats
  404/410 as a deterministic shutdown: it raises a clear, actionable error
  telling the user to switch engines, does not burn retries, and remembers the
  endpoint as dead for 5 minutes to avoid re-requesting on every selection.
  No code change can restore this endpoint — switch to a key-based engine
  (e.g. GLM, SiliconFlow) or a custom API in Settings.

## [1.3.2] - 2026-07-24

### Fixed

- **Microsoft free translate 429 storms**: Restored a light serial queue + 1s
  min-interval. On 429, limited backoff respects `Retry-After`, rotates the JWT
  token (per-token rate limit — new token recovers immediately), and sets a
  global cooldown to block queued requests from hammering the server. After
  retries are exhausted, a 10s cooldown is set and the user is told to wait or
  switch engines.
- **Throttle bug fix**: The previous cooldown check used a single `if` that
  could re-enter the rate-limit window immediately after cooldown expired,
  causing back-to-back requests. Now uses a `while` loop to guarantee the full
  cooldown is served before any request proceeds.
- **In-flight dedup**: Concurrent calls with identical text share a single
  network request via an in-flight promise map, preventing duplicate queued
  requests on rapid re-selection.
- **In-memory result cache**: Identical text (same from→to) is served from an
  LRU cache (60 entries, SW lifetime) instead of re-hitting the network.
- **Removed forced `User-Agent`**: MV3 service worker ignores custom UA and it
  may trigger anomalies; auth now uses `cache: "no-store"` only.
- **Cancel/supersede**: Microsoft requests now honor `AbortSignal` via the
  unified `translateTextChunked` cancel path.

## [1.3.1] - 2026-07-10

### Fixed

- **Microsoft free translate rate limits / slowness after 1.3.0**: Reverted
  over-aggressive client throttling (serial queue, min-interval delays, multi-
  retry on 429) that caused more 429s and slower responses. Restored the 1.2.7
  lean path (token cache + 401 single retry). Microsoft requests no longer go
  through AI preprocess/chunking/cancel supersede.

## [1.3.0] - 2026-07-10

### Security

- Selection UI now renders translation/error text via `textContent` (XSS fix).
- API keys moved to `chrome.storage.local`; sync stores non-secret metadata only,
  with migration from older sync-stored configs.
- `host_permissions` narrowed to known provider origins; custom APIs use optional
  host permissions.

### Added

- Shared language detection (`detectLanguage`); detected language shown in
  selection popup and toolbar popup.
- Selection window: original + translation, in-window language controls, Esc /
  outside-click dismiss, multi-chunk progress, drag listener cleanup.
- Options: translation history, domain blacklist, min selection length, save
  toast, **Chinese/English TTS preview**.
- Speech: prefer high-quality system voices; fall back to free Google TTS when
  only robotic Chinese Desktop voices are available.
- Unit tests: `pnpm test` (`tests/unit/helpers.test.mjs`).

### Fixed

- Microsoft free translate: rate-limit backoff, request serialization, remove
  unreliable User-Agent override, larger chunks to reduce 429s.
- Connection test no longer temporarily overwrites saved API configs.
- Translate path ensures optional host permission from the selected custom URL
  (not only when `customUrl` is sent by the UI).

### Changed

- Unified OpenAI-compatible chat-completions path; default single strategy;
  reduced rejection-pattern false positives.
- Version bump to 1.3.0.

## [1.2.7] - 2026-06-10

### Fixed

- **Long text translation failure**: Text longer than ~5000 characters failed with
  `Resource::kQuotaBytesPerItem quota exceeded`. This was a Chrome storage quota
  limit on the message payload, not an API limit. Translation now chunks long
  text into <=2000-character blocks (preserving paragraph/sentence boundaries),
  translates each block serially, and merges the results.
- **Prompt injection leaking into translated output**: Fake system tags
  (`<system-reminder>`, `<system>`, `<<SYS>>`, `<|system|>`, `### System:`,
  `[SYSTEM]`, `<!-- system ... -->`) and command-like sentences hidden in user
  input were sometimes echoed back in the translation. A zero-trust sanitization
  layer now strips these before sending text to the LLM.

### Changed

- Removed the hard `maxlength="5000"` cap on the popup textarea.
- Popup now shows progress (`正在翻译 N/M 段…`) during long translations.
- Trimmed the `professional` system prompt to reduce per-request payload.
- Translation cache moved from `chrome.storage.sync` (8 KB/item limit) to
  `chrome.storage.local` (10 MB/item).

### Added

- `src/utils/textChunker.js`: paragraph / sentence / line / space aware text
  splitter. `parts.join('')` is byte-identical to the input.

## [1.2.6] - 2026-06-08

### Fixed

- Missing GLM provider name in i18n bundles.

## [1.2.5] - 2026-06-05

### Fixed

- Race condition when waking up the MV3 service worker for translation.

[1.2.7]: https://github.com/JochenYang/GLM-Translator/compare/v1.2.6...v1.2.7
[1.2.6]: https://github.com/JochenYang/GLM-Translator/compare/v1.2.5...v1.2.6
[1.2.5]: https://github.com/JochenYang/GLM-Translator/compare/v1.2.4...v1.2.5