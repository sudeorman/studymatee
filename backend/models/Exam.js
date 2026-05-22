const mongoose = require("mongoose");

const examSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["quiz", "vize", "final", "lab", "odev", "proje"],
      default: "quiz",
    },
    score: {
      type: Number,
      default: 0,
    },
    weight: {
      type: Number,
      default: 0,
    },
    examDate: {
      type: Date,
    },
    note: {
      type: String,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Exam", examSchema);