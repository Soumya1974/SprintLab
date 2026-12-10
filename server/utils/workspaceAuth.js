import mongoose from "mongoose";
import { Workspace } from "../models/workSpaceDbSchema.js";

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export function extractId(entity) {
  if (!entity) return null;
  if (typeof entity === "string") return entity;
  if (entity._id) return entity._id.toString();
  return entity.toString();
}

export function getWorkspaceMemberRole(workspace, userId) {
  if (!workspace || !userId) return null;
  const uid = userId.toString();

  if (extractId(workspace.owner) === uid) {
    return "owner";
  }

  const member = workspace.members?.find(
    (m) => extractId(m.user) === uid
  );

  return member ? member.role : null;
}

export function canEditWorkspace(workspace, userId) {
  const role = getWorkspaceMemberRole(workspace, userId);
  return role === "owner" || role === "team";
}

export function getWorkspaceParticipantIds(workspace) {
  if (!workspace) return [];
  const ids = [
    extractId(workspace.owner),
    ...(workspace.members || []).map((m) => extractId(m.user)),
  ].filter(Boolean);
  return [...new Set(ids)];
}

export async function findAuthorizedWorkspace(workspaceId, userId, { populate = false } = {}) {
  if (!isValidObjectId(workspaceId)) {
    return { workspace: null, role: null, error: { status: 400, message: "Invalid workspace ID" } };
  }

  let query = Workspace.findById(workspaceId);
  if (populate) {
    query = query
      .populate("owner", "name email avatar")
      .populate("members.user", "name email avatar");
  }

  const workspace = await query;
  if (!workspace) {
    return { workspace: null, role: null, error: { status: 404, message: "Workspace not found" } };
  }

  const role = getWorkspaceMemberRole(workspace, userId);
  if (!role) {
    return { workspace: null, role: null, error: { status: 403, message: "Access denied to this workspace" } };
  }

  return { workspace, role, error: null };
}
