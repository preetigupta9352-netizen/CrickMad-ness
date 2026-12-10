import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center bg-[#0B0810] px-6 text-[#F5F1F7]">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#14101C] p-8 text-center">
            <h1 className="font-display text-2xl font-bold text-white">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#A69BB3] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 h-10 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
