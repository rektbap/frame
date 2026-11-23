// Shared, client-safe video-acceptance rule. Lifted from the web upload form
// (apps/web/src/components/UploadForm.tsx) so web and mobile agree on what counts
// as a video, how an extension is derived, and how a title is prefilled from a
// filename. Pure string logic — no DOM `File`, no Node, no server-only imports —
// so it runs in the browser, React Native, and the Zod/test layer alike.
//
// Platform note: the web copy takes a DOM `File`; this takes a plain
// `{ name, mimeType }` so a React Native picker result (which has no `File`) can
// reuse the exact same rule. Web is intentionally left on its own copy for now;
// de-duping web onto this helper is a separate, web-line-owned change.

export type VideoFileInfo = {
  name?: string | null;
  mimeType?: string | null;
};

// Phone galleries (iOS especially) sometimes hand back a file with an EMPTY MIME
// type, so we fall back to the extension rather than wrongly rejecting a real
// gallery video. Mirrors the web's VIDEO_EXT list exactly.
export const VIDEO_EXT = /\.(mp4|m4v|mov|qt|webm|mkv|avi|ogv|3gp|3g2|mpg|mpeg|ts)$/i;

// Accept anything the OS tags as a video, plus the empty-MIME-but-video-extension
// case above.
export function isVideoFile(info: VideoFileInfo): boolean {
  const mime = (info.mimeType ?? "").toLowerCase();
  const name = info.name ?? "";
  return mime.startsWith("video/") || (mime === "" && VIDEO_EXT.test(name));
}

// Derive a short, storage-safe extension (lowercase alphanumerics) from the file
// name, falling back to the MIME subtype. The result is what the Storage object
// key and `videos` row use; it must satisfy the createVideoSchema `ext` rule
// (/^[a-z0-9]+$/, max 10). Mirrors the web's `extOf`, with two guards the web
// didn't need (a dotless "name" has no extension, and an absurdly long token is
// not treated as one) so a RN picker name without an extension still resolves to
// a sane default instead of using the whole filename as the extension.
export function videoExtOf(info: VideoFileInfo): string {
  const name = info.name ?? "";
  const dot = name.lastIndexOf(".");
  if (dot > 0 && dot < name.length - 1) {
    const fromName = name.slice(dot + 1);
    if (/^[a-z0-9]+$/i.test(fromName) && fromName.length <= 10) {
      return fromName.toLowerCase();
    }
  }
  const sub = (info.mimeType ?? "").split("/")[1];
  if (sub === "quicktime") return "mov";
  if (sub) return sub.replace(/[^a-z0-9]/gi, "").toLowerCase() || "mp4";
  return "mp4";
}

// Prefill a roll title from the selected filename (strip the extension, clamp to
// the title column's 200-char limit). Mirrors the web's `titleFromName`.
export function titleFromName(name: string): string {
  const dot = name.lastIndexOf(".");
  return (dot > 0 ? name.slice(0, dot) : name).slice(0, 200);
}
