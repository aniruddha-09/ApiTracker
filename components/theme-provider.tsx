"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

type Theme = "LIGHT" | "DARK" | "SYSTEM";

const ThemeContext = createContext<{
  theme: Theme;
  setTheme: (theme: Theme) => void;
}>({ theme: "SYSTEM", setTheme: () => undefined });

function applyTheme(theme: Theme) {
  const dark =
    theme === "DARK" ||
    (theme === "SYSTEM" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function ThemeProvider({
  children,
  initial = "SYSTEM",
}: {
  children: React.ReactNode;
  initial?: Theme;
}) {
  const [theme, setThemeState] = useState<Theme>(initial);

  useEffect(() => {
    const stored = window.localStorage.getItem("apitracker-theme") as Theme | null;
    const next = stored ?? initial;
    setThemeState(next);
    applyTheme(next);
  }, [initial]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (next: Theme) => {
        setThemeState(next);
        window.localStorage.setItem("apitracker-theme", next);
        applyTheme(next);
      },
    }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
