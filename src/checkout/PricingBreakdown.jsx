export default function PricingBreakdown({ pricing }) {
  return (
    <div className="space-y-2">
      <ul aria-label="Price breakdown" className="divide-y">
        {pricing.lines.map((line) => (
          <li key={line.id} className="py-2">
            <strong>{line.name}</strong>: {line.paid} paid, {line.free} free
            <span className="block text-sm text-gray-600">
              Promo savings ₱{line.promoSavings} · Member savings ₱{line.memberSavings}
            </span>
          </li>
        ))}
      </ul>
      <p>Promo savings: ₱{pricing.promoSavings}</p>
      <p>Member savings: ₱{pricing.memberSavings}</p>
    </div>
  );
}
