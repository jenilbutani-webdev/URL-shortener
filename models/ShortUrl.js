const mongoose = require("mongoose");
const shortId = require("shortid");

const clickLogSchema = new mongoose.Schema({
  clickedAt: { type: Date, default: Date.now },
  referrer: { type: String, default: "Direct" },
  userAgent: { type: String, default: "" },
});

const urlSchema = new mongoose.Schema({
  full: {
    type: String,
    required: true,
  },
  short: {
    type: String,
    required: true,
    default: shortId.generate,
  },
  clicks: {
    type: Number,
    required: true,
    default: 0,
  },
  customAlias: {
    type: String,
    default: null,
  },
  password: {
    type: String,
    default: null,
  },
  expiresAt: {
    type: Date,
    default: null,
  },
  maxClicks: {
    type: Number,
    default: null,
  },
  clickLogs: [clickLogSchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Virtual: active ya expired check karna
urlSchema.virtual("status").get(function () {
  if (this.expiresAt && new Date() > this.expiresAt) return "Expired";
  if (this.maxClicks && this.clicks >= this.maxClicks) return "Expired";
  if (this.customAlias) return "Custom";
  return "Active";
});

urlSchema.set("toObject", { virtuals: true });
urlSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("ShortUrl", urlSchema);
