const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    code: {
      type: String,
      default: "",
    },
    credit: {
      type: Number,
      default: 0,
    },
    targetGrade: {
      type: String,
      default: "AA",
    },
    instructor: {
      type: String,
      default: "",
    },
    color: {
      type: String,
      default: "#6c63ff",
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);