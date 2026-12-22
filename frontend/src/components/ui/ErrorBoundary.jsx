import { Component } from "react";

// Renders a readable error card instead of a blank page when a route throws
// during render, and offers a reload to recover.
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("Render error caught by boundary:", error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-100 px-4 text-center">
        <p className="text-4xl font-black text-gray-800">Something broke on this screen</p>
        <p className="max-w-lg text-sm text-gray-600">
          {String(this.state.error?.message || this.state.error)}
        </p>
        <div className="flex gap-2">
          <button onClick={() => window.location.reload()}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white">
            Reload page
          </button>
          <button onClick={() => window.history.back()}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700">
            Go back
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
