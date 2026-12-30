import mongoose from "mongoose";

export const EVENT_CATEGORIES = ["party", "holiday", "private", "general"];
export const EVENT_COLOR_KEYS = ["violet", "gold", "cyan", "emerald", "rose"];
export const EVENT_MODES = ["replace", "add"];

export const CATEGORY_DEFAULT_COLOR = {
  party: "violet",
  holiday: "gold",
  private: "cyan",
  general: "emerald",
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const specialEventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "El título del evento es obligatorio"],
      trim: true,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: EVENT_CATEGORIES,
      default: "general",
      index: true,
    },
    colorKey: {
      type: String,
      enum: EVENT_COLOR_KEYS,
      default: function () {
        return CATEGORY_DEFAULT_COLOR[this.category] || "emerald";
      },
    },
    customColor: {
      type: String,
      default: "",
      validate: {
        validator: (v) => !v || HEX_COLOR_RE.test(v),
        message: "Color personalizado inválido (usa formato #RRGGBB)",
      },
    },
    startDate: {
      type: String,
      required: [true, "La fecha de inicio es obligatoria"],
      validate: {
        validator: (v) => ISO_DATE_RE.test(v),
        message: "Formato de fecha de inicio inválido (YYYY-MM-DD)",
      },
      index: true,
    },
    endDate: {
      type: String,
      required: [true, "La fecha de fin es obligatoria"],
      validate: {
        validator: (v) => ISO_DATE_RE.test(v),
        message: "Formato de fecha de fin inválido (YYYY-MM-DD)",
      },
      index: true,
    },
    startTime: {
      type: String,
      default: "20:00",
      validate: {
        validator: (v) => TIME_RE.test(v),
        message: "Formato de hora de inicio inválido (HH:MM)",
      },
    },
    endTime: {
      type: String,
      default: "05:00",
      validate: {
        validator: (v) => TIME_RE.test(v),
        message: "Formato de hora de fin inválido (HH:MM)",
      },
    },
    mode: {
      type: String,
      enum: EVENT_MODES,
      default: "add",
    },
    minEmployees: {
      type: Number,
      min: 1,
      default: 2,
    },
    maxEmployees: {
      type: Number,
      min: 1,
      default: 8,
    },
    assignedEmployees: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

specialEventSchema.index({ startDate: 1, endDate: 1, isActive: 1 });

export default mongoose.model("SpecialEvent", specialEventSchema);
