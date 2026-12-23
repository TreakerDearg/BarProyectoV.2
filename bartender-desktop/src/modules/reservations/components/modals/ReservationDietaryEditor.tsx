import { Plus, Trash2, ShieldAlert } from "lucide-react";
import {
  DIETARY_OPTIONS,
  type DietaryRestrictionOption,
  type GuestDietaryRestriction,
} from "../../types/reservation";
import { getDietaryIcon } from "../../utils/dietaryIcons";

interface ReservationDietaryEditorProps {
  value: GuestDietaryRestriction[];
  onChange: (next: GuestDietaryRestriction[]) => void;
}

export default function ReservationDietaryEditor({
  value,
  onChange,
}: ReservationDietaryEditorProps) {
  const handleAddGuest = () => {
    onChange([
      ...value,
      {
        guestName: `Comensal ${value.length + 1}`,
        restrictions: [],
        notes: "",
      },
    ]);
  };

  const handleRemoveGuest = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  const handleNameChange = (idx: number, guestName: string) => {
    onChange(
      value.map((item, i) => (i === idx ? { ...item, guestName } : item))
    );
  };

  const handleToggleOption = (idx: number, opt: DietaryRestrictionOption) => {
    onChange(
      value.map((item, i) => {
        if (i !== idx) return item;
        const exists = item.restrictions.includes(opt);
        return {
          ...item,
          restrictions: exists
            ? item.restrictions.filter((r) => r !== opt)
            : [...item.restrictions, opt],
        };
      })
    );
  };

  const handleNotesChange = (idx: number, notes: string) => {
    onChange(value.map((item, i) => (i === idx ? { ...item, notes } : item)));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <ShieldAlert size={14} className="text-[var(--dash-warning-text)]" />
          <span className="text-xs font-medium text-[var(--dash-text)]">
            Alergias o preferencias alimentarias
          </span>
        </div>
        <button
          type="button"
          onClick={handleAddGuest}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] transition-colors"
        >
          <Plus size={13} />
          Agregar comensal
        </button>
      </div>

      {value.length > 0 && (
        <div className="space-y-2.5">
          {value.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={item.guestName}
                  onChange={(e) => handleNameChange(idx, e.target.value)}
                  placeholder={`Comensal ${idx + 1}`}
                  className="flex-1 h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveGuest(idx)}
                  aria-label="Quitar comensal"
                  className="p-1.5 rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] hover:bg-[var(--dash-danger-tint)] transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DIETARY_OPTIONS.map((opt) => {
                  const active = item.restrictions.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleToggleOption(idx, opt.value)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                        active
                          ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                          : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                      }`}
                    >
                      {getDietaryIcon(opt.iconName, 11)}
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={item.notes || ""}
                onChange={(e) => handleNotesChange(idx, e.target.value)}
                placeholder="Detalle adicional para cocina o barra (opcional)"
                className="w-full h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
