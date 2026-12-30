import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Package, RotateCcw, Search } from "lucide-react";
import type { RedemptionRecord } from "../types/reward";

interface RedemptionsHistoryTableProps {
  redemptions: RedemptionRecord[];
  onCancelVoucher?: (code: string) => Promise<unknown>;
}

export default function RedemptionsHistoryTable({
  redemptions,
  onCancelVoucher,
}: RedemptionsHistoryTableProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "claimed" | "cancelled">("all");
  const [search, setSearch] = useState("");
  const [confirmCode, setConfirmCode] = useState<string | null>(null);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return redemptions.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.code?.toLowerCase().includes(q) ||
        r.user?.name?.toLowerCase().includes(q) ||
        r.reward?.name?.toLowerCase().includes(q)
      );
    });
  }, [redemptions, statusFilter, search]);

  const handleCancel = async (code: string) => {
    if (!onCancelVoucher) return;
    setBusyCode(code);
    try {
      await onCancelVoucher(code);
      setConfirmCode(null);
    } finally {
      setBusyCode(null);
    }
  };

  if (redemptions.length === 0) {
    return (
      <div className="dash-panel py-14 text-center space-y-2">
        <Clock size={24} className="mx-auto text-[var(--dash-text-muted)]" />
        <h3 className="text-sm font-semibold text-[var(--dash-text)]">Sin canjes registrados</h3>
        <p className="text-xs text-[var(--dash-text-muted)] max-w-sm mx-auto">
          Los cupones emitidos por los clientes desde la app móvil aparecerán aquí en tiempo real.
        </p>
      </div>
    );
  }

  return (
    <div className="dash-panel overflow-hidden">
      <div className="p-4 border-b border-[var(--dash-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--dash-text)]">Historial de canjes</h3>
          <p className="text-xs text-[var(--dash-text-muted)] dash-tabular">
            {filtered.length} de {redemptions.length} registros
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Código, cliente o premio..."
              className="h-8 pl-8 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] w-52"
            />
          </div>

          <div className="inline-flex rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "pending", label: "Pendientes" },
                { id: "claimed", label: "Canjeados" },
                { id: "cancelled", label: "Cancelados" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-medium ${
                  statusFilter === f.id
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                    : "text-[var(--dash-text-muted)] border border-transparent"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] text-[11px] border-b border-[var(--dash-border)]">
              <th className="py-2.5 px-4 font-medium">Código</th>
              <th className="py-2.5 px-4 font-medium">Cliente</th>
              <th className="py-2.5 px-4 font-medium">Recompensa</th>
              <th className="py-2.5 px-4 font-medium text-right">Puntos</th>
              <th className="py-2.5 px-4 font-medium">Fecha</th>
              <th className="py-2.5 px-4 font-medium">Estado</th>
              <th className="py-2.5 px-4 font-medium">Atendido / Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--dash-border)] text-[var(--dash-text)]">
            {filtered.map((red) => (
              <tr key={red.redemptionId || red.code} className="hover:bg-[var(--dash-surface-hover)]/60">
                <td className="py-3 px-4 font-mono font-bold text-[var(--dash-gold-text)] whitespace-nowrap">
                  #{red.code}
                </td>
                <td className="py-3 px-4">
                  <p className="font-medium text-[var(--dash-text)]">{red.user?.name || "Cliente"}</p>
                  {red.user?.email && (
                    <p className="text-[10px] text-[var(--dash-text-muted)]">{red.user.email}</p>
                  )}
                </td>
                <td className="py-3 px-4">
                  <p className="font-medium text-[var(--dash-text)]">{red.reward?.name}</p>
                  {red.reward?.product && (
                    <p className="text-[10px] text-[var(--dash-cyan-text)] inline-flex items-center gap-1 mt-0.5">
                      <Package size={10} /> {red.reward.product.name}
                    </p>
                  )}
                </td>
                <td className="py-3 px-4 text-right font-semibold text-[var(--dash-gold-text)] dash-tabular whitespace-nowrap">
                  {red.reward?.pointsCost}
                </td>
                <td className="py-3 px-4 text-[11px] text-[var(--dash-text-muted)] dash-tabular whitespace-nowrap">
                  {new Date(red.redeemedAt).toLocaleString("es-AR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  {red.status === "claimed" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]">
                      <CheckCircle2 size={10} /> Canjeado
                    </span>
                  ) : red.status === "pending" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
                      <Clock size={10} /> Pendiente
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]">
                      <AlertTriangle size={10} /> Cancelado
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-[11px] text-[var(--dash-text-muted)] whitespace-nowrap">
                  {red.status === "pending" && onCancelVoucher ? (
                    confirmCode === red.code ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setConfirmCode(null)}
                          className="px-2 py-0.5 rounded-md border border-[var(--dash-border)] text-[10px]"
                        >
                          No
                        </button>
                        <button
                          type="button"
                          disabled={busyCode === red.code}
                          onClick={() => void handleCancel(red.code)}
                          className="px-2 py-0.5 rounded-md bg-[var(--dash-danger)] text-white text-[10px] font-semibold"
                        >
                          Reembolsar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCode(red.code)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] text-[10px] font-semibold"
                      >
                        <RotateCcw size={10} /> Cancelar
                      </button>
                    )
                  ) : red.claimedBy?.name ? (
                    <span className="text-[var(--dash-text-secondary)] font-medium">
                      {red.claimedBy.name}
                    </span>
                  ) : (
                    <span>Sin asignar</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
