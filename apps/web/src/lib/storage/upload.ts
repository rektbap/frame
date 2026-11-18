// Browser-only helper: uploads a file to Supabase Storage via XHR so the UI can
// show real upload progress. The supabase-js storage client does not expose
// progress events, so we POST to the Storage REST endpoint directly with the
// user's session token. RLS on storage.objects still enforces that the first
// path segment matches the requesting user ({userId}/...).

export type UploadProgress = { loaded: number; total: number; percent: number };

export function uploadToStorage(params: {
  bucket: string;
  path: string;
  file: File;
  accessToken: string;
  onProgress?: (p: UploadProgress) => void;
}): Promise<void> {
  const { bucket, path, file, accessToken, onProgress } = params;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!baseUrl || !anonKey) {
    return Promise.reject(new Error("Supabase environment is not configured."));
  }

  const endpoint = `${baseUrl}/storage/v1/object/${bucket}/${path}`;

  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint, true);
    xhr.setRequestHeader("authorization", `Bearer ${accessToken}`);
    xhr.setRequestHeader("apikey", anonKey);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "max-age=3600");
    xhr.setRequestHeader(
      "content-type",
      file.type || "application/octet-stream",
    );

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress({
          loaded: e.loaded,
          total: e.total,
          percent: Math.round((e.loaded / e.total) * 100),
        });
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(new Error(parseError(xhr)));
    });
    xhr.addEventListener("error", () =>
      reject(new Error("Network error during upload.")),
    );

    xhr.send(file);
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
    return "That file is too large for the storage bucket.";
  }
  return `Upload failed (HTTP ${xhr.status}).`;
}
