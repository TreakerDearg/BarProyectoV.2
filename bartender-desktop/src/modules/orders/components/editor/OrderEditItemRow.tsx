import { MessageSquare, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import type { Menu } from "../../../menus/types/menu";
import type { Product } from "../../../../types/product";
import { formatNaturalTitle } from "../../utils/orderFormatters";

export interface EditableOrderItem {
  _id?: string;
  product?: string;
  menu?: string;
  name: string;
  quantity: number;
  price: number;
  type: "drink" | "food" | "menu";
  status?: string;
  notes?: string;
}

interface OrderEditItemRowProps {
  item: EditableOrderItem;
  isReplacing: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  filteredProducts: Product[];
  filteredMenus: Menu[];
  onStartReplace: () => void;
  onReplaceProduct: (p: Product) => void;
  onReplaceMenu: (m: Menu) => void;
  onUpdateQty: (qty: number) => void;
  onUpdateNotes: (notes: string) => void;
  onRemove: () => void;
}

export default function OrderEditItemRow({
  item,
  isReplacing,
  search,
  onSearchChange,
  filteredProducts,
  filteredMenus,
  onStartReplace,
  onReplaceProduct,
  onReplaceMenu,
  onUpdateQty,
  onUpdateNotes,
  onRemove,
}: OrderEditItemRowProps) {
  const typeLabel =
    item.type === "menu" ? "Menú" : item.type === "food" ? "Cocina" : "Barra";

  return (
    <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {isReplacing ? (
            <div className="space-y-2">
              <input
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar producto o menú para reemplazar..."
                autoFocus
                className="h-9 w-full rounded-lg border border-[var(--dash-accent)] bg-[var(--dash-surface)] px-3 text-sm text-[var(--dash-text)] focus:outline-none"
              />
              {search && (
                <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] p-1.5 dash-scrollbar">
                  {filteredProducts.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => onReplaceProduct(p)}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)]"
                    >
                      <span>{formatNaturalTitle(p.name)}</span>
                      <span className="dash-tabular text-[var(--dash-gold-text)]">
                        ${p.price}
                      </span>
                    </button>
                  ))}
                  {filteredMenus.map((m) => (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() => onReplaceMenu(m)}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-[var(--dash-gold-text)] hover:bg-[var(--dash-surface-hover)]"
                    >
                      <span>Menú: {formatNaturalTitle(m.name)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <h4 className="text-sm font-bold text-[var(--dash-text)] truncate">
                {formatNaturalTitle(item.name)}
              </h4>
              <p className="mt-0.5 text-xs text-[var(--dash-text-muted)] dash-tabular">
                {typeLabel} ·{" "}
                <span className="font-semibold text-[var(--dash-gold-text)]">
                  ${item.price.toLocaleString("es-AR")}
                </span>{" "}
                c/u
              </p>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onStartReplace}
            title="Cambiar producto"
            aria-label="Cambiar producto"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-gold-text)]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onUpdateQty(item.quantity - 1)}
            aria-label="Disminuir cantidad"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-danger-text)]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <span className="w-6 text-center text-sm font-bold text-[var(--dash-text)] dash-tabular">
            {item.quantity}
          </span>

          <button
            type="button"
            onClick={() => onUpdateQty(item.quantity + 1)}
            aria-label="Aumentar cantidad"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-success-text)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onRemove}
            title="Quitar ítem"
            aria-label="Quitar ítem"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--dash-text-muted)]" />
        <input
          type="text"
          value={item.notes ?? ""}
          onChange={(e) => onUpdateNotes(e.target.value)}
          placeholder="Modificación especial (sin hielo, punto de cocción...)"
          className="h-8 flex-1 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] px-3 text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)] focus:outline-none"
        />
      </div>
    </div>
  );
}
