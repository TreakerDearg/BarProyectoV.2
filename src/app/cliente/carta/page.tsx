"use client";

import { useState, useCallback, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Heart, Sparkles, Tag } from "lucide-react";

import { useMenu }       from "@/hooks/useMenu";
import { usePromotions } from "@/hooks/usePromotions";
import { useFavorites }  from "@/hooks/useFavorites";
import { useClienteStore } from "@/stores/useClienteStore";
import type { ProductPublicDTO } from "@/lib/types/api";

import { MenuHero }            from "./components/MenuHero";
import { CategoryScroller }    from "./components/CategoryScroller";
import { SearchBar }           from "./components/SearchBar";
import { ProductCard }         from "./components/ProductCard";
import { ProductDetailDrawer } from "./components/ProductDetailDrawer";
import { SkeletonGrid }        from "./components/SkeletonGrid";
import { MenuEmptyState }      from "./components/MenuEmptyState";
import { MenuErrorState }      from "./components/MenuErrorState";
import { TableCodeGate }       from "./components/TableCodeGate";
import { MenusShowcase }       from "./components/MenusShowcase";
import { LiveOrderSidebar }    from "./components/LiveOrderSidebar";
import styles from "./Carta.module.css";

// ── Helpers ───────────────────────────────────────────────────────

function groupByCategory(
  products: ProductPublicDTO[]
): { category: string; products: ProductPublicDTO[] }[] {
  const map = new Map<string, ProductPublicDTO[]>();
  for (const p of products) {
    const cat = p.category?.trim() || "Otros";
    map.set(cat, [...(map.get(cat) ?? []), p]);
  }
  return Array.from(map.entries()).map(([category, products]) => ({
    category,
    products,
  }));
}

// ── Página ────────────────────────────────────────────────────────

function CartaContent() {
  const searchParams = useSearchParams();
  const menu  = useMenu();
  const promos = usePromotions();
  const { isFavorite, favorites, loading: favsLoading } = useFavorites();

  // Carrito
  const cart       = useClienteStore((s) => s.cart);
  const addToCart  = useClienteStore((s) => s.addToCart);
  const tableCode  = useClienteStore((s) => s.tableCode);
  const user       = useClienteStore((s) => s.user);

  // Modo favoritos
  const [showFavs, setShowFavs]   = useState(false);
  // Control del gate: true = omitir gate aunque no haya tableCode
  const [gateSkipped, setGateSkipped] = useState(false);

  const isLoggedIn        = !!user;
  const hasTableSession   = !!tableCode;
  // Mostrar gate solo si el usuario está autenticado y no tiene código de mesa
  const showGate = isLoggedIn && !hasTableSession && !gateSkipped;
  const requestedFavorites = searchParams.get("filter") === "favorites";

  useEffect(() => {
    if (!requestedFavorites) return;
    setShowFavs(true);
    menu.setActiveCategory("all");
    menu.setSearchQuery("");
  }, [requestedFavorites, menu.setActiveCategory, menu.setSearchQuery]);

  const getCartQty = (productId: string) =>
    cart.find((l) => l.productId === productId)?.quantity ?? 0;

  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = useCallback(
    (product: ProductPublicDTO) => {
      const listPrice = product.multiplierPrice ?? product.price;
      const promo = promos.getProductPromotion(product, listPrice);
      const effectivePrice = promo?.promoPrice ?? product.dynamicPrice ?? product.price;

      addToCart({
        productId:     product.id,
        name:          product.name,
        quantity:      1,
        notes:         "",
        price:         effectivePrice,
        originalPrice: listPrice,
        promoType:     promo?.type,
        promoLabel:    promo?.label,
        promoName:     promo?.promoName,
      });
    },
    [addToCart, promos]
  );

  const handleOpenDetail  = useCallback((p: ProductPublicDTO) => menu.selectProduct(p),  [menu]);
  const handleCloseDetail = useCallback(() => menu.selectProduct(null),                  [menu]);

  const handleAddFromDetail = useCallback(
    (product: ProductPublicDTO) => {
      setIsAdding(true);
      handleAdd(product);
      setTimeout(() => {
        setIsAdding(false);
        menu.selectProduct(null);
      }, 600);
    },
    [handleAdd, menu]
  );

  const handlePromoProductClick = useCallback(
    (productId: string) => {
      const p = menu.products.find((x) => x.id === productId);
      if (p) menu.selectProduct(p);
    },
    [menu]
  );

  const handleClearFilters = useCallback(() => {
    menu.setActiveCategory("all");
    menu.setSearchQuery("");
    setShowFavs(false);
  }, [menu]);

  // ── Productos a mostrar: normales o favoritos ─────────────────
  const displayProducts = showFavs
    ? menu.products.filter((p) => p?.id && isFavorite(p.id))
    : menu.filteredProducts;

  const grouped = groupByCategory(displayProducts);

  // ── Gate ───────────────────────────────────────────────────────
  if (showGate) {
    return (
      <TableCodeGate
        onUnlocked={() => { /* store ya se actualizó en el componente */ }}
        onSkip={() => setGateSkipped(true)}
      />
    );
  }

  // ── Loading / Error ────────────────────────────────────────────
  if (menu.loading) {
    return (
      <main className={styles.page}>
        <MenuHero totalProducts={0} totalCategories={0} />
        <div className={styles.skeletonSection}>
          <SkeletonGrid />
        </div>
      </main>
    );
  }

  if (menu.error) {
    return (
      <main className={styles.page}>
        <MenuHero totalProducts={0} totalCategories={0} />
        <MenuErrorState onRetry={menu.retry} />
      </main>
    );
  }

  const topPromo = !promos.loading && promos.promotions.length > 0 ? promos.promotions[0] : null;
  const topPromoBadge = topPromo
    ? topPromo.type === "PERCENT"
      ? `-${topPromo.value}%`
      : topPromo.type === "2X1"
      ? "2×1"
      : topPromo.type === "FLAT"
      ? `-$${topPromo.value}`
      : "PROMO"
    : null;

  // ── Render ────────────────────────────────────────────────────
  return (
    <main className={styles.page}>
      {/* 1. Banner Editorial: Título a la izquierda + Promo activa a la derecha */}
      <section className={styles.heroBanner}>
        <div className={styles.heroInner}>
          <div className={styles.heroLeft}>
            <span className={styles.heroEyebrow}>
              <Sparkles size={12} /> Carta de Nebula
            </span>
            <h1 className={styles.heroTitle}>
              Nuestra <span className={styles.heroTitleGold}>Carta</span>
            </h1>
            <p className={styles.heroSubtitle}>
              Descubrí lo que preparamos para vos esta noche: {menu.totalCount} opciones disponibles en {menu.categories.length} categorías.
            </p>
          </div>

          {topPromo && (
            <div className={styles.heroPromoCard}>
              <div className={styles.heroPromoTop}>
                <span className={styles.heroPromoLabel}>
                  <Tag size={12} /> Oferta activa hoy
                </span>
                {topPromoBadge && (
                  <span className={styles.heroPromoBadge}>{topPromoBadge}</span>
                )}
              </div>
              <h2 className={styles.heroPromoTitle}>{topPromo.name}</h2>
              {topPromo.description && (
                <p className={styles.heroPromoDesc}>{topPromo.description}</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 2. Menús creados en el sistema */}
      <MenusShowcase />

      {/* 3. Barra de Filtros Limpia (2 filas separadas, sin superposición) */}
      <div className={styles.filterBar}>
        <div className={styles.filterInner}>
          <div className={styles.controlsRow}>
            <SearchBar
              query={menu.searchQuery}
              onQueryChange={menu.setSearchQuery}
              sortBy={menu.sortBy}
              onSortChange={menu.setSortBy}
              resultCount={menu.filteredProducts.length}
            />
          </div>

          <div className={styles.categoriesRow}>
            <div className={styles.categoriesScrollerWrap}>
              <CategoryScroller
                categories={menu.categories}
                activeCategory={showFavs ? "__favs__" : menu.activeCategory}
                onSelect={(cat) => {
                  setShowFavs(false);
                  menu.setActiveCategory(cat);
                }}
                totalCount={menu.totalCount}
              />
            </div>

            {isLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  setShowFavs((v) => !v);
                  if (!showFavs) {
                    menu.setActiveCategory("all");
                    menu.setSearchQuery("");
                  }
                }}
                className={`${styles.favPill} ${showFavs ? styles.favPillActive : ""}`}
                aria-pressed={showFavs}
                aria-label="Mostrar mis favoritos"
              >
                <Heart size={13} className={showFavs ? styles.favHeartFilled : styles.favHeart} />
                <span>Mis favoritos</span>
                {favorites.length > 0 && (
                  <span className={styles.favCount}>{favorites.length}</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                className={styles.favPill}
                onClick={() => setShowFavs(false)}
                aria-label="Iniciar sesión para usar favoritos"
              >
                <Heart size={13} className={styles.favHeart} />
                <span>Favoritos al iniciar sesión</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. Cuerpo Split 70 / 30: Catálogo izquierda + Comanda Sidebar derecha */}
      <div className={styles.splitLayout} id="menu">
        <div className={styles.mainColumn}>
          {showFavs && displayProducts.length === 0 && (
            <div className={styles.favsEmpty}>
              <Heart size={32} className={styles.favsEmptyIcon} aria-hidden="true" />
              <p className={styles.favsEmptyText}>Todavía no guardaste favoritos</p>
              <p className={styles.favsEmptySub}>
                Tocá el corazón en cualquier producto de la carta para guardarlo
              </p>
              <button
                type="button"
                onClick={() => setShowFavs(false)}
                className={styles.favsEmptyBtn}
              >
                Ver carta completa
              </button>
            </div>
          )}

          {!showFavs && !menu.hasResults && (
            <MenuEmptyState
              isFiltered={menu.isFiltered}
              searchQuery={menu.searchQuery}
              onClearFilters={handleClearFilters}
              onRetry={menu.retry}
            />
          )}

          {(showFavs ? displayProducts.length > 0 : menu.hasResults) && (
            <>
              {!showFavs && menu.activeCategory === "all" && !menu.searchQuery ? (
                <div className={styles.groupedView}>
                  {grouped.map(({ category, products }) => (
                    <section key={category} className={styles.categorySection}>
                      <div className={styles.categoryHeader}>
                        <h2 className={styles.categoryHeading}>{category}</h2>
                        <span className={styles.categoryCount}>
                          {products.length} {products.length === 1 ? "opción" : "opciones"}
                        </span>
                      </div>
                      <div className={styles.grid}>
                        {products.map((product, idx) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            panoramic={idx === 0}
                            promotion={promos.getProductPromotion(
                              product,
                              product.multiplierPrice ?? product.price
                            )}
                            cartQty={getCartQty(product.id)}
                            onAdd={handleAdd}
                            onOpenDetail={handleOpenDetail}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <div className={styles.flatView}>
                  {showFavs && (
                    <p className={styles.resultCount} aria-live="polite">
                      {displayProducts.length} favorito{displayProducts.length !== 1 ? "s" : ""}
                    </p>
                  )}
                  {!showFavs && menu.searchQuery.trim() && (
                    <p className={styles.resultCount} aria-live="polite">
                      {displayProducts.length}{" "}
                      {displayProducts.length === 1 ? "resultado" : "resultados"}
                      {` para "${menu.searchQuery}"`}
                    </p>
                  )}
                  <div className={styles.grid}>
                    {displayProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        promotion={promos.getProductPromotion(
                          product,
                          product.multiplierPrice ?? product.price
                        )}
                        cartQty={getCartQty(product.id)}
                        onAdd={handleAdd}
                        onOpenDetail={handleOpenDetail}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className={styles.sidebarColumn}>
          <LiveOrderSidebar />
        </div>
      </div>

      {/* Drawer de detalle */}
      <ProductDetailDrawer
        product={menu.selectedProduct}
        promotion={
          menu.selectedProduct
            ? promos.getProductPromotion(
                menu.selectedProduct,
                menu.selectedProduct.multiplierPrice ?? menu.selectedProduct.price
              )
            : null
        }
        cartQty={menu.selectedProduct ? getCartQty(menu.selectedProduct.id) : 0}
        isAdding={isAdding}
        onAdd={handleAddFromDetail}
        onClose={handleCloseDetail}
      />
    </main>
  );
}

export default function CartaPage() {
  return (
    <Suspense fallback={<SkeletonGrid />}>
      <CartaContent />
    </Suspense>
  );
}
