"use client";

import { useState, useCallback, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Heart, ShoppingBag, Tag, UtensilsCrossed } from "lucide-react";

import { useMenu } from "@/hooks/useMenu";
import { usePromotions } from "@/hooks/usePromotions";
import { useFavorites } from "@/hooks/useFavorites";
import { useClienteStore } from "@/stores/useClienteStore";
import type { ProductPublicDTO } from "@/lib/types/api";

import { MenuHero } from "./components/MenuHero";
import { CategoryScroller } from "./components/CategoryScroller";
import { SearchBar } from "./components/SearchBar";
import { ProductCard } from "./components/ProductCard";
import { ProductDetailDrawer } from "./components/ProductDetailDrawer";
import { SkeletonGrid } from "./components/SkeletonGrid";
import { MenuEmptyState } from "./components/MenuEmptyState";
import { MenuErrorState } from "./components/MenuErrorState";
import { TableCodeGate } from "./components/TableCodeGate";
import { MenusShowcase } from "./components/MenusShowcase";
import { LiveOrderSidebar } from "./components/LiveOrderSidebar";
import styles from "./Carta.module.css";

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

function fmtPrice(n: number): string {
  return n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

function CartaContent() {
  const searchParams = useSearchParams();
  const menu = useMenu();
  const promos = usePromotions();
  const { isFavorite, favorites } = useFavorites();

  const cart = useClienteStore((s) => s.cart);
  const addToCart = useClienteStore((s) => s.addToCart);
  const tableCode = useClienteStore((s) => s.tableCode);
  const user = useClienteStore((s) => s.user);

  const [showFavs, setShowFavs] = useState(false);
  const [gateSkipped, setGateSkipped] = useState(false);

  const isLoggedIn = !!user;
  const hasTableSession = !!tableCode;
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
        productId: product.id,
        name: product.name,
        quantity: 1,
        notes: "",
        price: effectivePrice,
        originalPrice: listPrice,
        promoType: promo?.type,
        promoLabel: promo?.label,
        promoName: promo?.promoName,
      });
    },
    [addToCart, promos]
  );

  const handleOpenDetail = useCallback((p: ProductPublicDTO) => menu.selectProduct(p), [menu]);
  const handleCloseDetail = useCallback(() => menu.selectProduct(null), [menu]);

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

  const handleClearFilters = useCallback(() => {
    menu.setActiveCategory("all");
    menu.setSearchQuery("");
    setShowFavs(false);
  }, [menu]);

  const displayProducts = showFavs
    ? menu.products.filter((p) => p?.id && isFavorite(p.id))
    : menu.filteredProducts;

  const grouped = groupByCategory(displayProducts);

  const cartCount = cart.reduce((acc, l) => acc + l.quantity, 0);
  const twoForOneSavings = cart.reduce(
    (acc, l) =>
      l.promoType === "2X1" && l.quantity >= 2
        ? acc + Math.floor(l.quantity / 2) * l.price
        : acc,
    0
  );
  const cartSubtotal = Math.max(
    0,
    cart.reduce((acc, l) => acc + l.price * l.quantity, 0) - twoForOneSavings
  );

  if (showGate) {
    return (
      <TableCodeGate
        onUnlocked={() => { /* store actualizado en TableCodeGate */ }}
        onSkip={() => setGateSkipped(true)}
      />
    );
  }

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
  const topPromoImg =
    topPromo?.image ||
    topPromo?.applicableProducts?.find((p) => p?.image)?.image ||
    "";
  const topPromoBadge = topPromo
    ? topPromo.type === "PERCENT"
      ? `-${topPromo.value}%`
      : topPromo.type === "2X1"
        ? "2x1"
        : topPromo.type === "FLAT"
          ? `-$${topPromo.value}`
          : "PROMO"
    : null;

  return (
    <main className={styles.page}>
      <section className={styles.heroBanner}>
        <div className={styles.heroInner}>
          <div className={styles.heroLeft}>
            <span className={styles.heroEyebrow}>
              <UtensilsCrossed size={12} aria-hidden="true" /> Carta de Nebula
            </span>
            <h1 className={styles.heroTitle}>
              Nuestra <span className={styles.heroTitleGold}>Carta</span>
            </h1>
            <p className={styles.heroSubtitle}>
              {menu.totalCount} opciones disponibles en {menu.categories.length}{" "}
              {menu.categories.length === 1 ? "categoría" : "categorías"} para barra y cocina.
            </p>
          </div>

          {topPromo && (
            <div className={styles.heroPromoCard}>
              {topPromoImg && (
                <div className={styles.heroPromoMedia}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={topPromoImg}
                    alt={topPromo.name}
                    className={styles.heroPromoImg}
                    loading="lazy"
                  />
                </div>
              )}
              <div className={styles.heroPromoTop}>
                <span className={styles.heroPromoLabel}>
                  <Tag size={12} aria-hidden="true" /> Oferta activa hoy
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

      <MenusShowcase />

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
              <Link href="/cliente/login" className={styles.favPill}>
                <Heart size={13} className={styles.favHeart} aria-hidden="true" />
                <span>Favoritos</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className={styles.splitLayout} id="menu">
        <div className={styles.mainColumn}>
          {showFavs && displayProducts.length === 0 && (
            <div className={styles.favsEmpty}>
              <Heart size={32} className={styles.favsEmptyIcon} aria-hidden="true" />
              <p className={styles.favsEmptyText}>Todavía no guardaste favoritos</p>
              <p className={styles.favsEmptySub}>
                Tocá el corazón en cualquier producto de la carta para guardarlo.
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
                        {products.map((product) => (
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

      {/* Barra inferior fija en móvil cuando hay productos en la comanda */}
      {cartCount > 0 && (
        <Link href="/cliente/pedido" className={styles.mobileCartBar}>
          <span className={styles.mobileCartLeft}>
            <ShoppingBag size={17} aria-hidden="true" />
            <span>Ver comanda</span>
            <span className={styles.mobileCartCount}>{cartCount}</span>
          </span>
          <span className={styles.mobileCartRight}>
            <span>{fmtPrice(cartSubtotal)}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </span>
        </Link>
      )}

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
