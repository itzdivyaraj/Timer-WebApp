export default function Toast({ message }) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[#00E676]/30 bg-[#1E1E1E] px-4 py-2.5 text-sm font-medium text-neutral-100 shadow-2xl shadow-black/70"
    >
      <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#00E676]" />
      {message}
    </div>
  );
}
