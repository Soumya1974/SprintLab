import { Activity } from "../../models/activityDbSchema.js";
import { CACHE_TTL, getCache, setCache } from "../../utils/cache.js";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination.js";
import { findAuthorizedWorkspace } from "../../utils/workspaceAuth.js";

export const handleGetWorkspaceActivities = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { id: userId } = req.user;
    const { filter = "all" } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 10, 50);

    const { error } = await findAuthorizedWorkspace(workspaceId, userId);
    if (error) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    const cacheKey = `ws:activities:${workspaceId}:p${page}:l${limit}:f${filter}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const query = { workspaceId };

    if (filter === "today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      query.createdAt = { $gte: start };
    } else if (filter === "week") {
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      query.createdAt = { $gte: startOfWeek };
    } else if (filter === "task") {
      query.targetType = "Task";
    } else if (filter === "comment") {
      query.targetType = "Comment";
    } else if (filter === "member") {
      query.targetType = "Member";
    }

    const [activities, totalRecords] = await Promise.all([
      Activity.find(query)
        .populate("userId", "name avatar")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Activity.countDocuments(query),
    ]);

    const payload = {
      success: true,
      activities,
      pagination: buildPaginationMeta(totalRecords, page, limit),
    };

    await setCache(cacheKey, payload, CACHE_TTL.ACTIVITIES);

    return res.status(200).json(payload);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch activities",
    });
  }
};
