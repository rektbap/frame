// DEV-ONLY preview of the upload flow. Without live Supabase credentials the real
// screen sits behind the auth guard, so this renders the same <UploadView> (via
// the real useUpload hook) and adds a dev bar that injects synthetic picked files
// — so validation (video check, empty-MIME acceptance, size cap) and the form can
// be exercised without a real gallery or credentials. Gated to __DEV__; the root
// guard only lets `dev-*` routes through in dev, so it ships inert in production.
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";

import { UploadView } from "@/upload/UploadView";
import { useUpload } from "@/upload/useUpload";
import type { PickedVideo } from "@/upload/pick";
import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/theme";

// Synthetic picks covering the validation branches. The empty-MIME case is the
// one the shared rule exists for (iOS galleries report "" MIME) — it must be
// ACCEPTED; the too-large and non-video cases must be REJECTED with clear copy.
const SAMPLES: { key: string; label: string; video: PickedVideo }[] = [
  {
    key: "good",
    label: "Good clip",
    video: {
      uri: "file:///dev/roll.mp4",
      name: "tuesday-roll.mp4",
      mimeType: "video/mp4",
      size: 8 * 1024 * 1024,
      source: "files",
    },
  },
  {
    key: "empty-mime",
    label: "Empty MIME",
    video: {
      uri: "file:///dev/IMG_0421.MOV",
      name: "IMG_0421.MOV",
      mimeType: "",
      size: 12 * 1024 * 1024,
      source: "photos",
    },
  },
  {
    key: "too-large",
    label: "Too large",
    video: {
      uri: "file:///dev/huge.mp4",
      name: "huge.mp4",
      mimeType: "video/mp4",
      size: 220 * 1024 * 1024,
      source: "files",
    },
  },
  {
    key: "not-video",
    label: "Not a video",
    video: {
      uri: "file:///dev/notes.pdf",
      name: "notes.pdf",
      mimeType: "application/pdf",
      size: 1024 * 1024,
      source: "files",
    },
  },
];

export default function DevUploadPreviewScreen() {
  if (!__DEV__) return <Redirect href="/login" />;
  return <DevUploadPreview />;
}

function DevUploadPreview() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const c = theme.colors;
  const upload = useUpload();

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <UploadView upload={upload} onDone={() => router.replace("/login")} />

      {/* Floating dev control bar — injects picks + clears. Not part of the real
          screen. Pinned to the TOP so it never overlaps the Upload button at the
          bottom (the real screen has none of this). */}
      <View
        style={{
          position: "absolute",
          left: theme.space[3],
          right: theme.space[3],
          top: insets.top + theme.space[2],
          flexDirection: "row",
          flexWrap: "wrap",
          gap: theme.space[1],
          padding: theme.space[2],
          borderRadius: theme.radii.card,
          borderWidth: 1,
          borderColor: c.borderStrong,
          backgroundColor: c.surfaceRaised,
          alignItems: "center",
        }}
      >
        <Text style={[textStyle("caption", "semibold"), { color: c.textMuted, marginRight: 4 }]}>
          DEV
        </Text>
        {SAMPLES.map((s) => (
          <Pressable
            key={s.key}
            accessibilityRole="button"
            onPress={() => upload.acceptPicked(s.video)}
            style={{
              paddingHorizontal: theme.space[2],
              paddingVertical: theme.space[1],
              borderRadius: theme.radii.pill,
              borderWidth: 1,
              borderColor: c.border,
            }}
          >
            <Text style={[textStyle("caption", "medium"), { color: c.textSecondary }]}>
              {s.label}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={upload.clearPick}
          style={{
            paddingHorizontal: theme.space[2],
            paddingVertical: theme.space[1],
            borderRadius: theme.radii.pill,
            borderWidth: 1,
            borderColor: c.border,
          }}
        >
          <Text style={[textStyle("caption", "medium"), { color: c.textMuted }]}>
            Clear
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
