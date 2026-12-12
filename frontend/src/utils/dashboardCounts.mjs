export function validCount(value) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new Error("Invalid count");
  return value;
}
export function cartCount(data) {
  if (!Array.isArray(data?.cart?.lines)) throw new Error("Invalid cart");
  return data.cart.lines.length;
}
export function inventoryCount(data) {
  return validCount(data?.stats?.active);
}
export function invoiceCount(data) {
  return validCount(data?.total);
}
export function indiaDate(now = new Date()) {
  return new Date(now.getTime() + 19800000).toISOString().slice(0, 10);
}
