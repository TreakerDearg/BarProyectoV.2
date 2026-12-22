import { CheckCircle2, ClipboardList, Compass } from "lucide-react";
import type { Table, TableLocation } from "../../types/table";
import { getZoneLabel } from "../../utils/tableFormatters";

interface TableOverviewSummaryProps {
  stats: {
    byZone: Array<{
      zone: TableLocation;
      total: number;
      occupied: number;
      available: number;
      reserved: number;
    }>;
    readyToClose: Table[];
    waitingFirstOrder: Table[];
  };
  onSelectTable: (table: Table) => void;
}

export default function TableOverviewSummary({
  stats,
  onSelectTable,
}: TableOverviewSummaryProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2.5 border-b border-[var(--dash-border)] pb-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
          <Compass className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-[var(--dash-text)]">
            Panorama del salón
          </h2>
          <p className="mt-0.5 text-xs text-[var(--dash-text-muted)] leading-relaxed">
            Elige cualquier mesa para ver su consumo, código de acceso, reserva o realizar cobros.
          </p>
        </div>
      </div>

      {/* Ocupación por zona */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-[var(--dash-text-secondary)]">
          Estado por zona
        </h3>

        <div className="space-y-2">
          {stats.byZone.map((z) => {
            const pct = z.total > 0 ? Math.round((z.occupied / z.total) * 100) : 0;
            return (
              <div
                key={z.zone}
                className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--dash-text)]">
                    {getZoneLabel(z.zone, true)}
                  </span>
                  <span className="text-[var(--dash-text-muted)] dash-tabular">
                    {z.occupied}/{z.total} ocupadas · {z.available} libres
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--dash-surface)]">
                  <div
                    className="h-full rounded-full bg-[var(--dash-gold)] transition-[width] duration-200"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Listas para liberar */}
      {stats.readyToClose.length > 0 && (
        <div className="space-y-2">
          <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-success-text)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Cuentas pagadas para liberar</span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {stats.readyToClose.map((t) => (
              <button
                key={t._id}
                type="button"
                onClick={() => onSelectTable(t)}
                className="rounded-lg border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] px-2.5 py-1.5 text-xs font-semibold text-[var(--dash-success-text)] hover:brightness-110 dash-tabular"
              >
                Mesa #{t.number}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Abiertas esperando primer pedido */}
      {stats.waitingFirstOrder.length > 0 && (
        <div className="space-y-2">
          <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-gold-text)]">
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Abiertas esperando primer pedido</span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {stats.waitingFirstOrder.map((t) => (
              <button
                key={t._id}
                type="button"
                onClick={() => onSelectTable(t)}
                className="rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] px-2.5 py-1.5 text-xs font-semibold text-[var(--dash-gold-text)] hover:brightness-110 dash-tabular"
              >
                Mesa #{t.number}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
