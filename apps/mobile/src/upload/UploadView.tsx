// Presentational upload screen: pick a roll (Photos / Files), optional metadata,
// progress, and a done/blocked state. All state + logic live in useUpload, passed
// in as `upload`, so the live screen and the dev preview render the same UI.
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  ANALYSIS_GOALS,
  BELT_LEVELS,
  BJJ_POSITIONS,
  GI_TYPES,
} from "@frame/core/constants";
import { cap } from "@frame/core/format";

import { useTheme } from "@/theme/ThemeProvider";
import { withAlpha } from "@/theme/color";
import { textStyle } from "@/theme/theme";
import type { UseUpload } from "./useUpload";

// "scramble" and "reset / unclear" aren't meaningful starting positions (matches
// the web upload form).
const STARTING_POSITIONS = BJJ_POSITIONS.filter(
  (p) => p !== "scramble" && p !== "reset / unclear",
);

type Option = { value: string; label: string };

const GOAL_OPTIONS: Option[] = ANALYSIS_GOALS.map((g) => ({
  value: g.value,
  label: g.label,
}));
const BELT_OPTIONS: Option[] = BELT_LEVELS.map((b) => ({
  value: b,
  label: `${cap(b)} belt`,
}));
const GI_OPTIONS: Option[] = GI_TYPES.map((g) => ({
  value: g.value,
  label: g.label,
}));
const POSITION_OPTIONS: Option[] = STARTING_POSITIONS.map((p) => ({
  value: p,
  label: cap(p),
}));

function formatMb(bytes: number | null): string | null {
  if (bytes == null) return null;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// A dependency-free select: a field that opens a modal list of options. Used for
// goal (required) and the optional belt / gi / position fields.
function SelectField({
  label,
  value,
  options,
  placeholder,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  options: Option[];
  placeholder: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const c = theme.colors;
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  // Optional fields get a "Not specified" row that clears the value.
  const rows: Option[] = placeholder
    ? [{ value: "", label: placeholder }, ...options]
    : options;

  return (
    <View style={{ gap: theme.space[0] }}>
      <Text
        style={[textStyle("compact", "medium"), { color: c.textSecondary, marginBottom: theme.space[0] }]}
      >
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: open }}
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          minHeight: 48,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          borderRadius: theme.radii.control,
          paddingHorizontal: theme.space[3],
          paddingVertical: theme.space[2],
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Text
          style={[
            textStyle("body"),
            { color: selected ? c.text : c.textMuted, flex: 1 },
          ]}
        >
          {selected?.label ?? placeholder}
        </Text>
        <Text style={[textStyle("caption"), { color: c.textMuted }]}>▾</Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          onPress={() => setOpen(false)}
          style={{
            flex: 1,
            backgroundColor: withAlpha(c.canvas, 0.7),
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: c.surfaceRaised,
              borderTopLeftRadius: theme.radii.large,
              borderTopRightRadius: theme.radii.large,
              borderWidth: 1,
              borderColor: c.border,
              paddingVertical: theme.space[2],
              paddingBottom: theme.space[5],
            }}
          >
            <Text
              style={[
                textStyle("compact", "semibold"),
                {
                  color: c.textMuted,
                  paddingHorizontal: theme.space[4],
                  paddingVertical: theme.space[2],
                },
              ]}
            >
              {label}
            </Text>
            {rows.map((option) => {
              const isSelected = option.value === value;
              return (
                <Pressable
                  key={option.value || "__none"}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingHorizontal: theme.space[4],
                    paddingVertical: theme.space[3],
                    backgroundColor: isSelected
                      ? withAlpha(c.accent, 0.12)
                      : "transparent",
                  }}
                >
                  <Text
                    style={[
                      textStyle("body", isSelected ? "semibold" : "regular"),
                      { color: isSelected ? c.accent : c.text },
                    ]}
                  >
                    {option.label}
                  </Text>
                  {isSelected ? (
                    <Text style={[textStyle("body"), { color: c.accent }]}>✓</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function PickButton({
  label,
  hint,
  onPress,
  disabled,
}: {
  label: string;
  hint: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={{
        flex: 1,
        gap: theme.space[0],
        borderWidth: 1,
        borderColor: c.borderStrong,
        backgroundColor: c.surface,
        borderRadius: theme.radii.control,
        paddingVertical: theme.space[3],
        paddingHorizontal: theme.space[3],
        alignItems: "center",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text style={[textStyle("body", "semibold"), { color: c.text }]}>{label}</Text>
      <Text style={[textStyle("caption"), { color: c.textMuted }]}>{hint}</Text>
    </Pressable>
  );
}

function DoneState({
  analysisNote,
  onDone,
}: {
  analysisNote: string | null;
  onDone?: () => void;
}) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View style={{ gap: theme.space[4] }}>
      <View
        style={{
          borderWidth: 1,
          borderColor: withAlpha(c.semantic.success, 0.3),
          backgroundColor: withAlpha(c.semantic.success, 0.08),
          borderRadius: theme.radii.large,
          padding: theme.space[4],
          gap: theme.space[2],
        }}
      >
        <Text style={[textStyle("h3", "bold"), { color: c.text }]}>
          Roll uploaded
        </Text>
        <Text style={[textStyle("compact"), { color: c.textSecondary }]}>
          Your clip is saved to your library.
        </Text>
        {analysisNote ? (
          <Text style={[textStyle("compact"), { color: c.textMuted }]}>
            {analysisNote}
          </Text>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onDone}
        style={{
          backgroundColor: c.accent,
          borderRadius: theme.radii.control,
          paddingVertical: theme.space[3],
          alignItems: "center",
        }}
      >
        <Text style={[textStyle("body", "semibold"), { color: c.accentText }]}>
          Back to your rolls
        </Text>
      </Pressable>
    </View>
  );
}

export function UploadView({
  upload,
  onDone,
}: {
  upload: UseUpload;
  onDone?: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;
  const {
    picked,
    title,
    goal,
    belt,
    gi,
    position,
    phase,
    progress,
    error,
    analysisNote,
    busy,
    maxUploadMb,
  } = upload;

  if (phase === "done") {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.canvas }}
        contentContainerStyle={{
          padding: theme.space[4],
          paddingTop: theme.space[5],
          paddingBottom: insets.bottom + theme.space[6],
        }}
      >
        <DoneState analysisNote={analysisNote} onDone={onDone} />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.canvas }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: c.canvas }}
        contentContainerStyle={{
          padding: theme.space[4],
          paddingTop: theme.space[4],
          paddingBottom: insets.bottom + theme.space[8],
          gap: theme.space[4],
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: theme.space[1] }}>
          <Text style={[textStyle("h2", "bold"), { color: c.text }]}>
            Upload a roll
          </Text>
          <Text style={[textStyle("compact"), { color: c.textSecondary }]}>
            Pick a sparring clip from your phone to get a roll review — the key
            moments, the likely cause, and one training focus.
          </Text>
        </View>

        {/* Pick / picked file */}
        {!picked ? (
          <View style={{ gap: theme.space[2] }}>
            <View style={{ flexDirection: "row", gap: theme.space[2] }}>
              <PickButton
                label="Photos"
                hint="From your gallery"
                disabled={busy}
                onPress={() => void upload.pickFromPhotos()}
              />
              <PickButton
                label="Files"
                hint="From the Files app"
                disabled={busy}
                onPress={() => void upload.pickFromFiles()}
              />
            </View>
            <Text style={[textStyle("caption"), { color: c.textMuted }]}>
              Common video formats (mp4, mov, m4v, webm…). Up to {maxUploadMb} MB.
            </Text>
          </View>
        ) : (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: theme.space[3],
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.surface,
              borderRadius: theme.radii.control,
              padding: theme.space[3],
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                numberOfLines={1}
                style={[textStyle("compact", "semibold"), { color: c.text }]}
              >
                {picked.name}
              </Text>
              <Text style={[textStyle("caption"), { color: c.textMuted }]}>
                {[formatMb(picked.size), picked.source === "photos" ? "Photos" : "Files"]
                  .filter(Boolean)
                  .join("  ·  ")}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={upload.clearPick}
              hitSlop={8}
            >
              <Text
                style={[
                  textStyle("compact", "semibold"),
                  { color: c.link, opacity: busy ? 0.5 : 1 },
                ]}
              >
                Replace
              </Text>
            </Pressable>
          </View>
        )}

        {/* Title */}
        <View style={{ gap: theme.space[0] }}>
          <Text
            style={[textStyle("compact", "medium"), { color: c.textSecondary, marginBottom: theme.space[0] }]}
          >
            Title
          </Text>
          <TextInput
            value={title}
            onChangeText={upload.setTitle}
            editable={!busy}
            maxLength={200}
            placeholder="e.g. Tuesday no-gi, round 3"
            placeholderTextColor={c.textMuted}
            style={[
              textStyle("body"),
              {
                color: c.text,
                backgroundColor: c.surface,
                borderWidth: 1,
                borderColor: c.border,
                borderRadius: theme.radii.control,
                paddingHorizontal: theme.space[3],
                paddingVertical: theme.space[3],
              },
            ]}
          />
        </View>

        {/* Goal (required) */}
        <SelectField
          label="Analysis goal"
          value={goal}
          options={GOAL_OPTIONS}
          placeholder=""
          onChange={(v) => upload.setGoal(v as (typeof ANALYSIS_GOALS)[number]["value"])}
          disabled={busy}
        />

        {/* Optional metadata */}
        <View style={{ gap: theme.space[3] }}>
          <Text style={[textStyle("compact", "medium"), { color: c.text }]}>
            Optional details{" "}
            <Text style={{ color: c.textMuted }}>— helps the review</Text>
          </Text>
          <SelectField
            label="Belt level"
            value={belt}
            options={BELT_OPTIONS}
            placeholder="Not specified"
            onChange={(v) => upload.setBelt(v as (typeof BELT_LEVELS)[number] | "")}
            disabled={busy}
          />
          <SelectField
            label="Gi or no-gi"
            value={gi}
            options={GI_OPTIONS}
            placeholder="Not specified"
            onChange={(v) => upload.setGi(v as (typeof GI_TYPES)[number]["value"] | "")}
            disabled={busy}
          />
          <SelectField
            label="Starting position"
            value={position}
            options={POSITION_OPTIONS}
            placeholder="Not specified"
            onChange={upload.setPosition}
            disabled={busy}
          />
        </View>

        {/* Progress */}
        {phase === "uploading" || phase === "saving" ? (
          <View style={{ gap: theme.space[1] }}>
            <View
              style={{
                height: 8,
                borderRadius: theme.radii.pill,
                backgroundColor: c.surfaceRaised,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  height: "100%",
                  width: `${phase === "saving" ? 100 : progress}%`,
                  backgroundColor: c.accent,
                }}
              />
            </View>
            <Text style={[textStyle("caption"), { color: c.textMuted }]}>
              {phase === "saving"
                ? "Saving your roll…"
                : `Uploading… ${progress}%`}
            </Text>
          </View>
        ) : null}

        {/* Error */}
        {error ? (
          <View
            style={{
              borderWidth: 1,
              borderColor: withAlpha(c.semantic.danger, 0.3),
              backgroundColor: withAlpha(c.semantic.danger, 0.08),
              borderRadius: theme.radii.control,
              padding: theme.space[3],
            }}
          >
            <Text style={[textStyle("compact"), { color: c.semantic.danger }]}>
              {error}
            </Text>
          </View>
        ) : null}

        {/* Submit */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !picked || busy, busy }}
          disabled={!picked || busy}
          onPress={() => void upload.submit()}
          style={{
            backgroundColor: c.accent,
            borderRadius: theme.radii.control,
            paddingVertical: theme.space[3],
            flexDirection: "row",
            gap: theme.space[2],
            alignItems: "center",
            justifyContent: "center",
            opacity: !picked || busy ? 0.5 : 1,
          }}
        >
          {busy ? <ActivityIndicator color={c.accentText} /> : null}
          <Text style={[textStyle("body", "semibold"), { color: c.accentText }]}>
            {phase === "uploading"
              ? "Uploading…"
              : phase === "saving"
                ? "Saving…"
                : "Upload roll"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
