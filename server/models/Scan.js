const mongoose = require("mongoose");

const scanSchema = new mongoose.Schema(
  {
    targetUrl: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["In Progress", "Completed", "Failed"],
      default: "In Progress",
    },
    techStack: {
      type: [String],
      default: [],
    },
    vulnerabilities: [
      {
        type: {
          type: String,
        },
        severity: String,
        description: String,
        evidence: String,
      },
    ],
    summary: {
      total: { type: Number, default: 0 },
      high: { type: Number, default: 0 },
      medium: { type: Number, default: 0 },
      low: { type: Number, default: 0 },
      by_type: {
        type: Map,
        of: Number,
        default: {},
      },
    },
    scanDuration: {
      type: Number,
      default: 0,
    },
    rawOutput: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
    collection: "scans",
  }
);

module.exports = mongoose.model("Scan", scanSchema);
