import {
  MAX_DAILY_MINUTES,
  STEP_OPTIONS,
  formatHours,
  formatStepLabel,
} from "../utils/time";

export default function TrackerView({
  pendingMinutes,
  stepMinutes,
  onIncrement,
  onDecrement,
  onStepChange,
  onOpenSubmit,
  isSubmitting,
}) {
  const stepLabel = formatStepLabel(stepMinutes);
  const canIncrement = pendingMinutes < MAX_DAILY_MINUTES;
  const canDecrement = pendingMinutes > 0;
  const canSubmit = pendingMinutes > 0 && !isSubmitting;

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-20">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.07] bg-[#1E1E1E] px-6 py-8 shadow-2xl shadow-black/60 sm:px-8 sm:py-10">
        <h1 className="text-center text-2xl font-bold tracking-tight text-white sm:text-[26px]">
          Work Done Tracker
        </h1>

        <p className="mt-6 text-center text-[22px] font-medium text-neutral-200 sm:text-2xl">
          Work done today:{" "}
          <span className="text-2xl font-bold tabular-nums text-[#00E676] sm:text-[26px]">
            {formatHours(pendingMinutes)}
          </span>
        </p>

        <div className="mt-8 grid grid-cols-3 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onIncrement}
            disabled={!canIncrement}
            className="rounded-xl bg-[#2A2A2A] px-3 py-3 text-sm font-semibold tabular-nums text-neutral-100 ring-1 ring-white/[0.07] transition hover:bg-[#343434] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
          >
            +{stepLabel}
          </button>

          <button
            type="button"
            onClick={onDecrement}
            disabled={!canDecrement}
            className="rounded-xl bg-[#2A2A2A] px-3 py-3 text-sm font-semibold tabular-nums text-neutral-100 ring-1 ring-white/[0.07] transition hover:bg-[#343434] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
          >
            -{stepLabel}
          </button>

          <button
            type="button"
            onClick={onOpenSubmit}
            disabled={!canSubmit}
            className="rounded-xl bg-[#2A2A2A] px-3 py-3 text-sm font-semibold text-white ring-1 ring-white/[0.1] transition hover:bg-[#363636] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
          >
            Submit
          </button>
        </div>

        <div className="mt-7 flex items-center justify-center">
          <label
            htmlFor="step-selector"
            className="flex items-center gap-2 text-xs font-medium text-neutral-400"
          >
            <span>Step:</span>
            <select
              id="step-selector"
              value={stepMinutes}
              onChange={(e) => onStepChange(Number(e.target.value))}
              className="rounded-lg border border-white/10 bg-[#151515] px-2.5 py-1.5 text-xs font-medium tabular-nums text-neutral-200 transition hover:border-white/20 focus:border-[#00E676]/60 focus:outline-none"
            >
              {STEP_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
