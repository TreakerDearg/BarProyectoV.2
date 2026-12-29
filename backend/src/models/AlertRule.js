import mongoose from "mongoose";

const { Schema, model } = mongoose;

const alertRuleSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 400,
    },
    enabled: {
      type: Boolean,
      default: true,
      index: true,
    },
    condition: {
      type: {
        type: String,
        enum: ["threshold", "rate", "anomaly"],
        default: "threshold",
      },
      metric: {
        type: String,
        required: true,
        enum: [
          "inventory.low",
          "inventory.empty",
          "orders.active",
          "orders.delayed",
          "orders.today_sales",
          "orders.today_count",
          "tables.occupied",
          "reservations.pending",
          "employees.on_shift",
        ],
      },
      operator: {
        type: String,
        required: true,
        enum: [">", "<", ">=", "<=", "=", "!="],
      },
      value: {
        type: Number,
        required: true,
      },
      timeWindow: {
        type: String,
        default: "",
      },
      aggregation: {
        type: String,
        enum: ["sum", "avg", "max", "min", "count"],
        default: "count",
      },
    },
    channels: {
      type: [String],
      enum: ["in_app", "sound", "audit", "webhook"],
      default: ["in_app"],
    },
    webhookUrl: {
      type: String,
      default: "",
      trim: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    cooldownMinutes: {
      type: Number,
      default: 30,
      min: 0,
      max: 10080,
    },
    lastTriggeredAt: {
      type: Date,
      default: null,
    },
    triggerCount: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export default model("AlertRule", alertRuleSchema);
