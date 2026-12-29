import { ChevronLeft, ChevronRight } from "lucide-react";

interface InventoryPaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

export default function InventoryPagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  itemLabel = "insumos",
}: InventoryPaginationProps) {
  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  const pageNumbers: number[] = [];
  const windowSize = 5;
  let from = Math.max(1, safePage - Math.floor(windowSize / 2));
  const to = Math.min(totalPages, from + windowSize - 1);
  if (to - from + 1 < windowSize) {
    from = Math.max(1, to - windowSize + 1);
  }
  for (let p = from; p <= to; p += 1) pageNumbers.push(p);

  return (
    <div className="dash-panel px-4 py-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs">
      <p className="text-[var(--dash-text-muted)] dash-tabular">
        Mostrando{" "}
        <span className="font-semibold text-[var(--dash-text)]">
          {start}-{end}
        </span>{" "}
        de{" "}
        <span className="font-semibold text-[var(--dash-text)]">
          {totalItems}
        </span>{" "}
        {itemLabel}
      </p>

      {totalPages > 1 && (
        <nav
          aria-label="Paginación"
          className="flex items-center gap-1 self-start sm:self-auto"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Página anterior"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-40"
          >
            <ChevronLeft size={14} />
          </button>

          {pageNumbers.map((num) => {
            const active = num === safePage;
            return (
              <button
                key={num}
                type="button"
                onClick={() => onPageChange(num)}
                aria-current={active ? "page" : undefined}
                className={`h-8 min-w-8 px-2 rounded-lg text-xs font-medium border dash-tabular transition-colors ${
                  active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                }`}
              >
                {num}
              </button>
            );
          })}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Página siguiente"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-40"
          >
            <ChevronRight size={14} />
          </button>
        </nav>
      )}
    </div>
  );
}
