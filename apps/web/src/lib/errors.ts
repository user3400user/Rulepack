/**
 * Structured error codes used across API routes and Inngest functions.
 * Keeping them in one place makes Sentry grouping and Plausible custom events consistent.
 */

export const ErrorCodes = {
  // Review engine
  REVIEW_QUEUE_FAILED: 'review_queue_failed',
  REVIEW_SOURCE_EMPTY: 'review_source_empty',
  REVIEW_SOURCE_INVALID: 'review_source_invalid',
  REVIEW_DAILY_CAP_EXCEEDED: 'review_daily_cap_exceeded',
  REVIEW_RATE_LIMITED: 'review_rate_limited',
  REVIEW_TURNSTILE_REQUIRED: 'review_turnstile_required',

  // Content pipeline
  PIPELINE_DEGRADED: 'pipeline_degraded',
  ANONYMIZATION_ALL_REJECTED: 'anonymization_all_rejected',
  GENERATOR_FAILED: 'generator_failed',
  GENERATOR_UNKNOWN_FORMAT: 'generator_unknown_format',

  // Publishing
  PUBLISHER_API_DOWN: 'publisher_api_down',
  PUBLISHER_RATE_LIMITED: 'publisher_rate_limited',
  PUBLISHER_AUTH_INVALID: 'publisher_auth_invalid',
  PUBLISHER_CONTENT_REJECTED: 'publisher_content_rejected',

  // Auth
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
  LICENSE_INVALID: 'license_invalid',
  LICENSE_REVOKED: 'license_revoked',

  // Input
  INVALID_JSON: 'invalid_json',
  INVALID_REQUEST: 'invalid_request',
  FILE_TOO_LARGE: 'file_too_large',
  UNSUPPORTED_FILE_TYPE: 'unsupported_file_type',

  // Infra
  BRAND_MISCONFIGURED: 'brand_misconfigured',
  UPSTREAM_UNAVAILABLE: 'upstream_unavailable',
  INTERNAL: 'internal',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly statusCode: number = 500,
    public readonly retryable: boolean = false,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/** User-facing message map. Short, actionable, never exposes internals. */
export const USER_MESSAGES: Record<ErrorCode, string> = {
  review_queue_failed: 'Could not queue your review. Please try again in a moment.',
  review_source_empty: "We couldn't find a `.claude/` directory at that source.",
  review_source_invalid: 'That source format is not supported.',
  review_daily_cap_exceeded: 'Daily review limit reached. Try again tomorrow.',
  review_rate_limited: 'You’ve hit the per-IP rate limit. Try again later.',
  review_turnstile_required: 'Please complete the verification and try again.',

  pipeline_degraded: 'Content pipeline is temporarily paused. Reviews still work.',
  anonymization_all_rejected: 'No content generated — findings were too specific to share.',
  generator_failed: 'Content generation failed.',
  generator_unknown_format: 'Unknown content format requested.',

  publisher_api_down: 'Publishing is temporarily unavailable.',
  publisher_rate_limited: 'Rate limit hit on publishing platform.',
  publisher_auth_invalid: 'Publishing credentials are invalid.',
  publisher_content_rejected: 'The platform rejected this content.',

  unauthorized: 'Please sign in.',
  forbidden: 'Not permitted.',
  license_invalid: 'License key invalid.',
  license_revoked: 'License key revoked.',

  invalid_json: 'Request body is not valid JSON.',
  invalid_request: 'Invalid request.',
  file_too_large: 'File too large. Maximum 5 MiB.',
  unsupported_file_type: 'Unsupported file type. Upload a .zip or .tar.gz.',

  brand_misconfigured: 'Service misconfigured — contact support.',
  upstream_unavailable: 'An upstream service is temporarily unavailable.',
  internal: 'Something went wrong.',
};
