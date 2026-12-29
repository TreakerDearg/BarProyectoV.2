import { Router } from "express";
import { protect, authorizeRoles } from "../middlewares/auth.middleware.js";
import asyncHandler from "../middlewares/asyncHandler.js";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  sendTestNotification,
} from "../controllers/notifications.controller.js";

const router = Router();

router.use(protect);

router.get("/", asyncHandler(getNotifications));
router.post("/read-all", asyncHandler(markAllNotificationsRead));
router.post("/test", authorizeRoles("admin", "manager"), asyncHandler(sendTestNotification));
router.patch("/:id/read", asyncHandler(markNotificationRead));
router.delete("/:id", authorizeRoles("admin", "manager"), asyncHandler(deleteNotification));

export default router;
