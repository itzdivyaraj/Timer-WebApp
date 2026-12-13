import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import { EDIT_DURATION_OPTIONS, formatHours } from "../utils/time";

export default function HistoryView({ onBackToTracker, onUnauthorized, onNotify }) {
  const [months, setMonths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedMonths, setExpandedMonths] = useState({});

  const [editingLogId, setEditingLogId] = useState(null);
  const [editMinutes, setEditMinutes] = useState(60);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyLogId, setBusyLogId] = useState(null);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getHistory();
      const loadedMonths = data.months || [];
      setMonths(loadedMonths);
      setExpandedMonths((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        if (loadedMonths.length > 0) {
          return { [loadedMonths[0].month_key]: true };
        }
        return {};
      });
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || "Failed to load history.");
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  function toggleMonth(monthKey) {
    setExpandedMonths((prev) => ({
      ...prev,
      [monthKey]: !prev[monthKey],
    }));
  }

  function startEdit(day) {
    setConfirmDeleteId(null);
    setEditingLogId(day.id);
    setEditMinutes(day.minutes);
  }

  function cancelEdit() {
    setEditingLogId(null);
  }

  async function saveEdit(day) {
    if (busyLogId !== null) return;
    setBusyLogId(day.id);
    setError("");
    try {
      await api.updateWorkLog(day.id, editMinutes);
      setEditingLogId(null);
      onNotify(`Updated ${day.date} to ${formatHours(editMinutes)}`);
      await fetchHistory();
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || "Failed to update entry.");
    } finally {
      setBusyLogId(null);
    }
  }

  async function confirmDelete(day) {
    if (busyLogId !== null) return;
    setBusyLogId(day.id);
    setError("");
    try {
      await api.deleteWorkLog(day.id);
      setConfirmDeleteId(null);
      onNotify(`Deleted entry for ${day.date}`);
      await fetchHistory();
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || "Failed to delete entry.");
    } finally {
      setBusyLogId(null);
    }
  }

  const topMonth =
    months.length > 0
      ? months.reduce(
          (best, month) => (month.total_minutes > best.total_minutes ? month : best),
          months[0],
        )
      : null;

  return (
    <div className="mx-auto min-h-screen max-w-xl px-4 pt-20 pb-12">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Work History
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Monthly and daily accumulated totals
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToTracker}
          className="rounded-lg bg-[#1E1E1E] px-3 py-1.5 text-xs font-medium text-neutral-300 ring-1 ring-white/10 transition hover:bg-[#2A2A2A] hover:text-white"
        >
          ← Back
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchHistory}
            className="ml-3 text-xs font-semibold underline hover:text-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((skeleton) => (
            <div
              key={skeleton}
              className="h-20 animate-pulse rounded-2xl border border-white/[0.06] bg-[#1E1E1E]"
            />
          ))}
        </div>
      ) : months.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#1E1E1E] p-8 text-center shadow-xl">
          <p className="text-sm text-neutral-400">
            No work logged yet. Head back to the tracker and submit your first session.
          </p>
          <button
            type="button"
            onClick={onBackToTracker}
            className="mt-4 rounded-xl bg-[#2A2A2A] px-4 py-2 text-sm font-medium text-white ring-1 ring-white/10 transition hover:bg-[#353535]"
          >
            Go to Tracker
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {topMonth && (
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-[#1E1E1E] px-5 py-4 shadow-xl shadow-black/40">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                  Top Month
                </p>
                <p className="mt-0.5 text-lg font-bold text-white">
                  {topMonth.label}
                </p>
              </div>
              <span className="text-xl font-bold tabular-nums text-[#00E676]">
                {formatHours(topMonth.total_minutes)}
              </span>
            </div>
          )}

          {months.map((month) => {
            const isExpanded = Boolean(expandedMonths[month.month_key]);
            const topMonth =
    months.length > 0
      ? months.reduce(
          (best, month) => (month.total_minutes > best.total_minutes ? month : best),
          months[0],
        )
      : null;

  return (
              <section
                key={month.month_key}
                className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#1E1E1E] shadow-xl shadow-black/40"
              >
                <button
                  type="button"
                  onClick={() => toggleMonth(month.month_key)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-white/[0.02]"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-base font-semibold text-white">
                      {month.label}
                    </span>
                    <span className="text-xs text-neutral-500">
                      ({month.days.length} {month.days.length === 1 ? "day" : "days"})
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold tabular-nums text-[#00E676]">
                      {formatHours(month.total_minutes)}
                    </span>
                    <span
                      className={`text-xs text-neutral-500 transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    >
                      ▾
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    {month.days.map((day) => {
                      const isEditing = editingLogId === day.id;
                      const isConfirmingDelete = confirmDeleteId === day.id;
                      const isBusy = busyLogId === day.id;

                      const topMonth =
    months.length > 0
      ? months.reduce(
          (best, month) => (month.total_minutes > best.total_minutes ? month : best),
          months[0],
        )
      : null;

  return (
                        <div
                          key={day.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-medium tabular-nums text-neutral-200">
                              {day.date}
                            </span>
                            {!isEditing && (
                              <span className="text-sm font-semibold tabular-nums text-[#00E676]">
                                {formatHours(day.minutes)}
                              </span>
                            )}
                          </div>

                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`Edit hours for ${day.date}`}
                                value={editMinutes}
                                onChange={(e) => setEditMinutes(Number(e.target.value))}
                                disabled={isBusy}
                                className="rounded-lg border border-white/10 bg-[#141414] px-2.5 py-1 text-xs font-medium tabular-nums text-white focus:border-[#00E676]/60 focus:outline-none"
                              >
                                {EDIT_DURATION_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => saveEdit(day)}
                                disabled={isBusy}
                                className="rounded-lg bg-[#00E676] px-2.5 py-1 text-xs font-semibold text-neutral-950 transition hover:bg-[#19EE88] disabled:opacity-50"
                              >
                                {isBusy ? "..." : "Save"}
                              </button>
                              <button
                                type="button"
                                onClick={cancelEdit}
                                disabled={isBusy}
                                className="rounded-lg bg-[#2A2A2A] px-2.5 py-1 text-xs font-medium text-neutral-300 transition hover:bg-[#353535] disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : isConfirmingDelete ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-neutral-400">Delete?</span>
                              <button
                                type="button"
                                onClick={() => confirmDelete(day)}
                                disabled={isBusy}
                                className="rounded-lg bg-red-500/20 px-2.5 py-1 text-xs font-semibold text-red-300 ring-1 ring-red-500/30 transition hover:bg-red-500/30 disabled:opacity-50"
                              >
                                {isBusy ? "..." : "Confirm"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                disabled={isBusy}
                                className="rounded-lg bg-[#2A2A2A] px-2.5 py-1 text-xs font-medium text-neutral-300 transition hover:bg-[#353535] disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEdit(day)}
                                disabled={busyLogId !== null}
                                className="rounded-lg bg-[#2A2A2A] px-2.5 py-1 text-xs font-medium text-neutral-300 transition hover:bg-[#353535] hover:text-white disabled:opacity-40"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingLogId(null);
                                  setConfirmDeleteId(day.id);
                                }}
                                disabled={busyLogId !== null}
                                className="rounded-lg bg-[#2A2A2A] px-2.5 py-1 text-xs font-medium text-neutral-400 transition hover:bg-red-500/15 hover:text-red-300 disabled:opacity-40"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
