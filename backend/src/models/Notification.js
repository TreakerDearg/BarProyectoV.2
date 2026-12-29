import mongoose from "mongoose";

const { Schema, model } = mongoose;

const notificationSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["info", "success", "warning", "error"],
      default: "info",
      index: true,
    },
    category: {
      type: String,
      enum: ["order", "inventory", "reservation", "discount", "roulette", "alert", "staff", "system"],
      default: "system",
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    link: {
      type: String,
      default: "",
      trim: true,
    },
    readBy: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    meta: {
      type: Schema.Types.Mixed,
      default: {},
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 60 * 60 * 24 * 30, // Auto-limpieza a los 30 días
    },
  },
  { timestamps: false }
);

notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ category: 1, createdAt: -1 });

export default model("Notification", notificationSchema);
