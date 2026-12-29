import { CircleAlert } from "lucide-react";

// `message` is the server's own explanation, so the cause is visible on the page.
const LoadError = ({ onRetry, message }) => (
  <div role="alert" className="py-8">
    <h2 className="flex items-center gap-2 text-base font-semibold">
      <CircleAlert className="h-4 w-4 text-danger" />
      Couldn't load this
    </h2>
    <p className="mt-2 text-sm text-muted">{message || "Check your connection and try again."}</p>
    <button type="button" onClick={onRetry} className="btn btn-secondary mt-4">
      Try again
    </button>
  </div>
);

export default LoadError;
