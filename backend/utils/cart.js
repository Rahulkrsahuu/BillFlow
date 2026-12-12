const MAX_LINES = 200,
  MAX_TOTAL = 1_000_000_000_000;
const wholeUnits = new Set(["pcs", "box", "pack"]);
function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}
function operation(b) {
  if (
    !b ||
    typeof b !== "object" ||
    !["add", "set", "remove", "clear"].includes(b.action) ||
    typeof b.operationId !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(b.operationId)
  )
    fail("Invalid cart operation");
  if (
    b.action !== "clear" &&
    (typeof b.productId !== "string" || !/^[0-9a-f]{24}$/i.test(b.productId))
  )
    fail("Invalid product ID");
  if (
    b.action !== "add" &&
    (!Number.isSafeInteger(b.revision) || b.revision < 0)
  )
    fail("Invalid cart revision");
  if (
    ["add", "set"].includes(b.action) &&
    (!Number.isSafeInteger(b.quantityMilli) ||
      b.quantityMilli <= 0 ||
      b.quantityMilli > 1e12)
  )
    fail("Invalid quantity");
  return b;
}
function lineTotal(line) {
  return Number(
    (BigInt(line.sellingPricePaise) * BigInt(line.quantityMilli) + 500n) /
      1000n,
  );
}
function subtotal(lines) {
  let total = 0n;
  for (const l of lines) {
    total +=
      (BigInt(l.sellingPricePaise) * BigInt(l.quantityMilli) + 500n) / 1000n;
    if (total > BigInt(MAX_TOTAL)) fail("Cart value exceeds limit");
  }
  return Number(total);
}
function apply(lines, op, product) {
  const next = lines.map((l) => ({ ...l }));
  const index = next.findIndex((l) => String(l.productId) === op.productId);
  if (op.action === "clear") return [];
  if (op.action === "remove") {
    if (index >= 0) next.splice(index, 1);
    return next;
  }
  if (!product || !product.isActive) fail("Product unavailable", 404);
  const q =
    op.quantityMilli +
    (op.action === "add" && index >= 0 ? next[index].quantityMilli : 0);
  if (!Number.isSafeInteger(q) || q > product.stockMilli)
    fail("Insufficient stock", 409);
  if (wholeUnits.has(product.unit) && q % 1000 !== 0)
    fail("Whole units required");
  const line = {
    productId: String(product._id),
    name: product.name,
    barcode: product.barcode,
    unit: product.unit,
    quantityMilli: q,
    sellingPricePaise: product.sellingPricePaise,
    taxRateBp: product.taxRateBp,
  };
  if (index >= 0) next[index] = line;
  else {
    if (next.length >= MAX_LINES) fail("Cart line limit reached");
    next.push(line);
  }
  subtotal(next);
  return next;
}
module.exports = { operation, apply, subtotal, lineTotal };
