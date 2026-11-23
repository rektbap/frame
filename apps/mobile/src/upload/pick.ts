// Picking a roll from the phone — Photos (expo-image-picker) and Files
// (expo-document-picker) — plus the shared validation that both feed into.
//
// Both pickers are normalized to one `PickedVideo` shape so the rest of the flow
// (validation, upload, the videos row) doesn't care which source it came from.
// Video acceptance + extension derivation come from the shared @frame/core rule,
// so web and mobile agree on what counts as a video (including the empty-MIME
// phone-gallery case).
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { isVideoFile, videoExtOf } from "@frame/core/video";

export type PickSource = "photos" | "files";

export type PickedVideo = {
  uri: string;
  // Best-effort filename. Synthesized (roll.<ext>) when the OS gives none, so
  // extension derivation and the shared video rule still work.
  name: string;
  // "" when the OS reports no MIME type (common for iOS gallery videos). The
  // shared rule accepts "" + a video extension.
  mimeType: string;
  // Bytes when known; null when the picker doesn't report a size.
  size: number | null;
  source: PickSource;
};

// What a picker invocation produced, before validation. `denied` is only for the
// Photos permission; the Files picker needs no permission.
export type PickOutcome =
  | { status: "picked"; video: PickedVideo }
  | { status: "canceled" }
  | { status: "denied" };

function normalizeImageAsset(asset: ImagePicker.ImagePickerAsset): PickedVideo {
  const mimeType = asset.mimeType ?? "";
  const name = asset.fileName ?? `roll.${videoExtOf({ name: null, mimeType })}`;
  return {
    uri: asset.uri,
    name,
    mimeType,
    size: typeof asset.fileSize === "number" ? asset.fileSize : null,
    source: "photos",
  };
}

function normalizeDocAsset(asset: DocumentPicker.DocumentPickerAsset): PickedVideo {
  return {
    uri: asset.uri,
    name: asset.name,
    mimeType: asset.mimeType ?? "",
    size: typeof asset.size === "number" ? asset.size : null,
    source: "files",
  };
}

// Photos: videos only. The media-type filter guarantees a video at the source, so
// a missing name/MIME is fine — validation still runs for the size cap.
export async function pickVideoFromPhotos(): Promise<PickOutcome> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { status: "denied" };

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["videos"],
    allowsMultipleSelection: false,
  });
  const asset = result.canceled ? undefined : result.assets?.[0];
  if (!asset) return { status: "canceled" };
  return { status: "picked", video: normalizeImageAsset(asset) };
}

// Files: scoped to video/* at the OS level, but that's advisory on some
// platforms, so the shared video rule is still enforced in validatePicked.
export async function pickVideoFromFiles(): Promise<PickOutcome> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "video/*",
    copyToCacheDirectory: true,
    multiple: false,
  });
  const asset = result.canceled ? undefined : result.assets?.[0];
  if (!asset) return { status: "canceled" };
  return { status: "picked", video: normalizeDocAsset(asset) };
}

export type ValidationResult = { ok: true } | { ok: false; message: string };

// The one place a picked file is accepted or rejected. Pure, so it's exercised
// directly in the dev preview with synthetic inputs (no real gallery needed).
export function validatePicked(
  video: PickedVideo,
  maxUploadMb: number,
): ValidationResult {
  if (!isVideoFile({ name: video.name, mimeType: video.mimeType })) {
    return {
      ok: false,
      message:
        "That file isn't a video. Pick a sparring clip (mp4, mov, m4v, webm, mkv…).",
    };
  }
  const maxBytes = maxUploadMb * 1024 * 1024;
  if (video.size != null && video.size > maxBytes) {
    const sizeMb = (video.size / 1024 / 1024).toFixed(0);
    return {
      ok: false,
      message: `That clip is ${sizeMb} MB. The app uploads up to ${maxUploadMb} MB for now — trim it or export a smaller version, then try again.`,
    };
  }
  return { ok: true };
}
