// RFC 4122 v4 UUID generator.
//
// Used as the `videos.id` and the Storage object key ({user_id}/{id}.{ext}). Both
// are scoped to the signed-in user by RLS, so this needs format validity
// (createVideoSchema validates it with z.uuid()) — not cryptographic
// unguessability. React Native's Hermes runtime has no global `crypto.randomUUID`
// by default, and pulling in a uuid/crypto dependency for one id would be
// overkill, so this is a small, dependency-free generator.
export function uuidv4(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
