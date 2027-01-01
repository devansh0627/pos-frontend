export default function PricingBreakdown({ pricing }) {
  return (
    <div className="pos-numeric space-y-2">
      <ul aria-label="Price breakdown" className="pos-rows">
        {pricing.lines.map((line) => (
          <li key={line.id} className="py-2">
            <strong className="wrap-anywhere">{line.name}</strong>: {line.paid} paid, {line.free} free
            <span className="pos-muted block text-sm">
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
