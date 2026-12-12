export function normalizeBarcode(value) {
  const code = typeof value === "string" ? value.trim() : "";
  return /^[A-Za-z0-9._-]{1,64}$/.test(code) ? code : null;
}
export function createScanGate() {
  let locked = false;
  return {
    take() {
      if (locked) return false;
      locked = true;
      return true;
    },
    reset() {
      locked = false;
    },
  };
}
