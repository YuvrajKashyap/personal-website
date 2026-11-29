import { DEFAULT_THEME, resolveTheme, type ThemeMode } from "@/lib/theme/theme";

type Listener = () => void;

const listeners = new Set<Listener>();
let cachedTheme: ThemeMode | null = null;

function readDocumentTheme(): ThemeMode {
  if (typeof document === "undefined") {
    return DEFAULT_THEME;
  }

  return resolveTheme(document.documentElement.dataset.theme);
}

export function getThemeSnapshot(): ThemeMode {
  if (cachedTheme === null) {
    cachedTheme = readDocumentTheme();
  }

  return cachedTheme;
}

export function subscribeToTheme(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setStoredTheme(nextTheme: ThemeMode) {
  const resolved = resolveTheme(nextTheme);

  if (cachedTheme === resolved) {
    return;
  }

  cachedTheme = resolved;
  listeners.forEach((listener) => listener());
}
