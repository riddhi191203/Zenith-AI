import { Component } from "react";

// Keeps one broken screen from blanking the whole app.
class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div role="alert" className="p-6 lg:p-12">
        <h1 className="text-2xl font-semibold tracking-tight">Something broke</h1>
        <p className="mt-2 text-sm text-muted">Reload the page to continue.</p>
        <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-6">
          Reload
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
