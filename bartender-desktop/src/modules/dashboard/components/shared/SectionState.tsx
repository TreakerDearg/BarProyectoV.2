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
      <div className={`w-full ${skeletonHeight} rounded-lg bg-[#221F1C] animate-pulse`} aria-busy="true" aria-label={title} />
    );
  }

  const isError = status === "error";

  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-8 px-4 rounded-lg border ${
        isError
          ? "border-[#D9534F]/35 bg-[#D9534F]/8"
          : "border-[#2E2A26] bg-[#151311]"
      }`}
    >
      {icon && (
        <div className={`mb-2.5 ${isError ? "text-[#EA7A77]" : "text-[#91887E]"}`} aria-hidden="true">
          {icon}
        </div>
      )}
      <p className={`text-sm font-semibold ${isError ? "text-[#EA7A77]" : "text-[#F4EFEA]"}`}>
        {title}
      </p>
      <p className="text-xs text-[#91887E] mt-1 max-w-sm leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-[#3F3A34] bg-[#221F1C] text-xs font-semibold text-[#F4EFEA] hover:border-[#D98A2B] transition-colors"
        >
          {isError && <RefreshCcw size={13} aria-hidden="true" />}
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
