import { Plus } from "lucide-react";
import type { StudioTab } from "../types";

interface HeaderProps {
  activeTab: StudioTab;
  takesCount: number;
  onSelectTab: (tab: StudioTab) => void;
  onNewScript: () => void;
}

export function Header({
  activeTab,
  takesCount,
  onSelectTab,
  onNewScript,
}: HeaderProps) {
  const navItems: Array<{ id: StudioTab; label: string; shortLabel: string }> = [
    { id: "studio", label: "Studio", shortLabel: "Studio" },
    { id: "voices", label: "Voice Library", shortLabel: "Voices" },
    {
      id: "takes",
      label: takesCount > 0 ? `Saved Takes (${takesCount})` : "Saved Takes",
      shortLabel: takesCount > 0 ? `Takes (${takesCount})` : "Takes",
    },
  ];

  return (
    <header className="sticky top-0 z-30 px-2.5 pt-2.5 sm:px-6 sm:pt-4">
      <div className="liquid-glass-elevated mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 rounded-full px-3 sm:h-16 sm:gap-8 sm:px-5">
        {/* Zone 1: Brand logo mark & single-line wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab("studio")}
          className="font-display inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[16px] font-bold tracking-tight text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D93829] sm:gap-2.5 sm:pl-1 sm:text-xl"
        >
          <img
            src="/app-mark.png"
            alt="Cadence logo"
            className="h-7 w-7 shrink-0 rounded-[9px] object-cover shadow-[0_4px_10px_-3px_rgba(15,23,42,0.35)] ring-1 ring-white/60 sm:h-8 sm:w-8 sm:rounded-[10px]"
          />
          <span className="hidden min-[380px]:inline">Cadence</span>
        </button>

        {/* Zone 2: Clean floating glass navigation tabs */}
        <nav
          aria-label="Primary navigation"
          className="flex min-w-0 items-center gap-0.5 sm:gap-2"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12.5px] font-medium transition-all duration-200 ease-out active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D93829] sm:px-4 sm:py-2 sm:text-sm ${
                  isActive
                    ? "liquid-thumb font-semibold text-[#0F172A]"
                    : "text-[#475569] hover:bg-white/40 hover:text-[#0F172A]"
                }`}
              >
                <span className="sm:hidden">{item.shortLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={onNewScript}
          aria-label="New Script"
          className="liquid-dark-btn inline-flex h-9 w-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D93829] sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">New Script</span>
        </button>
      </div>
    </header>
  );
}
