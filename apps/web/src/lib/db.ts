// Detect a Postgres/PostgREST "undefined column" error — the signature of
// writing a migration's new columns before PostgREST's schema cache has picked
// them up (or before the migration is applied at all). Used to SCOPE the
// additive-column insert fallbacks, so they only drop the new columns for a real
// schema-cache miss and never mask an unrelated transient/constraint failure.
export function isMissingColumnError(
  err: { code?: string | null; message?: string | null } | null | undefined,
): boolean {
  if (!err) return false;
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  return (
    code === "PGRST204" || // PostgREST: column not found in schema cache
    code === "42703" || // Postgres: undefined_column
    msg.includes("does not exist") ||
    msg.includes("schema cache") ||
    msg.includes("could not find the")
  );
}
