import fs from "node:fs";
import path from "node:path";
import { languageCodes } from "./frontend/src/i18n/languages.mjs";
const root = path.resolve(process.argv[2] || ".");
const mode = process.argv[3];
const pref = "frontend/src/components/Preferences.jsx";
const config = [
  "frontend/src/i18n/config.js",
  "frontend/src/i18n/config.jsx",
  "frontend/src/i18n/config.mjs",
].find((p) => fs.existsSync(path.join(root, p)));
if (!config)
  throw Error(
    "Cannot find existing i18n config. Send your frontend/src/i18n/config file.",
  );
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
let source = read(pref),
  conf = read(config);
// Preserve the actual theme selector and provider: only replace the language select.
if (!source.includes("from './LanguageSelect'")) {
  const candidates = [
    ...source.matchAll(/<select\b[\s\S]*?<\/select>/g),
  ].filter((m) =>
    /changeLanguage|i18n\.language|hi-Latn|Hinglish|languageOptions|languages\.map|value\s*=\s*\{language\}/i.test(
      m[0],
    ),
  );
  if (candidates.length !== 1)
    throw Error(
      "Cannot safely identify the single language select in Preferences.jsx. Send that file; no patch files have been copied yet (during precheck).",
    );
  const m = candidates[0];
  source =
    "import LanguageSelect from './LanguageSelect';\n" +
    source.slice(0, m.index) +
    "<LanguageSelect/>" +
    source.slice(m.index + m[0].length);
}
// Expand a literal whitelist if present; registerRegional also sets the runtime whitelist.
conf = conf.replace(
  /(supportedLngs\s*:\s*)\[[^\]]*\]/g,
  (_, a) => a + JSON.stringify(languageCodes),
);
if (mode === "apply") {
  fs.writeFileSync(path.join(root, pref), source);
  fs.writeFileSync(path.join(root, config), conf);
}
console.log("Existing language selector located; config:", config);
