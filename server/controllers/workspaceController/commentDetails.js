import { Comment } from "../../models/commentDbSchema.js";
import { Notification } from "../../models/notificationDbSchema.js";
import { Activity } from "../../models/activityDbSchema.js";
import { User } from "../../models/userDbSchema.js";
import { io } from "../../socket.js";
import { logActivity } from "../../utils/logActivity.js";
import { CACHE_TTL, getCache, setCache, invalidateWorkspaceCache } from "../../utils/cache.js";
import {
  canEditWorkspace,
  extractId,
  findAuthorizedWorkspace,
  getWorkspaceParticipantIds,
  isValidObjectId,
} from "../../utils/workspaceAuth.js";

function buildCommentTree(flatComments = []) {
  const byId = new Map();
  const roots = [];

  for (const c of flatComments) {
    byId.set(c._id.toString(), { ...c, replies: [] });
  }

  for (const c of flatComments) {
    const node = byId.get(c._id.toString());
    const parentId = c.parentComment?.toString?.();
    if (parentId && byId.has(parentId)) {
      byId.get(parentId).replies.push(node);
    } else if (!parentId) {
      roots.push(node);
    }
  }

  // Show newest top-level threads first, replies chronologically
  roots.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return roots;
}

export const handleGetComments = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { id: userId } = req.user;

    const { error } = await findAuthorizedWorkspace(workspaceId, userId);
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    const cacheKey = `ws:comments:${workspaceId}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const comments = await Comment.find({ workspaceId })
      .populate("author", "name email avatar")
      .populate("mentions", "name email avatar")
      .sort({ createdAt: 1 })
      .lean();

    const payload = {
      comments: buildCommentTree(comments),
      totalComments: comments.length,
    };

    await setCache(cacheKey, payload, CACHE_TTL.COMMENTS);

    return res.status(200).json(payload);
  } catch (err) {
    console.error("Get comments error:", err);
    return res.status(500).json({ message: "Failed to load comments" });
  }
};

export const handleCreateComment = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { id: userId } = req.user;
    const { content, parentCommentId = null, mentionIds = [] } = req.body;

    const { workspace, error } = await findAuthorizedWorkspace(workspaceId, userId, {
      populate: true,
    });
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    if (!canEditWorkspace(workspace, userId)) {
      return res.status(403).json({
        message: "Viewers have read-only access and cannot post comments",
      });
    }

    const trimmed = String(content || "").trim();
    if (!trimmed) {
      return res.status(400).json({ message: "Comment content cannot be empty" });
    }
    if (trimmed.length > 2000) {
      return res.status(400).json({ message: "Comment must be 2000 characters or less" });
    }

    let parentComment = null;
    if (parentCommentId) {
      if (!isValidObjectId(parentCommentId)) {
        return res.status(400).json({ message: "Invalid parent comment ID" });
      }
      parentComment = await Comment.findOne({ _id: parentCommentId, workspaceId });
      if (!parentComment) {
        return res.status(404).json({ message: "Parent comment not found in this workspace" });
      }
    }

    // Validate mentions against actual workspace participants
    const participantIds = new Set(getWorkspaceParticipantIds(workspace));
    const validMentionIds = [...new Set(Array.isArray(mentionIds) ? mentionIds : [])].filter(
      (id) => isValidObjectId(id) && participantIds.has(id.toString())
    );

    const comment = await Comment.create({
      workspaceId,
      author: userId,
      content: trimmed,
      parentComment: parentComment ? parentComment._id : null,
      mentions: validMentionIds,
    });

    const populatedComment = await Comment.findById(comment._id)
      .populate("author", "name email avatar")
      .populate("mentions", "name email avatar")
      .lean();

    await invalidateWorkspaceCache(workspaceId, [...participantIds]);

    const actorUser = await User.findById(userId).select("name").lean();
    const actorName = actorUser?.name || "A teammate";

    // Build deduplicated notifications (at most one notification per recipient for this comment)
    const notifiedRecipients = new Set();
    const notificationsToCreate = [];

    for (const mentionUserId of validMentionIds) {
      const recipientId = mentionUserId.toString();
      if (recipientId === userId.toString() || notifiedRecipients.has(recipientId)) {
        continue;
      }
      notifiedRecipients.add(recipientId);
      notificationsToCreate.push({
        recipient: recipientId,
        actor: userId,
        workspaceId,
        commentId: comment._id,
        type: "MENTION",
        message: `${actorName} mentioned you in ${workspace.title}`,
      });
    }

    if (parentComment) {
      const parentAuthorId = extractId(parentComment.author);
      if (
        parentAuthorId &&
        parentAuthorId !== userId.toString() &&
        !notifiedRecipients.has(parentAuthorId)
      ) {
        notifiedRecipients.add(parentAuthorId);
        notificationsToCreate.push({
          recipient: parentAuthorId,
          actor: userId,
          workspaceId,
          commentId: comment._id,
          type: "REPLY",
          message: `${actorName} replied to your comment in ${workspace.title}`,
        });
      }
    }

    if (notificationsToCreate.length > 0) {
      try {
        await Notification.insertMany(notificationsToCreate, { ordered: false });
      } catch (notifErr) {
        // Ignore duplicate key errors (code 11000) to guarantee idempotency
        if (notifErr?.code !== 11000) {
          console.error("Notification creation error:", notifErr.message);
        }
      }
    }

    const activity = await logActivity({
      workspaceId,
      userId,
      action: "COMMENT_ADDED",
      targetId: comment._id,
      targetType: "Comment",
      details: {
        preview: trimmed.slice(0, 80),
        isReply: Boolean(parentComment),
      },
    });

    const populatedActivity = await Activity.findById(activity._id).populate("userId", "name avatar");
    if (populatedActivity) {
      io.to(workspaceId.toString()).emit("activity:new", populatedActivity);
    }

    return res.status(201).json({
      message: "Comment posted",
      comment: { ...populatedComment, replies: [] },
    });
  } catch (err) {
    console.error("Create comment error:", err);
    return res.status(500).json({ message: "Failed to post comment" });
  }
};
