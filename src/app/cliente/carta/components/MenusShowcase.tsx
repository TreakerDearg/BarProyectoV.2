"use client";

import { useEffect, useState } from "react";
import { BookOpen, ArrowRight, Sparkles } from "lucide-react";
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
      <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 pb-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F0B429]/15 border border-[#F0B429]/30 flex items-center justify-center text-[#F0B429]">
              <BookOpen size={16} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#F8FAFC] leading-tight">
                Menús de la Casa
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Elegí un menú para ver todas las opciones que ofrece
              </p>
            </div>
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
                className="group text-left p-4 rounded-xl bg-[#0F141C] border border-white/10 hover:border-[#F0B429]/50 transition-all flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#F0B429]">
                    <Sparkles size={11} />
                    <span>{menu.type || "Menú Especial"}</span>
                  </div>

                  <h3 className="text-base font-bold text-[#F8FAFC] group-hover:text-[#F0B429] transition-colors">
                    {menu.name}
                  </h3>

                  {menu.description && (
                    <p className="text-xs text-[#94A3B8] line-clamp-2 leading-relaxed">
                      {menu.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs">
                  <span className="text-[#94A3B8]">
                    {menu.categories?.length ?? 0} secciones · {totalItems} opciones
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#F0B429] group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
                    Ver menú <ArrowRight size={13} />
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
