import { Coins, Loader2, Save, Sliders } from "lucide-react";
import type { SystemConfig } from "../../services/configService";

interface OperationsSettingsTabProps {
  config: SystemConfig;
  saving: boolean;
  onChange: (next: SystemConfig) => void;
  onSave: (e: React.FormEvent) => void;
}

const inputCls =
  "w-full h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-semibold tabular-nums text-[var(--dash-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]";

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3.5 py-3">
      <div>
        <p className="text-xs font-semibold text-[var(--dash-text)]">{label}</p>
        <p className="text-[11px] text-[var(--dash-text-muted)]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onToggle(!checked)}
        className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-colors ${
          checked
            ? "bg-[var(--dash-success)] border-[var(--dash-success)]"
            : "bg-[var(--dash-surface-elevated)] border-[var(--dash-border-strong)]"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export default function OperationsSettingsTab({
  config,
  saving,
  onChange,
  onSave,
}: OperationsSettingsTabProps) {
  return (
    <form onSubmit={onSave} className="space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <section className="xl:col-span-7 rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-5 space-y-4 shadow-[var(--dash-shadow-card)]">
          <div className="border-b border-[var(--dash-border)] pb-3 flex items-center gap-2.5">
            <Sliders size={17} className="text-[var(--dash-gold)]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">
                Parámetros de cobro y comandas
              </h2>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Impuestos, propinas, tiempos de alerta en barra/cocina y reglas de stock.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="pos-tip" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
                Propina sugerida (%)
              </label>
              <input
                id="pos-tip"
                type="number"
                min={0}
                max={100}
                value={config.pos.suggestedTipPercent}
                onChange={(e) =>
                  onChange({ ...config, pos: { ...config.pos, suggestedTipPercent: Number(e.target.value) } })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pos-tax" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
                Impuesto / IVA (%)
              </label>
              <input
                id="pos-tax"
                type="number"
                min={0}
                max={100}
                value={config.pos.taxPercent}
                onChange={(e) =>
                  onChange({ ...config, pos: { ...config.pos, taxPercent: Number(e.target.value) } })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pos-bar-delay" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
                Demora máxima Barra (min)
              </label>
              <input
                id="pos-bar-delay"
                type="number"
                min={1}
                value={config.pos.delayedOrderMinutesBar}
                onChange={(e) =>
                  onChange({ ...config, pos: { ...config.pos, delayedOrderMinutesBar: Number(e.target.value) } })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="pos-kit-delay" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
                Demora máxima Cocina (min)
              </label>
              <input
                id="pos-kit-delay"
                type="number"
                min={1}
                value={config.pos.delayedOrderMinutesKitchen}
                onChange={(e) =>
                  onChange({ ...config, pos: { ...config.pos, delayedOrderMinutesKitchen: Number(e.target.value) } })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <ToggleRow
              label="Alertas sonoras en TPV"
              description="Reproducir aviso al ingresar un pedido o dispararse una alerta crítica."
              checked={config.pos.soundAlerts}
              onToggle={(val) => onChange({ ...config, pos: { ...config.pos, soundAlerts: val } })}
            />
            <ToggleRow
              label="Precios de carta con IVA incluido"
              description="Indica si los precios publicados en cartas digitales ya incluyen impuestos."
              checked={config.pos.taxIncluded}
              onToggle={(val) => onChange({ ...config, pos: { ...config.pos, taxIncluded: val } })}
            />
            <ToggleRow
              label="Permitir venta sin stock"
              description="Habilita cargar comandas aunque el insumo vinculado esté en 0."
              checked={config.pos.allowZeroStockSale}
              onToggle={(val) => onChange({ ...config, pos: { ...config.pos, allowZeroStockSale: val } })}
            />
            <ToggleRow
              label="Auto-impresión de comandas"
              description="Abre la vista de impresión al confirmar un pedido nuevo."
              checked={Boolean(config.pos.autoPrintOrders)}
              onToggle={(val) => onChange({ ...config, pos: { ...config.pos, autoPrintOrders: val } })}
            />
          </div>
        </section>

        <section className="xl:col-span-5 rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-5 space-y-4 shadow-[var(--dash-shadow-card)]">
          <div className="border-b border-[var(--dash-border)] pb-3 flex items-center gap-2.5">
            <Coins size={17} className="text-[var(--dash-gold)]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">
                Fidelidad y puntos
              </h2>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Reglas globales de acumulación y vencimiento en la app de clientes.
              </p>
            </div>
          </div>

          <ToggleRow
            label="Programa de fidelidad activo"
            description="Permite sumar y canjear puntos en compras y premios."
            checked={config.loyalty.isActive}
            onToggle={(val) => onChange({ ...config, loyalty: { ...config.loyalty, isActive: val } })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="loy-rate" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
                Puntos por unidad monetaria
              </label>
              <input
                id="loy-rate"
                type="number"
                step="0.001"
                min="0"
                value={config.loyalty.pointsPerCurrencyUnit}
                onChange={(e) =>
                  onChange({ ...config, loyalty: { ...config.loyalty, pointsPerCurrencyUnit: Number(e.target.value) } })
                }
                className={inputCls}
              />
              <p className="text-[11px] text-[var(--dash-text-muted)] mt-1">
                0.01 = 1 punto cada {config.business.currencySymbol || "$"}100
              </p>
            </div>

            <div>
              <label htmlFor="loy-welcome" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
                Bono de bienvenida (pts)
              </label>
              <input
                id="loy-welcome"
                type="number"
                min={0}
                value={config.loyalty.welcomeBonusPoints}
                onChange={(e) =>
                  onChange({ ...config, loyalty: { ...config.loyalty, welcomeBonusPoints: Number(e.target.value) } })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="loy-expiry" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
                Vigencia (días, 0 = sin límite)
              </label>
              <input
                id="loy-expiry"
                type="number"
                min={0}
                value={config.loyalty.pointsExpiryDays}
                onChange={(e) =>
                  onChange({ ...config, loyalty: { ...config.loyalty, pointsExpiryDays: Number(e.target.value) } })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="loy-min" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
                Mínimo para canje (pts)
              </label>
              <input
                id="loy-min"
                type="number"
                min={1}
                value={config.loyalty.minRedemptionPoints}
                onChange={(e) =>
                  onChange({ ...config, loyalty: { ...config.loyalty, minRedemptionPoints: Number(e.target.value) } })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--dash-border)] flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 min-h-[40px] px-5 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105 disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Guardar operación y fidelidad
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}
