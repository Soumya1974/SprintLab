import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "workspaceData",
      required: true,
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "userData",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    parentComment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "commentData",
      default: null,
      index: true,
    },
    mentions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "userData",
      },
    ],
  },
  { timestamps: true }
);

commentSchema.index({ workspaceId: 1, createdAt: -1 });

export const Comment = mongoose.model("commentData", commentSchema);
