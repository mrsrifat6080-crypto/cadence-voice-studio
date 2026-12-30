import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";

export interface GlassSelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
}

interface GlassSelectProps<T extends string = string> {
  id?: string;
  value: T;
  options: readonly GlassSelectOption<T>[];
  onChange: (value: T) => void;
  sheetTitle: string;
  ariaLabel?: string;
  placeholder?: string;
  triggerClassName?: string;
  compact?: boolean;
}

const CLOSE_MS = 180;
const MOBILE_BREAKPOINT = 640;

export function GlassSelect<T extends string = string>({
  id,
  value,
  options,
  onChange,
  sheetTitle,
  ariaLabel,
  placeholder = "Select an option",
  triggerClassName = "",
  compact = false,
}: GlassSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < MOBILE_BREAKPOINT : false
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [popoverStyle, setPopoverStyle] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    openUpward: boolean;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const closeTimerRef = useRef<number | null>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const closeMenu = useCallback((returnFocus = false) => {
    clearCloseTimer();
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      closeTimerRef.current = null;
      if (returnFocus) {
        triggerRef.current?.focus();
      }
    }, CLOSE_MS);
  }, []);

  const openMenu = useCallback(() => {
    clearCloseTimer();
    setIsClosing(false);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    const currentIdx = Math.max(
      0,
      options.findIndex((o) => o.value === value)
    );
    setActiveIndex(currentIdx);
    setIsOpen(true);
  }, [options, value]);

  const computePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 8;
    const padding = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const minMenuWidth = compact ? 176 : 240;
    const width = Math.min(Math.max(rect.width, minMenuWidth), vw - padding * 2);
    let left = rect.left;
    if (left + width > vw - padding) {
      left = Math.max(padding, vw - width - padding);
    }

    const spaceBelow = vh - rect.bottom - gap - padding;
    const spaceAbove = rect.top - gap - padding;
    const desiredHeight = Math.min(options.length * 56 + 20, 340);

    const openUpward = spaceBelow < Math.min(desiredHeight, 240) && spaceAbove > spaceBelow;
    const available = Math.max(160, openUpward ? spaceAbove : spaceBelow);
    const maxHeight = Math.min(340, available);
    const renderedMenuHeight = menuRef.current
      ? Math.min(menuRef.current.scrollHeight, maxHeight)
      : Math.min(desiredHeight, maxHeight);
    const top = openUpward
      ? Math.max(padding, rect.top - gap - renderedMenuHeight)
      : rect.bottom + gap;

    setPopoverStyle({ top, left, width, maxHeight, openUpward });
  }, [compact, options.length]);

  useLayoutEffect(() => {
    if (!isOpen || isMobile) return;
    computePopoverPosition();
  }, [isOpen, isMobile, computePopoverPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleResize = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      if (!mobile) {
        computePopoverPosition();
      }
    };

    const handleScroll = (e: Event) => {
      if (isMobile) return;
      if (menuRef.current && menuRef.current.contains(e.target as Node)) {
        return;
      }
      computePopoverPosition();
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % options.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      } else if (e.key === "Home") {
        e.preventDefault();
        setActiveIndex(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setActiveIndex(options.length - 1);
      } else if (e.key === "Enter" || e.key === " ") {
        const chosen = options[activeIndex];
        if (chosen) {
          e.preventDefault();
          onChange(chosen.value);
          closeMenu(true);
        }
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isMobile, activeIndex, options, onChange, closeMenu, computePopoverPosition]);

  useEffect(() => {
    if (!isOpen || !isMobile) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isMobile]);

  useEffect(() => {
    if (!isOpen || isClosing) return;
    const el = optionRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex, isOpen, isClosing]);

  useEffect(() => () => clearCloseTimer(), []);

  const handleSelect = (optValue: T) => {
    onChange(optValue);
    closeMenu(true);
  };

  const renderOptions = () => (
    <div
      role="listbox"
      aria-label={sheetTitle}
      className="space-y-1 overflow-y-auto overscroll-contain scroll-p-2 p-2"
      style={
        isMobile
          ? { maxHeight: "min(62dvh, 420px)" }
          : { maxHeight: popoverStyle ? popoverStyle.maxHeight : 300 }
      }
    >
      {options.map((opt, idx) => {
        const isSelected = opt.value === value;
        const isHighlighted = idx === activeIndex;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              optionRefs.current[idx] = el;
            }}
            type="button"
            role="option"
            aria-selected={isSelected}
            onMouseEnter={() => setActiveIndex(idx)}
            onClick={() => handleSelect(opt.value)}
            className={`group flex w-full items-center justify-between gap-3 rounded-[14px] text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#D93829] ${
              isMobile ? "min-h-[50px] px-4 py-2.5" : "min-h-[38px] px-3 py-2"
            } ${
              isSelected
                ? "bg-white/85 text-[#0F172A] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.98)]"
                : isHighlighted
                ? "bg-white/55 text-[#0F172A]"
                : "text-[#334155] hover:bg-white/50 hover:text-[#0F172A]"
            }`}
          >
            <div className="min-w-0 flex-1">
              <div
                className={`truncate font-medium ${
                  isMobile ? "text-[15px]" : "text-[13px]"
                } ${isSelected ? "font-semibold text-[#0F172A]" : ""}`}
              >
                {opt.label}
              </div>
              {opt.description && (
              <div
                className={`mt-0.5 line-clamp-2 leading-snug text-[#475569] ${
                  isMobile ? "text-xs" : "text-[11px]"
                }`}
              >
                {opt.description}
              </div>
              )}
            </div>

            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-150 ${
                isSelected
                  ? "scale-100 bg-[#D93829] text-white shadow-[0_3px_8px_-2px_rgba(217,56,41,0.5)]"
                  : "scale-75 bg-transparent text-transparent"
              }`}
              aria-hidden="true"
            >
              <Check className="h-3 w-3 stroke-[2.8]" />
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen && !isClosing}
        aria-label={ariaLabel}
        onClick={() => (isOpen ? closeMenu(false) : openMenu())}
        className={`liquid-control flex items-center justify-between gap-2 text-left text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#D93829] ${
          compact
            ? "rounded-full px-3 py-1.5 text-xs font-semibold"
            : "w-full rounded-[14px] px-3 py-2 text-sm font-medium"
        } ${triggerClassName}`}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#475569] transition-transform duration-200 ease-out ${
            isOpen && !isClosing ? "rotate-180 text-[#0F172A]" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          isMobile ? (
            <div className="fixed inset-0 z-50 flex items-end justify-center">
              <div
                onClick={() => closeMenu(true)}
                aria-hidden="true"
                className={`absolute inset-0 bg-[#0F172A]/24 backdrop-blur-[6px] ${
                  isClosing ? "liquid-backdrop-exit" : "liquid-backdrop-enter"
                }`}
              />
              <div
                ref={menuRef}
                role="dialog"
                aria-modal="true"
                aria-label={sheetTitle}
                className={`liquid-sheet-glass relative z-10 w-full max-w-lg overflow-hidden rounded-t-[30px] pb-[max(env(safe-area-inset-bottom),12px)] ${
                  isClosing ? "liquid-sheet-exit" : "liquid-sheet-enter"
                }`}
              >
                <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
                  <span className="h-1.5 w-10 rounded-full bg-[#0F172A]/16" />
                </div>
                <div className="flex items-center justify-between border-b border-white/60 px-5 pb-3 pt-1">
                  <h2 className="font-display text-base font-semibold text-[#0F172A]">
                    {sheetTitle}
                  </h2>
                  <button
                    type="button"
                    onClick={() => closeMenu(true)}
                    aria-label="Close picker"
                    className="liquid-control inline-flex h-9 w-9 items-center justify-center rounded-full text-[#475569] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#D93829]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {renderOptions()}
              </div>
            </div>
          ) : (
            popoverStyle && (
              <div
                ref={menuRef}
                style={{
                  position: "fixed",
                  top: `${popoverStyle.top}px`,
                  left: `${popoverStyle.left}px`,
                  width: `${popoverStyle.width}px`,
                  transformOrigin: popoverStyle.openUpward
                    ? "bottom center"
                    : "top center",
                }}
                className={`liquid-sheet-glass z-50 overflow-hidden rounded-[20px] ${
                  isClosing ? "liquid-popover-exit" : "liquid-popover-enter"
                }`}
              >
                {renderOptions()}
              </div>
            )
          ),
          document.body
        )}
    </>
  );
}
