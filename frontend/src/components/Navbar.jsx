export default function Navbar({ view, onToggleHistory, onLogout, isLoggingOut }) {
  const isHistory = view === "history";

  return (
    <header className="fixed top-0 right-0 left-0 z-30 flex items-center justify-end px-4 py-4 sm:px-6">
      <nav className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleHistory}
          aria-pressed={isHistory}
          className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
            isHistory
              ? "bg-[#2C2C2C] text-[#00E676] ring-1 ring-[#00E676]/40"
              : "bg-[#1E1E1E] text-neutral-200 ring-1 ring-white/10 hover:bg-[#282828] hover:text-white"
          }`}
        >
          {isHistory ? "Tracker" : "History"}
        </button>

        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-400 transition-colors hover:bg-[#1E1E1E] hover:text-neutral-200 disabled:opacity-50"
        >
          {isLoggingOut ? "Logging out..." : "Logout"}
        </button>
      </nav>
    </header>
  );
}
