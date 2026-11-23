// Browser-only: shrink a large roll before upload. BJJ analysis runs Gemini at
// low media resolution, so a downscaled, audio-free clip keeps everything the
// model actually uses — while turning a 400 MB phone video into ~15–45 MB that
// fits the 50 MB Storage bucket, uploads fast, and analyzes within budget.
//
// This re-encodes with WebCodecs via Mediabunny: it decodes and encodes packets
// directly (no real-time <video> playback), so it runs several times faster than
// the clip's duration while preserving the original timeline — the review's
// timestamps stay aligned. Output is H.264/MP4, which plays everywhere (Safari
// included) and is a format Gemini reads. Audio is dropped.
//
// Returns null when the browser can't do it (no WebCodecs, an input codec it
// can't decode, an encode failure); the caller then surfaces a clear message.

import {
  Input,
  Output,
  Conversion,
  BlobSource,
  BufferTarget,
  Mp4OutputFormat,
  ALL_FORMATS,
  canEncodeVideo,
} from "mediabunny";

const TARGET_MAX_DIM = 854; // longest side ≈ 480p
const OUTPUT_FPS = 30;
const MAX_VIDEO_BPS = 1_400_000;
const MIN_VIDEO_BPS = 500_000;
// Aim the output under the 50 MB bucket; long rounds get a lower bitrate to fit.
const SIZE_BUDGET_BYTES = 45 * 1024 * 1024;

export type CompressResult = {
  blob: Blob;
  mimeType: string; // "video/mp4"
  ext: string; // "mp4"
  width: number;
  height: number;
};

export async function compressVideo(
  file: File,
  opts: { onProgress?: (percent: number) => void } = {},
): Promise<CompressResult | null> {
  if (typeof window === "undefined") return null;
  // WebCodecs is required for a fast transcode.
  if (
    typeof VideoEncoder === "undefined" ||
    typeof VideoDecoder === "undefined"
  ) {
    return null;
  }

  let input: Input | undefined;
  let conversion: Conversion | undefined;
  try {
    input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });

    const track = await input.getPrimaryVideoTrack();
    if (!track) return null;
    const dw = track.displayWidth;
    const dh = track.displayHeight;
    if (!dw || !dh) return null;

    // Downscale the longest side to ~480p, never upscaling, keeping dims even.
    // Pass only width — Mediabunny derives the height from the aspect ratio, so
    // portrait phone videos stay portrait without letterboxing.
    const scale = Math.min(1, TARGET_MAX_DIM / Math.max(dw, dh));
    const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
    const width = even(dw * scale);
    const height = even(dh * scale); // reported best-effort; actual is aspect-derived

    // H.264 plays on Safari + Chrome + our report player. Bail if we can't encode
    // it (the caller falls back to a clear "try another browser" message).
    if (!(await canEncodeVideo("avc"))) return null;

    // Adaptive bitrate so a long round still aims to fit the 50 MB bucket.
    const duration = await input.computeDuration();
    const bitrate =
      duration > 0
        ? Math.min(
            MAX_VIDEO_BPS,
            Math.max(
              MIN_VIDEO_BPS,
              Math.floor((SIZE_BUDGET_BYTES * 8) / duration),
            ),
          )
        : MAX_VIDEO_BPS;

    const output = new Output({
      format: new Mp4OutputFormat(),
      target: new BufferTarget(),
    });

    conversion = await Conversion.init({
      input,
      output,
      video: { width, codec: "avc", bitrate, frameRate: OUTPUT_FPS },
      audio: { discard: true },
    });
    if (!conversion.isValid) return null;

    if (opts.onProgress) {
      conversion.onProgress = (progress: number) =>
        opts.onProgress?.(Math.min(99, Math.max(0, Math.round(progress * 100))));
    }

    await conversion.execute();
    opts.onProgress?.(100);

    const buffer = output.target.buffer;
    if (!buffer || buffer.byteLength === 0) return null;

    return {
      blob: new Blob([buffer], { type: "video/mp4" }),
      mimeType: "video/mp4",
      ext: "mp4",
      width,
      height,
    };
  } catch {
    try {
      await conversion?.cancel();
    } catch {
      /* ignore */
    }
    return null;
  } finally {
    try {
      input?.dispose();
    } catch {
      /* ignore */
    }
  }
}
