import { AlertCircle, X } from "lucide-react";

interface ErrorBannerProps {
  message: string;
  onDismiss: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-[20px] border border-red-200/80 bg-red-50/75 px-4 py-3 text-sm text-[#9B2219] shadow-[0_10px_24px_-12px_rgba(217,56,41,0.22),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-xl"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-[#D93829]"
          aria-hidden="true"
        />
        <p className="leading-relaxed">{message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error message"
        className="shrink-0 rounded-full p-1 text-[#9B2219] transition-colors hover:bg-red-100/80 focus-visible:outline-2 focus-visible:outline-[#D93829]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
