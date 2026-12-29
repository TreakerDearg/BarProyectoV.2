import express from "express";
import { protect, authorizeRoles } from "../middlewares/auth.middleware.js";
import asyncHandler from "../middlewares/asyncHandler.js";
import {
  getAlertRules,
  getAlertRuleById,
  createAlertRule,
  updateAlertRule,
  toggleAlertRule,
  deleteAlertRule,
  testAlertRule,
  evaluateAllAlerts,
  getAlertTriggers,
  acknowledgeAlertTrigger,
  resolveAlertTrigger,
  getAlertStats,
} from "../controllers/alerts.controller.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("admin", "manager"));

// Stats & evaluation
router.get("/stats", asyncHandler(getAlertStats));
router.post("/evaluate", asyncHandler(evaluateAllAlerts));

// Triggers history
router.get("/triggers", asyncHandler(getAlertTriggers));
router.post("/triggers/:id/acknowledge", asyncHandler(acknowledgeAlertTrigger));
router.post("/triggers/:id/resolve", asyncHandler(resolveAlertTrigger));

// Rules CRUD
router.get("/rules", asyncHandler(getAlertRules));
router.post("/rules", asyncHandler(createAlertRule));
router.post("/rules/test", asyncHandler(testAlertRule));
router.get("/rules/:id", asyncHandler(getAlertRuleById));
router.put("/rules/:id", asyncHandler(updateAlertRule));
router.patch("/rules/:id/toggle", asyncHandler(toggleAlertRule));
router.delete("/rules/:id", asyncHandler(deleteAlertRule));

// Backwards-compatible aliases
router.get("/", asyncHandler(getAlertRules));
router.post("/", asyncHandler(createAlertRule));
router.post("/test", asyncHandler(testAlertRule));
router.put("/:id", asyncHandler(updateAlertRule));
router.delete("/:id", asyncHandler(deleteAlertRule));

export default router;
