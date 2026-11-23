// Minimal structured server-side logging. Vercel captures stdout/stderr, so a
// consistent JSON shape makes failures greppable in the Vercel logs / a drain
// without a heavyweight dependency. Swap the sink for Sentry later if wanted.
//
// Never pass secrets, tokens, raw video bytes, or free-text user descriptions —
// only ids and error messages.

type Context = Record<string, unknown>;

function emit(
  level: "error" | "warn" | "info",
  scope: string,
  message: string,
  context?: Context,
): void {
  const line = JSON.stringify({
    level,
    scope,
    message,
    ...context,
    at: new Date().toISOString(),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export function logError(scope: string, message: string, context?: Context): void {
  emit("error", scope, message, context);
}

export function logWarn(scope: string, message: string, context?: Context): void {
  emit("warn", scope, message, context);
}

export function logInfo(scope: string, message: string, context?: Context): void {
  emit("info", scope, message, context);
}
