export default function ListFeedback({ result, label }) {
  switch (result.status) {
    case "loading":
      return <p role="status">Loading {label}…</p>;
    case "forbidden":
      return <p role="alert">You do not have access to {label}.</p>;
    case "unavailable":
      return (
        <div>
          <p role="alert">Could not load {label}.</p>
          <button className="mt-2 underline" onClick={result.retry}>Try again</button>
        </div>
      );
    default:
      return result.items.length === 0 ? <p>No {label} found.</p> : null;
  }
}
