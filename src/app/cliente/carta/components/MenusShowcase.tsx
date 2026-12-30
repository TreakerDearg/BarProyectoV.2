"use client";

import { useEffect, useState } from "react";
import { BookOpen, ArrowRight } from "lucide-react";
import { getPublicMenus } from "@/lib/api/bartender";
import type { PublicMenu } from "@/lib/types/api";
import { MenuDetailModal } from "./MenuDetailModal";

export function MenusShowcase() {
  const [menus, setMenus] = useState<PublicMenu[]>([]);
  const [selectedMenu, setSelectedMenu] = useState<PublicMenu | null>(null);

  useEffect(() => {
    let alive = true;
    getPublicMenus({ hideUnavailable: true })
      .then((data) => {
        if (alive && Array.isArray(data)) {
          setMenus(data);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (menus.length === 0) return null;

  return (
    <>
      <section className="w-full max-w-[1280px] mx-auto px-5 md:px-8 pt-6 pb-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-[10px] bg-[var(--gold-soft)] border border-[var(--border-gold)] flex items-center justify-center text-[var(--gold-light)] shrink-0">
            <BookOpen size={16} aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-[var(--font-display)] text-lg md:text-xl font-normal text-[var(--text)] leading-tight">
              Cartas de la Casa
            </h2>
            <p className="text-xs text-[var(--text-dim)]">
              Elegí una carta temática para recorrer sus secciones
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {menus.map((menu) => {
            const totalItems =
              menu.categories?.reduce(
                (acc, c) => acc + (c.products?.filter((p) => p.product)?.length ?? 0),
                0
              ) ?? 0;

            return (
              <button
                key={menu._id}
                type="button"
                onClick={() => setSelectedMenu(menu)}
                className="group text-left p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] hover:border-[var(--border-gold)] transition-colors flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--gold-light)]">
                    <span>{menu.type || "Carta Especial"}</span>
                  </div>

                  <h3 className="font-[var(--font-display)] text-lg font-normal text-[var(--text)] group-hover:text-[var(--gold-light)] transition-colors capitalize">
                    {menu.name}
                  </h3>

                  {menu.description && (
                    <p className="text-xs text-[var(--text-dim)] line-clamp-2 leading-relaxed">
                      {menu.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-[var(--border)] text-xs">
                  <span className="text-[var(--text-muted)] tabular-nums">
                    {menu.categories?.length ?? 0} secciones · {totalItems} opciones
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--gold-light)] whitespace-nowrap">
                    Ver carta <ArrowRight size={13} aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <MenuDetailModal
        menu={selectedMenu}
        onClose={() => setSelectedMenu(null)}
      />
    </>
  );
}
