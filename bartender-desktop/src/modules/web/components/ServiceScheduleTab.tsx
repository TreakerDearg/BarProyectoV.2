import { Clock, ExternalLink, Loader2, MapPin, MessageSquare, Save } from "lucide-react";
import type { WebScheduleConfig } from "../../admin/services/configService";

interface ServiceScheduleTabProps {
  schedule: WebScheduleConfig;
  address: string;
  saving: boolean;
  onChangeSchedule: (next: WebScheduleConfig) => void;
  onChangeAddress: (address: string) => void;
  onSave: () => Promise<void>;
}

function isOpenAtHour(hour: number, openHour: number, closeHour: number): boolean {
  if (openHour === closeHour) return true;
  if (openHour < closeHour) return hour >= openHour && hour < closeHour;
  return hour >= openHour || hour < closeHour;
}

const fmtHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

export default function ServiceScheduleTab({
  schedule,
  address,
  saving,
  onChangeSchedule,
  onChangeAddress,
  onSave,
}: ServiceScheduleTabProps) {
  const currentHour = new Date().getHours();
  const isOpenNow = isOpenAtHour(currentHour, schedule.openHour, schedule.closeHour);
  const waClean = (schedule.whatsappPhone || "").replace(/[^\d]/g, "");

  return (
    <div className="space-y-4">
      <section className="dash-panel p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--dash-border)]">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)] inline-flex items-center gap-2">
              <Clock size={15} className="text-[var(--dash-gold-text)]" />
              Estado en vivo, horarios y canales de contacto
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
              Estos datos actualizan directamente el beacon del hero y el pie de página de la web cliente.
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave()}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-50 self-start sm:self-auto"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Guardar horarios
          </button>
        </div>

        {/* Vista previa del beacon */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--dash-text-muted)]">
              Vista previa actual ({fmtHour(currentHour)} local)
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-medium text-[var(--dash-text)]">
              <span
                className={`w-2 h-2 rounded-full ${
                  isOpenNow ? "bg-[var(--dash-success)]" : "bg-[var(--dash-gold)]"
                }`}
              />
              <span>
                {isOpenNow
                  ? `${schedule.openLabel} · Hasta ${fmtHour(schedule.closeHour)}`
                  : `Abrimos ${fmtHour(schedule.openHour)} · ${schedule.closedLabel}`}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-1 text-xs">
              <p className="inline-flex items-center gap-1.5 text-[var(--dash-text)] truncate">
                <MapPin size={13} className="text-[var(--dash-gold-text)] shrink-0" />
                {address || "Sin dirección"}
              </p>
              <p className="text-[11px] text-[var(--dash-text-muted)] truncate">
                {schedule.addressNote || "Sin nota de ubicación"}
              </p>
            </div>
            {waClean && (
              <a
                href={`https://wa.me/${waClean}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] text-[11px] font-semibold shrink-0"
              >
                <MessageSquare size={12} />
                Probar
                <ExternalLink size={11} />
              </a>
            )}
          </div>
        </div>

        {/* Formulario */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
              Hora apertura (0-23)
            </label>
            <input
              type="number"
              min={0}
              max={23}
              value={schedule.openHour}
              onChange={(e) =>
                onChangeSchedule({ ...schedule, openHour: Number(e.target.value) })
              }
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
              Hora cierre (0-23)
            </label>
            <input
              type="number"
              min={0}
              max={23}
              value={schedule.closeHour}
              onChange={(e) =>
                onChangeSchedule({ ...schedule, closeHour: Number(e.target.value) })
              }
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
              Etiqueta abierto
            </label>
            <input
              type="text"
              value={schedule.openLabel}
              onChange={(e) => onChangeSchedule({ ...schedule, openLabel: e.target.value })}
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
              Etiqueta cerrado
            </label>
            <input
              type="text"
              value={schedule.closedLabel}
              onChange={(e) => onChangeSchedule({ ...schedule, closedLabel: e.target.value })}
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
              Resumen de horarios (visible en el pie de página)
            </label>
            <input
              type="text"
              value={schedule.scheduleSummary}
              onChange={(e) =>
                onChangeSchedule({ ...schedule, scheduleSummary: e.target.value })
              }
              placeholder="Ej: Mar a Jue: 18:00 - 02:00 | Vie y Sáb: 18:00 - 04:00"
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
              Dirección del establecimiento
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => onChangeAddress(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
              Nota de ubicación (ej. estacionamiento, salón)
            </label>
            <input
              type="text"
              value={schedule.addressNote}
              onChange={(e) =>
                onChangeSchedule({ ...schedule, addressNote: e.target.value })
              }
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
                WhatsApp (solo dígitos)
              </label>
              <input
                type="text"
                value={schedule.whatsappPhone}
                onChange={(e) =>
                  onChangeSchedule({
                    ...schedule,
                    whatsappPhone: e.target.value.replace(/[^\d]/g, ""),
                  })
                }
                placeholder="5491158294412"
                className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
                Texto enlace WhatsApp
              </label>
              <input
                type="text"
                value={schedule.whatsappLabel}
                onChange={(e) =>
                  onChangeSchedule({ ...schedule, whatsappLabel: e.target.value })
                }
                className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
              />
            </div>
          </div>
        </div>

        <div className="text-xs">
          <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
            URL pública del portal cliente (para el botón Ver sitio web)
          </label>
          <input
            type="url"
            value={schedule.clientWebUrl}
            onChange={(e) =>
              onChangeSchedule({ ...schedule, clientWebUrl: e.target.value })
            }
            placeholder="https://tu-dominio.com/cliente (vacío usa el origen actual)"
            className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
          />
        </div>
      </section>
    </div>
  );
}
