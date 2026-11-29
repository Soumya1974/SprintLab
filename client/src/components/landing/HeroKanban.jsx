import { useEffect, useLayoutEffect, useRef, useState } from "react";

const STAGES = [
  { key: "todo", label: "Pending" },
  { key: "progress", label: "In Progress" },
  { key: "done", label: "Completed" },
];

const TASKS = [
  { id: "SL-24", stage: "todo", title: "Write onboarding emails", tag: "Marketing", user: "AK", comments: 2 },
  { id: "SL-27", stage: "todo", title: "Add billing settings", tag: "Backend", user: "RS", comments: 1 },
  { id: "SL-21", stage: "progress", title: "Real-time team chat", tag: "Feature", user: "PM", comments: 5 },
  { id: "SL-18", stage: "done", title: "Workspace invites", tag: "Feature", user: "NJ", comments: 3 },
];

const MOVING = { id: "SL-30", title: "Ship landing page", tag: "Design", user: "DD", comments: 4 };

function Card({ task, active, innerRef }) {
  return (
    <div
      ref={innerRef}
      className={`rounded-md border bg-white p-3 ${active ? "border-slate-400" : "border-slate-200"}`}
    >
      <p className="text-xs font-medium leading-snug text-slate-700 sm:text-[13px]">{task.title}</p>
      <p className="mt-1 text-[11px] text-slate-400">{task.tag}</p>
      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
        <span>{task.id}</span>
        <span title={`${task.comments} comments`}>{task.user}</span>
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
        { transform: `translate(${x}px, ${y}px)` },
        { transform: "none" },
      ],
      { duration: 700, easing: "ease-in-out" }
    );
  }, [step]);

  return (
    <div className="w-full overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="min-w-[520px]">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <span className="text-sm font-semibold text-slate-800">SprintLab</span>
          <span className="text-xs text-slate-400">Live</span>
        </div>

        <div className="grid grid-cols-3 gap-3 p-3 sm:p-4">
          {STAGES.map((stage, i) => {
            const tasks = TASKS.filter((t) => t.stage === stage.key);
            return (
              <div key={stage.key} className="min-h-80 rounded-lg bg-slate-50 p-2">
                <div className="mb-2 flex items-center gap-2 px-1 py-1">
                  <span className="text-xs font-medium text-slate-500">{stage.label}</span>
                  <span className="ml-auto text-xs text-slate-400">{tasks.length + (step === i ? 1 : 0)}</span>
                </div>
                <div className="flex flex-col gap-2">
                  {step === i && (
                    <Card task={MOVING} active innerRef={movingRef} />
                  )}
                  {tasks.slice(0, step === i ? 1 : 2).map((task) => (
                    <Card key={task.id} task={task} />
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