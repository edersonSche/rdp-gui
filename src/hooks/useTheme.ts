import { useEffect, useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";

export type ThemeMode = "light" | "dark" | "system";

function getStoredTheme(): ThemeMode {
  return (localStorage.getItem("theme") as ThemeMode) || "system";
}

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(getStoredTheme);
  const [isDark, setIsDark] = useState(false);

  const applyTheme = useCallback((dark: boolean) => {
    document.documentElement.classList.toggle("dark", dark);
    setIsDark(dark);
  }, []);

  const resolveSystem = useCallback(() => {
    invoke<string>("get_system_theme").then((theme) => {
      applyTheme(theme === "dark");
    });
  }, [applyTheme]);

  const setTheme = useCallback((newMode: ThemeMode) => {
    setMode(newMode);
    localStorage.setItem("theme", newMode);
    if (newMode === "light") applyTheme(false);
    else if (newMode === "dark") applyTheme(true);
    else resolveSystem();
  }, [applyTheme, resolveSystem]);

  useEffect(() => {
    if (mode === "light") applyTheme(false);
    else if (mode === "dark") applyTheme(true);
    else resolveSystem();

    if (mode !== "system") return;
    const interval = setInterval(resolveSystem, 5000);
    return () => clearInterval(interval);
  }, [mode, applyTheme, resolveSystem]);

  return { isDark, mode, setTheme };
}
