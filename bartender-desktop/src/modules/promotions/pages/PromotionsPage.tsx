import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Zap,
} from "lucide-react";
import {
  createPromotion,
  deletePromotion,
  getPromotions,
  togglePromotion,
  triggerExpressHappyHour,
  updatePromotion,
} from "../services/promotionService";
import { DAYS_ES, type Promotion } from "../types/promotion";
import { socketService } from "../../../services/socket";
import { useSalonUiStore } from "../../../store/salonUiStore";
import PromotionFormModal, {
  type PromotionFormPayload,
} from "../components/PromotionFormModal";

type FilterTab = "all" | "active" | "scheduled" | "expired" | "inactive";

function fmtDate(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function promoValueLabel(p: Promotion) {
  if (p.type === "PERCENT") return `${p.value}% OFF`;
  if (p.type === "FLAT") return `$${p.value.toLocaleString("es-AR")} OFF`;
  if (p.type === "2X1") return "2×1";
  return `${p.value}`;
}

function promoStatusGroup(p: Promotion): Exclude<FilterTab, "all"> {
  if (!p.isActive) return "inactive";
  const now = new Date();
  const start = p.schedule?.startDate ? new Date(p.schedule.startDate) : null;
  const end = p.schedule?.endDate ? new Date(p.schedule.endDate) : null;
  if (start && start > now) return "scheduled";
  if (end && end < now) return "expired";
  return "active";
}

const STATUS_BADGES: Record<
  Exclude<FilterTab, "all">,
  { label: string; className: string }
> = {
  active: {
    label: "Activa",
    className:
      "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
  },
  scheduled: {
    label: "Programada",
    className:
      "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
  },
  expired: {
    label: "Expirada",
    className:
      "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]",
  },
  inactive: {
    label: "Inactiva",
    className:
      "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]",
  },
};

export default function PromotionsPage() {
  const { mode: salonMode } = useSalonUiStore();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Promotion | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expressLoading, setExpressLoading] = useState(false);

  const fetchPromotions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getPromotions();
      setPromotions(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar promociones");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPromotions();
    socketService.connect();
    const onPromoUpdate = () => {
      void fetchPromotions();
    };
    socketService.on("promotion:update", onPromoUpdate);
    socketService.on("promotion:change", onPromoUpdate);
    return () => {
      socketService.off("promotion:update", onPromoUpdate);
      socketService.off("promotion:change", onPromoUpdate);
    };
  }, [fetchPromotions]);

  const stats = useMemo(
    () => ({
      total: promotions.length,
      active: promotions.filter((p) => promoStatusGroup(p) === "active").length,
      scheduled: promotions.filter((p) => promoStatusGroup(p) === "scheduled").length,
      inactiveOrExpired: promotions.filter(
        (p) => promoStatusGroup(p) === "inactive" || promoStatusGroup(p) === "expired"
      ).length,
      expired: promotions.filter((p) => promoStatusGroup(p) === "expired").length,
      inactive: promotions.filter((p) => promoStatusGroup(p) === "inactive").length,
    }),
    [promotions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return promotions.filter((p) => {
      if (filterTab !== "all" && promoStatusGroup(p) !== filterTab) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.applicableCategories || []).some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [promotions, filterTab, search]);

  const handleSave = async (payload: PromotionFormPayload, imageFile?: File | null) => {
    setSaving(true);
    try {
      if (editing?._id) {
        await updatePromotion(editing._id, payload, imageFile);
      } else {
        await createPromotion(payload, imageFile);
      }
      setFormOpen(false);
      setEditing(null);
      await fetchPromotions();
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (promo: Promotion) => {
    const id = promo._id || "";
    if (!id) return;

    const group = promoStatusGroup(promo);
    if (group === "expired") {
      setEditing(promo);
      setFormOpen(true);
      return;
    }

    const prevActive = promo.isActive;
    const optimisticActive = !prevActive;
    setError(null);
    setTogglingId(id);
    setPromotions((prev) =>
      prev.map((p) => (p._id === id ? { ...p, isActive: optimisticActive } : p))
    );

    try {
      const updated = await togglePromotion(id);
      setPromotions((prev) =>
        prev.map((p) =>
          p._id === id
            ? {
                ...p,
                ...updated,
                isActive:
                  typeof updated?.isActive === "boolean"
                    ? updated.isActive
                    : optimisticActive,
              }
            : p
        )
      );
    } catch (err) {
      setPromotions((prev) =>
        prev.map((p) => (p._id === id ? { ...p, isActive: prevActive } : p))
      );
      setError(err instanceof Error ? err.message : "No se pudo cambiar estado");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePromotion(id);
      setConfirmDeleteId(null);
      await fetchPromotions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar la promoción");
    }
  };

  const handleExpressHappyHour = async () => {
    setExpressLoading(true);
    setError(null);
    try {
      await triggerExpressHappyHour({ durationMinutes: 45, discountPercent: 25 });
      await fetchPromotions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo activar Happy Hour Express"
      );
    } finally {
      setExpressLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Barra superior */}
      <div className="dash-panel p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--dash-text)]">
            Promociones y Happy Hour
          </h2>
          <p className="text-xs text-[var(--dash-text-muted)] dash-tabular">
            {stats.active} activa{stats.active === 1 ? "" : "s"} en Carta Web, App Móvil y comandas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={expressLoading}
            onClick={handleExpressHappyHour}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] hover:opacity-90 disabled:opacity-50"
          >
            {expressLoading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Zap size={14} />
            )}
            Happy Hour Express (45m · 25%)
          </button>

          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90"
          >
            <Plus size={14} />
            Nueva promoción
          </button>
        </div>
      </div>

      {/* KPIs opcionales en modo Avanzado */}
      {salonMode === "advanced" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Total registradas", value: stats.total, tone: "text-[var(--dash-text)]" },
            { label: "Activas en vivo", value: stats.active, tone: "text-[var(--dash-success-text)]" },
            { label: "Programadas", value: stats.scheduled, tone: "text-[var(--dash-accent-text)]" },
            { label: "Inactivas o expiradas", value: stats.inactiveOrExpired, tone: "text-[var(--dash-text-muted)]" },
          ].map((kpi) => (
            <div key={kpi.label} className="dash-panel p-4">
              <p className="text-xs text-[var(--dash-text-muted)]">{kpi.label}</p>
              <p className={`mt-1 text-2xl font-bold dash-tabular ${kpi.tone}`}>
                {kpi.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* Filtros y buscador */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "Todas", count: stats.total },
              { id: "active", label: "Activas", count: stats.active },
              { id: "scheduled", label: "Programadas", count: stats.scheduled },
              { id: "expired", label: "Expiradas", count: stats.expired },
              { id: "inactive", label: "Inactivas", count: stats.inactive },
            ] as const
          ).map((t) => {
            const active = filterTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                  }`}
              >
                <span>{t.label}</span>
                <span className="text-[11px] opacity-80 dash-tabular">{t.count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar promoción o categoría..."
            className="w-full h-9 pl-8 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
          />
        </div>
      </div>

      {/* Grid de promociones */}
      {loading && promotions.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-48 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="dash-panel py-12 text-center space-y-2">
          <Sparkles size={20} className="mx-auto text-[var(--dash-text-muted)]" />
          <p className="text-sm font-medium text-[var(--dash-text)]">
            No hay promociones en esta vista
          </p>
          <p className="text-xs text-[var(--dash-text-muted)]">
            Crea una nueva promoción o activa un Happy Hour Express en un clic.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((promo) => {
            const id = promo._id || "";
            const group = promoStatusGroup(promo);
            const badge = STATUS_BADGES[group];
            const isToggling = togglingId === id;
            const confirmingDelete = confirmDeleteId === id;
            const firstProd = Array.isArray(promo.applicableProducts)
              ? promo.applicableProducts.find((p) => typeof p === "object" && p?.image)
              : undefined;
            const coverImage =
              promo.image ||
              (firstProd && typeof firstProd === "object" ? firstProd.image : "");

            return (
              <article
                key={id}
                className={`dash-panel overflow-hidden flex flex-col justify-between p-4 gap-3.5 ${group === "inactive" || group === "expired" ? "opacity-80" : ""
                  }`}
              >
                <div className="space-y-2.5">
                  {coverImage && (
                    <div className="-mx-4 -mt-4 mb-1 aspect-[16/9] overflow-hidden bg-[var(--dash-surface-subtle)] border-b border-[var(--dash-border)]">
                      <img
                        src={coverImage}
                        alt={promo.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <span className="text-lg font-bold text-[var(--dash-gold-text)] dash-tabular">
                      {promoValueLabel(promo)}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-[var(--dash-text)]">
                      {promo.name}
                    </h3>
                    {promo.description && (
                      <p className="text-xs text-[var(--dash-text-muted)] mt-0.5 line-clamp-2">
                        {promo.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-[var(--dash-border)] text-xs text-[var(--dash-text-secondary)]">
                    {promo.schedule?.startTime && promo.schedule?.endTime && (
                      <div className="flex items-center gap-1.5">
                        <Clock size={13} className="text-[var(--dash-gold-text)] shrink-0" />
                        <span className="dash-tabular">
                          {promo.schedule.startTime} - {promo.schedule.endTime}
                          {(promo.schedule.daysOfWeek?.length ?? 0) > 0 && (
                            <span className="text-[var(--dash-text-muted)]">
                              {" "}
                              ·{" "}
                              {promo.schedule
                                .daysOfWeek!.map((d) => (DAYS_ES[d] || d).slice(0, 3))
                                .join(", ")}
                            </span>
                          )}
                        </span>
                      </div>
                    )}

                    {(promo.applicableCategories?.length ?? 0) > 0 && (
                      <div className="flex items-center gap-1.5">
                        <Tag size={13} className="text-[var(--dash-accent-text)] shrink-0" />
                        <span className="truncate">
                          {promo.applicableCategories!.join(", ")}
                        </span>
                      </div>
                    )}

                    {(promo.schedule?.startDate || promo.schedule?.endDate) && (
                      <div className="flex items-center gap-1.5 text-[var(--dash-text-muted)]">
                        <Calendar size={13} className="shrink-0" />
                        <span className="dash-tabular">
                          {fmtDate(promo.schedule.startDate) ?? "Hoy"} a{" "}
                          {fmtDate(promo.schedule.endDate) ?? "Sin fin"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer acciones */}
                <div className="pt-2.5 border-t border-[var(--dash-border)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={promo.isActive && group !== "expired"}
                    aria-label={
                      group === "expired"
                        ? "Reactivar promoción expirada con nueva vigencia"
                        : promo.isActive
                          ? "Pausar promoción"
                          : "Activar promoción"
                    }
                    disabled={isToggling}
                    onClick={() => handleToggle(promo)}
                    className="inline-flex items-center gap-2 text-xs font-medium text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-50"
                  >
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                        promo.isActive && group !== "expired"
                          ? "border-[var(--dash-success-border)] bg-[var(--dash-success)]"
                          : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                          promo.isActive && group !== "expired"
                            ? "translate-x-[18px]"
                            : "translate-x-[2px]"
                        }`}
                      />
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {isToggling && <Loader2 size={12} className="animate-spin" />}
                      {group === "expired"
                        ? "Reactivar"
                        : promo.isActive
                          ? "Activa"
                          : "Pausada"}
                    </span>
                  </button>

                  {confirmingDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg text-[11px] border border-[var(--dash-border)] text-[var(--dash-text-secondary)]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(id)}
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--dash-danger)] text-white"
                      >
                        Eliminar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-medium text-[var(--dash-text-muted)] mr-1">
                        {promo.audience === "app"
                          ? "Solo App"
                          : promo.audience === "web"
                            ? "Solo Web"
                            : "Web + App"}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(promo);
                          setFormOpen(true);
                        }}
                        aria-label="Editar promoción"
                        className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(id)}
                        aria-label="Eliminar promoción"
                        className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-danger-text)] hover:border-[var(--dash-danger-border)]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PromotionFormModal
        isOpen={formOpen}
        initialPromotion={editing}
        saving={saving}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
}
