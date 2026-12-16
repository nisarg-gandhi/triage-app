import { useState, useEffect, useCallback } from 'react';

/**
 * Toast — listens for the global 'toast:show' custom event and renders a
 * self-dismissing notification in the bottom-right corner.
 *
 * Event detail shape: { message: string, type?: 'error' | 'info' | 'success' }
 */
export default function Toast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ detail }) => {
    const id = Date.now();
    const type = detail?.type ?? 'error';
    const message = detail?.message ?? '';

    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  useEffect(() => {
    window.addEventListener('toast:show', addToast);
    return () => window.removeEventListener('toast:show', addToast);
  }, [addToast]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`animate-slide-in px-4 py-3 text-sm font-medium text-white ${toast.type === 'error' ? 'bg-danger' : 'bg-ink'}`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
