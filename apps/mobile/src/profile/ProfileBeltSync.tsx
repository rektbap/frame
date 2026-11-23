// Reads the signed-in user's belt from their profile and sets it as the live
// theme accent, so the authed app reflects the user's real rank (the web does the
// same via `data-belt`). RLS scopes `profiles` to the current user, so we select
// the single own row without a client-supplied id. If it isn't available (no
// profile row yet, env unset, or a query error) the accent stays on the Phase 2
// default — the belt-change settings UI is Phase 7. Renders nothing.
import { useEffect } from "react";

import { useAuth } from "@/auth/AuthProvider";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { useBelt } from "@/theme/ThemeProvider";
import type { BeltSelection } from "@/theme/theme";
import { BELT_LEVELS } from "@frame/core/constants";

function isBelt(value: unknown): value is BeltSelection {
  return typeof value === "string" && (BELT_LEVELS as readonly string[]).includes(value);
}

export function ProfileBeltSync() {
  const { user } = useAuth();
  const { setBelt } = useBelt();

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    let active = true;

    void supabase
      .from("profiles")
      .select("belt_level")
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        if (isBelt(data?.belt_level)) setBelt(data.belt_level);
      });

    return () => {
      active = false;
    };
  }, [user, setBelt]);

  return null;
}
