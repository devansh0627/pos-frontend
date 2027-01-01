const rateFormat = new Intl.NumberFormat("en-PH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInterestRate(rate) {
  return `${rateFormat.format(rate)}%`;
}
