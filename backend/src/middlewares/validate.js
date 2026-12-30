import { badRequest } from "../utils/response.js";

/**
 * Extrae issues de Zod v4 (.issues) con fallback seguro a Zod v3 (.errors).
 */
export const formatZodIssues = (zodError) => {
  const list = Array.isArray(zodError?.issues)
    ? zodError.issues
    : Array.isArray(zodError?.errors)
      ? zodError.errors
      : [];

  return list.map((e) => ({
    field: Array.isArray(e?.path) ? e.path.join(".") : "",
    message: e?.message || "Valor inválido",
  }));
};

/**
 * Si un cliente multipart/form-data envía el payload serializado en `req.body.data`,
 * lo parsea y lo combina con el resto de campos de `req.body`.
 */
export const unwrapMultipartJsonBody = (body) => {
  if (!body || typeof body !== "object") return body;
  if (typeof body.data !== "string" || !body.data.trim().startsWith("{")) {
    return body;
  }
  try {
    const parsed = JSON.parse(body.data);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const rest = { ...body };
      delete rest.data;
      return { ...parsed, ...rest };
    }
  } catch {
    // Si no es JSON válido, devolver el body original para que Zod reporte error limpio
  }
  return body;
};

/* =========================================================
   MIDDLEWARE DE VALIDACIÓN ZOD (v4 compatible)
   Uso: router.post("/ruta", validate(miSchema), controller)
========================================================= */
export const validate = (schema) => (req, res, next) => {
  try {
    const normalizedBody = unwrapMultipartJsonBody(req.body);
    const result = schema.safeParse(normalizedBody);

    if (!result.success) {
      return badRequest(res, "Datos inválidos", formatZodIssues(result.error));
    }

    req.body = result.data;
    next();
  } catch (err) {
    next(err);
  }
};

/* =========================================================
   MIDDLEWARE DE VALIDACIÓN DE PARAMS
   Uso: router.get("/:id", validateParams(schema), controller)
========================================================= */
export const validateParams = (schema) => (req, res, next) => {
  try {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      return badRequest(res, "Parámetros inválidos", formatZodIssues(result.error));
    }

    req.params = result.data;
    next();
  } catch (err) {
    next(err);
  }
};

/* =========================================================
   MIDDLEWARE DE VALIDACIÓN DE QUERY
   Uso: router.get("/", validateQuery(schema), controller)
========================================================= */
export const validateQuery = (schema) => (req, res, next) => {
  try {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      return badRequest(res, "Query inválida", formatZodIssues(result.error));
    }

    req.query = result.data;
    next();
  } catch (err) {
    next(err);
  }
};

export default validate;
