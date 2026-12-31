import type { LocaleTranslationSchema } from "../../../src/lib/types/i18n";

const messages = {
  app: {
    title: "fanMdot",
    welcome: "Welcome, {{name}}",
    description: "A music game",
  },
  common: {
    loading: "Loading...",
  },
} satisfies LocaleTranslationSchema;

export default messages;
