import { Sun, Moon, Monitor } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../providers/ThemeProvider";
import LanguageSelect from "./LanguageSelect";

export default function Preferences() {
    const { t } = useTranslation();
    const { theme, setTheme } = useTheme();

    const themes = [
        ["light", Sun],
        ["dark", Moon],
        ["system", Monitor]
    ];

    return (
        <div className="flex flex-wrap items-center gap-2">

            {/* Language Selector */}
            <LanguageSelect />

            {/* Theme Selector */}
            <div className="flex gap-1 rounded-lg
                border border-[var(--border)] p-1">

                {themes.map(([value, Icon]) => (
                    <button
                        key={value}
                        type="button"
                        title={t(value)}
                        aria-label={t(value)}
                        aria-pressed={theme === value}
                        onClick={() => setTheme(value)}
                        className={`p-2 rounded-md ${
                            theme === value
                                ? "bg-indigo-600 text-white"
                                : "text-[var(--text-secondary)]"
                        }`}
                    >
                        <Icon size={16} />
                    </button>
                ))}

            </div>

        </div>
    );
}