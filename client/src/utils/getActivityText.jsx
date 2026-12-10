const STATUS_LABELS = {
  todo: "Todo",
  "in-progress": "In Progress",
  done: "Done",
};

function formatStatus(val) {
  if (!val) return "unknown";
  return STATUS_LABELS[val] || val;
}

export const getActivityText = (activity) => {
  const name = activity.userId?.name || "Someone";
  const details = activity.details || {};

  switch (activity.action) {
    case "WORKSPACE_CREATED":
      return (
        <>
          <b className="font-semibold text-slate-800">{name}</b> created workspace &quot;
          {details.workspaceTitle}&quot;
        </>
      );

    case "WORKSPACE_UPDATED":
      return (
        <>
          <b className="font-semibold text-slate-800">{name}</b> updated workspace{" "}
          {details.workspaceTitle ? (
            <b className="font-semibold text-slate-800">&quot;{details.workspaceTitle}&quot;</b>
          ) : (
            "details"
          )}
        </>
      );

    case "WORKSPACE_OWNERSHIP_TRANSFERRED":
      return (
        <>
          <b className="font-semibold text-slate-800">{name}</b> transferred workspace ownership to{" "}
          <b className="font-semibold text-slate-800">{details.newOwnerName || "another member"}</b>
        </>
      );

    case "TASK_CREATED":
      return (
        <>
          <b className="font-semibold text-slate-800">{name}</b> created task{" "}
          <b className="font-semibold text-slate-800">&quot;{details.taskTitle}&quot;</b>
        </>
      );

    case "TASK_UPDATED":
      return (
        <>
          <b className="font-semibold text-slate-800">{name}</b> updated task{" "}
          <b className="font-semibold text-slate-800">&quot;{details.taskTitle}&quot;</b>
        </>
      );

    case "COMMENT_ADDED":
      return (
        <>
          <b className="font-semibold text-slate-800">{name}</b>{" "}
          {details.isReply ? "replied to a comment" : "added a comment"}
        </>
      );

    case "MEMBER_INVITED":
      return (
        <>
          <b className="font-semibold text-slate-800">{name}</b> invited{" "}
          <b className="font-semibold text-slate-800">{details.email}</b> as a {details.role}
        </>
      );

    case "MEMBER_JOINED":
      return (
        <>
          <b className="font-semibold text-slate-800">{details.memberName} </b>(
          {details.email}) joined{" "}
          <b className="font-semibold text-slate-800">&quot;{details.workspace}&quot;</b> as a{" "}
          {details.role}
        </>
      );

    case "MEMBER_REMOVED":
      return (
        <>
          <b className="font-semibold text-slate-800">{name}</b> removed{" "}
          <b className="font-semibold text-slate-800">{details.memberName || "a member"}</b> from the
          workspace
        </>
      );

    case "TASK_STATUS_CHANGED": {
      const prev = formatStatus(details.previousStatus || details.from);
      const next = formatStatus(details.currentStatus || details.to);
      return (
        <>
          <b className="font-semibold text-slate-800">{name}</b> moved task{" "}
          <b className="font-semibold text-slate-800">&quot;{details.taskTitle}&quot;</b> from{" "}
          <span className="font-medium text-slate-700">{prev}</span> to{" "}
          <span className="font-medium text-slate-700">{next}</span>
        </>
      );
    }

    default:
      return activity.action;
  }
};
