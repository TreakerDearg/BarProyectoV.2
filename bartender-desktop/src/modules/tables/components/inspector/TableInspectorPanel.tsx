import { useState } from "react";
import { Check, Copy, Maximize2, MessageSquare, Users, X } from "lucide-react";
import type { Table, TableLocation, TableTag } from "../../types/table";
import {
  formatOpenDuration,
  getZoneLabel,
  resolveTableVisualState,
} from "../../utils/tableFormatters";
import TableOverviewSummary from "./TableOverviewSummary";
import TableReservationCard from "./TableReservationCard";
import TableTagsManager from "./TableTagsManager";
import TableAccountSummary from "./TableAccountSummary";
import TableInspectorActions from "./TableInspectorActions";

interface TableInspectorPanelProps {
  table: Table | null;
  view: "grid" | "spatial";
  busyAction: string | null;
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
  onSelectTable: (table: Table | null) => void;
  onOpen: (id: string) => void;
  onCloseTable: (id: string) => void;
  onReleaseMaintenance: (id: string) => void;
  onEdit: (table: Table) => void;
  onResize: (table: Table) => void;
  onDelete: (id: string) => void;
  onOrder: () => void;
  onCheckout: () => void;
  onSeatReservation: () => void;
  onViewReservation: () => void;
  onViewPaymentHistory: () => void;
  onViewAnalytics: () => void;
  onAddTag: (tableId: string, tag: TableTag) => void;
  onRemoveTag: (tableId: string, label: string) => void;
}

function PinCodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] px-3.5 py-2.5">
      <div>
        <p className="text-[11px] font-medium text-[var(--dash-gold-text)]">
          Código de acceso cliente
        </p>
        <p className="text-2xl font-bold tracking-[0.2em] text-[var(--dash-text)] dash-tabular leading-tight">
          {code}
        </p>
      </div>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--dash-gold-text)] hover:brightness-110"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? "Copiado" : "Copiar"}</span>
      </button>
    </div>
  );
}

function InspectorContent(props: TableInspectorPanelProps) {
  const { table, view, busyAction, stats, onSelectTable } = props;

  if (!table) {
    return (
      <TableOverviewSummary
        stats={stats}
        onSelectTable={(t) => onSelectTable(t)}
      />
    );
  }

  const visual = resolveTableVisualState(table);
  const openDuration =
    table.status === "occupied" ? formatOpenDuration(table.openedAt) : "";

  return (
    <div className="flex flex-col gap-4">
      {/* Cabecera */}
      <div className="flex items-start justify-between gap-2 border-b border-[var(--dash-border)] pb-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-[var(--dash-text)] dash-tabular leading-none">
              Mesa #{String(table.number).padStart(2, "0")}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${visual.badgeClass}`}
            >
              {visual.shortLabel}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--dash-text-muted)] dash-tabular">
            <span>{getZoneLabel(table.location, true)}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {table.capacity} personas
            </span>
            {openDuration && (
              <>
                <span>·</span>
                <span>Abierta hace {openDuration}</span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectTable(null)}
          aria-label="Cerrar detalle de mesa"
          title="Volver al panorama del salón"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* PIN de cliente */}
      {table.status === "occupied" && table.tableCode && (
        <PinCodeBlock code={table.tableCode} />
      )}

      {/* Notas de servicio solo si existen */}
      {table.notes && (
        <div className="flex items-start gap-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2 text-xs text-[var(--dash-text-secondary)]">
          <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--dash-gold)]" />
          <span className="leading-relaxed">{table.notes}</span>
        </div>
      )}

      {/* Reserva vinculada */}
      {table.status === "reserved" && (
        <TableReservationCard
          table={table}
          onViewReservation={props.onViewReservation}
        />
      )}

      {/* Etiquetas de servicio */}
      <TableTagsManager
        table={table}
        isBusy={busyAction === `tag:${table._id}`}
        onAddTag={props.onAddTag}
        onRemoveTag={props.onRemoveTag}
      />

      {/* Consumo y cuenta */}
      <TableAccountSummary
        table={table}
        onViewPaymentHistory={props.onViewPaymentHistory}
        onViewAnalytics={props.onViewAnalytics}
      />

      {/* Dimensiones en el plano (solo en vista espacial) */}
      {view === "spatial" && (
        <div className="space-y-2 border-t border-[var(--dash-border)] pt-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text-secondary)]">
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Tamaño en plano</span>
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(["width", "height"] as const).map((dim) => (
              <div
                key={dim}
                className="flex items-center justify-between rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-2.5 py-1.5 text-xs"
              >
                <span className="text-[var(--dash-text-muted)] dash-tabular">
                  {dim === "width" ? "Ancho" : "Alto"}: {table[dim] ?? 120}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      props.onResize({
                        ...table,
                        [dim]: Math.max(70, (table[dim] ?? 120) - 10),
                      })
                    }
                    className="rounded border border-[var(--dash-border)] px-1.5 py-0.5 text-[11px] font-bold hover:border-[var(--dash-border-strong)]"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      props.onResize({
                        ...table,
                        [dim]: Math.min(240, (table[dim] ?? 120) + 10),
                      })
                    }
                    className="rounded border border-[var(--dash-border)] px-1.5 py-0.5 text-[11px] font-bold hover:border-[var(--dash-border-strong)]"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Acciones */}
      <TableInspectorActions
        table={table}
        busyAction={busyAction}
        onOpen={props.onOpen}
        onClose={props.onCloseTable}
        onReleaseMaintenance={props.onReleaseMaintenance}
        onEdit={props.onEdit}
        onDelete={props.onDelete}
        onOrder={props.onOrder}
        onCheckout={props.onCheckout}
        onSeatReservation={props.onSeatReservation}
      />
    </div>
  );
}

export default function TableInspectorPanel(props: TableInspectorPanelProps) {
  return (
    <>
      {/* Sidebar fijo en escritorio */}
      <aside
        aria-label="Detalle de mesa"
        className="hidden xl:flex xl:w-[356px] xl:shrink-0 xl:flex-col dash-panel p-4 max-h-[calc(100vh-11rem)] sticky top-4 overflow-y-auto dash-scrollbar"
      >
        <InspectorContent {...props} />
      </aside>

      {/* Drawer en pantallas menores a xl cuando hay mesa seleccionada */}
      {props.table && (
        <div
          className="fixed inset-0 z-50 flex justify-end xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalle de Mesa ${props.table.number}`}
        >
          <button
            type="button"
            aria-label="Cerrar panel de mesa"
            onClick={() => props.onSelectTable(null)}
            className="fixed inset-0 bg-black/65"
          />
          <div className="relative z-10 h-full w-full max-w-sm overflow-y-auto border-l border-[var(--dash-border)] bg-[var(--dash-surface)] p-4 dash-scrollbar">
            <InspectorContent {...props} />
          </div>
        </div>
      )}
    </>
  );
}
