import mongoose from "mongoose";

const { Schema, model } = mongoose;

const alertTriggerSchema = new Schema(
  {
    ruleId: {
      type: Schema.Types.ObjectId,
      ref: "AlertRule",
      required: true,
      index: true,
    },
    ruleName: {
      type: String,
      required: true,
    },
    metricValue: {
      type: Number,
      required: true,
    },
    condition: {
      type: {
        type: String,
        default: "threshold",
      },
      metric: String,
      operator: String,
      value: Number,
      timeWindow: String,
      aggregation: String,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    message: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "acknowledged", "resolved"],
      default: "active",
      index: true,
    },
    acknowledgedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    triggeredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

alertTriggerSchema.index({ triggeredAt: -1 });
alertTriggerSchema.index({ status: 1, triggeredAt: -1 });

export default model("AlertTrigger", alertTriggerSchema);
