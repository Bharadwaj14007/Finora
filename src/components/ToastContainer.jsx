import { useFinanceStore } from '../store/useFinanceStore.js';

export function ToastContainer() {
  const toasts = useFinanceStore((s) => s.toasts);
  if (!toasts.length) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="toast"
          style={t.tone === 'error' ? { borderColor: 'var(--red)', color: 'var(--red)' } : undefined}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
