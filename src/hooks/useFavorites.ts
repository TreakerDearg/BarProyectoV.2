"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useClienteStore } from "@/stores/useClienteStore";
import {
  getMyFavorites,
  addFavorite as apiAddFavorite,
  removeFavorite as apiRemoveFavorite,
} from "@/lib/api/bartender";
import type { ProductPublicDTO } from "@/lib/types/api";

interface UseFavoritesReturn {
  favorites:      ProductPublicDTO[];
  favoriteIds:    Set<string>;
  loading:        boolean;
  isFavorite:     (productId: string) => boolean;
  toggleFavorite: (productId: string) => Promise<void>;
}

/**
 * useFavorites
 * Mantiene el listado de favoritos del usuario autenticado.
 *
 * IMPORTANTE: el backend devuelve _id (Mongoose), pero ProductPublicDTO usa id.
 * La normalización se hace en getMyFavorites() dentro de bartender.ts.
 * Aquí solo asumimos que todos los objetos tienen `id: string` válido.
 */
// Caché de módulo compartida para evitar N peticiones simultáneas (1 por ProductCard)
let cachedToken: string | null = null;
let cachedFavoritesList: ProductPublicDTO[] | null = null;
let cachedPromise: Promise<ProductPublicDTO[]> | null = null;
let authRejectedForToken = false;
const listeners = new Set<(list: ProductPublicDTO[]) => void>();

function broadcastFavorites(list: ProductPublicDTO[]) {
  cachedFavoritesList = list;
  listeners.forEach((fn) => fn(list));
}

export function useFavorites(): UseFavoritesReturn {
  const user  = useClienteStore((s) => s.user);
  const token = useClienteStore((s) => s.token);

  const [favorites, setFavorites] = useState<ProductPublicDTO[]>(
    () => (token && cachedToken === token && cachedFavoritesList ? cachedFavoritesList : [])
  );
  const [loading, setLoading] = useState(false);

  const isAuthenticated = !!token && !!user;

  useEffect(() => {
    listeners.add(setFavorites);
    return () => {
      listeners.delete(setFavorites);
    };
  }, []);

  // ── Cargar favoritos una única vez por token activo ───────────
  useEffect(() => {
    if (!isAuthenticated || !token) {
      cachedToken = null;
      cachedFavoritesList = null;
      cachedPromise = null;
      authRejectedForToken = false;
      setFavorites([]);
      return;
    }

    if (cachedToken !== token) {
      cachedToken = token;
      cachedFavoritesList = null;
      cachedPromise = null;
      authRejectedForToken = false;
    }

    if (authRejectedForToken) {
      setFavorites([]);
      return;
    }

    if (cachedFavoritesList !== null) {
      setFavorites(cachedFavoritesList);
      return;
    }

    let active = true;
    setLoading(true);

    if (!cachedPromise) {
      cachedPromise = getMyFavorites()
        .then((data) => {
          const clean = Array.isArray(data) ? data.filter((f) => !!f?.id) : [];
          broadcastFavorites(clean);
          return clean;
        })
        .catch(() => {
          authRejectedForToken = true;
          broadcastFavorites([]);
          return [];
        })
        .finally(() => {
          cachedPromise = null;
        });
    }

    cachedPromise.then((list) => {
      if (active) {
        setFavorites(list);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated, token]);

  // Memoizar el Set para evitar recalcular en cada render
  const favoriteIds = useMemo(
    () => new Set(favorites.map((f) => f.id).filter(Boolean)),
    [favorites]
  );

  const isFavorite = useCallback(
    (productId: string) => favoriteIds.has(productId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!isAuthenticated) return;

      const wasFav = favoriteIds.has(productId);

      // Optimistic update — usamos un placeholder mínimo válido
      if (wasFav) {
        setFavorites((prev) => prev.filter((f) => f.id !== productId));
      } else {
        setFavorites((prev) => [
          ...prev,
          { id: productId, name: "", description: "", price: 0, dynamicPrice: 0,
            image: "", type: "drink", drinkStyle: "classic", available: true,
            featured: false, category: "", tags: [], dietaryRestrictions: [] } satisfies ProductPublicDTO,
        ]);
      }

      try {
        if (wasFav) {
          await apiRemoveFavorite(productId);
        } else {
          await apiAddFavorite(productId);
          // Recargar para obtener los datos completos del producto
          const updated = await getMyFavorites();
          setFavorites(updated.filter((f) => !!f?.id));
        }
      } catch {
        // Revertir si falla
        if (wasFav) {
          // Al revertir, volvemos a cargar desde el servidor (más seguro que replicar el objeto)
          getMyFavorites()
            .then((data) => setFavorites(data.filter((f) => !!f?.id)))
            .catch(() => {});
        } else {
          setFavorites((prev) => prev.filter((f) => f.id !== productId));
        }
      }
    },
    [favoriteIds, isAuthenticated]
  );

  return { favorites, favoriteIds, loading, isFavorite, toggleFavorite };
}
