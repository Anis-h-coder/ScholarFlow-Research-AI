import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
  }

  public handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="p-6 my-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900 shadow-sm max-w-2xl mx-auto text-xs">
          <div className="flex items-center space-x-2 font-bold text-sm text-rose-800 mb-2">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            <span>Rendering Notice</span>
          </div>
          <p className="mb-3 text-rose-700">
            A temporary display error occurred while rendering this section.
          </p>
          <button
            onClick={this.handleReset}
            className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl font-semibold inline-flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Rendering</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
