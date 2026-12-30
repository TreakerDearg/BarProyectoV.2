import { ChefHat, GlassWater, Layers, Loader2, Save, Sparkles, Wine } from "lucide-react";
import type { WebPillarIconKey, WebPillarItem } from "../../admin/services/configService";

interface RestoBarPillarsTabProps {
  pillars: WebPillarItem[];
  saving: boolean;
  onChange: (next: WebPillarItem[]) => void;
  onSave: () => Promise<void>;
}

const ICON_OPTIONS: Array<{ key: WebPillarIconKey; label: string; icon: typeof GlassWater }> = [
  { key: "bar", label: "Barra", icon: GlassWater },
  { key: "kitchen", label: "Cocina", icon: ChefHat },
  { key: "cava", label: "Cava", icon: Wine },
  { key: "sweets", label: "Postres", icon: Sparkles },
];

export default function RestoBarPillarsTab({
  pillars,
  saving,
  onChange,
  onSave,
}: RestoBarPillarsTabProps) {
  const updatePillar = (index: number, patch: Partial<WebPillarItem>) => {
    onChange(pillars.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };

  return (
    <section className="dash-panel p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--dash-border)]">
        <div>
          <h2 className="text-sm font-semibold text-[var(--dash-text)] inline-flex items-center gap-2">
            <Layers size={15} className="text-[var(--dash-gold-text)]" />
            Los 4 pilares resto-bar
          </h2>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
            Personaliza los sectores visibles en la portada cliente (título, descripción, imagen y enlace).
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void onSave()}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-50 self-start sm:self-auto"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Guardar pilares
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {pillars.map((pillar, idx) => {
          const IconMeta =
            ICON_OPTIONS.find((opt) => opt.key === pillar.iconKey) || ICON_OPTIONS[0];
          const Icon = IconMeta.icon;

          return (
            <article
              key={pillar.id}
              className={`rounded-xl border p-4 space-y-3 transition-opacity ${
                pillar.enabled !== false
                  ? "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
                  : "border-dashed border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] opacity-60"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {pillar.image ? (
                    <img
                      src={pillar.image}
                      alt={pillar.title}
                      className="w-12 h-12 rounded-lg object-cover border border-[var(--dash-border)] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] flex items-center justify-center shrink-0 text-[var(--dash-gold-text)]">
                      <Icon size={18} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
                      <Icon size={10} /> {pillar.tag || "Sector"}
                    </span>
                    <h3 className="text-xs font-semibold text-[var(--dash-text)] mt-1 truncate">
                      {pillar.title || `Pilar ${idx + 1}`}
                    </h3>
                  </div>
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--dash-text-secondary)] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={pillar.enabled !== false}
                    onChange={(e) => updatePillar(idx, { enabled: e.target.checked })}
                  />
                  Visible
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[10px] text-[var(--dash-text-muted)] mb-1">
                    Etiqueta
                  </label>
                  <input
                    type="text"
                    value={pillar.tag}
                    onChange={(e) => updatePillar(idx, { tag: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--dash-text-muted)] mb-1">
                    Ícono
                  </label>
                  <select
                    value={pillar.iconKey}
                    onChange={(e) =>
                      updatePillar(idx, { iconKey: e.target.value as WebPillarIconKey })
                    }
                    className="w-full h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)]"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-xs">
                <label className="block text-[10px] text-[var(--dash-text-muted)] mb-1">
                  Título
                </label>
                <input
                  type="text"
                  value={pillar.title}
                  onChange={(e) => updatePillar(idx, { title: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)]"
                />
              </div>

              <div className="text-xs">
                <label className="block text-[10px] text-[var(--dash-text-muted)] mb-1">
                  Descripción corta
                </label>
                <input
                  type="text"
                  value={pillar.subtitle}
                  onChange={(e) => updatePillar(idx, { subtitle: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[10px] text-[var(--dash-text-muted)] mb-1">
                    Enlace de destino
                  </label>
                  <input
                    type="text"
                    value={pillar.href}
                    onChange={(e) => updatePillar(idx, { href: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--dash-text-muted)] mb-1">
                    URL de imagen
                  </label>
                  <input
                    type="text"
                    value={pillar.image}
                    onChange={(e) => updatePillar(idx, { image: e.target.value })}
                    placeholder="https://..."
                    className="w-full h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)]"
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
