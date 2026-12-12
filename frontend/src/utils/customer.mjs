export function toPaise(v) {
  const s = String(v ?? "").trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(s)) throw Error("custInvalidMoney");
  const [a, b = ""] = s.split(".");
  const n = Number(a) * 100 + Number(b.padEnd(2, "0"));
  if (!Number.isSafeInteger(n) || n > 1e12) throw Error("custInvalidMoney");
  return n;
}
export const reminder = (store, customer, money, t) =>
  `${t("custReminderGreeting")} ${customer.name}, ${t("custReminderBody")} ${money(customer.balancePaise)}. ${t("custReminderThanks")} — ${store}`;
