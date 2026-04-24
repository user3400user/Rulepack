export const API_BASE_URL = process.env.RULEPACK_API ?? 'https://rulepack.io/api/v1';

export const CLI_VERSION = '0.0.1';

export const TELEMETRY_DISABLED = process.env.RULEPACK_NO_TELEMETRY === '1';

export const DEFAULT_TARGET_DIR = './';

export const SUPPORTED_LANGUAGES = ['en', 'de', 'fr'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
