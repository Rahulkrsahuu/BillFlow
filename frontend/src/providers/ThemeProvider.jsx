import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

const ThemeContext = createContext();

export function ThemeProvider({ children }) {

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("billflow-theme");

    return ["light", "dark", "system"].includes(saved)
      ? saved
      : "system";
  });

  useEffect(() => {

    const media = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const applyTheme = () => {
      const resolvedTheme =
        theme === "system"
          ? media.matches ? "dark" : "light"
          : theme;

      document.documentElement.dataset.theme =
        resolvedTheme;
    };

    applyTheme();

    localStorage.setItem("billflow-theme", theme);

    media.addEventListener("change", applyTheme);

    return () => {
      media.removeEventListener("change", applyTheme);
    };

  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
