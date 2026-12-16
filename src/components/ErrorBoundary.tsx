import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyDetail = this.state.message;
    try {
      const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        friendlyDetail = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'}: ${parsed.path})` : ''}`;
      }
    } catch {
      // Keep raw message
    }

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 p-4 text-white">
        <div className="w-full max-w-md rounded-2xl border border-rose-500/50 bg-slate-900 p-5 shadow-2xl">
          <div className="flex items-center gap-2.5 text-rose-400">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h2 className="text-base font-black">Sự cố kết nối dữ liệu</h2>
          </div>
          <p className="mt-2 break-words text-xs leading-relaxed text-slate-300">
            {friendlyDetail}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-sky-400"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Tải lại trò chơi
          </button>
        </div>
      </div>
    );
  }
}
