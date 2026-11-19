// Loads the signed-in user's rolls and keeps them fresh. RLS scopes the query to
// the current user, so we never filter by a client-supplied id. While any roll is
// still in progress (uploaded/processing) the list polls on an interval; polling
// runs only while the screen is focused and stops once nothing is in progress.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";

import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { VideoRow } from "@frame/core/types";
import { isInProgress, toRow, type RollRow } from "./rows";
import type { RollsPhase } from "./RollsView";

const SELECT =
  "id, title, analysis_goal, belt_level, gi_type, created_at, analysis_jobs(id, status, started_at, error_message)";
const POLL_MS = 4000;

const CONFIG_MESSAGE =
  "Connect Supabase to load your rolls: set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in apps/mobile/.env.local, then restart.";

// "foreground" surfaces load errors (initial load, pull-to-refresh); "poll" is a
// silent background refresh that keeps the current list on a transient failure.
type LoadMode = "foreground" | "poll";

export function useRolls() {
  const [rows, setRows] = useState<RollRow[]>([]);
  const [phase, setPhase] = useState<RollsPhase>("loading");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [focused, setFocused] = useState(true);

  const mountedRef = useRef(true);
  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );

  const load = useCallback(async (mode: LoadMode) => {
    if (!isSupabaseConfigured) {
      if (mode === "foreground") {
        setPhase("error");
        setError(CONFIG_MESSAGE);
      }
      return;
    }

    const { data, error: queryError } = await supabase
      .from("videos")
      .select(SELECT)
      .order("created_at", { ascending: false });

    if (!mountedRef.current) return;

    if (queryError) {
      if (mode === "foreground") {
        setPhase("error");
        setError(queryError.message);
      }
      return;
    }

    setRows(((data ?? []) as unknown as VideoRow[]).map(toRow));
    setError(null);
    setPhase("ready");
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load("foreground");
    if (mountedRef.current) setRefreshing(false);
  }, [load]);

  // First focus (mount) does the initial, error-surfacing load; later refocuses
  // refresh silently. The cleanup flags the screen blurred so polling pauses.
  const firstLoad = useRef(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      void load(firstLoad.current ? "foreground" : "poll");
      firstLoad.current = false;
      return () => setFocused(false);
    }, [load]),
  );

  const hasInProgress = useMemo(
    () => rows.some((row) => isInProgress(row.status)),
    [rows],
  );

  useEffect(() => {
    if (!focused || !hasInProgress || !isSupabaseConfigured) return;
    const id = setInterval(() => void load("poll"), POLL_MS);
    return () => clearInterval(id);
  }, [focused, hasInProgress, load]);

  return { phase, rows, error, refreshing, refresh };
}
