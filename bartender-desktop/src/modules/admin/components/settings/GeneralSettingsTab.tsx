import { Building2, Moon, Save, Sun, Volume2, VolumeX, Loader2 } from "lucide-react";
import type { SystemConfig } from "../../services/configService";
import { useThemeStore } from "../../../../store/themeStore";
import { useConfigStore } from "../../../../store/configStore";

interface GeneralSettingsTabProps {
  config: SystemConfig;
  saving: boolean;
  onChange: (next: SystemConfig) => void;
  onSave: (e: React.FormEvent) => void;
}

const inputCls =
  "w-full h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]";

export default function GeneralSettingsTab({
  config,
  saving,
  onChange,
  onSave,
}: GeneralSettingsTabProps) {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const soundEnabled = useConfigStore((s) => s.soundEnabled);
  const setSoundEnabled = useConfigStore((s) => s.setSoundEnabled);
  const density = useConfigStore((s) => s.density);
  const setDensity = useConfigStore((s) => s.setDensity);

  const previewAmount = config.business.currencyPosition === "after"
    ? `12.500 ${config.business.currencySymbol || "$"}`
    : `${config.business.currencySymbol || "$"}12.500`;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      <form
        onSubmit={onSave}
        className="xl:col-span-8 rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-5 space-y-5 shadow-[var(--dash-shadow-card)]"
      >
        <div className="border-b border-[var(--dash-border)] pb-3 flex items-center gap-2.5">
          <Building2 size={17} className="text-[var(--dash-gold)]" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Identidad del establecimiento
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Datos comerciales que alimentan comprobantes, tickets y cartas digitales.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="biz-name" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Nombre comercial *
            </label>
            <input
              id="biz-name"
              type="text"
              required
              value={config.business.name}
              onChange={(e) => onChange({ ...config, business: { ...config.business, name: e.target.value } })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="biz-legal" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Razón social
            </label>
            <input
              id="biz-legal"
              type="text"
              value={config.business.legalName}
              onChange={(e) => onChange({ ...config, business: { ...config.business, legalName: e.target.value } })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="biz-tax" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              CUIT / Identificación fiscal
            </label>
            <input
              id="biz-tax"
              type="text"
              value={config.business.taxId}
              onChange={(e) => onChange({ ...config, business: { ...config.business, taxId: e.target.value } })}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="biz-phone" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Teléfono de contacto
            </label>
            <input
              id="biz-phone"
              type="text"
              value={config.business.phone}
              onChange={(e) => onChange({ ...config, business: { ...config.business, phone: e.target.value } })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="biz-addr" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Dirección
            </label>
            <input
              id="biz-addr"
              type="text"
              value={config.business.address}
              onChange={(e) => onChange({ ...config, business: { ...config.business, address: e.target.value } })}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="biz-hours" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Horario operativo habitual
            </label>
            <input
              id="biz-hours"
              type="text"
              value={config.business.openingHours}
              onChange={(e) => onChange({ ...config, business: { ...config.business, openingHours: e.target.value } })}
              placeholder="Ej: 19:00 - 05:00"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="biz-currency" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Moneda y símbolo
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Símbolo de moneda"
                value={config.business.currencySymbol}
                onChange={(e) => onChange({ ...config, business: { ...config.business, currencySymbol: e.target.value } })}
                className="w-16 h-9 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-bold text-center text-[var(--dash-gold-text)]"
              />
              <select
                id="biz-currency"
                value={config.business.currency}
                onChange={(e) => onChange({ ...config, business: { ...config.business, currency: e.target.value } })}
                className={`${inputCls} flex-1`}
              >
                <option value="ARS">ARS - Peso argentino</option>
                <option value="USD">USD - Dólar estadounidense</option>
                <option value="EUR">EUR - Euro</option>
                <option value="CLP">CLP - Peso chileno</option>
                <option value="MXN">MXN - Peso mexicano</option>
                <option value="UYU">UYU - Peso uruguayo</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="biz-pos" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Posición del símbolo
            </label>
            <select
              id="biz-pos"
              value={config.business.currencyPosition}
              onChange={(e) =>
                onChange({
                  ...config,
                  business: {
                    ...config.business,
                    currencyPosition: e.target.value as "before" | "after",
                  },
                })
              }
              className={inputCls}
            >
              <option value="before">Antes ($12.500)</option>
              <option value="after">Después (12.500 $)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="biz-logo" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              URL del logo (PNG / SVG)
            </label>
            <input
              id="biz-logo"
              type="text"
              value={config.business.logo || ""}
              onChange={(e) => onChange({ ...config, business: { ...config.business, logo: e.target.value } })}
              placeholder="https://..."
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-[var(--dash-border)]">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 min-h-[40px] px-5 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105 disabled:opacity-50"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Guardar identidad
          </button>
        </div>
      </form>

      {/* Right column: live ticket preview + station prefs */}
      <div className="xl:col-span-4 space-y-4">
        <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 space-y-3 shadow-[var(--dash-shadow-card)]">
          <h3 className="text-sm font-semibold text-[var(--dash-text)]">Vista previa en comprobante</h3>
          <div className="rounded-[var(--dash-radius-control)] border border-dashed border-[var(--dash-border-strong)] bg-[var(--dash-surface-subtle)] p-4 text-center space-y-1">
            {config.business.logo && (
              <img
                src={config.business.logo}
                alt={config.business.name}
                width={48}
                height={48}
                className="w-12 h-12 object-contain mx-auto mb-1 rounded"
              />
            )}
            <p className="text-sm font-bold text-[var(--dash-text)]">{config.business.name || "Nombre del bar"}</p>
            {config.business.legalName && (
              <p className="text-[11px] text-[var(--dash-text-muted)]">{config.business.legalName}</p>
            )}
            <p className="text-[11px] text-[var(--dash-text-muted)]">
              {[config.business.taxId, config.business.phone].filter(Boolean).join(" · ") || "Sin datos fiscales"}
            </p>
            <p className="text-[11px] text-[var(--dash-text-muted)]">{config.business.address || "Sin dirección"}</p>
            <div className="pt-2 mt-2 border-t border-[var(--dash-border)] flex items-center justify-between text-xs">
              <span className="text-[var(--dash-text-secondary)]">Ejemplo de total</span>
              <span className="font-bold text-[var(--dash-gold-text)] tabular-nums">{previewAmount}</span>
            </div>
          </div>
        </section>

        <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 space-y-3 shadow-[var(--dash-shadow-card)]">
          <div>
            <h3 className="text-sm font-semibold text-[var(--dash-text)]">Preferencias de esta estación</h3>
            <p className="text-[11px] text-[var(--dash-text-muted)]">Se guardan en este navegador.</p>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--dash-text-secondary)]">Iluminación</span>
            <div className="inline-flex p-0.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-xs font-medium ${
                  theme === "light"
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "text-[var(--dash-text-muted)]"
                }`}
              >
                <Sun size={12} aria-hidden="true" />
                Día
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-xs font-medium ${
                  theme === "dark"
                    ? "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                    : "text-[var(--dash-text-muted)]"
                }`}
              >
                <Moon size={12} aria-hidden="true" />
                Noche
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-[var(--dash-border)]">
            <span className="text-[var(--dash-text-secondary)] inline-flex items-center gap-1.5">
              {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              Sonido de notificaciones
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              aria-label="Activar sonido de notificaciones en esta estación"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`relative inline-flex h-5 w-10 items-center rounded-full border transition-colors ${
                soundEnabled
                  ? "bg-[var(--dash-success)] border-[var(--dash-success)]"
                  : "bg-[var(--dash-surface-elevated)] border-[var(--dash-border-strong)]"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                  soundEnabled ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-[var(--dash-border)]">
            <span className="text-[var(--dash-text-secondary)]">Densidad visual</span>
            <select
              aria-label="Densidad de tablas y tarjetas"
              value={density}
              onChange={(e) => setDensity(e.target.value as "comfortable" | "compact")}
              className="h-8 px-2.5 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)]"
            >
              <option value="comfortable">Estándar</option>
              <option value="compact">Compacta</option>
            </select>
          </div>
        </section>
      </div>
    </div>
  );
}
