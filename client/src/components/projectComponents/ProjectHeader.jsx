import {
  UserPlus,
  Settings,
  ChevronDown,
  LogOutIcon,
  Trash2,
  UserMinus,
  X,
  Loader2,
  Search,
  Users,
} from "lucide-react";

import useWorkspaceStore from "../../store/workspaceStore";
import InviteModal from "../../Modals/InviteModal";
import { socket } from "../../socket";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";

export default function ProjectHeader({
  workspace,
  onlineUsers = [],
  onWorkspaceUpdated,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [showTaskDeleteModal, setShowTaskDeleteModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [taskSearch, setTaskSearch] = useState("");
  const [confirmTask, setConfirmTask] = useState(null);
  const [confirmMember, setConfirmMember] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [realtimeOnlineUsers, setRealtimeOnlineUsers] =
    useState(onlineUsers);

  const inviteBtnRef = useRef(null);
  const settingsRef = useRef(null);
  const membersRef = useRef(null);

  const clearWorkspaceData =
    useWorkspaceStore(
      (state) => state.clearWorkspaceData
    );
  const currentUser = useWorkspaceStore((state) => state.user);
  const refreshWorkspaces = useWorkspaceStore((state) => state.refreshWorkspaces);

  const currentUserId = currentUser?._id?.toString?.() || currentUser?.id?.toString?.();
  const ownerId =
    workspace?.owner?._id?.toString?.() || workspace?.owner?.toString?.();
  const currentMemberRecord = (workspace?.members || []).find(
    (m) => (m.user?._id?.toString?.() || m.user?.toString?.()) === currentUserId
  );
  const isOwner = Boolean(currentUserId && ownerId && ownerId === currentUserId);
  const canManage =
    Boolean(currentUserId) &&
    (isOwner || currentMemberRecord?.role === "team");

  useEffect(() => {
    function handleOutside(e) {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setSettingsOpen(false);
      }
      if (membersRef.current && !membersRef.current.contains(e.target)) {
        setMembersOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function openDeleteTaskModal() {
    if (!workspace?._id) return;
    setSettingsOpen(false);
    setShowTaskDeleteModal(true);
    setTasksLoading(true);
    setConfirmTask(null);
    setTaskSearch("");
    try {
      const res = await api.get(`/api/workspaces/get-task/${workspace._id}`, {
        params: { page: 1, limit: 50 },
      });
      setTasks(res.data.projectData || []);
    } catch {
      toast.error("Failed to load tasks");
    } finally {
      setTasksLoading(false);
    }
  }

  async function handleDeleteTask() {
    if (!confirmTask || !workspace?._id) return;
    setActionLoading(true);
    try {
      const res = await api.delete(
        `/api/tasks/${confirmTask._id}/${workspace._id}`,
        { withCredentials: true }
      );
      toast.success(res.data.message || "Task deleted");
      setTasks((prev) => prev.filter((t) => t._id !== confirmTask._id));
      setConfirmTask(null);
      refreshWorkspaces();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete task");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleRemoveMember() {
    if (!confirmMember || !workspace?._id) return;
    setActionLoading(true);
    try {
      const res = await api.delete(
        `/api/workspaces/${workspace._id}/members/${confirmMember._id}`,
        { withCredentials: true }
      );
      toast.success(res.data.message || "Member removed");
      setConfirmMember(null);
      onWorkspaceUpdated?.(res.data.workspace);
      refreshWorkspaces();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove member");
    } finally {
      setActionLoading(false);
    }
  }

  // --------------------------------------------------
  // MEMBERS
  // --------------------------------------------------

  const rawMembers = workspace?.members || [];

  const membersList = [];
  const seenIds = new Set();

  // Add owner
  if (
    workspace?.owner &&
    typeof workspace.owner === "object" &&
    workspace.owner._id
  ) {
    const ownerIdStr = workspace.owner._id.toString();
    seenIds.add(ownerIdStr);
    membersList.push({ ...workspace.owner, workspaceRole: "Owner" });
  }

  // Add members
  for (const member of rawMembers) {
    const user = member.user || member;

    if (
      user &&
      user._id &&
      !seenIds.has(user._id.toString())
    ) {
      seenIds.add(user._id.toString());
      membersList.push({
        ...user,
        workspaceRole: member.role === "team" ? "Member" : "Viewer",
      });
    }
  }

  // --------------------------------------------------
  // ONLINE USERS
  // --------------------------------------------------

  useEffect(() => {
    setRealtimeOnlineUsers(onlineUsers);
  }, [onlineUsers]);

  useEffect(() => {
    const handleOnlineUsers = (users) => {
      setRealtimeOnlineUsers(users);
    };

    socket.on(
      "workspace:online-users",
      handleOnlineUsers
    );

    return () => {
      socket.off(
        "workspace:online-users",
        handleOnlineUsers
      );
    };
  }, []);

  const onlineUserIds = new Set(
    (realtimeOnlineUsers || []).map(
      (id) => id?.toString()
    )
  );

  const onlineCount = membersList.filter(
    (member) =>
      onlineUserIds.has(
        member._id?.toString()
      )
  ).length;

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="sticky top-0 z-20 mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-5 py-2 backdrop-blur supports-backdrop-filter:bg-white/80">

      {/* Workspace information */}

      <div>

        <div className="flex items-center gap-3 mb-1.5">

          <h1 className="text-2xl font-semibold text-slate-800">
            {workspace?.title || "Workspace"}
          </h1>

          {workspace?.status && (
            <span
              style={{
                color: workspace.color,
              }}
              className="text-xs font-medium bg-violet-50 px-2.5 py-1"
            >
              {workspace.status}
            </span>
          )}

        </div>

        <p className="text-sm text-slate-500">
          {workspace?.description || ""}
        </p>

      </div>


      {/* Right side — scrollable on mobile */}

      <div className="flex w-full sm:w-auto items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-hide pb-1 sm:pb-0">

        {/* Online members & roles component */}
        {membersList.length > 0 && (
          <div className="relative shrink-0 sm:border-r sm:border-slate-200 sm:pr-3" ref={membersRef}>
            <button
              type="button"
              onClick={() => setMembersOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              <Users className="h-3.5 w-3.5 text-slate-500 shrink-0" />
              <span>
                {onlineCount}/{membersList.length} online
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
                  membersOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {membersOpen && (
              <div className="fixed inset-x-4 top-28 sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] z-50 sm:w-72 border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-slate-800">
                    Workspace Members ({membersList.length})
                  </span>
                  <span className="text-[11px] font-medium text-emerald-600">
                    {onlineCount} online
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {membersList.map((member) => {
                    const isOnline = onlineUserIds.has(member._id?.toString());
                    const initial = member.name ? member.name.charAt(0).toUpperCase() : "?";

                    return (
                      <div
                        key={member._id}
                        className="flex items-center justify-between gap-2.5 px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="relative h-8 w-8 shrink-0 rounded-full bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center">
                            {member.avatar ? (
                              <img
                                src={member.avatar}
                                alt={member.name}
                                className="h-full w-full rounded-full object-cover"
                              />
                            ) : (
                              initial
                            )}
                            <span
                              className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                                isOnline ? "bg-emerald-500" : "bg-slate-300"
                              }`}
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-800">
                              {member.name}
                            </p>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-medium ${
                                isOnline ? "text-emerald-600" : "text-slate-400"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isOnline ? "bg-emerald-500" : "bg-slate-300"
                                }`}
                              />
                              {isOnline ? "Online" : "Offline"}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 border px-2 py-0.5 text-[10px] font-semibold ${
                            member.workspaceRole === "Owner"
                              ? "border-blue-200 bg-blue-50 text-blue-700"
                              : member.workspaceRole === "Member"
                              ? "border-slate-200 bg-slate-50 text-slate-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {member.workspaceRole}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}


        {/* Buttons */}

        <div className="flex shrink-0 items-center gap-2">

          <button
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-200 border border-slate-200 active:scale-95 px-3 py-2 sm:px-3.5 hover:cursor-pointer transition-colors duration-150"
            onClick={clearWorkspaceData}
          >
            <LogOutIcon className="h-4 w-4 shrink-0" />
            Back
          </button>


          {canManage && (
            <button
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-200 border border-slate-200 active:scale-95 px-3 py-2 sm:px-3.5 hover:cursor-pointer transition-colors duration-150"
              onClick={() => setIsOpen(true)}
              ref={inviteBtnRef}
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              Invite
            </button>
          )}


          <div className="relative shrink-0" ref={settingsRef}>
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:scale-95 px-3 py-2 sm:px-3.5 hover:cursor-pointer transition-all duration-150"
            >
              <Settings className="h-4 w-4 shrink-0" />
              Settings
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                  settingsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {settingsOpen && (
              <div className="fixed right-4 top-28 sm:absolute sm:right-0 sm:top-[calc(100%+8px)] z-50 w-56 border border-slate-200 bg-white py-1.5 shadow-xl">
                {canManage ? (
                  <>
                    <button
                      type="button"
                      onClick={openDeleteTaskModal}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete a task
                    </button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          setConfirmMember(null);
                          setShowMemberModal(true);
                        }}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        <UserMinus className="h-4 w-4" />
                        Remove a member
                      </button>
                    )}
                  </>
                ) : (
                  <p className="px-3.5 py-2 text-xs text-slate-500">
                    Viewers have read-only access.
                  </p>
                )}
              </div>
            )}
          </div>

        </div>

      </div>


      {/* Invite modal */}

      {isOpen && (
        <InviteModal
          anchorRef={inviteBtnRef}
          onClose={() => setIsOpen(false)}
        />
      )}

      {/* Delete Task Modal */}
      {showTaskDeleteModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
            onClick={() => setShowTaskDeleteModal(false)}
          >
            <div
              className="w-full max-w-md border border-slate-200 bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-slate-900">Delete a task</h3>
                <button
                  type="button"
                  onClick={() => setShowTaskDeleteModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {confirmTask ? (
                <div>
                  <p className="text-sm text-slate-600">
                    Are you sure you want to delete{" "}
                    <span className="font-semibold text-slate-900">{confirmTask.title}</span>?
                    This will remove it from the board and activity feed.
                  </p>
                  <div className="mt-5 flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setConfirmTask(null)}
                      className="border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleDeleteTask}
                      className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Confirm Delete
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                      placeholder="Search tasks..."
                      className="w-full border border-slate-200 pl-8 pr-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-200">
                    {tasksLoading ? (
                      <div className="flex items-center justify-center py-8 text-slate-400">
                        <Loader2 className="h-5 w-5 animate-spin" />
                      </div>
                    ) : tasks.filter((t) =>
                        t.title?.toLowerCase().includes(taskSearch.toLowerCase())
                      ).length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">No tasks found</p>
                    ) : (
                      tasks
                        .filter((t) =>
                          t.title?.toLowerCase().includes(taskSearch.toLowerCase())
                        )
                        .map((task) => (
                          <div
                            key={task._id}
                            className="flex items-center justify-between gap-2 px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-slate-800">
                                {task.title}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {task.status} · {task.priority || "Low"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setConfirmTask(task)}
                              className="shrink-0 inline-flex items-center gap-1 border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Remove Member Modal */}
      {showMemberModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
            onClick={() => setShowMemberModal(false)}
          >
            <div
              className="w-full max-w-md border border-slate-200 bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-slate-900">Remove team member</h3>
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {confirmMember ? (
                <div>
                  <p className="text-sm text-slate-600">
                    Remove <span className="font-semibold text-slate-900">{confirmMember.name}</span>{" "}
                    from <span className="font-medium">{workspace?.title}</span>? They will lose
                    access to this workspace.
                  </p>
                  <div className="mt-5 flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setConfirmMember(null)}
                      className="border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleRemoveMember}
                      className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Confirm Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-200">
                  {rawMembers.filter(
                    (m) => (m.user?._id?.toString?.() || m.user?.toString?.()) !== ownerId
                  ).length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">
                      No removable members in this workspace.
                    </p>
                  ) : (
                    rawMembers
                      .filter(
                        (m) => (m.user?._id?.toString?.() || m.user?.toString?.()) !== ownerId
                      )
                      .map((m) => {
                        const u = m.user || {};
                        return (
                          <div
                            key={u._id}
                            className="flex items-center justify-between gap-2 px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-slate-800">
                                {u.name || "Member"}
                              </p>
                              <p className="truncate text-[11px] text-slate-400">
                                {u.email} · {m.role}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setConfirmMember(u)}
                              className="shrink-0 inline-flex items-center gap-1 border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <UserMinus className="h-3 w-3" />
                              Remove
                            </button>
                          </div>
                        );
                      })
                  )}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

    </div>
  );
}