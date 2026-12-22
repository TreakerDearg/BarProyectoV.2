export type TimerUrgency = "normal" | "warning" | "critical" | "stale";

export interface ElapsedDisplay {
  text: string;
  minutes: number;
  urgency: TimerUrgency;
  isStale: boolean;
}

const DAY_MINUTES = 24 * 60;

export function getElapsedMinutes(createdAt?: string, nowMs = Date.now()): number {
  if (!createdAt) return 0;
  const parsed = new Date(createdAt).getTime();
  if (Number.isNaN(parsed)) return 0;
  return Math.max(0, Math.floor((nowMs - parsed) / 60_000));
}

export function formatElapsedDuration(createdAt?: string, nowMs = Date.now()): ElapsedDisplay {
  if (!createdAt) {
    return { text: "Recién", minutes: 0, urgency: "normal", isStale: false };
  }

  const parsed = new Date(createdAt).getTime();
  if (Number.isNaN(parsed)) {
    return { text: "Recién", minutes: 0, urgency: "normal", isStale: false };
  }

  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;

  if (mins >= DAY_MINUTES) {
    const dateLabel = new Date(parsed).toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "short",
    });
    return {
      text: `> 24h · ${dateLabel}`,
      minutes: mins,
      urgency: "stale",
      isStale: true,
    };
  }

  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    const text = remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
    return {
      text,
      minutes: mins,
      urgency: "critical",
      isStale: false,
    };
  }

  const text =
    mins === 0
      ? `${secs}s`
      : `${mins}m ${String(secs).padStart(2, "0")}s`;

  const urgency: TimerUrgency =
    mins >= 15 ? "critical" : mins >= 8 ? "warning" : "normal";

  return {
    text,
    minutes: mins,
    urgency,
    isStale: false,
  };
}
