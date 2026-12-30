import api from "../../../services/api";
import type { Promotion } from "../types/promotion";

/* =========================================================
   SAFE WRAPPER  (mismo patrón que reservationService)
========================================================= */
const safeRequest = async <T>(promise: Promise<{ data?: T } | T>): Promise<T> => {
  try {
    const res = await promise;
    // api.ts ya devuelve response.data; si tiene { data } anidado, lo desenvuelve
    const payload =
      res && typeof res === "object" && "data" in res && res.data !== undefined
        ? res.data
        : res;
    return payload as T;
  } catch (error: unknown) {
    const err = error as {
      message?: string;
      response?: { data?: { message?: string } };
    };
    const msg =
      err?.message ||
      err?.response?.data?.message ||
      "Error inesperado en promociones";
    throw new Error(msg);
  }
};

/* =========================================================
   GET ALL
========================================================= */
export const getPromotions = async (): Promise<Promotion[]> => {
  const list = await safeRequest<Promotion[]>(api.get("/promotions"));
  return Array.isArray(list) ? list : [];
};

/* =========================================================
   CREATE
========================================================= */
export const createPromotion = async (
  data: Omit<Promotion, "_id" | "createdAt" | "updatedAt" | "createdBy">,
  imageFile?: File | null
): Promise<Promotion> => {
  if (imageFile instanceof File) {
    const fd = new FormData();
    fd.append("data", JSON.stringify(data));
    fd.append("image", imageFile);
    return safeRequest<Promotion>(api.post("/promotions", fd));
  }
  return safeRequest<Promotion>(api.post("/promotions", data));
};

/* =========================================================
   UPDATE  (PUT /:id)
========================================================= */
export const updatePromotion = async (
  id: string,
  data: Partial<Omit<Promotion, "_id" | "createdAt" | "updatedAt" | "createdBy">>,
  imageFile?: File | null
): Promise<Promotion> => {
  if (imageFile instanceof File) {
    const fd = new FormData();
    fd.append("data", JSON.stringify(data));
    fd.append("image", imageFile);
    return safeRequest<Promotion>(api.put(`/promotions/${id}`, fd));
  }
  return safeRequest<Promotion>(api.put(`/promotions/${id}`, data));
};

/* =========================================================
   TOGGLE ACTIVE  (PATCH /:id/toggle)
========================================================= */
export const togglePromotion = async (
  id: string
): Promise<Partial<Promotion> & { isActive: boolean }> => {
  return safeRequest<Partial<Promotion> & { isActive: boolean }>(
    api.patch(`/promotions/${id}/toggle`)
  );
};

/* =========================================================
   DELETE
========================================================= */
export const deletePromotion = async (id: string): Promise<void> => {
  await safeRequest<void>(api.delete(`/promotions/${id}`));
};

/* =========================================================
   TRIGGER EXPRESS HAPPY HOUR
========================================================= */
export const triggerExpressHappyHour = async (params?: {
  durationMinutes?: number;
  discountPercent?: number;
}): Promise<Promotion> => {
  return safeRequest<Promotion>(
    api.post("/promotions/express-happy-hour", params || {})
  );
};
