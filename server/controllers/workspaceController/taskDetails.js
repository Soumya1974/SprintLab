import { Workspace } from "../../models/workSpaceDbSchema.js";
import { Project } from "../../models/projectDbSchema.js";
import { Activity } from "../../models/activityDbSchema.js";
import { logActivity } from "../../utils/logActivity.js";
import { io } from "../../socket.js";
import {
  CACHE_TTL,
  getCache,
  setCache,
  invalidateWorkspaceCache,
} from "../../utils/cache.js";
import {
  canEditWorkspace,
  findAuthorizedWorkspace,
  getWorkspaceParticipantIds,
  isValidObjectId,
} from "../../utils/workspaceAuth.js";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination.js";

function escapeRegex(str = "") {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const syncWorkspaceStatus = async (workspaceId) => {
  const tasks = await Project.find({ workflowId: workspaceId });
  let newStatus = "Pending";

  if (tasks.length > 0) {
    const allDone = tasks.every((t) => t.status === "done" || t.status === "Done");
    const hasInProgress = tasks.some((t) => t.status === "in-progress" || t.status === "In Progress");

    if (allDone) {
      newStatus = "Done";
    } else if (hasInProgress) {
      newStatus = "In Progress";
    } else {
      newStatus = "Todo";
    }
  } else {
    newStatus = "Pending";
  }

  await Workspace.findByIdAndUpdate(workspaceId, { status: newStatus });
  return newStatus;
};

export const handlePostTask = async (req, res) => {
  try {
    const id = req.params.workspaceData;
    const { title, description, dueDate, priority, color, assignedTo } = req.body;

    const { workspace, error } = await findAuthorizedWorkspace(id, req.user.id, { populate: true });
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    if (!canEditWorkspace(workspace, req.user.id)) {
      return res.status(403).json({
        message: "Viewers are not allowed to add tasks",
      });
    }

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Task title is required" });
    }

    const taskData = await Project.create({
      title: String(title).trim(),
      description: description?.trim() || "",
      dueDate: dueDate || null,
      priority: ["Low", "Medium", "High"].includes(priority) ? priority : "Low",
      color: color || null,
      assignedTo: assignedTo || null,
      workflowId: id,
      createdBy: req.user.id,
    });

    const populatedTask = await Project.findById(taskData._id).populate("assignedTo", "name avatar email");
    const projectStatus = await syncWorkspaceStatus(id);

    const participantIds = getWorkspaceParticipantIds(workspace);
    await invalidateWorkspaceCache(id, participantIds);

    io.to(id.toString()).emit("workspace:status-updated", {
      workspaceId: id,
      status: projectStatus,
    });
    io.to(id.toString()).emit("task:created", populatedTask);
    io.to(id.toString()).emit("task:updated", populatedTask);

    const activity = await logActivity({
      workspaceId: taskData.workflowId,
      userId: taskData.createdBy,
      action: "TASK_CREATED",
      targetId: taskData._id,
      targetType: "Task",
      details: {
        taskTitle: taskData.title,
      },
    });

    const populatedActivity = await Activity.findById(activity._id).populate("userId", "name avatar");
    if (populatedActivity) {
      io.to(populatedActivity.workspaceId.toString()).emit("activity:new", populatedActivity);
    }

    return res.status(201).json({
      message: "Task created successfully",
      task: populatedTask,
      projectStatus,
    });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: err.message });
  }
};

export const handleGetTasks = async (req, res) => {
  try {
    const workflowId = req.params.workspaceData;
    const {
      search = "",
      status = "all",
      priority = "All",
      dueSoon = "false",
      sortBy = "newest",
    } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 10, 50);

    const { error } = await findAuthorizedWorkspace(workflowId, req.user.id);
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    const cacheKey = `ws:tasks:${workflowId}:p${page}:l${limit}:s${search}:st${status}:pr${priority}:ds${dueSoon}:sb${sortBy}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const query = { workflowId };

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      query.$or = [{ title: regex }, { description: regex }];
    }

    if (status && status !== "all") {
      query.status = status;
    }

    if (priority && priority !== "All") {
      query.priority = priority;
    }

    if (dueSoon === "true") {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      query.dueDate = { $gte: yesterday, $lte: nextWeek };
    }

    const sortOption =
      sortBy === "dueSoon"
        ? { dueDate: 1, createdAt: -1 }
        : sortBy === "title"
        ? { title: 1 }
        : { createdAt: -1 };

    const [projectData, totalRecords] = await Promise.all([
      Project.find(query)
        .populate("assignedTo", "name avatar email")
        .sort(sortOption)
        .skip(skip)
        .limit(limit),
      Project.countDocuments(query),
    ]);

    const payload = {
      projectData,
      pagination: buildPaginationMeta(totalRecords, page, limit),
    };

    await setCache(cacheKey, payload, CACHE_TTL.TASKS);

    return res.status(200).json(payload);
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: err.message });
  }
};

export const handleUpdateTask = async (req, res) => {
  try {
    const { id } = req.user;
    const { taskId, workspaceData } = req.params;
    const { title, description, dueDate, priority, status, assignedTo } = req.body;

    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const { workspace, error } = await findAuthorizedWorkspace(workspaceData, id, { populate: true });
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    if (!canEditWorkspace(workspace, id)) {
      return res.status(403).json({
        message: "Only workspace owners and team members can edit tasks",
      });
    }

    const task = await Project.findOne({ _id: taskId, workflowId: workspaceData });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (title !== undefined) {
      const trimmedTitle = String(title).trim();
      if (!trimmedTitle) {
        return res.status(400).json({ message: "Task title cannot be empty" });
      }
      if (trimmedTitle.length > 120) {
        return res.status(400).json({ message: "Task title must be 120 characters or less" });
      }
      task.title = trimmedTitle;
    }

    if (description !== undefined) {
      task.description = String(description).trim();
    }

    if (dueDate !== undefined) {
      if (!dueDate) {
        task.dueDate = null;
      } else {
        const parsed = new Date(dueDate);
        if (Number.isNaN(parsed.getTime())) {
          return res.status(400).json({ message: "Invalid due date" });
        }
        task.dueDate = parsed;
      }
    }

    if (priority !== undefined) {
      if (!["Low", "Medium", "High"].includes(priority)) {
        return res.status(400).json({ message: "Invalid priority value" });
      }
      task.priority = priority;
    }

    if (status !== undefined) {
      if (!["todo", "in-progress", "done"].includes(status)) {
        return res.status(400).json({ message: "Invalid task status" });
      }
      task.status = status;
    }

    if (assignedTo !== undefined) {
      task.assignedTo = assignedTo || null;
    }

    await task.save();

    const populatedTask = await Project.findById(task._id).populate("assignedTo", "name avatar email");
    const projectStatus = await syncWorkspaceStatus(workspaceData);

    const participantIds = getWorkspaceParticipantIds(workspace);
    await invalidateWorkspaceCache(workspaceData, participantIds);

    io.to(workspaceData.toString()).emit("workspace:status-updated", {
      workspaceId: workspaceData,
      status: projectStatus,
    });
    io.to(workspaceData.toString()).emit("task:updated", populatedTask);

    const activity = await logActivity({
      workspaceId: workspace._id,
      userId: id,
      action: "TASK_UPDATED",
      targetId: task._id,
      targetType: "Task",
      details: {
        taskTitle: task.title,
      },
    });

    const populatedActivity = await Activity.findById(activity._id).populate("userId", "name avatar");
    if (populatedActivity) {
      io.to(workspaceData.toString()).emit("activity:new", populatedActivity);
    }

    return res.status(200).json({
      message: "Task updated successfully",
      task: populatedTask,
      projectStatus,
    });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: err.message });
  }
};

export const handleDeleteTask = async (req, res) => {
  try {
    const { id } = req.user;
    const { taskId, workspaceData } = req.params;

    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const { workspace, error } = await findAuthorizedWorkspace(workspaceData, id, { populate: true });
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    if (!canEditWorkspace(workspace, id)) {
      return res.status(403).json({
        message: "Only workspace owners and team members can delete tasks",
      });
    }

    const task = await Project.findOne({ _id: taskId, workflowId: workspaceData });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    await Promise.all([
      Project.findByIdAndDelete(taskId),
      Activity.deleteMany({ workspaceId: workspaceData, targetType: "Task", targetId: task._id }),
    ]);

    const projectStatus = await syncWorkspaceStatus(workspaceData);
    const participantIds = getWorkspaceParticipantIds(workspace);
    await invalidateWorkspaceCache(workspaceData, participantIds);

    io.to(workspaceData.toString()).emit("workspace:status-updated", {
      workspaceId: workspaceData,
      status: projectStatus,
    });

    io.to(workspaceData.toString()).emit("task:deleted", {
      taskId: task._id.toString(),
      workspaceId: workspaceData.toString(),
    });

    return res.status(200).json({
      message: `Task ${task.title} deleted successfully`,
      taskId: task._id.toString(),
      projectStatus,
    });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: err.message });
  }
};

export const handleUpdateTaskStatus = async (req, res) => {
  try {
    const { id } = req.user;
    const { taskId, workspaceData } = req.params;
    const status = req.body.status;

    if (!["todo", "in-progress", "done"].includes(status)) {
      return res.status(400).json({ message: "Invalid task status" });
    }

    const { workspace, error } = await findAuthorizedWorkspace(workspaceData, id, { populate: true });
    if (error) {
      return res.status(error.status).json({ message: error.message });
    }

    if (!canEditWorkspace(workspace, id)) {
      return res.status(403).json({
        message: "Viewers are not allowed to update tasks",
      });
    }

    const task = await Project.findOne({ _id: taskId, workflowId: workspaceData });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const previousStatus = task.status;
    task.status = status;
    await task.save();

    const populatedTask = await Project.findById(task._id).populate("assignedTo", "name avatar email");
    const projectStatus = await syncWorkspaceStatus(workspaceData);

    const participantIds = getWorkspaceParticipantIds(workspace);
    await invalidateWorkspaceCache(workspaceData, participantIds);

    io.to(workspaceData.toString()).emit("workspace:status-updated", {
      workspaceId: workspaceData,
      status: projectStatus,
    });
    io.to(workspaceData.toString()).emit("task:status-changed", populatedTask);
    io.to(workspaceData.toString()).emit("task:updated", populatedTask);

    const activity = await logActivity({
      workspaceId: workspace._id,
      userId: id,
      action: "TASK_STATUS_CHANGED",
      targetId: task._id,
      targetType: "Task",
      details: {
        taskTitle: task.title,
        previousStatus,
        currentStatus: status,
        from: previousStatus,
        to: status,
      },
    });

    const populatedActivity = await Activity.findById(activity._id).populate("userId", "name avatar");
    if (populatedActivity) {
      io.to(workspaceData.toString()).emit("activity:new", populatedActivity);
    }

    return res.status(200).json({
      message: "Task status updated",
      task: populatedTask,
      projectStatus,
    });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ message: err.message });
  }
};
