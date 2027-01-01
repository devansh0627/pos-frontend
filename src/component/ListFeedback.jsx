export default function ListFeedback({ result, label }) {
  switch (result.status) {
    case "loading":
      return <p role="status" className="pos-feedback pos-loading">Loading {label}…</p>;
    case "forbidden":
      return <p role="alert" className="pos-feedback pos-error">You do not have access to {label}.</p>;
    case "unavailable":
      return (
        <div>
          <p role="alert" className="pos-feedback pos-error">Could not load {label}.</p>
          <button className="pos-button pos-button-secondary mt-2" onClick={result.retry}>Try again</button>
        </div>
      );
    default:
      return result.items.length === 0 ? <p className="pos-surface pos-muted p-4">No {label} found.</p> : null;
  }
}
