export const MAX_DAILY_MINUTES = 1440;
export const MIN_STEP_MINUTES = 30;
export const MAX_STEP_MINUTES = 1380; // 23h

export function formatHours(minutes) {
  const safeMinutes = Math.max(0, Number(minutes) || 0);
  const hours = safeMinutes / 60;
  const formatted = Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace(/\.0$/, "");
  return `${formatted}h`;
}

export function formatStepLabel(minutes) {
  if (minutes === 30) {
    return "30 mins";
  }
  return formatHours(minutes);
}

export const STEP_OPTIONS = Array.from(
  { length: MAX_STEP_MINUTES / 30 },
  (_, index) => {
    const minutes = (index + 1) * 30;
    return {
      value: minutes,
      label: formatStepLabel(minutes),
    };
  },
);

export const EDIT_DURATION_OPTIONS = Array.from(
  { length: MAX_DAILY_MINUTES / 30 },
  (_, index) => {
    const minutes = (index + 1) * 30;
    return {
      value: minutes,
      label: formatHours(minutes),
    };
  },
);

export function clampPendingMinutes(minutes) {
  const num = Number(minutes);
  if (!Number.isFinite(num)) return 0;
  const rounded = Math.round(num / 30) * 30;
  return Math.max(0, Math.min(MAX_DAILY_MINUTES, rounded));
}

export function clampStepMinutes(minutes) {
  const num = Number(minutes);
  if (!Number.isFinite(num) || num < MIN_STEP_MINUTES) return MIN_STEP_MINUTES;
  const rounded = Math.round(num / 30) * 30;
  return Math.max(MIN_STEP_MINUTES, Math.min(MAX_STEP_MINUTES, rounded));
}

export function getTodayDDMMYYYY(now = new Date()) {
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = String(now.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
}

export function validateDDMMYYYY(value, now = new Date()) {
  const trimmed = (value || "").trim();
  if (!/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) {
    return { valid: false, error: "Enter a date in DD-MM-YYYY format." };
  }

  const [ddStr, mmStr, yyyyStr] = trimmed.split("-");
  const day = Number(ddStr);
  const month = Number(mmStr);
  const year = Number(yyyyStr);

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return { valid: false, error: "Please enter a valid calendar date." };
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (parsed.getTime() > today.getTime()) {
    return { valid: false, error: "Future dates are not allowed." };
  }

  return { valid: true };
}

function getStorageKey(base, username) {
  return username ? `wdt_${base}_${username}` : `wdt_${base}`;
}

export function loadPendingMinutes(username) {
  try {
    const raw = localStorage.getItem(getStorageKey("pending_minutes", username));
    if (raw === null) return 0;
    return clampPendingMinutes(Number(raw));
  } catch {
    return 0;
  }
}

export function savePendingMinutes(username, minutes) {
  try {
    localStorage.setItem(getStorageKey("pending_minutes", username), String(clampPendingMinutes(minutes)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStepMinutes(username) {
  try {
    const raw = localStorage.getItem(getStorageKey("step_minutes", username));
    if (raw === null) return MIN_STEP_MINUTES;
    return clampStepMinutes(Number(raw));
  } catch {
    return MIN_STEP_MINUTES;
  }
}

export function saveStepMinutes(username, minutes) {
  try {
    localStorage.setItem(getStorageKey("step_minutes", username), String(clampStepMinutes(minutes)));
  } catch {
    // Ignore storage quota errors
  }
}
