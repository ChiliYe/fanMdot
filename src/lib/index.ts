export { default, getInjections, runInjections } from "./injections";
export { default as i18n } from "./i18n";
export type {
  I18n,
  I18nCustomSchema,
  Locale,
  LocaleMessages,
  LocaleTranslationSchema,
  PartialTranslationSchema,
  TranslationArgs,
  TranslationFilePath,
  TranslationKey,
  TranslationNamespace,
  TranslationParams,
  TranslationSchema,
  TranslationValue,
} from "./types/i18n";
export {
  supportedLanguages,
  supportedNamespaces,
  supportedTranslationFiles,
} from "./types/i18n";
export { openLogFile, registerLogProvider } from "./log";
export { registerDefaultLogProvider } from "./log/register-default";
export { DefaultSoftFocus, SoftFocus } from "./vfocus";
export type {
  DirectionMap,
  DirectionOf,
  DirectionPair,
  DirectionGroup,
  Focusable,
  SoftFocusContract,
} from "./vfocus";
export type { Injection, InjectionContext, LoadedInjection } from "./types/injection";
export type { IConsole, LogLevel, LogProvider } from "./types/log";
