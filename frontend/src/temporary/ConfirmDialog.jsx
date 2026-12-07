import { useEffect, useRef } from "react";

export default function ConfirmDialog({ title, description, actions, onCancel }) {
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.querySelector("button:not(:disabled)")?.focus();
    return () => previous?.focus();
  }, []);
  return <div className="fixed inset-0 z-[100] flex overflow-y-auto bg-slate-950/50 p-4" onKeyDown={event => {
    if (event.key === "Escape") onCancel();
    if (event.key === "Tab") {
      const buttons = [...dialog.current.querySelectorAll("button:not(:disabled)")];
      if (!buttons.length) return;
      if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0].focus(); }
    }
  }}>
    <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="temp-dialog-title" aria-describedby="temp-dialog-description" className="temp-enter m-auto w-full max-w-md rounded-2xl bg-white p-5 shadow-xl sm:p-6">
      <h2 id="temp-dialog-title" className="text-lg font-bold text-slate-900">{title}</h2>
      <p id="temp-dialog-description" className="mt-2 text-sm text-slate-600">{description}</p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">{actions.map(action => <button key={action.label} type="button" disabled={action.disabled} onClick={action.onClick} className={`min-h-11 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50 ${action.danger ? "bg-red-700 text-white hover:bg-red-800" : action.primary ? "bg-teal-700 text-white hover:bg-teal-800" : "border border-slate-300 text-slate-700 hover:bg-slate-50"}`}>{action.label}</button>)}</div>
    </div>
  </div>;
}
