const LoadError = ({ onRetry }) => (
  <div role="alert" className="py-12">
    <h2 className="text-base font-semibold">Couldn't load this</h2>
    <p className="mt-2 text-sm text-muted">Check your connection and try again.</p>
    <button type="button" onClick={onRetry} className="btn btn-secondary mt-4">
      Try again
    </button>
  </div>
);

export default LoadError;
