import type { ReactNode } from "react";
import { RefreshCcw } from "lucide-react";

interface SectionStateProps {
  status: "loading" | "empty" | "error";
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  skeletonHeight?: string;
}

export default function SectionState({
  status,
  title,
  description,
  icon,
  actionLabel,
  onAction,
  skeletonHeight = "h-36",
}: SectionStateProps) {
  if (status === "loading") {
    return (
      <div
        className={`w-full ${skeletonHeight} rounded-lg bg-[var(--dash-surface-subtle)] animate-pulse`}
        aria-busy="true"
        aria-label={title}
      />
    );
  }

  const isError = status === "error";

  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-8 px-4 rounded-lg border ${
        isError
          ? "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)]"
          : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
      }`}
    >
      {icon && (
        <div
          className={`mb-2.5 ${
            isError ? "text-[var(--dash-danger-text)]" : "text-[var(--dash-text-muted)]"
          }`}
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <p
        className={`text-sm font-semibold ${
          isError ? "text-[var(--dash-danger-text)]" : "text-[var(--dash-text)]"
        }`}
      >
        {title}
      </p>
      <p className="text-xs text-[var(--dash-text-muted)] mt-1 max-w-sm leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-[var(--dash-border-strong)] bg-[var(--dash-surface)] text-xs font-semibold text-[var(--dash-text)] hover:border-[var(--dash-accent)] transition-colors"
        >
          {isError && <RefreshCcw size={13} aria-hidden="true" />}
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
