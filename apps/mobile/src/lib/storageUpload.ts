// Native upload to Supabase Storage with real progress.
//
// This mirrors the web helper (apps/web/src/lib/storage/upload.ts): both POST the
// raw file body to the Storage REST endpoint with the user's access token so the
// UI can show upload progress (supabase-js's storage.upload() exposes none). The
// difference is the body source — the web has a DOM `File`; here we read the
// picked `file://` URI into a React Native Blob (native-backed, so the bytes are
// streamed by the platform rather than copied into the JS heap) and send that.
//
// RLS on storage.objects still enforces that the first path segment matches the
// requesting user ({user_id}/...), so a tampered path can't reach another user's
// folder. Only the public anon key is used.
import { env, envStatus } from "@/env";

export type UploadProgress = { loaded: number; total: number; percent: number };

export async function uploadToStorage(params: {
  bucket: string;
  path: string;
  uri: string;
  contentType: string;
  accessToken: string;
  onProgress?: (p: UploadProgress) => void;
}): Promise<void> {
  const { bucket, path, uri, contentType, accessToken, onProgress } = params;

  if (!envStatus.supabaseUrl || !envStatus.supabaseAnonKey) {
    throw new Error(
      "Supabase isn't configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in apps/mobile/.env.local, then restart.",
    );
  }

  // Read the local file into a Blob. In React Native a Blob from a file:// URI is
  // backed natively (referenced by id), so this does not load the whole clip into
  // JS memory; the Blob is streamed to the server by the native networking layer.
  const fileResponse = await fetch(uri);
  const blob = await fileResponse.blob();

  const endpoint = `${env.supabaseUrl}/storage/v1/object/${bucket}/${path}`;

  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint, true);
    xhr.setRequestHeader("authorization", `Bearer ${accessToken}`);
    xhr.setRequestHeader("apikey", env.supabaseAnonKey);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "max-age=3600");
    xhr.setRequestHeader("content-type", contentType || "application/octet-stream");

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress({
            loaded: e.loaded,
            total: e.total,
            percent: Math.round((e.loaded / e.total) * 100),
          });
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(new Error(parseError(xhr)));
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));

    xhr.send(blob as unknown as Blob);
  });
}

function parseError(xhr: XMLHttpRequest): string {
  try {
    const body = JSON.parse(xhr.responseText) as {
      message?: string;
      error?: string;
    };
    if (body.message) return body.message;
    if (body.error) return body.error;
  } catch {
    // Non-JSON response; fall through to a generic message.
  }
  if (xhr.status === 413) {
    return "That clip is too large for the storage bucket.";
  }
  return `Upload failed (HTTP ${xhr.status}).`;
}
