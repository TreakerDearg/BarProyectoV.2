import { logger } from "../config/logger.js";
import { deleteImage } from "../config/cloudinary.js";
import { extractUploadedFile } from "../middlewares/upload.js";
import { ok, created, badRequest, serverError } from "../utils/response.js";

/* =========================================================
   UPLOAD SINGLE IMAGE
========================================================= */
export const uploadSingleImage = async (req, res, _next) => {
  try {
    if (!req.file) {
      return badRequest(res, "No se proporcionó ningún archivo");
    }

    const result = extractUploadedFile(req.file);
    logger.info(`[Upload] Single image uploaded successfully: ${result.publicId}`);

    return created(res, result, "Imagen subida correctamente");
  } catch (error) {
    logger.error("[Upload] Error uploading single image:", error);
    return serverError(res, "Error al subir la imagen");
  }
};

/* =========================================================
   UPLOAD MULTIPLE IMAGES
========================================================= */
export const uploadMultipleImagesController = async (req, res, _next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return badRequest(res, "No se proporcionaron archivos");
    }

    const results = req.files.map((file) => extractUploadedFile(file));
    logger.info(`[Upload] Multiple images uploaded successfully: ${results.length} files`);

    return created(res, { files: results }, "Imágenes subidas correctamente");
  } catch (error) {
    logger.error("[Upload] Error uploading multiple images:", error);
    return serverError(res, "Error al subir las imágenes");
  }
};

/* =========================================================
   DELETE IMAGE
========================================================= */
export const deleteImageController = async (req, res, _next) => {
  try {
    const { publicId } = req.params;

    if (!publicId) {
      return badRequest(res, "Se requiere publicId");
    }

    logger.info(`[Upload] Deleting image: ${publicId}`);
    await deleteImage(publicId);

    return ok(res, null, "Imagen eliminada correctamente");
  } catch (error) {
    logger.error("[Upload] Error deleting image:", error);
    return serverError(res, "Error al eliminar la imagen");
  }
};
