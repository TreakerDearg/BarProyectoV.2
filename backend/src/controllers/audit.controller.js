import ExcelJS from "exceljs";
import mongoose from "mongoose";
import ActivityLog from "../models/ActivityLog.js";
import { ok, badRequest } from "../utils/response.js";
import { logger } from "../config/logger.js";

function mapActivityTypeToAction(activityType) {
  const map = {
    login: "login",
    logout: "logout",
    identity_decision: "login",
    order_created: "create",
    order_completed: "update",
    order_cancelled: "delete",
    payment_processed: "create",
    inventory_updated: "update",
    discount_applied: "update",
    table_assigned: "update",
    menu_viewed: "update",
    recipe_accessed: "update",
    roulette_used: "update",
    permission_change: "update",
    settings_updated: "update",
  };
  return map[activityType] || "update";
}

function mapActivityTypeToEntity(activityType) {
  const map = {
    login: "Auth",
    logout: "Auth",
    identity_decision: "Auth",
    order_created: "Order",
    order_completed: "Order",
    order_cancelled: "Order",
    payment_processed: "Payment",
    inventory_updated: "Inventory",
    discount_applied: "Discount",
    table_assigned: "Table",
    menu_viewed: "Menu",
    recipe_accessed: "Recipe",
    roulette_used: "Roulette",
    permission_change: "User",
    settings_updated: "Settings",
  };
  return map[activityType] || "System";
}

function buildAuditFilter(query) {
  const { startDate, endDate, activityType, userId, userRole, shift, search } = query || {};
  const filter = {};

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(endDate))) {
        end.setHours(23, 59, 59, 999);
      }
      filter.createdAt.$lte = end;
    }
  }
  if (activityType && activityType !== "all") filter.activityType = activityType;
  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    filter.userId = new mongoose.Types.ObjectId(userId);
  }
  if (userRole) filter.userRole = userRole;
  if (shift) filter.shift = shift;
  if (search && String(search).trim()) {
    const safe = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { description: { $regex: safe, $options: "i" } },
      { userName: { $regex: safe, $options: "i" } },
      { activityType: { $regex: safe, $options: "i" } },
    ];
  }
  return filter;
}

export const exportAuditLogs = async (req, res) => {
  try {
    const filter = buildAuditFilter(req.query);
    const logs = await ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(2000)
      .lean();

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Auditoría");

    worksheet.columns = [
      { header: "Fecha", key: "timestamp", width: 22 },
      { header: "Acción", key: "action", width: 14 },
      { header: "Módulo", key: "entity", width: 14 },
      { header: "Evento", key: "activityType", width: 20 },
      { header: "Usuario", key: "userName", width: 22 },
      { header: "Rol", key: "userRole", width: 14 },
      { header: "Descripción", key: "description", width: 50 },
      { header: "Metadatos", key: "metadata", width: 35 },
    ];

    worksheet.getRow(1).font = { bold: true, size: 11 };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFEFE6C8" },
    };

    for (const log of logs) {
      worksheet.addRow({
        timestamp: log.createdAt ? new Date(log.createdAt).toLocaleString("es-AR") : "",
        action: mapActivityTypeToAction(log.activityType),
        entity: mapActivityTypeToEntity(log.activityType),
        activityType: log.activityType || "",
        userName: log.userName || "",
        userRole: log.userRole || "",
        description: log.description || "",
        metadata: log.metadata ? JSON.stringify(log.metadata) : "",
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=auditoria-${new Date().toISOString().split("T")[0]}.xlsx`
    );

    logger.info(`[Audit] Exportados ${logs.length} registros reales a Excel`);
    return res.send(buffer);
  } catch (error) {
    logger.error("[Audit] Error exporting audit logs:", error);
    return badRequest(res, "Error al exportar registros de auditoría");
  }
};

export const getAuditLogs = async (req, res) => {
  try {
    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const filter = buildAuditFilter(req.query);

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ActivityLog.countDocuments(filter),
    ]);

    const mapped = logs.map((log) => ({
      id: log._id.toString(),
      action: mapActivityTypeToAction(log.activityType),
      entity: mapActivityTypeToEntity(log.activityType),
      activityType: log.activityType,
      entityId: log.orderId?.toString() || log.tableId?.toString() || undefined,
      userId: log.userId?.toString() || "",
      userName: log.userName || "Sistema",
      userRole: log.userRole || "",
      timestamp: log.createdAt,
      description: log.description || "",
      shift: log.shift,
      metadata: log.metadata || {},
      ipAddress: log.metadata?.ip || undefined,
    }));

    return ok(res, {
      logs: mapped,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    logger.error("[Audit] Error fetching audit logs:", error);
    return badRequest(res, "Error al obtener logs de auditoría");
  }
};

export const clearAuditLogs = async (req, res) => {
  try {
    const { beforeDate } = req.body || {};
    if (!beforeDate) {
      return badRequest(res, "Debes indicar una fecha límite (beforeDate) para depurar");
    }

    const cutoff = new Date(beforeDate);
    if (Number.isNaN(cutoff.getTime())) {
      return badRequest(res, "Fecha inválida");
    }

    const result = await ActivityLog.deleteMany({ createdAt: { $lt: cutoff } });

    await ActivityLog.create({
      userId: req.user?._id || req.user?.id || undefined,
      userName: req.user?.name || req.user?.email || "Admin",
      userRole: req.user?.role || "admin",
      activityType: "settings_updated",
      description: `Depuración de auditoría: ${result.deletedCount} registros anteriores a ${cutoff.toISOString().split("T")[0]}`,
    }).catch(() => {});

    logger.info(`[Audit] ${result.deletedCount} logs depurados anteriores a ${beforeDate}`);
    return ok(res, { deletedCount: result.deletedCount }, `Se eliminaron ${result.deletedCount} registros`);
  } catch (error) {
    logger.error("[Audit] Error clearing audit logs:", error);
    return badRequest(res, "Error al depurar registros de auditoría");
  }
};
