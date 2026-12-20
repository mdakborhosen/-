import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'অপ্রত্যাশিত একটি সমস্যা হয়েছে। অনুগ্রহ করে পেজটি রিলোড করুন।';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed?.error?.toLowerCase().includes('permission')) {
        message = 'এই তথ্যটি দেখার বা পরিবর্তনের অনুমতি নেই। অনুগ্রহ করে সঠিক অ্যাকাউন্টে লগইন করুন।';
      } else if (parsed?.error?.toLowerCase().includes('quota')) {
        message = 'আজকের ডেটাবেস কোটা সীমা অতিক্রম করেছে। আগামীকাল পুনরায় চেষ্টা করুন।';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
            <h1 className="font-display text-xl font-semibold text-slate-900">
              একটি ত্রুটি ঘটেছে
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="mt-6 px-5 py-2.5 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors"
            >
              পুনরায় লোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
