
import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans text-right" dir="rtl">
          <div className="max-w-lg w-full bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 animate-fade-in-up">
            
            {/* Header / Main Message */}
            <div className="p-8 text-center">
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-red-100">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              
              <h1 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">عذراً، حدث خطأ غير متوقع</h1>
              <p className="text-slate-500 mb-8 leading-relaxed text-sm">
                واجه النظام مشكلة تقنية أثناء معالجة طلبك. نحن نعمل على إصلاحها، يرجى تحديث الصفحة أو المحاولة في وقت لاحق.
              </p>
              
              <button 
                onClick={() => window.location.reload()}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-6 rounded-2xl transition-all shadow-lg shadow-indigo-200 transform hover:-translate-y-1 active:scale-95"
              >
                تحديث الصفحة
              </button>
            </div>

            {/* Technical Details (Collapsible) */}
            <div className="bg-slate-50 p-6 border-t border-slate-200/60">
              <details className="group">
                <summary className="flex items-center justify-between cursor-pointer list-none select-none">
                  <span className="text-xs font-bold text-slate-400 group-hover:text-indigo-600 transition-colors uppercase tracking-wider">تفاصيل الخطأ (للمطورين)</span>
                  <span className="text-slate-400 group-hover:text-indigo-600 transition-transform group-open:rotate-180">
                    <svg fill="none" height="20" shapeRendering="geometricPrecision" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width="20"><path d="M6 9l6 6 6-6"></path></svg>
                  </span>
                </summary>
                <div className="mt-4 text-left" dir="ltr">
                  <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto shadow-inner border border-slate-800 custom-scrollbar">
                    <p className="text-red-400 font-mono text-xs mb-3 font-bold border-b border-white/10 pb-2">
                      {this.state.error?.toString()}
                    </p>
                    <pre className="text-slate-400 font-mono text-[10px] whitespace-pre-wrap leading-relaxed opacity-80">
                      {this.state.errorInfo?.componentStack}
                    </pre>
                  </div>
                </div>
              </details>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
