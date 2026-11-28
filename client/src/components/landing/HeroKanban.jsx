import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, MessageSquare } from "lucide-react";

const STAGES = [
  { key: "todo", label: "Pending", dot: "bg-slate-400" },
  { key: "progress", label: "In Progress", dot: "bg-blue-500" },
  { key: "done", label: "Completed", dot: "bg-emerald-500" },
];

const TASKS = [
  { id: "SL-24", stage: "todo", title: "Write onboarding emails", tag: "Marketing", color: "bg-amber-50 text-amber-700", user: "AK", comments: 2 },
  { id: "SL-27", stage: "todo", title: "Add billing settings", tag: "Backend", color: "bg-violet-50 text-violet-700", user: "RS", comments: 1 },
  { id: "SL-21", stage: "progress", title: "Real-time team chat", tag: "Feature", color: "bg-blue-50 text-blue-700", user: "PM", comments: 5 },
  { id: "SL-18", stage: "done", title: "Workspace invites", tag: "Feature", color: "bg-blue-50 text-blue-700", user: "NJ", comments: 3 },
];

const MOVING = { id: "SL-30", title: "Ship landing page", tag: "Design", color: "bg-rose-50 text-rose-700", user: "DD", comments: 4 };

function Card({ task, done, active, innerRef }) {
  return (
    <div
      ref={innerRef}
      className={`rounded-lg border bg-white p-3 ${active ? "border-blue-400 shadow-lg shadow-blue-100" : "border-slate-200 shadow-sm"}`}
    >
      <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${task.color}`}>{task.tag}</span>
      <p className="mt-2 text-xs sm:text-[13px] font-medium text-slate-800 leading-snug">{task.title}</p>
      <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400">
        <span className="flex items-center gap-1">
          {done && <Check className="h-3 w-3 text-emerald-500" />}
          {task.id}
        </span>
        <span className="flex items-center gap-2">
          <span className="flex items-center gap-0.5">
            <MessageSquare className="h-3 w-3" />
            {task.comments}
          </span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-[9px] font-medium text-white">
            {task.user}
          </span>
        </span>
      </div>
    </div>
  );
}

export default function HeroKanban() {
  const [step, setStep] = useState(0);
  const movingRef = useRef(null);
  const lastRect = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      lastRect.current = movingRef.current.getBoundingClientRect();
      setStep((s) => (s + 1) % STAGES.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  // slide the card from its old position to its new one
  useLayoutEffect(() => {
    if (!lastRect.current) return;
    const next = movingRef.current.getBoundingClientRect();
    const x = lastRect.current.left - next.left;
    const y = lastRect.current.top - next.top;
    movingRef.current.animate(
      [
        { transform: `translate(${x}px, ${y}px) rotate(0deg)` },
        { transform: `translate(${x / 2}px, ${y / 2}px) rotate(3deg) scale(1.05)` },
        { transform: "none" },
      ],
      { duration: 700, easing: "ease-in-out" }
    );
  }, [step]);

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
      <div className="min-w-[520px]">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <span className="text-sm font-semibold text-slate-800">SprintLab: Sprint 12</span>
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 p-3 sm:p-4">
          {STAGES.map((stage, i) => {
            const tasks = TASKS.filter((t) => t.stage === stage.key);
            return (
              <div key={stage.key} className="min-h-80 rounded-lg bg-slate-50 p-2">
                <div className="mb-2 flex items-center gap-2 px-1 py-1">
                  <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                  <span className="text-xs font-semibold text-slate-600">{stage.label}</span>
                  <span className="ml-auto text-xs text-slate-400">{tasks.length + (step === i ? 1 : 0)}</span>
                </div>
                <div className="flex flex-col gap-2">
                  {step === i && (
                    <Card task={MOVING} done={i === 2} active innerRef={movingRef} />
                  )}
                  {tasks.slice(0, step === i ? 1 : 2).map((task) => (
                    <Card key={task.id} task={task} done={i === 2} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}