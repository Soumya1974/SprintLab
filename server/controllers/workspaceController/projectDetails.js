import { Workspace } from "../../models/workSpaceDbSchema.js";
import { Project } from "../../models/projectDbSchema.js";
import { Activity } from "../../models/activityDbSchema.js";
import { Comment } from "../../models/commentDbSchema.js";
import { Notification } from "../../models/notificationDbSchema.js";
import { io } from "../../socket.js";
import { logActivity } from "../../utils/logActivity.js";
import {
  CACHE_TTL,
  getCache,
  setCache,
  invalidateWorkspaceCache,
} from "../../utils/cache.js";
import {
  canEditWorkspace,
  extractId,
  findAuthorizedWorkspace,
  getWorkspaceMemberRole,
  getWorkspaceParticipantIds,
  isValidObjectId,
} from "../../utils/workspaceAuth.js";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination.js";

function escapeRegex(str = "") {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const handleProjectDetails = async (req, res) => {
  try {
    const { title, description, color, dueDate } = req.body;
    const owner = req.user.id;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Workspace title is required" });
    }

    const projectExists = await Workspace.findOne({ title: title.trim(), owner });
    if (projectExists) {
      return res.status(400).json({ message: "Project name already exists" });
    }

    const workspaceData = await Workspace.create({
      title: title.trim(),
      description: description?.trim() || "",
      color,
      dueDate: dueDate || null,
      status: "Pending",
      owner,
      members: [
        {
          user: owner,
          role: "team",
        },
      ],
    });

    await logActivity({
      workspaceId: workspaceData._id,
      userId: owner,
      action: "WORKSPACE_CREATED",
      targetId: workspaceData._id,
      targetType: "Workspace",
      details: { workspaceTitle: workspaceData.title },
    });

    await invalidateWorkspaceCache(workspaceData._id, [owner]);

    return res.status(201).json({
      message: "Workspace created successfully",
      workspace: workspaceData,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message });
  }
};

export const handleGetProjectData = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      search = "",
      status = "all",
      dueSoon = "false",
      sortBy = "default",
      all = "false",
    } = req.query;

    const { page, limit, skip } = parsePagination(
      req.query,
      all === "true" ? 100 : 10,
      100
    );

    const cacheKey = `ws:list:${userId}:p${page}:l${limit}:s${search}:st${status}:ds${dueSoon}:sb${sortBy}:all${all}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const query = {
      $or: [{ owner: userId }, { "members.user": userId }],
    };

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      query.$and = [{ $or: [{ title: regex }, { description: regex }] }];
    }

    if (status && status !== "all") {
      query.status = new RegExp(`^${escapeRegex(status)}$`, "i");
    }

    if (dueSoon === "true") {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      query.dueDate = { $gte: yesterday, $lte: nextWeek };
    }

    let userProjects;
    let totalRecords;

    if (sortBy === "mostMembers") {
      const allMatching = await Workspace.find(query)
        .populate("owner", "name email avatar")
        .populate("members.user", "name email avatar");

      allMatching.sort((a, b) => (b.members?.length || 0) - (a.members?.length || 0));
      totalRecords = allMatching.length;
      userProjects = allMatching.slice(skip, skip + limit);
    } else {
      const sortOption =
        sortBy === "title"
          ? { title: 1 }
          : sortBy === "dueSoon"
          ? { dueDate: 1, createdAt: -1 }
          : { createdAt: -1 };

      const [items, count] = await Promise.all([
        Workspace.find(query)
          .populate("owner", "name email avatar")
          .populate("members.user", "name email avatar")
          .sort(sortOption)
          .skip(skip)
          .limit(limit),
        Workspace.countDocuments(query),
      ]);

      userProjects = items;
      totalRecords = count;
    }

    const payload = {
      userProjects,
      pagination: buildPaginationMeta(totalRecords, page, limit),
    };

    await setCache(cacheKey, payload, CACHE_TTL.WORKSPACE_LIST);

    return res.status(200).json(payload);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message });
  }
};

export const handleGetWorkspaceById = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { id: userId } = req.user;

    const cacheKey = `ws:detail:${workspaceId}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      const hasAccess = getWorkspaceMemberRole(cached, userId);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied to this workspace" });
      }
      return res.status(200).json({ workspace: cached });
    }

    const { workspace, error } = await findAuthorizedWorkspace(workspaceId, userId, {
      populate: true,
    });
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    const plain = workspace.toObject();
    await setCache(cacheKey, plain, CACHE_TTL.WORKSPACE_DETAIL);

    return res.status(200).json({ workspace: plain });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message });
  }
};

export const handleUpdateWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { id: userId } = req.user;
    const { title, description, color, dueDate } = req.body;

    const { workspace, error } = await findAuthorizedWorkspace(workspaceId, userId);
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    if (!canEditWorkspace(workspace, userId)) {
      return res.status(403).json({
        message: "Only workspace owners and team members can edit workspaces",
      });
    }

    if (title !== undefined) {
      const trimmedTitle = String(title).trim();
      if (!trimmedTitle) {
        return res.status(400).json({ message: "Workspace title cannot be empty" });
      }
      if (trimmedTitle.length > 60) {
        return res.status(400).json({ message: "Workspace title must be 60 characters or less" });
      }
      const duplicate = await Workspace.findOne({
        owner: workspace.owner,
        title: trimmedTitle,
        _id: { $ne: workspace._id },
      });
      if (duplicate) {
        return res.status(400).json({ message: "A workspace with this title already exists" });
      }
      workspace.title = trimmedTitle;
    }

    if (description !== undefined) {
      const trimmedDesc = String(description).trim();
      if (trimmedDesc.length > 500) {
        return res.status(400).json({ message: "Description must be 500 characters or less" });
      }
      workspace.description = trimmedDesc;
    }

    if (color !== undefined) {
      if (color && !/^#[0-9A-Fa-f]{6}$/.test(color)) {
        return res.status(400).json({ message: "Invalid color hex code" });
      }
      workspace.color = color || workspace.color;
    }

    if (dueDate !== undefined) {
      if (!dueDate) {
        workspace.dueDate = null;
      } else {
        const parsedDate = new Date(dueDate);
        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({ message: "Invalid due date" });
        }
        workspace.dueDate = parsedDate;
      }
    }

    await workspace.save();

    const populated = await Workspace.findById(workspace._id)
      .populate("owner", "name email avatar")
      .populate("members.user", "name email avatar");

    const participantIds = getWorkspaceParticipantIds(populated);
    await invalidateWorkspaceCache(workspace._id, participantIds);

    const activity = await logActivity({
      workspaceId: workspace._id,
      userId,
      action: "WORKSPACE_UPDATED",
      targetId: workspace._id,
      targetType: "Workspace",
      details: { workspaceTitle: workspace.title },
    });

    const populatedActivity = await Activity.findById(activity._id).populate("userId", "name avatar");
    io.to(workspace._id.toString()).emit("workspace:updated", populated);
    if (populatedActivity) {
      io.to(workspace._id.toString()).emit("activity:new", populatedActivity);
    }

    return res.status(200).json({
      message: "Workspace updated successfully",
      workspace: populated,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message });
  }
};

export const handleTransferWorkspaceOwnership = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { id: userId } = req.user;
    const { newOwnerId } = req.body;

    if (!isValidObjectId(newOwnerId)) {
      return res.status(400).json({ message: "Valid newOwnerId is required" });
    }

    const { workspace, role, error } = await findAuthorizedWorkspace(workspaceId, userId);
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    if (role !== "owner") {
      return res.status(403).json({
        message: "Only the workspace owner can transfer ownership",
      });
    }

    const currentOwnerId = extractId(workspace.owner);
    if (currentOwnerId === newOwnerId) {
      return res.status(400).json({ message: "Selected user is already the workspace owner" });
    }

    const targetMember = workspace.members.find((m) => extractId(m.user) === newOwnerId);
    if (!targetMember) {
      return res.status(400).json({
        message: "New owner must be an existing member of this workspace",
      });
    }

    // Prevent unique index { owner, title } collision for the new owner
    const titleConflict = await Workspace.findOne({
      owner: newOwnerId,
      title: workspace.title,
      _id: { $ne: workspace._id },
    });
    if (titleConflict) {
      return res.status(400).json({
        message: "The selected member already owns a workspace with this title",
      });
    }

    // Promote new owner to team role in members (if viewer) and ensure previous owner stays as team
    targetMember.role = "team";
    const previousOwnerMember = workspace.members.find((m) => extractId(m.user) === currentOwnerId);
    if (previousOwnerMember) {
      previousOwnerMember.role = "team";
    } else {
      workspace.members.push({ user: currentOwnerId, role: "team" });
    }

    workspace.owner = newOwnerId;
    await workspace.save();

    const populated = await Workspace.findById(workspace._id)
      .populate("owner", "name email avatar")
      .populate("members.user", "name email avatar");

    const participantIds = getWorkspaceParticipantIds(populated);
    await invalidateWorkspaceCache(workspace._id, participantIds);

    const activity = await logActivity({
      workspaceId: workspace._id,
      userId,
      action: "WORKSPACE_OWNERSHIP_TRANSFERRED",
      targetId: workspace._id,
      targetType: "Workspace",
      details: {
        newOwnerId,
        newOwnerName: populated.owner?.name || "",
      },
    });

    const populatedActivity = await Activity.findById(activity._id).populate("userId", "name avatar");
    io.to(workspace._id.toString()).emit("workspace:updated", populated);
    if (populatedActivity) {
      io.to(workspace._id.toString()).emit("activity:new", populatedActivity);
    }

    return res.status(200).json({
      message: "Workspace ownership transferred successfully",
      workspace: populated,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message });
  }
};

export const handleDeleteWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { id: userId } = req.user;

    const { workspace, role, error } = await findAuthorizedWorkspace(workspaceId, userId);
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    if (role !== "owner") {
      return res.status(403).json({
        message: "Only the workspace owner can delete this workspace",
      });
    }

    const participantIds = getWorkspaceParticipantIds(workspace);

    await Promise.all([
      Project.deleteMany({ workflowId: workspace._id }),
      Activity.deleteMany({ workspaceId: workspace._id }),
      Comment.deleteMany({ workspaceId: workspace._id }),
      Notification.deleteMany({ workspaceId: workspace._id }),
      Workspace.findByIdAndDelete(workspace._id),
    ]);

    await invalidateWorkspaceCache(workspace._id, participantIds);
    io.to(workspace._id.toString()).emit("workspace:deleted", {
      workspaceId: workspace._id.toString(),
    });

    return res.status(200).json({
      message: "Workspace deleted successfully",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message });
  }
};

export const handleRemoveWorkspaceMember = async (req, res) => {
  try {
    const { workspaceId, memberId } = req.params;
    const { id: userId } = req.user;

    if (!isValidObjectId(memberId)) {
      return res.status(400).json({ message: "Invalid member ID" });
    }

    const { workspace, role, error } = await findAuthorizedWorkspace(workspaceId, userId, {
      populate: true,
    });
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    if (role !== "owner") {
      return res.status(403).json({
        message: "Only the workspace owner can remove members",
      });
    }

    const ownerId = extractId(workspace.owner);
    if (memberId === ownerId) {
      return res.status(400).json({
        message: "Cannot remove the workspace owner",
      });
    }

    const targetIndex = workspace.members.findIndex(
      (m) => extractId(m.user) === memberId
    );
    if (targetIndex === -1) {
      return res.status(404).json({ message: "Member not found in this workspace" });
    }

    const removedMember = workspace.members[targetIndex];
    const removedName = removedMember.user?.name || "Member";
    const participantIdsBefore = getWorkspaceParticipantIds(workspace);

    workspace.members.splice(targetIndex, 1);
    workspace.members = workspace.members.filter((m) => Boolean(m.user));
    await Promise.all([
      workspace.save(),
      Project.updateMany(
        { workflowId: workspace._id, assignedTo: memberId },
        { assignedTo: null }
      ),
    ]);

    const populated = await Workspace.findById(workspace._id)
      .populate("owner", "name email avatar")
      .populate("members.user", "name email avatar");

    await invalidateWorkspaceCache(workspace._id, participantIdsBefore);

    const activity = await logActivity({
      workspaceId: workspace._id,
      userId,
      action: "MEMBER_REMOVED",
      targetId: memberId,
      targetType: "Member",
      details: { memberName: removedName },
    });

    const populatedActivity = await Activity.findById(activity._id).populate("userId", "name avatar");
    io.to(workspace._id.toString()).emit("workspace:updated", populated);
    if (populatedActivity) {
      io.to(workspace._id.toString()).emit("activity:new", populatedActivity);
    }

    return res.status(200).json({
      message: `${removedName} removed from workspace`,
      workspace: populated,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message });
  }
};

const toStatusKey = (status = "") => {
  const normalized = String(status).toLowerCase().trim();
  if (normalized.includes("progress")) return "in-progress";
  if (normalized === "done") return "done";
  return "todo";
};

export const handleGetWorkspaceDashboard = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { id: userId } = req.user;

    if (!isValidObjectId(workspaceId)) {
      return res.status(400).json({ success: false, message: "Invalid workspace ID" });
    }

    const cacheKey = `ws:dashboard:${workspaceId}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      const hasAccess = getWorkspaceMemberRole(cached.workspace, userId);
      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: "Workspace not found or you don't have access",
        });
      }
      return res.status(200).json(cached);
    }

    const { workspace, error } = await findAuthorizedWorkspace(workspaceId, userId, {
      populate: true,
    });
    if (error) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    const [tasks, activities] = await Promise.all([
      Project.find({ workflowId: workspaceId })
        .populate("assignedTo", "name email avatar")
        .populate("createdBy", "name email avatar"),

      Activity.find({ workspaceId })
        .populate("userId", "name avatar")
        .sort({ createdAt: -1 })
        .limit(12),
    ]);

    const taskCount = tasks.length;
    const todoCount = tasks.filter((task) => toStatusKey(task.status) === "todo").length;
    const inProgressCount = tasks.filter((task) => toStatusKey(task.status) === "in-progress").length;
    const doneCount = tasks.filter((task) => toStatusKey(task.status) === "done").length;
    const pendingCount = Math.max(taskCount - (todoCount + inProgressCount + doneCount), 0);

    const today = new Date();
    const overdueCount = tasks.filter((task) => {
      if (!task.dueDate || toStatusKey(task.status) === "done") return false;
      return new Date(task.dueDate) < today;
    }).length;

    const completionRate = taskCount > 0 ? Math.round((doneCount / taskCount) * 100) : 0;
    const dueDate = workspace.dueDate ? new Date(workspace.dueDate) : null;

    const memberTaskCounts = workspace.members.map((member) => {
      const memberId = extractId(member.user);
      const assignedTasks = tasks.filter(
        (task) => task.assignedTo?._id?.toString?.() === memberId
      ).length;

      return {
        ...member.toObject(),
        user: member.user,
        assignedTasks,
      };
    });

    const payload = {
      success: true,
      workspace: {
        _id: workspace._id,
        title: workspace.title,
        description: workspace.description,
        color: workspace.color,
        status: workspace.status,
        dueDate,
        owner: workspace.owner,
        members: workspace.members,
        createdAt: workspace.createdAt,
        updatedAt: workspace.updatedAt,
      },
      tasks,
      activities,
      metrics: {
        totalTasks: taskCount,
        pending: pendingCount,
        todo: todoCount,
        inProgress: inProgressCount,
        done: doneCount,
        teamMembers: workspace.members.length,
        completionRate,
        overdueTasks: overdueCount,
      },
      chartData: {
        totalTasks: taskCount,
        pending: pendingCount,
        todo: todoCount,
        inProgress: inProgressCount,
        done: doneCount,
      },
      memberTaskCounts,
    };

    await setCache(cacheKey, payload, CACHE_TTL.WORKSPACE_DASHBOARD);

    return res.status(200).json(payload);
  } catch (err) {
    console.error("Dashboard error:", err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
