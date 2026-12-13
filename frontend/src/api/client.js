import { getTodayDDMMYYYY } from "../utils/time";

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim();
const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

const COLD_START_DELAY_MS = 2000;

let activeSlowRequests = 0;
const slowListeners = new Set();

function notifySlowListeners() {
  const isWaking = activeSlowRequests > 0;
  slowListeners.forEach((listener) => listener(isWaking));
}

export function subscribeColdStart(listener) {
  slowListeners.add(listener);
  listener(activeSlowRequests > 0);
  return () => {
    slowListeners.delete(listener);
  };
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function extractErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const first = data.detail[0];
    if (typeof first?.msg === "string") {
      return first.msg.replace(/^Value error,\s*/i, "");
    }
  }
  return fallback;
}

async function request(path, options = {}) {
  let becameSlow = false;
  const timerId = window.setTimeout(() => {
    becameSlow = true;
    activeSlowRequests += 1;
    notifySlowListeners();
  }, COLD_START_DELAY_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Local-Date": getTodayDDMMYYYY(),
        ...(options.headers || {}),
      },
      ...options,
    });

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      const message = extractErrorMessage(data, `Request failed (${response.status})`);
      throw new ApiError(message, response.status, data);
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError("Unable to reach the server. Please try again.", 0);
  } finally {
    window.clearTimeout(timerId);
    if (becameSlow) {
      activeSlowRequests = Math.max(0, activeSlowRequests - 1);
      notifySlowListeners();
    }
  }
}

export const api = {
  getMe: () => request("/api/auth/me", { method: "GET" }),
  login: (username, password) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  submitWorkLog: (date, minutes, overwrite = false) =>
    request("/api/logs", {
      method: "POST",
      body: JSON.stringify({ date, minutes, overwrite }),
    }),
  getHistory: () => request("/api/logs/history", { method: "GET" }),
  updateWorkLog: (logId, minutes) =>
    request(`/api/logs/${logId}`, {
      method: "PUT",
      body: JSON.stringify({ minutes }),
    }),
  deleteWorkLog: (logId) =>
    request(`/api/logs/${logId}`, {
      method: "DELETE",
    }),
};
