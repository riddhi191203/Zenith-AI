import { useEffect, useRef } from "react";

const ConfirmDialog = ({ title, confirmLabel, onConfirm, onClose, children }) => {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      className="panel m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-md p-6 text-ink shadow-xl backdrop:bg-ink/60"
    >
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="mt-4 space-y-4 text-sm text-muted">{children}</div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={() => ref.current.close()} className="btn btn-secondary">
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            ref.current.close();
          }}
          className="btn btn-primary"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
