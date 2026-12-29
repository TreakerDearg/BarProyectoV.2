import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Coffee,
  Layers,
  Loader2,
  Martini,
  Plus,
  Sparkles,
  Sun,
  Utensils,
  X,
} from "lucide-react";
import type { Menu } from "../../../types/menu";
import { createMenu } from "../../../services/menuService";

interface MenuTemplatesProps {
  onMenuCreated: (menu: Menu) => void;
  onCancel: () => void;
  onCreateEmpty?: () => void;
}

interface TemplateDef {
  id: string;
  name: string;
  badge: string;
  icon: typeof Martini;
  iconCls: string;
  description: string;
  type: "drink" | "food" | "mixed";
  categories: { name: string; products: never[] }[];
}

const TEMPLATES: TemplateDef[] = [
  {
    id: "drinks",
    name: "Coctelería & Bar",
    badge: "Mixología",
    icon: Martini,
    iconCls: "text-[var(--dash-gold-text)] bg-[var(--dash-gold-tint)] border-[var(--dash-gold-border)]",
    description: "Diseñada para bares, coctelerías y lounges de autor.",
    type: "drink",
    categories: [
      { name: "Cócteles Clásicos", products: [] },
      { name: "Cócteles de Autor", products: [] },
      { name: "Gin & Tonics", products: [] },
      { name: "Cervezas & Vinos", products: [] },
      { name: "Sin Alcohol & Mocktails", products: [] },
    ],
  },
  {
    id: "food",
    name: "Restó & Gastronomía",
    badge: "Cocina",
    icon: Utensils,
    iconCls: "text-[var(--dash-success-text)] bg-[var(--dash-success-tint)] border-[var(--dash-success-border)]",
    description: "Estructura completa para restaurantes y gastronomía.",
    type: "food",
    categories: [
      { name: "Entradas & Tapas", products: [] },
      { name: "Platos Principales", products: [] },
      { name: "Guarniciones", products: [] },
      { name: "Postres", products: [] },
    ],
  },
  {
    id: "mixed",
    name: "Bar & Tapas (Mixta)",
    badge: "Integral",
    icon: Layers,
    iconCls: "text-[var(--dash-accent-text)] bg-[var(--dash-accent-tint)] border-[var(--dash-accent-border)]",
    description: "El formato más versátil: tragos de barra y cocina para picar.",
    type: "mixed",
    categories: [
      { name: "Tragos de Autor", products: [] },
      { name: "Para Picar & Tablas", products: [] },
      { name: "Platos al Paso", products: [] },
      { name: "Cervezas Tiradas", products: [] },
    ],
  },
  {
    id: "happy-hour",
    name: "Happy Hour Express",
    badge: "Promos",
    icon: Sun,
    iconCls: "text-[var(--dash-gold-text)] bg-[var(--dash-gold-tint)] border-[var(--dash-gold-border)]",
    description: "Carta promocional para franja horaria especial.",
    type: "drink",
    categories: [
      { name: "Tragos 2x1", products: [] },
      { name: "Pintas Promocionales", products: [] },
      { name: "Snacks Rápidos", products: [] },
    ],
  },
  {
    id: "brunch",
    name: "Brunch & Cafetería",
    badge: "Día",
    icon: Coffee,
    iconCls: "text-[var(--dash-warning-text,var(--dash-gold-text))] bg-[var(--dash-gold-tint)] border-[var(--dash-gold-border)]",
    description: "Cafetería de especialidad, pastelería y tostadas.",
    type: "food",
    categories: [
      { name: "Cafetería de Especialidad", products: [] },
      { name: "Tostadas & Huevos", products: [] },
      { name: "Pastelería Artesanal", products: [] },
      { name: "Jugos Naturales", products: [] },
    ],
  },
  {
    id: "late-night",
    name: "Late Night & Boliche",
    badge: "Noche",
    icon: Clock,
    iconCls: "text-[var(--dash-text)] bg-[var(--dash-surface-subtle)] border-[var(--dash-border)]",
    description: "Carta nocturna ágil para alta rotación y eventos.",
    type: "mixed",
    categories: [
      { name: "Shots & Chupitos", products: [] },
      { name: "Jarras & Baldes", products: [] },
      { name: "Comida Nocturna", products: [] },
    ],
  },
];

export default function MenuTemplates({
  onMenuCreated,
  onCancel,
  onCreateEmpty,
}: MenuTemplatesProps) {
  const [selectedId, setSelectedId] = useState<string>("drinks");
  const [name, setName] = useState<string>("Coctelería & Bar");
  const [type, setType] = useState<"drink" | "food" | "mixed">("drink");
  const [mode, setMode] = useState<"template" | "blank">("template");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectTemplate = (tpl: TemplateDef) => {
    setMode("template");
    setSelectedId(tpl.id);
    setName(tpl.name);
    setType(tpl.type);
    setError(null);
  };

  const handleCreate = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Ingresa un nombre para la carta.");
      return;
    }

    setCreating(true);
    setError(null);
    try {
      const tpl = TEMPLATES.find((t) => t.id === selectedId);
      const created = await createMenu(
        {
          name: cleanName,
          description: mode === "template" && tpl ? tpl.description : "",
          type,
          active: true,
          isPublic: true,
          categories: mode === "template" && tpl ? tpl.categories : [],
        },
        { allowEmptyCategories: true }
      );
      onMenuCreated(created);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo crear la carta"
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="dash-panel w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="p-4 border-b border-[var(--dash-border)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] flex items-center justify-center shrink-0">
            <Layers size={16} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Crear nueva carta digital
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Elige una especialidad curada o comienza desde cero.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cerrar"
          className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
        >
          <X size={16} />
        </button>
      </div>

      {/* Body */}
      <div className="p-4 overflow-y-auto space-y-4">
        {/* Punto de partida */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setMode("template")}
            className={`p-3 rounded-xl border text-left transition-colors ${
              mode === "template"
                ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] hover:border-[var(--dash-text-muted)]/40"
            }`}
          >
            <div className="flex items-center gap-2">
              <Sparkles size={14} className="text-[var(--dash-gold-text)]" />
              <span className="text-xs font-semibold text-[var(--dash-text)]">
                Usar plantilla curada
              </span>
            </div>
            <p className="text-[11px] text-[var(--dash-text-muted)] mt-1">
              Grupos prediseñados según tu modelo de bar o restaurante.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onCreateEmpty) {
                setMode("blank");
              } else {
                setMode("blank");
              }
            }}
            className={`p-3 rounded-xl border text-left transition-colors ${
              mode === "blank"
                ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] hover:border-[var(--dash-text-muted)]/40"
            }`}
          >
            <div className="flex items-center gap-2">
              <Plus size={14} className="text-[var(--dash-text-secondary)]" />
              <span className="text-xs font-semibold text-[var(--dash-text)]">
                Carta en blanco
              </span>
            </div>
            <p className="text-[11px] text-[var(--dash-text-muted)] mt-1">
              Empieza limpia y define cada grupo a medida en el arquitecto.
            </p>
          </button>
        </div>

        {/* 6 especialidades curadas */}
        {mode === "template" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {TEMPLATES.map((tpl) => {
              const Icon = tpl.icon;
              const active = selectedId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`p-3.5 rounded-xl border text-left flex flex-col gap-2 transition-colors ${
                    active
                      ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] hover:border-[var(--dash-text-muted)]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${tpl.iconCls}`}
                    >
                      <Icon size={15} />
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)]">
                      {tpl.badge}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[var(--dash-text)]">
                      {tpl.name}
                    </p>
                    <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5 line-clamp-2">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-auto pt-1">
                    {tpl.categories.slice(0, 3).map((cat) => (
                      <span
                        key={cat.name}
                        className="px-1.5 py-0.5 rounded text-[10px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)]"
                      >
                        {cat.name}
                      </span>
                    ))}
                    {tpl.categories.length > 3 && (
                      <span className="text-[10px] text-[var(--dash-text-muted)] self-center">
                        +{tpl.categories.length - 3}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Configuración inicial */}
        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="tpl-menu-name"
              className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
            >
              Nombre de la carta
            </label>
            <input
              id="tpl-menu-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Carta Principal"
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
            />
          </div>

          <div>
            <label
              htmlFor="tpl-menu-type"
              className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
            >
              Tipo de servicio
            </label>
            <select
              id="tpl-menu-type"
              value={type}
              onChange={(e) =>
                setType(e.target.value as "drink" | "food" | "mixed")
              }
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
            >
              <option value="drink">Mixología / Bebidas</option>
              <option value="food">Restó / Gastronomía</option>
              <option value="mixed">Mixta (Bebidas + Comidas)</option>
            </select>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs text-[var(--dash-danger-text)]"
          >
            <AlertCircle size={14} />
            {error}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-[var(--dash-border)] flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={creating}
          onClick={handleCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-60"
        >
          {creating ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <ArrowRight size={14} />
          )}
          Crear y abrir en arquitecto
        </button>
      </div>
    </div>
  );
}
