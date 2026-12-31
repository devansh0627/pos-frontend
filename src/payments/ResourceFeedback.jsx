export default function ResourceFeedback({ resource, label }) {
  if (resource.status === "loading") return <p role="status">Loading {label}…</p>;
  if (resource.status === "denied") return <p role="alert">{label} not available.</p>;
  return (
    <div>
      <p role="alert">Could not load {label}.</p>
      <button type="button" className="underline" onClick={resource.reload}>Try again</button>
    </div>
  );
}
