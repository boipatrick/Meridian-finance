import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F7FB] dark:bg-[#0D0E14] p-6">
          <div className="max-w-md w-full rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6 text-center">
            <h1 className="text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
              Something went wrong in Meridian
            </h1>
            <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] mt-2 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-full bg-[#D6F53C] text-[#14151F] text-sm font-semibold cursor-pointer"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
