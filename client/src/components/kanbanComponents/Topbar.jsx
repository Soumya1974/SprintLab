import { useState, useRef, useEffect } from "react";
import { ChevronDown, Bell, Menu, CheckCheck } from "lucide-react";
import useWorkspaceStore from "../../store/workspaceStore";
import { Link } from "react-router-dom";
import api from "../../api/axios";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function formatNotifTime(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function Topbar({ onMenuClick }) {
  const [wsOpen, setWsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const wsRef = useRef(null);
  const notifRef = useRef(null);

  const allWorkspaces = useWorkspaceStore((state) => state.allWorkspaces);
  const workspaceData = useWorkspaceStore((state) => state.workspaceData);
  const selectWorkspace = useWorkspaceStore((state) => state.selectWorkspace);
  const user = useWorkspaceStore((state) => state.user);

  const fetchNotifications = async () => {
    try {
      const res = await api.get("/api/users/notifications");
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Keep UI quiet on transient notification fetch errors
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    const onFocus = () => fetchNotifications();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    function handleClick(e) {
      if (wsRef.current && !wsRef.current.contains(e.target)) setWsOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleMarkRead = async (notif) => {
    if (!notif.isRead) {
      try {
        const res = await api.patch(`/api/users/notifications/${notif._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount(res.data.unreadCount ?? Math.max(unreadCount - 1, 0));
      } catch {
        // ignore
      }
    }

    if (notif.workspaceId?._id) {
      selectWorkspace(notif.workspaceId._id);
      setNotifOpen(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch("/api/users/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const selectedWorkspace = allWorkspaces.find((workspace) => workspace._id === workspaceData);
  const defaultAvatar =
    "https://imgs.search.brave.com/7_-25qcHnU9PLXYYiiK-IwkQx93yFpp__txSD1are3s/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90NC5m/dGNkbi5uZXQvanBn/LzAwLzY0LzY3LzYz/LzM2MF9GXzY0Njc2/MzgzX0xkYm1oaU5N/NllwemIzRk00UFB1/RlA5ckhlN3JpOEp1/LmpwZw";

  return (
    <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-4 sm:px-6 shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Open sidebar"
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 active:scale-95 transition-all duration-150"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative" ref={wsRef}>
          <button
            onClick={() => setWsOpen(!wsOpen)}
            className="flex items-center gap-2 text-sm font-medium text-slate-700 border border-slate-200 px-3 py-2 hover:bg-slate-50 hover:border-slate-300 transition-colors duration-150"
          >
            <span className="max-w-45 truncate">
              {selectedWorkspace?.title || "Select Workspace"}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                wsOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {wsOpen && (
            <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-72 border border-slate-200 bg-white p-2 shadow-xl">
              <div className="max-h-72 overflow-y-auto">
                {allWorkspaces.length > 0 ? (
                  allWorkspaces.map((workspace) => (
                    <button
                      key={workspace._id}
                      onClick={() => {
                        selectWorkspace(workspace._id, workspace, workspace.dueDate);
                        setWsOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 px-2 py-2 text-left transition-colors ${
                        workspaceData === workspace._id
                          ? "bg-blue-50 text-blue-700"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span
                        className="flex h-7 w-7 items-center justify-center text-[10px] font-bold text-white"
                        style={{ backgroundColor: workspace.color || "#2563EB" }}
                      >
                        {workspace.title?.charAt(0)?.toUpperCase() || "W"}
                      </span>
                      <span className="truncate text-sm font-medium">{workspace.title}</span>
                    </button>
                  ))
                ) : (
                  <p className="px-2 py-3 text-sm text-slate-500">No workspaces found</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              if (next) fetchNotifications();
            }}
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-sm border border-slate-200 text-slate-500 hover:bg-slate-50 hover:border-slate-300 active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-80 max-w-[90vw] border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
                <span className="text-xs font-semibold text-slate-800">
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-400">
                    No notifications yet
                  </p>
                ) : (
                  notifications.map((notif) => (
                    <button
                      key={notif._id}
                      type="button"
                      onClick={() => handleMarkRead(notif)}
                      className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        notif.isRead ? "bg-white hover:bg-slate-50" : "bg-blue-50/50 hover:bg-blue-50"
                      }`}
                    >
                      <div className="h-7 w-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[11px] font-semibold shrink-0 mt-0.5">
                        {getInitials(notif.actor?.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-700 leading-snug">{notif.message}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {formatNotifTime(notif.createdAt)}
                        </p>
                      </div>
                      {!notif.isRead && (
                        <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0 mt-1.5" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <Link
          to="/userprofile"
          aria-label="Account"
          className="h-9 w-9 rounded-full active:scale-95 transition-all duration-150"
        >
          <img
            src={user?.avatar || getInitials(user?.name) || defaultAvatar}
            className="h-9 w-9 rounded-full object-cover hover:scale-102 hover:cursor-pointer transition-all duration-150"
            alt="Account"
          />
        </Link>
      </div>
    </header>
  );
}
