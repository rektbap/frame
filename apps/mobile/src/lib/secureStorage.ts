// Session storage for the Supabase client, backed by the device keychain via
// expo-secure-store.
//
// Pitfall this solves: SecureStore warns (and on Android can fail) for values
// larger than 2048 bytes, and a Supabase session — which bundles the access
// token (a JWT), refresh token, and user record — routinely exceeds that. So we
// transparently split each value into <2048-byte chunks, each stored under its
// own key, and reassemble on read. Everything stays in the keychain (no
// plaintext AsyncStorage), which is why we chunk rather than fall back to a
// separate large-value store.
//
// SecureStore keys may contain only [A-Za-z0-9._-]; the Supabase storage keys
// (e.g. `sb-<ref>-auth-token`, `sb-<ref>-auth-token-code-verifier`) and our
// `.<index>` suffix both satisfy that.
import * as SecureStore from "expo-secure-store";
import type { SupportedStorage } from "@supabase/supabase-js";

// Characters, not bytes. Supabase session values are ASCII JSON (1 byte/char),
// so 2000 chars stays comfortably under the 2048-byte limit.
const CHUNK_SIZE = 2000;

// The base key holds the chunk count (as a string); chunk i lives at `${key}.${i}`.
const chunkKey = (key: string, index: number) => `${key}.${index}`;

function parseCount(raw: string | null): number | null {
  if (raw === null) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

async function getItem(key: string): Promise<string | null> {
  const base = await SecureStore.getItemAsync(key);
  const count = parseCount(base);
  // No record, or a base value that isn't our count marker — nothing to rebuild.
  if (count === null) return base;
  if (count === 0) return "";

  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const part = await SecureStore.getItemAsync(chunkKey(key, i));
    // A missing chunk means the stored value is corrupt/partial; treat as absent
    // so Supabase re-authenticates rather than loading a truncated session.
    if (part === null) return null;
    parts.push(part);
  }
  return parts.join("");
}

async function setItem(key: string, value: string): Promise<void> {
  const previous = parseCount(await SecureStore.getItemAsync(key));

  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += CHUNK_SIZE) {
    chunks.push(value.slice(i, i + CHUNK_SIZE));
  }

  // Write the chunks, then the base count last so a read never sees a count
  // pointing at chunks that aren't written yet.
  for (let i = 0; i < chunks.length; i += 1) {
    await SecureStore.setItemAsync(chunkKey(key, i), chunks[i]);
  }
  await SecureStore.setItemAsync(key, String(chunks.length));

  // Remove any leftover chunks from a previously longer value.
  if (previous !== null) {
    for (let i = chunks.length; i < previous; i += 1) {
      await SecureStore.deleteItemAsync(chunkKey(key, i));
    }
  }
}

async function removeItem(key: string): Promise<void> {
  const count = parseCount(await SecureStore.getItemAsync(key));
  if (count !== null) {
    for (let i = 0; i < count; i += 1) {
      await SecureStore.deleteItemAsync(chunkKey(key, i));
    }
  }
  await SecureStore.deleteItemAsync(key);
}

export const secureStorage: SupportedStorage = { getItem, setItem, removeItem };
