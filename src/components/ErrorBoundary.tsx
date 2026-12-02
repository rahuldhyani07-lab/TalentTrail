import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error) {
          friendlyMessage = `Database ${parsed.operationType || 'operation'} failed${
            parsed.path ? ` (${parsed.path})` : ''
          }: ${parsed.error}`;
        }
      } catch {
        // Use raw message when not structured JSON
      }

      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F6F7] p-6 text-[#1D2D3E] dark:bg-[#0E151D] dark:text-slate-100">
          <div className="w-full max-w-lg rounded-lg border border-[#DC2626]/40 bg-white p-6 shadow-sm dark:border-red-500/40 dark:bg-[#16202A]">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#DC2626] dark:text-red-400" />
              <div>
                <h1 className="text-lg font-bold">TalentTrail Encountered an Error</h1>
                <p className="mt-1.5 text-sm text-[#556B82] dark:text-slate-300">
                  {friendlyMessage}
                </p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#0A6ED1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085CAF]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reload Application</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
