export function toCentavos(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value));
  if (!match) return null;
  const cents = BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
  return typeof value === "number" && cents > BigInt(Number.MAX_SAFE_INTEGER) ? null : cents;
}

export function decimalAmount(cents) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
}

export function previewPricing(lines, products, member) {
  if (typeof member !== "boolean") return null;

  const breakdown = [];
  let total = 0n;
  let promoSavings = 0n;
  let memberSavings = 0n;
  for (const line of lines) {
    const product = products.find(({ id }) => id === line.id);
    const price = toCentavos(product?.price);
    const discount = member ? toCentavos(product?.memberDiscountPercent) : 0n;
    if (price === null || discount === null || discount > 10000n) return null;
    const quantity = BigInt(line.quantity);
    let free = 0n;
    if (product.promoEnabled) {
      const { promoBuyQuantity, promoFreeQuantity } = product;
      if (!validPromoQuantity(promoBuyQuantity) || !validPromoQuantity(promoFreeQuantity)) return null;
      const reward = BigInt(promoFreeQuantity);
      free = quantity / (BigInt(promoBuyQuantity) + reward) * reward;
    }
    const paid = quantity - free;
    const paidSubtotal = price * paid;
    // Membership is rounded half-up per line, after free units have been removed.
    const lineTotal = (paidSubtotal * (10000n - discount) + 5000n) / 10000n;
    const linePromoSavings = price * free;
    const lineMemberSavings = paidSubtotal - lineTotal;
    total += lineTotal;
    promoSavings += linePromoSavings;
    memberSavings += lineMemberSavings;
    breakdown.push({
      id: product.id,
      name: product.name,
      paid: Number(paid),
      free: Number(free),
      promoSavings: decimalAmount(linePromoSavings),
      memberSavings: decimalAmount(lineMemberSavings),
    });
  }
  if (total >= 10n ** 19n) return null;
  return {
    lines: breakdown,
    total: decimalAmount(total),
    promoSavings: decimalAmount(promoSavings),
    memberSavings: decimalAmount(memberSavings),
  };
}

export function validPromoQuantity(value) {
  return Number.isInteger(value) && value > 0 && value <= 2147483647;
}
