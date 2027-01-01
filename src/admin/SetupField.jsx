export default function SetupField({ name, label, error, hint, ...inputProps }) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;

  return (
    <div>
      <label className="pos-label" htmlFor={name}>{label}</label>
      <input
        {...inputProps}
        id={name}
        name={name}
        className="pos-input mt-1"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
      />
      {(error || hint) && (
        <p id={error ? errorId : hintId} role={error ? "alert" : undefined}
          className={`pos-feedback mt-1 ${error ? "pos-error" : "pos-muted"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
