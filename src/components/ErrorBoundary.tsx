import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMessage = 'An unexpected error occurred while rendering this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        displayMessage = parsed.error;
      }
    } catch {
      if (error?.message) displayMessage = error.message;
    }
    return { hasError: true, message: displayMessage };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-light-outline-variant dark:border-dark-outline-variant p-8 text-center space-y-5">
            <p className="font-body text-xs uppercase tracking-widest text-light-outline dark:text-dark-outline">
              Maison de L&apos;Original
            </p>
            <h1 className="font-display text-2xl font-semibold">Something went wrong</h1>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="border border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-3 font-body text-xs font-medium uppercase tracking-wide"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
