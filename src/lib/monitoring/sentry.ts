import { logger } from "../logger";

/**
 * Lightweight Sentry integration scaffold.
 * Install `@sentry/nextjs` and enable `Sentry.captureException` when SENTRY_DSN is set.
 * Keeps the production bundle lean while wiring structured error reporting hooks.
 */
export function captureServerException(
  error: unknown,
  context: { requestId?: string; route?: string; method?: string }
): void {
  const dsn = process.env.SENTRY_DSN?.trim();
  const message = error instanceof Error ? error.message : String(error);

  logger.error("monitoring.exception", {
    requestId: context.requestId,
    route: context.route,
    method: context.method,
    meta: {
      sentryEnabled: Boolean(dsn),
      errorName: error instanceof Error ? error.name : "UnknownError",
      errorMessage: message,
    },
  });

  // Integration hook:
  // if (dsn) { Sentry.captureException(error, { extra: context }); }
}
