# 国际化（i18n）

`src/lib/i18n` 是统一的、与 UI 框架无关的导入入口。默认实例会自动
初始化语言模块；等待 `i18n.ready` 后即可使用：

```ts
import i18n from "./lib/i18n";

await i18n.ready;
const title = i18n.t("common", "app.title");
const welcome = i18n.t("demo/greet", "app.welcome", { name: "Vattir" });
await i18n.changeLocale("en-US");
```

`t()` 的第一个参数是语言文件相对于 locale 目录的路径（不带扩展名），第二个参数
仍是点号分隔的嵌套键，并支持 `{{name}}`
插值。键与必填插值参数根据默认中文 TS 模块推导并由 TypeScript 检查；语言代码使用
`Locale` 类型。

## 语言文件位置和优先级

- `resources/i18n/<locale>/<path/to/file>.ts`：主语言模块，必须至少提供默认语言
  `zh-CN/common.ts`。
- `inject/public/i18n/<locale>/<path/to/file>.ts`：团队共享的补充翻译，可覆盖主模块中的词条。
- `inject/private/i18n/<locale>/<path/to/file>.ts`：本地私有补充翻译，可覆盖此前翻译。

同一语言按“资源 → 公开注入 → 私有注入”的次序深度合并，后加载的字符串覆盖
先前值；没有匹配语言的注入文件会跳过。私有目录内容受 Git 忽略规则保护。

模块文件默认导出翻译对象；相对 `i18n/<locale>/` 的路径（省略 `.ts`）就是调用时的
第一个参数。例如 `zh-CN/demo/greet.ts` 对应
`i18n.t("demo/greet", "app.welcome", { name: "Vattir" })`。路径可以包含任意层级目录。
新增语言文件时，在资源和注入目录使用相同相对路径；注入模块只覆盖对应文件中的词条。
`i18n.locales` 会根据资源语言模块自动列出可切换语言。

资源语言模块使用 `LocaleTranslationSchema` 检查键结构：

```ts
import type { LocaleTranslationSchema } from "../../../src/lib/types/i18n";

const messages = {
  app: {
    title: "Vattir",
    welcome: "Welcome, {{name}}",
  },
};

export default messages satisfies LocaleTranslationSchema;
```

扩展注入中的部分翻译时，用 `PartialTranslationSchema` 检查对象：

```ts
import type { PartialTranslationSchema } from "../../../../src/lib/types/i18n";

const messages = {
  common: {
    loading: "正在加载……",
  },
} satisfies PartialTranslationSchema;

export default messages;
```

新增 `t()` 可用的翻译键时，先添加到 `resources/i18n/zh-CN/common.ts` 以更新类型来源，
再补充其他资源语言。若词条只由注入提供，可通过声明合并扩充 `I18nCustomSchema` 并在
注入文件中提供该词条。新增语言文件时，也需在 `src/lib/types/i18n.ts` 的
`supportedTranslationFiles` 中登记路径（不带 `.ts`），例如 `"features/account/profile"`。

无需为每份语言文件增加 import；Vite 会发现并异步载入匹配的 TS 模块。新增文件路径时，
需在 `supportedTranslationFiles` 中登记一次。资源文件也会由 Tauri bundle 配置作为附加
资源打包。
