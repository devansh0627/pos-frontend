function toCentavos(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  if (!match) return null;
  const cents = BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
  return typeof value === "number" && cents > BigInt(Number.MAX_SAFE_INTEGER) ? null : cents;
}

function decimalAmount(cents) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
}

export function previewTotal(lines, products, member) {
  if (typeof member !== "boolean") return null;
  let total = 0n;
  for (const line of lines) {
    const product = products.find(({ id }) => id === line.id);
    const price = toCentavos(product?.price);
    const discount = member ? toCentavos(product?.memberDiscountPercent) : 0n;
    if (price === null || discount === null || discount > 10000n) return null;
    // The percentage is expressed in hundredths of one percent; round each line, not the cart.
    total += (price * BigInt(line.quantity) * (10000n - discount) + 5000n) / 10000n;
  }
  return total < 10n ** 19n ? decimalAmount(total) : null;
}
