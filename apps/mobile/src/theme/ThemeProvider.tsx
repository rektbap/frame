// Theme + belt context. The belt lives in state here so any screen can read the
// current theme (useTheme) or change the accent (useBelt). Reading the belt from
// the signed-in profile is Phase 4; for now it is selectable to demonstrate the
// accent swap. Auth screens override this with the fixed purple (marketing).
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { buildTheme, type BeltSelection, type Theme } from "./theme";

type BeltContextValue = {
  belt: BeltSelection;
  setBelt: (belt: BeltSelection) => void;
};

const ThemeContext = createContext<Theme | null>(null);
const BeltContext = createContext<BeltContextValue | null>(null);

export function ThemeProvider({
  children,
  initialBelt = "unset",
}: {
  children: ReactNode;
  initialBelt?: BeltSelection;
}) {
  const [belt, setBelt] = useState<BeltSelection>(initialBelt);
  const theme = useMemo(() => buildTheme(belt), [belt]);
  const beltValue = useMemo(() => ({ belt, setBelt }), [belt]);

  return (
    <BeltContext.Provider value={beltValue}>
      <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
    </BeltContext.Provider>
  );
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("useTheme must be used within <ThemeProvider>");
  return theme;
}

export function useBelt(): BeltContextValue {
  const value = useContext(BeltContext);
  if (!value) throw new Error("useBelt must be used within <ThemeProvider>");
  return value;
}
