import { useEffect, useRef } from "react";
import HeroKanban from "./HeroKanban";

const BASE = "https://res.cloudinary.com/jekcarsz/image/upload";
const img = (id, width) => `${BASE}/f_auto,q_auto,c_limit,w_${width}/${id}`;

const FEATURES = [
  {
    id: "v1795993637/live_board_jfh9ns.jpg",
    title: "Live boards",
    description:
      "Move a task from To Do to Done and everyone viewing the board sees the change instantly. No refreshing, no guesswork.",
  },
  {
    id: "v1795993787/workspace_indvh3.jpg",
    title: "Focused team workspaces",
    description:
      "Give every team or project its own space. Invite the right people and keep access limited to those who need it.",
  },
  {
    id: "v1795993838/notification_lct2qx.jpg",
    title: "Notifications that matter",
    description:
      "Hear about status changes and comments on the tasks you own, so you can stay informed without the noise.",
  },
];

const STACK_TOP = 96;  // distance from top where the first card sticks
const STACK_GAP = 16;  // visible edge of each card behind

export default function Features() {
  const cardRefs = useRef([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const clamp = (n) => Math.min(Math.max(n, 0), 1);

    function update() {
      frame = 0;
      const cards = cardRefs.current.filter(Boolean);
      const rects = cards.map((card) => card.getBoundingClientRect());

      cards.forEach((card, i) => {
        // how many later cards have moved on top of this one
        let depth = 0;
        for (let j = i + 1; j < cards.length; j++) {
          const distance = rects[j].top - (STACK_TOP + j * STACK_GAP);
          depth += clamp(1 - distance / rects[j].height);
        }

        card.style.setProperty("--scale", 1 - depth * 0.04);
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
    <section id="features" className="overflow-x-clip px-5 sm:px-6 py-14 sm:py-28">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-8 lg:gap-16">
        <div className="min-w-0 lg:sticky lg:top-28 self-start">
          <h2 className="text-3xl sm:text-4xl font-semibold text-slate-800 tracking-tight leading-tight mb-4">
            Clarity for every stage of your sprint
          </h2>
          <p className="max-w-md text-base text-slate-500 leading-relaxed">
            Plan the work, assign ownership and follow progress in one
            place, so your team can spend less time asking for updates
            and more time delivering.
          </p>
          <div className="mx-auto mt-10 lg:mt-16 max-w-4xl">
            <HeroKanban />
          </div>
        </div>

        <ul className="min-w-0 pb-6 lg:pb-10">
          {FEATURES.map(({ id, title, description }, i) => (
            // the <li> sticks, the inner div does the animation
            <li
              key={title}
              ref={(el) => (cardRefs.current[i] = el)}
              className="sticky mb-5 sm:mb-8 lg:mb-10 last:mb-0"
              style={{ top: STACK_TOP + i * STACK_GAP }}
            >
              <div className="group origin-top will-change-transform scale-[var(--scale,1)] overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_12px_32px_-12px_rgba(15,23,42,0.14)] transition-colors duration-300 hover:border-blue-300">
                <div className="aspect-video w-full overflow-hidden bg-slate-100">
                  <img
                    src={img(id, 800)}
                    srcSet={`${img(id, 480)} 480w, ${img(id, 800)} 800w, ${img(id, 1200)} 1200w`}
                    sizes="(min-width: 1024px) 540px, 100vw"
                    alt={title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover:-translate-y-[2%] motion-safe:group-hover:scale-110"
                  />
                </div>
                <div className="p-5 sm:p-8">
                  <h3 className="mb-2 text-xl font-semibold tracking-tight text-slate-900">{title}</h3>
                  <p className="text-sm leading-relaxed text-slate-500 sm:text-base">{description}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}