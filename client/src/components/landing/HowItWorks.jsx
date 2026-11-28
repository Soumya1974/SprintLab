import { useEffect, useRef } from "react";
import { Check } from "lucide-react";

const STEPS = [
  {
    title: "Create a workspace",
    description: "Give your team or project a dedicated home with its own name and colour.",
    points: ["Name your workspace", "Pick a colour", "Keep each project separate"],
  },
  {
    title: "Invite your team",
    description: "Bring in the people doing the work and control who has access.",
    points: ["Add teammates", "Scope access by workspace", "Share one view of the work"],
  },
  {
    title: "Plan your sprint",
    description: "Turn goals into clear tasks so everyone knows what comes next.",
    points: ["Add tasks to the board", "Assign an owner", "Set due dates"],
  },
  {
    title: "Move work forward",
    description: "Drag tasks across stages and let the board reflect real progress.",
    points: ["Pending", "In Progress", "Completed"],
  },
  {
    title: "Talk in real time",
    description: "Discuss work in SprintLab without losing context across other apps.",
    points: ["Real-time chat", "Quick team decisions", "Fewer status meetings"],
  },
  {
    title: "Stay informed",
    description: "Receive updates about the tasks you own and focus on what matters.",
    points: ["Status changes", "New comments", "Less notification noise"],
  },
];

// pinned scrolling only on large, tall screens
const PIN_QUERY =
  "(min-width: 1024px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)";

export default function HowItWorks() {
  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const barRef = useRef(null);

  useEffect(() => {
    const media = window.matchMedia(PIN_QUERY);
    const section = sectionRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    let distance = 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!media.matches || !distance) return;
      const progress = Math.min(Math.max(-section.getBoundingClientRect().top / distance, 0), 1);
      track.style.transform = `translateX(${-progress * distance}px)`;
      barRef.current.style.transform = `scaleX(${progress})`;
    };

    const measure = () => {
      track.style.transform = "";
      section.style.height = "";
      if (!media.matches) return;
      viewport.scrollLeft = 0;
      distance = Math.max(track.scrollWidth - viewport.clientWidth, 0);
      section.style.height = `${window.innerHeight + distance}px`;
      update();
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <section ref={sectionRef} id="how-it-works" className="overflow-x-clip bg-slate-50 border-y border-slate-100">
      <div className="relative py-14 sm:py-20 lg:[@media(min-height:650px)_and_(prefers-reduced-motion:no-preference)]:sticky lg:top-0 lg:[@media(min-height:650px)]:h-screen flex flex-col justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
        />

        <div className="relative w-full max-w-6xl mx-auto px-5 sm:px-6 mb-8 sm:mb-10">
          <h2 className="max-w-2xl text-3xl sm:text-4xl font-semibold text-slate-800 tracking-tight leading-tight">
            From new workspace to first sprint in minutes
          </h2>
        </div>

        <div ref={viewportRef} className="relative w-full min-w-0 overflow-x-auto lg:[@media(min-height:650px)_and_(prefers-reduced-motion:no-preference)]:overflow-hidden snap-x snap-mandatory lg:snap-none">
          <ol ref={trackRef} className="flex w-max gap-4 sm:gap-5 px-5 sm:px-6 lg:px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] py-2">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="group snap-center flex w-[82vw] sm:w-[80vw] max-w-sm flex-col border border-slate-200 bg-white p-6 sm:p-8 transition-all duration-300 hover:-translate-y-1 hover:border-blue-500 hover:shadow-lg hover:shadow-slate-200/60"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-sm font-semibold text-blue-600 transition-colors duration-300 group-hover:bg-blue-600 group-hover:text-white">
                  0{i + 1}
                </span>
                <h3 className="mt-8 text-xl font-semibold text-slate-800">{step.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-500">{step.description}</p>
                <ul className="mt-6 space-y-3 border-t border-slate-100 pt-6">
                  {step.points.map((point) => (
                    <li key={point} className="flex items-center gap-3 text-sm text-slate-600">
                      <Check className="h-4 w-4 shrink-0 text-blue-600" />
                      {point}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>

        <div className="relative hidden lg:block w-full max-w-6xl mx-auto px-6 mt-8">
          <div className="h-0.5 bg-slate-200">
            <div ref={barRef} className="h-0.5 origin-left scale-x-0 bg-blue-600" />
          </div>
        </div>
      </div>
    </section>  
  );

}