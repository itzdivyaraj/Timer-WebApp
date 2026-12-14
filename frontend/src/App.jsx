import { useCallback, useEffect, useRef, useState } from "react";
import { api, subscribeColdStart } from "./api/client";
import HistoryView from "./components/HistoryView";
import LoginView from "./components/LoginView";
import Navbar from "./components/Navbar";
import SubmitModal from "./components/SubmitModal";
import Toast from "./components/Toast";
import TrackerView from "./components/TrackerView";
import {
  clampPendingMinutes,
  clampStepMinutes,
  loadPendingMinutes,
  loadStepMinutes,
  savePendingMinutes,
  saveStepMinutes,
} from "./utils/time";

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [view, setView] = useState("tracker"); // "tracker" | "history"

  const [pendingMinutes, setPendingMinutes] = useState(0);
  const [stepMinutes, setStepMinutes] = useState(30);

  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isWakingServer, setIsWakingServer] = useState(false);

  const [toastMessage, setToastMessage] = useState("");
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage("");
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return subscribeColdStart(setIsWakingServer);
  }, []);

  const hydrateUserSession = useCallback((authenticatedUser) => {
    setUser(authenticatedUser);
    setPendingMinutes(loadPendingMinutes(authenticatedUser.username));
    setStepMinutes(loadStepMinutes(authenticatedUser.username));
  }, []);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const me = await api.getMe();
        if (active) {
          hydrateUserSession(me);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setAuthChecking(false);
        }
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, [hydrateUserSession]);

  async function handleLogin(username, password) {
    const loggedInUser = await api.login(username, password);
    hydrateUserSession(loggedInUser);
    setView("tracker");
  }

  const handleUnauthorized = useCallback(() => {
    setUser(null);
    setIsSubmitModalOpen(false);
    setView("tracker");
  }, []);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await api.logout();
    } catch {
      // Clear local session state even if network fails
    } finally {
      setIsLoggingOut(false);
      handleUnauthorized();
    }
  }

  function handleIncrement() {
    if (!user) return;
    setPendingMinutes((prev) => {
      const next = clampPendingMinutes(prev + stepMinutes);
      savePendingMinutes(user.username, next);
      return next;
    });
  }

  function handleDecrement() {
    if (!user) return;
    setPendingMinutes((prev) => {
      const next = clampPendingMinutes(prev - stepMinutes);
      savePendingMinutes(user.username, next);
      return next;
    });
  }

  function handleStepChange(nextStep) {
    if (!user) return;
    const clamped = clampStepMinutes(nextStep);
    setStepMinutes(clamped);
    saveStepMinutes(user.username, clamped);
  }

  async function handleConfirmSubmit(dateStr, overwrite = false) {
    if (!user || isSubmitting || pendingMinutes <= 0) return;
    setIsSubmitting(true);
    try {
      const saved = await api.submitWorkLog(dateStr, pendingMinutes, overwrite);
      setPendingMinutes(0);
      savePendingMinutes(user.username, 0);
      setIsSubmitModalOpen(false);
      showToast(
        overwrite
          ? `Overwrote ${saved.date} (${saved.month_label})`
          : `Saved to ${saved.date} (added to ${saved.month_label})`,
      );
    } catch (err) {
      if (err.status === 401) {
        handleUnauthorized();
        return;
      }
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#111111] text-neutral-100">
      {isWakingServer && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#1E1E1E] px-3.5 py-1.5 text-xs font-medium text-neutral-300 shadow-lg"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#00E676]" />
          Waking up server...
        </div>
      )}

      {authChecking ? (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-700 border-t-[#00E676]" />
        </div>
      ) : !user ? (
        <LoginView onLogin={handleLogin} />
      ) : (
        <>
          <Navbar
            view={view}
            onToggleHistory={() =>
              setView((prev) => (prev === "tracker" ? "history" : "tracker"))
            }
            onLogout={handleLogout}
            isLoggingOut={isLoggingOut}
          />

          {view === "tracker" ? (
            <TrackerView
              pendingMinutes={pendingMinutes}
              stepMinutes={stepMinutes}
              onIncrement={handleIncrement}
              onDecrement={handleDecrement}
              onStepChange={handleStepChange}
              onOpenSubmit={() => setIsSubmitModalOpen(true)}
              isSubmitting={isSubmitting}
            />
          ) : (
            <HistoryView
              onBackToTracker={() => setView("tracker")}
              onUnauthorized={handleUnauthorized}
              onNotify={showToast}
            />
          )}

          <SubmitModal
            isOpen={isSubmitModalOpen}
            pendingMinutes={pendingMinutes}
            isSubmitting={isSubmitting}
            onClose={() => setIsSubmitModalOpen(false)}
            onConfirm={handleConfirmSubmit}
          />
        </>
      )}

      <Toast message={toastMessage} />
    </main>
  );
}
