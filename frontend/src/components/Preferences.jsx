import { Sun, Moon, Monitor } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../providers/ThemeProvider";

export default function Preferences() {

    const { t, i18n } = useTranslation();
    const { theme, setTheme } = useTheme();

    const themes = [
        ["light", Sun],
        ["dark", Moon],
        ["system", Monitor]
    ];

    return (
        <div className="flex flex-wrap items-center gap-2">

            <select
                value={i18n.language}
                aria-label={t("language")}
                onChange={(e) =>
                    i18n.changeLanguage(e.target.value)
                }
                className="rounded-lg border
                border-[var(--border)]
                bg-[var(--surface)] p-2 text-sm"
            >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
                <option value="hi-Latn">Hinglish</option>
            </select>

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