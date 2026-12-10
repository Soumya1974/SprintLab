import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import api from "../api/axios";
import { X, ChevronDown, Mail, UserPlus, Eye, Users, Trash2, Loader2 } from "lucide-react";
import useWorkspaceStore from "../store/workspaceStore";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STATUS_BADGE = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  expired: "bg-slate-100 text-slate-500 border-slate-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function InviteModal({ onClose, anchorRef }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");
  const [roleOpen, setRoleOpen] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [invitations, setInvitations] = useState([]);
  const [invitationsLoading, setInvitationsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const workspaceData = useWorkspaceStore((state) => state.workspaceData);

  const fetchInvitations = async () => {
    if (!workspaceData) return;
    setInvitationsLoading(true);
    try {
      const res = await api.get(`/api/workspaces/${workspaceData}/invitations`);
      setInvitations(res.data.invitations || []);
    } catch {
      // Keep quiet if unable to fetch invitations
    } finally {
      setInvitationsLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, [workspaceData]);

  const validateEmail = (value) => {
    if (!value) {
      setEmailError("Email is required");
      return false;
    }
    if (!EMAIL_REGEX.test(value)) {
      setEmailError("Enter a valid email address");
      return false;
    }
    setEmailError("");
    return true;
  };

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    if (emailError) validateEmail(value);
  };

  const handleInvite = async () => {
    if (!validateEmail(email)) return;
    setSubmitting(true);

    try {
      const response = await api.post(
        `/api/workspaces/${workspaceData}/invite`,
        { email, role },
        { withCredentials: true }
      );

      if (response.status === 200) {
        toast.success(response.data.message);
        setEmail("");
        await fetchInvitations();
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Something went wrong";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteInvitation = async (invitationId) => {
    setDeletingId(invitationId);
    try {
      const res = await api.delete(
        `/api/workspaces/${workspaceData}/invitations/${invitationId}`,
        { withCredentials: true }
      );
      toast.success(res.data.message || "Invitation deleted");
      setInvitations((prev) => prev.filter((inv) => inv._id !== invitationId));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete invitation");
    } finally {
      setDeletingId(null);
    }
  };

  const rect = anchorRef?.current?.getBoundingClientRect();
  const desktopStyle = rect
    ? {
        top: rect.bottom + window.scrollY + 10,
        left: Math.max(16, rect.left + window.scrollX - 420),
      }
    : {};

  const modalBody = (
    <>
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <h2 className="text-lg font-semibold text-slate-900">Invite to workspace</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <div className="px-6 py-4 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Email address
          </label>
          <div className="relative">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              value={email}
              onChange={handleEmailChange}
              onBlur={(e) => validateEmail(e.target.value)}
              placeholder="name@company.com"
              className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition bg-white ${
                emailError
                  ? "border-red-400 focus:ring-red-400 focus:border-red-400"
                  : "border-slate-300 focus:ring-indigo-500 focus:border-indigo-500"
              }`}
            />
          </div>
          {emailError && <p className="mt-1.5 text-xs text-red-500">{emailError}</p>}
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => setRoleOpen(!roleOpen)}
            className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="text-sm font-medium text-slate-700">
              Role: <span className="capitalize text-indigo-600">{role}</span>
            </span>
            <ChevronDown
              size={16}
              className={`text-slate-400 transition-transform ${roleOpen ? "rotate-180" : ""}`}
            />
          </button>

          {roleOpen && (
            <div className="p-3 space-y-2 bg-white">
              <label
                className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                  role === "viewer"
                    ? "border-indigo-500 bg-indigo-50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="invite-role"
                  value="viewer"
                  checked={role === "viewer"}
                  onChange={(e) => setRole(e.target.value)}
                  className="accent-indigo-600"
                />
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-slate-700" />
                  <span className="text-sm text-slate-700">Viewer</span>
                </div>
              </label>

              <label
                className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                  role === "team"
                    ? "border-indigo-500 bg-indigo-50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="invite-role"
                  value="team"
                  checked={role === "team"}
                  onChange={(e) => setRole(e.target.value)}
                  className="accent-indigo-600"
                />
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-slate-700" />
                  <span className="text-sm text-slate-700">Team member</span>
                </div>
              </label>
            </div>
          )}
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          Viewer can only view tasks and notes | Team members can create and edit tasks and collaborate.
        </p>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleInvite}
            disabled={submitting}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:bg-indigo-300 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? (
              <>
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <UserPlus size={16} />
                Invite
              </>
            )}
          </button>
        </div>

        {/* Sent Invitations */}
        <div className="border-t border-slate-200 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
            Invited ({invitations.length})
          </h3>

          <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-200 bg-white">
            {invitationsLoading ? (
              <div className="flex items-center justify-center py-5 text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : invitations.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No invitations sent yet.
              </p>
            ) : (
              invitations.map((inv) => (
                <div
                  key={inv._id}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-800">{inv.email}</p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 capitalize">
                        {inv.role === "team" ? "Member" : "Viewer"}
                      </span>
                      <span
                        className={`border px-1.5 py-0.2 text-[10px] font-medium capitalize ${
                          STATUS_BADGE[inv.status] || "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === inv._id}
                    onClick={() => handleDeleteInvitation(inv._id)}
                    aria-label={`Delete invitation for ${inv.email}`}
                    title="Delete invitation"
                    className="shrink-0 p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    {deletingId === inv._id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );

  return createPortal(
    <>
      {/* Mobile */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:hidden">
        <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
        <div className="relative w-full max-w-md bg-white shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
          {modalBody}
        </div>
      </div>

      {/* Desktop */}
      <div className="hidden lg:block fixed inset-0 z-50">
        <div className="absolute inset-0" onClick={onClose} />
        <div
          style={desktopStyle}
          className="absolute w-105 bg-white shadow-xl border border-slate-300 max-h-[85vh] overflow-y-auto"
        >
          {modalBody}
        </div>
      </div>
    </>,
    document.body
  );
}
