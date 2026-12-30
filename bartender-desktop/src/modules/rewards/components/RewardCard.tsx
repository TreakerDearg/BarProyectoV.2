import { useState } from "react";
import { Clock, Coins, Infinity as InfinityIcon, Package, Pencil, Trash2 } from "lucide-react";
import type { Reward } from "../types/reward";

interface RewardCardProps {
  reward: Reward;
  onEdit: (reward: Reward) => void;
  onDelete: (id: string) => Promise<void>;
  onToggleActive?: (id: string, active: boolean) => Promise<unknown>;
}

const CATEGORY_CONFIG: Record<string, { label: string; cls: string }> = {
  drink: {
    label: "Bebida",
    cls: "border-[var(--dash-cyan-border)] bg-[var(--dash-cyan-tint)] text-[var(--dash-cyan-text)]",
  },
  food: {
    label: "Cocina",
    cls: "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
  },
  experience: {
    label: "Experiencia",
    cls: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
  },
  discount: {
    label: "Descuento",
    cls: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
  },
};

export default function RewardCard({
  reward,
  onEdit,
  onDelete,
  onToggleActive,
}: RewardCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const cat = CATEGORY_CONFIG[reward.category] || {
    label: reward.category,
    cls: "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]",
  };
  const isExpired =
    Boolean(reward.validUntil) && new Date(reward.validUntil as string).getTime() < Date.now();
  const isOutOfStock = reward.stock === 0;

  const handleToggle = async () => {
    if (!onToggleActive) return;
    setBusy(true);
    try {
      await onToggleActive(reward._id, reward.active);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    setBusy(true);
    try {
      await onDelete(reward._id);
    } finally {
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  return (
    <article className="dash-panel p-4 flex flex-col justify-between gap-3.5 hover:border-[var(--dash-gold-border)] transition-colors">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap mb-1">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cat.cls}`}>
                {cat.label}
              </span>
              {reward.discountPercent > 0 && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] dash-tabular">
                  -{reward.discountPercent}%
                </span>
              )}
              {isExpired && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]">
                  Vencida
                </span>
              )}
            </div>
            <h3 className="text-sm font-semibold text-[var(--dash-text)] truncate">
              {reward.name}
            </h3>
            {reward.description && (
              <p className="text-[11px] text-[var(--dash-text-muted)] mt-1 line-clamp-2 leading-relaxed">
                {reward.description}
              </p>
            )}
          </div>

          <div className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] dash-tabular">
            <Coins size={12} />
            <span className="text-xs font-bold">{reward.pointsCost}</span>
            <span className="text-[10px] opacity-80">pts</span>
          </div>
        </div>

        {reward.product && (
          <div className="px-2.5 py-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] flex items-center gap-2 text-[11px]">
            <Package size={12} className="text-[var(--dash-text-muted)] shrink-0" />
            <span className="text-[var(--dash-text-muted)]">Carta:</span>
            <span className="text-[var(--dash-text)] font-medium truncate">
              {typeof reward.product === "object" ? reward.product.name : "Producto vinculado"}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-2.5 pt-2.5 border-t border-[var(--dash-border)]">
        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
          <div className="flex items-center gap-1.5 text-[var(--dash-text-muted)] dash-tabular">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
              {reward.stock === -1 ? (
                <>
                  <InfinityIcon size={11} className="text-[var(--dash-success-text)]" />
                  <span className="text-[var(--dash-text)] font-medium">Ilimitado</span>
                </>
              ) : (
                <span className={isOutOfStock || reward.stock <= 5 ? "text-[var(--dash-danger-text)] font-semibold" : "text-[var(--dash-text)] font-medium"}>
                  {isOutOfStock ? "Agotado" : `Stock: ${reward.stock}`}
                </span>
              )}
            </span>

            {reward.validUntil && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[10px]">
                <Clock size={10} />
                {new Date(reward.validUntil).toLocaleDateString("es-AR")}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleToggle()}
            className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border transition-opacity disabled:opacity-50 ${
              reward.active
                ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
            }`}
          >
            {reward.active ? "Activa" : "Pausada"}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {confirmDelete ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
                className="flex-1 h-8 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[11px] font-medium text-[var(--dash-text-secondary)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmDelete()}
                className="flex-1 h-8 rounded-xl bg-[var(--dash-danger)] text-white text-[11px] font-semibold"
              >
                Confirmar borrado
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onEdit(reward)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[11px] font-medium text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] hover:text-[var(--dash-gold-text)]"
              >
                <Pencil size={12} />
                Editar
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={`Eliminar ${reward.name}`}
                className="inline-flex items-center justify-center h-8 w-8 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:border-[var(--dash-danger-border)] hover:bg-[var(--dash-danger-tint)] hover:text-[var(--dash-danger-text)]"
              >
                <Trash2 size={12} />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
