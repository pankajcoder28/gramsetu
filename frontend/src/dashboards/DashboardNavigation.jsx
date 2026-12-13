import { useEffect } from "react";
import { Menu, X } from "lucide-react";

export function DashboardMenuButton({ controls, expanded, onClick }) {
  return (
    <button
      type="button"
      aria-label="Open dashboard menu"
      aria-controls={controls}
      aria-expanded={expanded}
      onClick={onClick}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dfe5dc] bg-white text-[#1d563b] shadow-sm transition hover:bg-[#f4f6f1] lg:hidden"
    >
      <Menu size={21} />
    </button>
  );
}

export function DashboardSidebar({ id, isOpen, onClose, children }) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close dashboard menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        id={id}
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(18rem,85vw)] flex-col overflow-y-auto bg-[#1d563b] px-5 py-5 text-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:translate-x-0 lg:px-6 lg:py-8 lg:shadow-none ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button
          type="button"
          aria-label="Close dashboard menu"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={20} />
        </button>
        {children}
      </aside>
    </>
  );
}