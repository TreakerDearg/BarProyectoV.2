import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Armchair, ArrowLeft, ArrowRight, Loader2, Users, Wine, X } from "lucide-react";
import { getTables, openTable } from "../../../tables/services/tableService";
import type { Table } from "../../../tables/types/table";
import OrderForm from "./OrderForm";

interface NewOrderTablePickerProps {
  onClose: () => void;
  onSuccess: () => void;
}

const ZONE_LABELS: Record<string, string> = {
  indoor: "Salón",
  outdoor: "Terraza",
  bar: "Barra",
};

export default function NewOrderTablePicker({ onClose, onSuccess }: NewOrderTablePickerProps) {
  const navigate = useNavigate();
  const [occupiedTables, setOccupiedTables] = useState<Table[]>([]);
  const [barTable, setBarTable] = useState<Table | null>(null);
  const [selected, setSelected] = useState<Table | null>(null);
  const [loading, setLoading] = useState(true);
  const [openingBar, setOpeningBar] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getTables()
      .then((data) => {
        const all = Array.isArray(data) ? data : [];
        const occupied = all.filter((t) => t.status === "occupied" && t.currentSessionId);
        const firstBar = all.find((t) => t.location === "bar") || null;
        setOccupiedTables(occupied);
        setBarTable(firstBar);
      })
      .catch(() => setError("No se pudieron cargar las mesas disponibles"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleOpenBarQuick = async () => {
    if (!barTable?._id) return;
    if (barTable.status === "occupied" && barTable.currentSessionId) {
      setSelected(barTable);
      return;
    }

    setOpeningBar(true);
    setError(null);
    try {
      const opened = await openTable(barTable._id);
      setSelected(opened);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "No se pudo abrir la sesión de Barra");
    } finally {
      setOpeningBar(false);
    }
  };

  if (selected?.currentSessionId && selected._id) {
    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Crear nueva comanda"
      >
        <div className="relative w-full max-w-5xl">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mb-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--dash-gold-text)] hover:border-[var(--dash-gold-border)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Cambiar mesa</span>
          </button>
          <OrderForm
            tableId={selected._id}
            tableNumber={selected.number}
            sessionId={selected.currentSessionId}
            onClose={onClose}
            onSuccess={onSuccess}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Seleccionar mesa para nueva comanda"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--dash-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
              <Armchair className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--dash-text)]">
                Nuevo pedido
              </h2>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Elige una mesa con sesión abierta para cargar productos
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de mesa"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3.5 py-2.5 text-xs text-[var(--dash-danger-text)]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2.5 py-10 text-sm text-[var(--dash-text-muted)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--dash-accent)]" />
              <span>Consultando mesas abiertas...</span>
            </div>
          ) : occupiedTables.length === 0 ? (
            <div className="space-y-4 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-5 text-center">
              <div>
                <p className="text-sm font-semibold text-[var(--dash-warning-text)]">
                  No hay mesas con sesión abierta
                </p>
                <p className="mt-1 text-xs text-[var(--dash-text-muted)] leading-relaxed">
                  Abre una mesa en Salón o inicia una atención rápida en Barra para comenzar a tomar pedidos.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate("/tables");
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] px-4 h-10 text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>Ir a Mesas</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                {barTable && (
                  <button
                    type="button"
                    disabled={openingBar}
                    onClick={handleOpenBarQuick}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] px-4 h-10 text-xs sm:text-sm font-semibold hover:brightness-110 transition-all disabled:opacity-50"
                  >
                    {openingBar ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Wine className="h-4 w-4" />
                    )}
                    <span>Abrir Barra rápido</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <ul className="max-h-[340px] space-y-2 overflow-y-auto dash-scrollbar pr-1">
              {occupiedTables.map((t) => (
                <li key={t._id}>
                  <button
                    type="button"
                    onClick={() => setSelected(t)}
                    className="flex w-full items-center justify-between rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-4 py-3 text-left hover:border-[var(--dash-gold-border)] hover:bg-[var(--dash-surface-hover)] transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[var(--dash-text)] dash-tabular">
                          Mesa {String(t.number).padStart(2, "0")}
                        </span>
                        <span className="text-xs text-[var(--dash-text-muted)]">
                          · {ZONE_LABELS[t.location || "indoor"] || "Salón"}
                        </span>
                      </div>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[var(--dash-text-muted)] dash-tabular">
                        <Users className="h-3 w-3" />
                        <span>Capacidad {t.capacity}</span>
                      </p>
                    </div>

                    <span className="rounded-md border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] px-2.5 py-1 text-xs font-semibold text-[var(--dash-success-text)]">
                      Sesión activa
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
