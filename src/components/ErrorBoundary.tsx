import React from 'react';

/** Shows a message instead of a blank page if rendering fails. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('The app failed to render:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="min-h-screen flex flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-xl font-bold text-ink">Something went wrong</p>
        <p className="text-muted">Your progress is saved. Please reload the page.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-12 rounded-xl bg-accent px-5 font-bold text-on-accent"
        >
          Reload
        </button>
      </div>
    );
  }
}
