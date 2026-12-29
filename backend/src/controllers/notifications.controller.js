import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import { ok, badRequest, notFound } from "../utils/response.js";
import { createNotificationAndEmit } from "../services/alertEngine.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

export const getNotifications = async (req, res) => {
  const { unreadOnly, category, limit = 50 } = req.query;
  const userId = req.user?._id || req.user?.id;
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 150);

  const filter = {};
  if (category && category !== "all") {
    filter.category = category;
  }
  if (unreadOnly === "true" && userId) {
    filter.readBy = { $ne: userId };
  }

  const [docs, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(safeLimit).lean(),
    userId
      ? Notification.countDocuments({ readBy: { $ne: userId } })
      : Notification.countDocuments({}),
  ]);

  const userIdStr = userId ? String(userId) : "";
  const notifications = docs.map((doc) => ({
    _id: String(doc._id),
    type: doc.type,
    category: doc.category,
    title: doc.title,
    message: doc.message,
    priority: doc.priority,
    link: doc.link || "",
    read: userIdStr ? (doc.readBy || []).some((id) => String(id) === userIdStr) : false,
    meta: doc.meta || {},
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  }));

  return ok(res, { notifications, unreadCount });
};

export const markNotificationRead = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const userId = req.user?._id || req.user?.id;
  const doc = await Notification.findByIdAndUpdate(
    id,
    { $addToSet: { readBy: userId } },
    { returnDocument: "after" }
  ).lean();

  if (!doc) return notFound(res, "Notificación no encontrada");

  const unreadCount = await Notification.countDocuments({ readBy: { $ne: userId } });
  return ok(res, { id, read: true, unreadCount });
};

export const markAllNotificationsRead = async (req, res) => {
  const userId = req.user?._id || req.user?.id;
  await Notification.updateMany(
    { readBy: { $ne: userId } },
    { $addToSet: { readBy: userId } }
  );
  return ok(res, { unreadCount: 0 }, "Todas las notificaciones fueron marcadas como leídas");
};

export const deleteNotification = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const deleted = await Notification.findByIdAndDelete(id).lean();
  if (!deleted) return notFound(res, "Notificación no encontrada");

  return ok(res, { id, deleted: true });
};

export const sendTestNotification = async (req, res) => {
  const created = await createNotificationAndEmit({
    type: "info",
    category: "system",
    title: "Prueba de notificaciones",
    message: "La campana lateral y la sincronización en tiempo real funcionan correctamente.",
    priority: "medium",
    link: "/settings",
    meta: { test: true, sound: true, by: req.user?.name || "Admin" },
  });

  return ok(res, { notification: created }, "Notificación de prueba enviada");
};
