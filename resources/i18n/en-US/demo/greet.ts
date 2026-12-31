import type { PartialTranslationSchema } from "../../../../src/lib/types/i18n";

export default {
  app: {
    welcome: "Hello, {{name}}",
  },
} satisfies PartialTranslationSchema;
