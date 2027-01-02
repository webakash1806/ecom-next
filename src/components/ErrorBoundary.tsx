import { Component, type ErrorInfo, type ReactNode } from 'react';

import ErrorView from '@/components/ErrorView';
import StoreLogo from '@/components/StoreLogo';
import { isOffline } from '@/lib/connection';
import { isLoadFailure, reloadOnce } from '@/lib/lazy';

/** A whole page with an error, without the shop's header, which may be what failed. */
export const ErrorPage = ({ error, onRetry }: { error: unknown; onRetry?: () => void }) => (
  <main className="flex min-h-screen flex-col items-center justify-center bg-white py-8">
    <a href="/" aria-label="Printer Point home page">
      <StoreLogo className="h-14 w-auto max-w-[200px] object-contain" />
    </a>
    <ErrorView error={error} onRetry={onRetry} />
    {process.env.NODE_ENV !== 'production' && error instanceof Error ? (
      <details className="w-full max-w-md px-5 text-sm text-[#46515f]">
        <summary className="cursor-pointer text-center">Error details</summary>
        <pre className="mt-2 max-h-40 overflow-auto rounded-[8px] border p-3 text-xs whitespace-pre-wrap">
          {error.toString()}
        </pre>
      </details>
    ) : null}
  </main>
);

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  public state: { error: Error | null } = { error: null };

  public static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    // A page opened from an old tab after a deploy: its files are gone, the new page has new ones.
    if (isLoadFailure(error) && !isOffline()) reloadOnce();
  }

  public render() {
    const { error } = this.state;
    return error ? <ErrorPage error={error} /> : this.props.children;
  }
}

export default ErrorBoundary;
