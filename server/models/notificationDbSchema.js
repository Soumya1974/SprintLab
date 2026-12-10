import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "userData",
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "userData",
      required: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "workspaceData",
      required: true,
    },
    commentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "commentData",
      required: true,
    },
    type: {
      type: String,
      enum: ["MENTION", "REPLY"],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate notifications for the same recipient, comment, and event type
notificationSchema.index({ recipient: 1, commentId: 1, type: 1 }, { unique: true });
notificationSchema.index({ recipient: 1, createdAt: -1 });

export const Notification = mongoose.model("notificationData", notificationSchema);
