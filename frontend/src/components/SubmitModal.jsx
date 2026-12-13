import { useEffect, useState } from "react";
import { formatHours, getTodayDDMMYYYY, validateDDMMYYYY } from "../utils/time";

export default function SubmitModal({
  isOpen,
  pendingMinutes,
  isSubmitting,
  onClose,
  onConfirm,
}) {
  const [dateInput, setDateInput] = useState("");
  const [error, setError] = useState("");
  const [conflictPrompt, setConflictPrompt] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setDateInput(getTodayDDMMYYYY());
      setError("");
      setConflictPrompt(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmed = dateInput.trim();
    const validation = validateDDMMYYYY(trimmed);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setError("");
    try {
      await onConfirm(trimmed, false);
    } catch (err) {
      if (err.status === 409) {
        setConflictPrompt({
          date: trimmed,
          existingMinutes: err.data?.existing_minutes ?? 0,
        });
        return;
      }
      setError(err.message || "Failed to save work log.");
    }
  }

  async function handleOverwrite() {
    if (isSubmitting || !conflictPrompt) return;
    setError("");
    try {
      await onConfirm(conflictPrompt.date, true);
    } catch (err) {
      setConflictPrompt(null);
      setError(err.message || "Failed to overwrite work log.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-white/[0.08] bg-[#1E1E1E] p-6 shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="submit-modal-title"
          className="text-lg font-semibold text-white"
        >
          {conflictPrompt ? "Overwrite Existing Entry?" : "Submit Work Log"}
        </h2>

        {conflictPrompt ? (
          <div className="mt-3 space-y-5">
            <p className="text-sm leading-relaxed text-neutral-300">
              <span className="font-semibold tabular-nums text-white">
                {conflictPrompt.date}
              </span>{" "}
              already has{" "}
              <span className="font-semibold tabular-nums text-[#00E676]">
                {formatHours(conflictPrompt.existingMinutes)}
              </span>{" "}
              logged. Overwrite with{" "}
              <span className="font-semibold tabular-nums text-[#00E676]">
                {formatHours(pendingMinutes)}
              </span>
              ?
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConflictPrompt(null)}
                disabled={isSubmitting}
                className="rounded-xl bg-[#2A2A2A] px-4 py-2 text-sm font-medium text-neutral-300 transition hover:bg-[#333333] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleOverwrite}
                disabled={isSubmitting}
                className="rounded-xl bg-[#00E676] px-4 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-[#19EE88] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Overwriting..." : "Overwrite"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-neutral-400">
              Logging{" "}
              <span className="font-semibold tabular-nums text-[#00E676]">
                {formatHours(pendingMinutes)}
              </span>{" "}
              to date:
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="work-date-input"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-400"
                >
                  Date (DD-MM-YYYY)
                </label>
                <input
                  id="work-date-input"
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={dateInput}
                  onChange={(e) => {
                    setDateInput(e.target.value);
                    if (error) setError("");
                  }}
                  disabled={isSubmitting}
                  placeholder="DD-MM-YYYY"
                  className="w-full rounded-xl border border-white/10 bg-[#141414] px-3.5 py-2.5 text-sm tabular-nums text-white placeholder-neutral-600 transition focus:border-[#00E676]/60 focus:outline-none disabled:opacity-60"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300"
                >
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="rounded-xl bg-[#2A2A2A] px-4 py-2 text-sm font-medium text-neutral-300 transition hover:bg-[#333333] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-[#00E676] px-4 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-[#19EE88] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Saving..." : "Confirm & Save"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
