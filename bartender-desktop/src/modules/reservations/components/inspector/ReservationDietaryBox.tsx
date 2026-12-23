import { ShieldAlert } from "lucide-react";
import { DIETARY_OPTIONS, type GuestDietaryRestriction } from "../../types/reservation";
import { getDietaryIcon } from "../../utils/dietaryIcons";

interface ReservationDietaryBoxProps {
  restrictions?: GuestDietaryRestriction[];
}

export default function ReservationDietaryBox({ restrictions }: ReservationDietaryBoxProps) {
  if (!restrictions || restrictions.length === 0) return null;

  return (
    <div className="rounded-xl border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] p-3 space-y-2.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-warning-text)]">
        <ShieldAlert size={14} />
        <span>Restricciones y alergias ({restrictions.length})</span>
      </div>

      <div className="space-y-2">
        {restrictions.map((item, idx) => (
          <div
            key={`${item.guestName}-${idx}`}
            className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] p-2.5 space-y-1.5"
          >
            <p className="text-xs font-semibold text-[var(--dash-text)]">
              {item.guestName || `Comensal ${idx + 1}`}
            </p>
            {item.restrictions && item.restrictions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.restrictions.map((key) => {
                  const opt = DIETARY_OPTIONS.find((o) => o.value === key);
                  return (
                    <span
                      key={key}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
                    >
                      {opt ? getDietaryIcon(opt.iconName, 11) : null}
                      {opt?.label || key}
                    </span>
                  );
                })}
              </div>
            )}
            {item.notes && (
              <p className="text-[11px] text-[var(--dash-text-muted)] leading-snug">
                {item.notes}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
