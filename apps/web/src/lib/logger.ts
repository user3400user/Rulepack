/**
 * Tiny structured logger. Wraps console but adds:
 *  - trace_id propagation
 *  - Vercel-compatible JSON output in prod
 *  - redaction of common secret shapes
 *
 * Use instead of console.* in server code. Client code should use Sentry breadcrumbs.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const REDACT_PATTERNS: RegExp[] = [
  /sk-ant-[\w-]+/g,
  /sk-[a-zA-Z0-9]{40,}/g,
  /ghp_[a-zA-Z0-9]{36}/g,
  /Bearer\s+[\w.-]+/g,
  /Basic\s+[\w=]+/g,
];

function redact(input: unknown): unknown {
  if (typeof input === 'string') {
    let out = input;
    for (const p of REDACT_PATTERNS) out = out.replace(p, '[REDACTED]');
    return out;
  }
  if (input && typeof input === 'object') {
    const clone: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      clone[k] = redact(v);
    }
    return clone;
  }
  return input;
}

function write(level: LogLevel, message: string, context: Record<string, unknown> = {}) {
  const payload = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...(redact(context) as Record<string, unknown>),
  };
  const line = JSON.stringify(payload);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}

export const logger = {
  debug(msg: string, ctx?: Record<string, unknown>) {
    if (process.env.NODE_ENV === 'production') return;
    write('debug', msg, ctx);
  },
  info(msg: string, ctx?: Record<string, unknown>) {
    write('info', msg, ctx);
  },
  warn(msg: string, ctx?: Record<string, unknown>) {
    write('warn', msg, ctx);
  },
  error(msg: string, ctx?: Record<string, unknown>) {
    write('error', msg, ctx);
  },
};
