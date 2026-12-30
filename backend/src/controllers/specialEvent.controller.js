import mongoose from "mongoose";
import SpecialEvent, {
  CATEGORY_DEFAULT_COLOR,
  EVENT_CATEGORIES,
  EVENT_COLOR_KEYS,
  EVENT_MODES,
} from "../models/SpecialEvent.js";
import { logger } from "../config/logger.js";
import { ok, created, badRequest, notFound } from "../utils/response.js";
import { getIO } from "../socket/index.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const isISODate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");
const isTime = (value) => /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value || "");
const isHexColor = (value) => !value || /^#[0-9a-fA-F]{6}$/.test(value);

const emitSpecialEvent = (eventName, payload) => {
  try {
    const io = getIO();
    if (io) {
      io.emit(eventName, payload);
    }
  } catch (err) {
    logger.warn(`[SpecialEvent] No se pudo emitir socket ${eventName}: ${err.message}`);
  }
};

export const getSpecialEvents = async (req, res) => {
  const { startDate, endDate, category, isActive } = req.query;
  const filter = {};

  if (typeof isActive === "string") {
    if (isActive === "true") filter.isActive = true;
    else if (isActive === "false") filter.isActive = false;
  }

  if (category && EVENT_CATEGORIES.includes(category)) {
    filter.category = category;
  }

  if (startDate && isISODate(startDate)) {
    filter.endDate = { $gte: startDate };
  }
  if (endDate && isISODate(endDate)) {
    filter.startDate = { $lte: endDate };
  }

  const events = await SpecialEvent.find(filter)
    .populate("assignedEmployees", "name role station avatar")
    .sort({ startDate: 1, startTime: 1 })
    .lean();

  return ok(res, events);
};

export const createSpecialEvent = async (req, res) => {
  const {
    title,
    category = "general",
    colorKey,
    customColor = "",
    startDate,
    endDate,
    startTime = "20:00",
    endTime = "05:00",
    mode = "add",
    minEmployees = 2,
    maxEmployees = 8,
    assignedEmployees = [],
    notes = "",
  } = req.body || {};

  const trimmedTitle = String(title || "").trim();
  if (!trimmedTitle) {
    return badRequest(res, "El título del evento es obligatorio");
  }

  const finalStartDate = String(startDate || "");
  const finalEndDate = String(endDate || finalStartDate);
  if (!isISODate(finalStartDate) || !isISODate(finalEndDate)) {
    return badRequest(res, "Las fechas deben tener formato YYYY-MM-DD");
  }
  if (finalEndDate < finalStartDate) {
    return badRequest(res, "La fecha de fin debe ser igual o posterior a la de inicio");
  }
  if (!isTime(startTime) || !isTime(endTime)) {
    return badRequest(res, "El horario debe tener formato HH:MM");
  }
  if (!EVENT_CATEGORIES.includes(category)) {
    return badRequest(res, "Categoría de evento inválida");
  }
  const finalColorKey = EVENT_COLOR_KEYS.includes(colorKey)
    ? colorKey
    : CATEGORY_DEFAULT_COLOR[category] || "emerald";
  const finalCustomColor = String(customColor || "").trim();
  if (!isHexColor(finalCustomColor)) {
    return badRequest(res, "Color personalizado inválido (usa formato #RRGGBB)");
  }
  if (!EVENT_MODES.includes(mode)) {
    return badRequest(res, "Modo de evento inválido (usa replace o add)");
  }

  const minEmp = Math.max(1, Number(minEmployees) || 1);
  const maxEmp = Math.max(minEmp, Number(maxEmployees) || minEmp);
  const validEmployees = Array.isArray(assignedEmployees)
    ? [...new Set(assignedEmployees.filter(isValidId).map(String))]
    : [];

  const event = await SpecialEvent.create({
    title: trimmedTitle,
    category,
    colorKey: finalColorKey,
    customColor: finalCustomColor,
    startDate: finalStartDate,
    endDate: finalEndDate,
    startTime,
    endTime,
    mode,
    minEmployees: minEmp,
    maxEmployees: maxEmp,
    assignedEmployees: validEmployees,
    notes: String(notes || "").trim().slice(0, 400),
    isActive: true,
    createdBy: req.user?._id || null,
  });

  const populated = await SpecialEvent.findById(event._id)
    .populate("assignedEmployees", "name role station avatar")
    .lean();

  logger.info(`[SpecialEvent] Creado: ${trimmedTitle} (${finalStartDate} - ${finalEndDate})`);
  emitSpecialEvent("shift:event-updated", { action: "created", event: populated });

  return created(res, populated, "Fecha especial creada correctamente");
};

export const updateSpecialEvent = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID de evento inválido");

  const existing = await SpecialEvent.findById(id);
  if (!existing) return notFound(res, "Fecha especial no encontrada");

  const body = req.body || {};
  const updates = {};

  if (body.title !== undefined) {
    const trimmed = String(body.title).trim();
    if (!trimmed) return badRequest(res, "El título no puede estar vacío");
    updates.title = trimmed.slice(0, 80);
  }
  if (body.category !== undefined) {
    if (!EVENT_CATEGORIES.includes(body.category)) {
      return badRequest(res, "Categoría de evento inválida");
    }
    updates.category = body.category;
  }
  if (body.colorKey !== undefined) {
    if (!EVENT_COLOR_KEYS.includes(body.colorKey)) {
      return badRequest(res, "Color de evento inválido");
    }
    updates.colorKey = body.colorKey;
  }
  if (body.customColor !== undefined) {
    const c = String(body.customColor || "").trim();
    if (!isHexColor(c)) return badRequest(res, "Color personalizado inválido (#RRGGBB)");
    updates.customColor = c;
  }

  const nextStartDate = body.startDate !== undefined ? String(body.startDate) : existing.startDate;
  const nextEndDate = body.endDate !== undefined ? String(body.endDate) : existing.endDate;
  if (!isISODate(nextStartDate) || !isISODate(nextEndDate)) {
    return badRequest(res, "Las fechas deben tener formato YYYY-MM-DD");
  }
  if (nextEndDate < nextStartDate) {
    return badRequest(res, "La fecha de fin debe ser igual o posterior a la de inicio");
  }
  updates.startDate = nextStartDate;
  updates.endDate = nextEndDate;

  if (body.startTime !== undefined) {
    if (!isTime(body.startTime)) return badRequest(res, "Hora de inicio inválida (HH:MM)");
    updates.startTime = body.startTime;
  }
  if (body.endTime !== undefined) {
    if (!isTime(body.endTime)) return badRequest(res, "Hora de fin inválida (HH:MM)");
    updates.endTime = body.endTime;
  }
  if (body.mode !== undefined) {
    if (!EVENT_MODES.includes(body.mode)) return badRequest(res, "Modo de evento inválido");
    updates.mode = body.mode;
  }
  if (body.minEmployees !== undefined || body.maxEmployees !== undefined) {
    const nextMin = Math.max(1, Number(body.minEmployees ?? existing.minEmployees) || 1);
    const nextMax = Math.max(nextMin, Number(body.maxEmployees ?? existing.maxEmployees) || nextMin);
    updates.minEmployees = nextMin;
    updates.maxEmployees = nextMax;
  }
  if (body.assignedEmployees !== undefined) {
    updates.assignedEmployees = Array.isArray(body.assignedEmployees)
      ? [...new Set(body.assignedEmployees.filter(isValidId).map(String))]
      : [];
  }
  if (body.notes !== undefined) {
    updates.notes = String(body.notes || "").trim().slice(0, 400);
  }
  if (body.isActive !== undefined) {
    updates.isActive = Boolean(body.isActive);
  }

  const updated = await SpecialEvent.findByIdAndUpdate(
    id,
    { $set: updates },
    { returnDocument: "after", runValidators: true }
  )
    .populate("assignedEmployees", "name role station avatar")
    .lean();

  logger.info(`[SpecialEvent] Actualizado: ${id}`);
  emitSpecialEvent("shift:event-updated", { action: "updated", event: updated });

  return ok(res, updated, "Fecha especial actualizada correctamente");
};

export const deleteSpecialEvent = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID de evento inválido");

  const deleted = await SpecialEvent.findByIdAndDelete(id).lean();
  if (!deleted) return notFound(res, "Fecha especial no encontrada");

  logger.info(`[SpecialEvent] Eliminado: ${id}`);
  emitSpecialEvent("shift:event-updated", { action: "deleted", id });

  return ok(res, null, "Fecha especial eliminada correctamente");
};
