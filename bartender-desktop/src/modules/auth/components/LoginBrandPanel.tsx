import { useEffect, useState } from "react";
import { Clock, MapPin } from "lucide-react";

interface LoginBrandPanelProps {
  venueName: string;
  openingHours?: string;
  address?: string;
}

function BrandEmblem({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="9"
        stroke="rgba(240, 180, 41, 0.45)"
        strokeWidth="1.5"
        fill="rgba(240, 180, 41, 0.08)"
      />
      {/* Stylized coupe glass silhouette + level line */}
      <path
        d="M10.5 12h15c0 4.6-3.2 7.8-7.5 7.8S10.5 16.6 10.5 12Z"
        stroke="#F0B429"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M18 19.8V26.2M13.5 26.2h9"
        stroke="#F0B429"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M13 15h10"
        stroke="rgba(250, 250, 250, 0.55)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export { BrandEmblem };

const AREAS = [
  "Comandas y barra en tiempo real",
  "Mesas, zonas y reservas del salón",
  "Recetas, insumos y control de stock",
  "Asistencia, turnos y fechas especiales",
];

function formatNow(): { time: string; date: string } {
  const now = new Date();
  const time = now.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const date = now.toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return { time, date };
}

export default function LoginBrandPanel({
  venueName,
  openingHours,
  address,
}: LoginBrandPanelProps) {
  const [clock, setClock] = useState(formatNow);

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatNow()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <aside className="login-brand-surface hidden lg:flex lg:col-span-7 flex-col justify-between p-12 xl:p-16 border-r border-white/10">
      <div className="login-brand-arch" aria-hidden="true" />
      <div className="login-brand-ring" aria-hidden="true" />

      {/* Identidad del local */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <BrandEmblem className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-white truncate">
              {venueName}
            </p>
            <p className="text-[11px] text-zinc-400">
              Resto-bar y gestión de servicio
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-2xl font-semibold tracking-tight text-white dash-tabular leading-none">
            {clock.time}
          </p>
          <p className="text-[11px] text-zinc-400 capitalize mt-1">
            {clock.date}
          </p>
        </div>
      </div>

      {/* Mensaje editorial central */}
      <div className="relative z-10 max-w-lg space-y-6 my-auto py-10">
        <h2 className="login-display-font text-4xl xl:text-5xl font-medium tracking-tight text-white leading-[1.08]">
          El salón, la barra y tu equipo en un solo lugar.
        </h2>

        <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
          Panel operativo para administración, barra, cocina, salón y caja.
          Todo lo que pasa en el turno, sincronizado con la carta y la app móvil.
        </p>

        <ul className="space-y-2.5 pt-2 border-t border-white/10">
          {AREAS.map((label) => (
            <li
              key={label}
              className="flex items-center gap-2.5 text-xs text-zinc-300"
            >
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#F0B429] shrink-0"
                aria-hidden="true"
              />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Pie informativo real */}
      <div className="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
        {openingHours && (
          <span className="inline-flex items-center gap-1.5 dash-tabular">
            <Clock size={13} className="text-[#F0B429]" aria-hidden="true" />
            <span>Servicio habitual: {openingHours}</span>
          </span>
        )}
        {address && (
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin size={13} className="text-[#F0B429] shrink-0" aria-hidden="true" />
            <span className="truncate">{address}</span>
          </span>
        )}
      </div>
    </aside>
  );
}
