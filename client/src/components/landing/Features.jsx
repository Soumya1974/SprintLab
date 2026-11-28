import { useEffect, useRef } from "react";
import { LayoutGrid, Users, Bell } from "lucide-react";
import HeroKanban from "./HeroKanban";

const FEATURES = [
  {
    icon: LayoutGrid,
    title: "Live boards",
    description:
      "Move a task from To Do to Done and everyone viewing the board sees the change instantly. No refreshing, no guesswork.",
  },
  {
    icon: Users,
    title: "Focused team workspaces",
    description:
      "Give every team or project its own space. Invite the right people and keep access limited to those who need it.",
  },
  {
    icon: Bell,
    title: "Notifications that matter",
    description:
      "Hear about status changes and comments on the tasks you own, so you can stay informed without the noise.",
  },
];

const STACK_TOP = 112; // distance from top where the first card sticks
const STACK_GAP = 20;  // visible edge of each card behind

export default function Features() {
  const cardRefs = useRef([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const clamp = (n) => Math.min(Math.max(n, 0), 1);

    const desktop = window.matchMedia("(min-width: 1024px)");

    function update() {
      frame = 0;
      const cards = cardRefs.current.filter(Boolean);
      if (!desktop.matches) {
        cards.forEach((card) => {
          card.style.removeProperty("--scale");
          card.style.removeProperty("--shift");
        });
        return;
      }
      const rects = cards.map((card) => card.getBoundingClientRect());

      cards.forEach((card, i) => {
        // how many later cards have moved on top of this one
        let depth = 0;
        for (let j = i + 1; j < cards.length; j++) {
          const distance = rects[j].top - (STACK_TOP + j * STACK_GAP);
          depth += clamp(1 - distance / rects[j].height);
        }

        // parallax offset, from -1 to 1
        const offset = (rects[i].top - STACK_TOP) / window.innerHeight;

        card.style.setProperty("--scale", 1 - depth * 0.04);
        card.style.setProperty("--shift", `${Math.max(-1, Math.min(offset, 1)) * 60}px`);
      });
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section id="features" className="px-5 sm:px-6 py-14 sm:py-28">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-16">
        <div className="lg:sticky lg:top-28 self-start">
          <h2 className="text-3xl sm:text-4xl font-semibold text-slate-800 tracking-tight leading-tight mb-4">
            Clarity for every stage of your sprint
          </h2>
          <p className="max-w-md text-base text-slate-500 leading-relaxed">
            Plan the work, assign ownership and follow progress in one
            place, so your team can spend less time asking for updates
            and more time delivering.
          </p>
          <div className="mx-auto mt-16 max-w-4xl">
            <HeroKanban />
          </div>
        </div>

        <ul className="lg:pb-10">
          {FEATURES.map(({ icon: Icon, title, description }, i) => (
            // the <li> sticks, the inner div does the animation
            <li
              key={title}
              ref={(el) => (cardRefs.current[i] = el)}
              className="lg:sticky mb-6 sm:mb-10 lg:mb-16 last:mb-0"
              style={{ top: STACK_TOP + i * STACK_GAP }}
            >
              <div className="relative overflow-hidden sm:min-h-80 origin-top scale-[var(--scale,1)] rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-lg shadow-slate-200/60">
                <span
                  aria-hidden="true"
                  className="absolute right-6 bottom-0 text-9xl font-bold text-slate-100 translate-y-[var(--shift,0px)]"
                >
                  0{i + 1}
                </span>

                <div className="relative">
                  <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-8 translate-y-[calc(var(--shift,0px)*0.2)]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-800 mb-3">{title}</h3>
                  <p className="max-w-sm text-base text-slate-500 leading-relaxed">{description}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}