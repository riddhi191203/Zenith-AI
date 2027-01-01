import { useEffect, useRef } from "react";

const ConfirmDialog = ({ title, confirmLabel, onConfirm, onClose, danger = false, children }) => {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      className="m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-md overscroll-contain rounded-xl border border-line bg-raised p-6 text-ink shadow-float backdrop:bg-overlay/60"
    >
      {/* A form, so Enter in a field confirms. */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm();
          ref.current.close();
          // What opened this is about to disappear, so keep the keyboard in the page.
          if (danger) document.getElementById("content")?.focus({ preventScroll: true });
        }}
      >
        <h2 className="text-base font-semibold">{title}</h2>
        <div className="mt-4 space-y-4 text-sm text-muted">{children}</div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => ref.current.close()} className="btn btn-secondary">
            Cancel
          </button>
          <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`}>{confirmLabel}</button>
        </div>
      </form>
    </dialog>
  );
};

export default ConfirmDialog;
