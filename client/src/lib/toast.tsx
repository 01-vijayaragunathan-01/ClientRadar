// ─── Toasts ───────────────────────────────────────────────────────────────────
// One place that configures react-hot-toast to match the monochrome palette, so
// notifications look like part of the app rather than a bolted-on library.

import { Toaster, toast as hotToast } from 'react-hot-toast';

/** Mounted once, near the root. */
export function ToastHost() {
  return (
    <Toaster
      position="bottom-right"
      gutter={10}
      toastOptions={{
        duration: 4200,
        style: {
          background: 'var(--color-elevated)',
          color: 'var(--color-chalk)',
          border: '1px solid var(--color-line-strong)',
          borderRadius: '14px',
          fontSize: '13px',
          padding: '12px 16px',
          maxWidth: '380px',
          boxShadow: '0 18px 40px rgba(0,0,0,0.55)',
        },
        // The palette has no red or green, so success and error are separated by
        // the icon mark rather than by colour.
        success: { iconTheme: { primary: 'var(--color-chalk)', secondary: 'var(--color-ink)' } },
        error: {
          duration: 6000,
          iconTheme: { primary: 'var(--color-ash)', secondary: 'var(--color-ink)' },
        },
      }}
    />
  );
}

export const toast = {
  success: (message: string) => hotToast.success(message),
  error: (message: string) => hotToast.error(message),
  info: (message: string) => hotToast(message),
  /** Ties a toast to a promise: pending, then resolved or rejected. */
  promise: <T,>(
    promise: Promise<T>,
    messages: { loading: string; success: string; error: string }
  ) => hotToast.promise(promise, messages),
};
