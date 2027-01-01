export default function ResourceFeedback({ resource, label }) {
  if (resource.status === "loading") return <p role="status" className="pos-feedback pos-loading">Loading {label}…</p>;
  if (resource.status === "denied") return <p role="alert" className="pos-feedback pos-error">{label} not available.</p>;
  return (
    <div>
      <p role="alert" className="pos-feedback pos-error">Could not load {label}.</p>
      <button type="button" className="pos-button pos-button-secondary mt-2" onClick={resource.reload}>Try again</button>
    </div>
  );
}
