const mongoose = require("mongoose");

const youtubeNoteSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
    },
    videoTitle: {
      type: String,
      required: true,
    },
    videoUrl: {
      type: String,
      required: true,
    },
    timestamp: {
      type: String,
      required: true,
    },
    note: {
      type: String,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("YoutubeNote", youtubeNoteSchema);