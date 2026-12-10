import { useEffect, useMemo, useState } from "react";
import { Send, Reply, X, AtSign, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import useWorkspaceStore from "../../store/workspaceStore";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "U";
}

function formatTime(dateStr) {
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

function renderContentWithMentions(content = "") {
  const parts = content.split(/(@[A-Za-z0-9_.\- ]+?)(?=\s|$|[.,!?])/g);
  return parts.map((part, idx) =>
    part.startsWith("@") ? (
      <span key={idx} className="font-medium text-blue-600">
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

function AvatarBadge({ user, size = "h-8 w-8" }) {
  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.name || "User"}
        className={`${size} rounded-full object-cover shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${size} rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold shrink-0`}
    >
      {getInitials(user?.name)}
    </div>
  );
}

export default function CommentsSection({ onToggle, maximized }) {
  const workspaceId = useWorkspaceStore((state) => state.workspaceData);
  const allWorkspaces = useWorkspaceStore((state) => state.allWorkspaces);
  const currentUser = useWorkspaceStore((state) => state.user);

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [content, setContent] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [mentionIds, setMentionIds] = useState([]);
  const [showMentionList, setShowMentionList] = useState(false);

  const activeWorkspace = allWorkspaces.find((w) => w._id === workspaceId);
  const currentUserId = currentUser?._id?.toString?.() || currentUser?.id?.toString?.();
  const ownerId = activeWorkspace?.owner?._id?.toString?.() || activeWorkspace?.owner?.toString?.();
  const currentMemberRecord = (activeWorkspace?.members || []).find(
    (m) => (m.user?._id?.toString?.() || m.user?.toString?.()) === currentUserId
  );
  const canComment =
    !activeWorkspace ||
    !currentUserId ||
    ownerId === currentUserId ||
    currentMemberRecord?.role === "team";

  const participants = useMemo(() => {
    if (!activeWorkspace) return [];
    const map = new Map();
    if (activeWorkspace.owner && typeof activeWorkspace.owner === "object") {
      map.set(activeWorkspace.owner._id, activeWorkspace.owner);
    }
    (activeWorkspace.members || []).forEach((m) => {
      if (m.user && typeof m.user === "object" && m.user._id) {
        map.set(m.user._id, m.user);
      }
    });
    return [...map.values()];
  }, [activeWorkspace]);

  const mentionMatch = content.match(/@([^\s@]*)$/);
  const mentionQuery = mentionMatch ? mentionMatch[1].toLowerCase() : "";
  const filteredParticipants = participants.filter((p) =>
    !mentionQuery || p.name?.toLowerCase().includes(mentionQuery)
  );

  useEffect(() => {
    if (!workspaceId) {
      setComments([]);
      return;
    }

    let mounted = true;
    setLoading(true);
    api
      .get(`/api/workspaces/${workspaceId}/comments`)
      .then((res) => {
        if (mounted) setComments(res.data.comments || []);
      })
      .catch(() => {
        if (mounted) toast.error("Failed to load comments");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [workspaceId]);

  function handleInputChange(e) {
    const val = e.target.value;
    setContent(val);
    setShowMentionList(/@[^\s@]*$/.test(val));
  }

  function handleSelectMention(member) {
    const token = `@${member.name} `;
    if (/@[^\s@]*$/.test(content)) {
      setContent((prev) => prev.replace(/@[^\s@]*$/, token));
    } else {
      setContent((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${token}`);
    }
    setMentionIds((prev) => (prev.includes(member._id) ? prev : [...prev, member._id]));
    setShowMentionList(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!workspaceId) return;

    const trimmed = content.trim();
    if (!trimmed) return;

    // Include any participant whose @Name still appears in the text
    const activeMentionIds = participants
      .filter((p) => mentionIds.includes(p._id) || trimmed.includes(`@${p.name}`))
      .map((p) => p._id);

    try {
      setSubmitting(true);
      const res = await api.post(
        `/api/workspaces/${workspaceId}/comments`,
        {
          content: trimmed,
          parentCommentId: replyingTo?._id || null,
          mentionIds: activeMentionIds,
        },
        { withCredentials: true }
      );

      const newComment = res.data.comment;
      if (replyingTo) {
        setComments((prev) =>
          prev.map((c) =>
            c._id === replyingTo._id
              ? { ...c, replies: [...(c.replies || []), newComment] }
              : c
          )
        );
      } else {
        setComments((prev) => [newComment, ...prev]);
      }

      setContent("");
      setReplyingTo(null);
      setMentionIds([]);
      setShowMentionList(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full border border-slate-200 bg-white p-5 animate-fade-in-up">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-800">Comments</h2>

        <button
          type="button"
          onClick={onToggle}
          className="text-sm font-medium text-slate-500 transition-colors duration-200 hover:text-blue-600 cursor-pointer"
        >
          {maximized ? "View Less" : "View All"}
        </button>
      </div>

      <div
        className={`mb-4 flex flex-col gap-4 overflow-y-auto pr-1 scrollbar-hide ${
          maximized ? "max-h-[60vh]" : "max-h-72"
        }`}
      >
        {loading ? (
          <div className="flex items-center justify-center py-8 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : comments.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No comments yet. Start the conversation below.
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment._id} className="space-y-2.5">
              <div className="flex items-start gap-3">
                <AvatarBadge user={comment.author} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {comment.author?.name || "Member"}
                      </p>
                      <p className="text-xs text-slate-400 shrink-0">
                        {formatTime(comment.createdAt)}
                      </p>
                    </div>
                    {canComment && (
                      <button
                        type="button"
                        onClick={() => setReplyingTo(comment)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-blue-600 cursor-pointer shrink-0"
                      >
                        <Reply className="h-3 w-3" />
                        Reply
                      </button>
                    )}
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed mt-0.5 break-words">
                    {renderContentWithMentions(comment.content)}
                  </p>
                </div>
              </div>

              {comment.replies?.length > 0 && (
                <div className="ml-8 pl-3 border-l-2 border-slate-100 space-y-2.5">
                  {comment.replies.map((reply) => (
                    <div key={reply._id} className="flex items-start gap-2.5">
                      <AvatarBadge user={reply.author} size="h-6 w-6" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2">
                          <p className="truncate text-xs font-semibold text-slate-800">
                            {reply.author?.name || "Member"}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {formatTime(reply.createdAt)}
                          </p>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed mt-0.5 break-words">
                          {renderContentWithMentions(reply.content)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {replyingTo && (
        <div className="mb-2 flex items-center justify-between bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs text-blue-700">
          <span className="truncate">
            Replying to <span className="font-semibold">{replyingTo.author?.name}</span>
          </span>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="text-blue-500 hover:text-blue-700 cursor-pointer"
            aria-label="Cancel reply"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {canComment ? (
        <form onSubmit={handleSubmit} className="relative">
          {showMentionList && filteredParticipants.length > 0 && (
            <div className="absolute bottom-full left-0 mb-1.5 z-30 w-full max-h-40 overflow-y-auto border border-slate-200 bg-white shadow-lg">
              {filteredParticipants.map((member) => (
                <button
                  key={member._id}
                  type="button"
                  onClick={() => handleSelectMention(member)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-blue-50 cursor-pointer"
                >
                  <AvatarBadge user={member} size="h-5 w-5" />
                  <span className="font-medium text-slate-800">{member.name}</span>
                  <span className="truncate text-slate-400">{member.email}</span>
                </button>
              ))}
            </div>
          )}

          <div className="relative flex items-center">
            <input
              type="text"
              value={content}
              onChange={handleInputChange}
              placeholder={
                replyingTo
                  ? `Reply to ${replyingTo.author?.name}... (@ to mention)`
                  : "Add a comment... (type @ to mention)"
              }
              className="w-full rounded-lg border border-slate-200 pl-3.5 pr-16 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition-colors duration-150 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />

            <button
              type="button"
              onClick={() => setShowMentionList((v) => !v)}
              aria-label="Mention member"
              title="Mention workspace member"
              className="absolute right-9 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              <AtSign className="h-3.5 w-3.5" />
            </button>

            <button
              type="submit"
              disabled={submitting || !content.trim()}
              aria-label="Send comment"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-blue-600 transition-colors duration-150 hover:bg-blue-50 disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      ) : (
        <p className="border-t border-slate-100 pt-3 text-xs text-slate-400 text-center">
          Viewers have read-only access.
        </p>
      )}
    </div>
  );
}
