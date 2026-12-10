import express from "express";
import { handleAccessToken } from "../middlewares/accessTokenMiddleware.js";
import {
  handleDeleteWorkspace,
  handleGetProjectData,
  handleGetWorkspaceById,
  handleGetWorkspaceDashboard,
  handleProjectDetails,
  handleRemoveWorkspaceMember,
  handleTransferWorkspaceOwnership,
  handleUpdateWorkspace,
} from "../controllers/workspaceController/projectDetails.js";
import {
  handleDeleteTask,
  handleGetTasks,
  handlePostTask,
  handleUpdateTask,
  handleUpdateTaskStatus,
} from "../controllers/workspaceController/taskDetails.js";
import { handleGetNotes, handleNotesData } from "../controllers/workspaceController/notesDetails.js";
import {
  handleAcceptInvitation,
  handleDeleteInvitation,
  handleGetInvitationDetails,
  handleGetWorkspaceInvitations,
  handleRejectInvitation,
  handleSendInvitation,
} from "../controllers/workspaceController/invitationDetails.js";
import { handleValidEmail } from "../middlewares/authMiddlewares.js";
import { handleGetWorkspaceActivities } from "../controllers/workspaceController/activityDetails.js";
import {
  handleCreateComment,
  handleGetComments,
} from "../controllers/workspaceController/commentDetails.js";

const workspaceRouter = express.Router();

workspaceRouter.post("/workspaces", handleAccessToken, handleProjectDetails);
workspaceRouter.get("/workspaces/get-projects", handleAccessToken, handleGetProjectData);
workspaceRouter.get("/workspaces/dashboard/:workspaceId", handleAccessToken, handleGetWorkspaceDashboard);
workspaceRouter.get("/workspaces/:workspaceId", handleAccessToken, handleGetWorkspaceById);
workspaceRouter.patch("/workspaces/:workspaceId", handleAccessToken, handleUpdateWorkspace);
workspaceRouter.patch("/workspaces/:workspaceId/owner", handleAccessToken, handleTransferWorkspaceOwnership);
workspaceRouter.delete("/workspaces/:workspaceId/members/:memberId", handleAccessToken, handleRemoveWorkspaceMember);
workspaceRouter.delete("/workspaces/:workspaceId", handleAccessToken, handleDeleteWorkspace);

workspaceRouter.post("/workspaces/add-task/:workspaceData", handleAccessToken, handlePostTask);
workspaceRouter.get("/workspaces/get-task/:workspaceData", handleAccessToken, handleGetTasks);
workspaceRouter.patch("/tasks/:taskId/:workspaceData", handleAccessToken, handleUpdateTask);
workspaceRouter.delete("/tasks/:taskId/:workspaceData", handleAccessToken, handleDeleteTask);
workspaceRouter.patch("/tasks/:taskId/:workspaceData/status", handleAccessToken, handleUpdateTaskStatus);

workspaceRouter.put("/post-notes/:workspaceData", handleAccessToken, handleNotesData);
workspaceRouter.get("/get-notes/:workspaceData", handleAccessToken, handleGetNotes);

workspaceRouter.post("/workspaces/:workspaceData/invite", handleAccessToken, handleValidEmail, handleSendInvitation);
workspaceRouter.get("/workspaces/:workspaceData/invitations", handleAccessToken, handleGetWorkspaceInvitations);
workspaceRouter.delete("/workspaces/:workspaceData/invitations/:invitationId", handleAccessToken, handleDeleteInvitation);
workspaceRouter.get("/invitations/:token", handleGetInvitationDetails);
workspaceRouter.post("/accept-invitations/:token", handleAccessToken, handleAcceptInvitation);
workspaceRouter.post("/reject-invitations/:token", handleRejectInvitation);

workspaceRouter.get("/activity/:workspaceId", handleAccessToken, handleGetWorkspaceActivities);

workspaceRouter.get("/workspaces/:workspaceId/comments", handleAccessToken, handleGetComments);
workspaceRouter.post("/workspaces/:workspaceId/comments", handleAccessToken, handleCreateComment);

export default workspaceRouter;
