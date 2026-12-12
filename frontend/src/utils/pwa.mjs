// No private data is persisted by this module.
export function isStandalone(
  win = globalThis.window,
  nav = globalThis.navigator,
) {
  return Boolean(
    win?.matchMedia?.("(display-mode: standalone)").matches || nav?.standalone,
  );
}
export function installHelp(platform = "") {
  return /iPad|iPhone|iPod/i.test(platform) ? "pwaIOS" : "pwaBrowser";
}
export function canRegister(
  win = globalThis.window,
  nav = globalThis.navigator,
) {
  return Boolean(win?.isSecureContext && nav?.serviceWorker);
}
