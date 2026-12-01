import { MessagesSquare } from "lucide-react";

const BASE = "https://res.cloudinary.com/jekcarsz/image/upload";
const img = (id, width) => `${BASE}/f_auto,q_auto,c_limit,w_${width}/${id}`;

const ITEMS = {
  team: {
    title: "Invite your team",
    text: "Bring in the people doing the work and control who has access.",
    id: "v1795992698/team_o9sd00.jpg",
  },
  planning: {
    title: "Plan your sprint",
    text: "Turn goals into clear tasks so everyone knows what comes next.",
    id: "v1795992854/planning_dra2wj.jpg",
  },
  charts: {
    title: "See real progress",
    text: "Spot what is pending, in progress and completed at a glance.",
    id: "v1795992940/charts_yhmhf5.jpg",
  },
  tasks: {
    title: "Move work forward",
    text: "Drag tasks across stages and let the board reflect real progress.",
    id: "v1795993012/works_zneczo.jpg",
  },
  notes: {
    title: "Stay informed",
    text: "Receive updates about the tasks you own and focus on what matters.",
    id: "v1795993177/notes_dqzery.jpg",
  },
};

// The group is rendered twice; sliding by -50% makes the loop seamless.
const MARQUEE_CSS = `
  @keyframes hiw-slide { to { transform: translateX(-50%); } }
  .hiw-track { animation: hiw-slide 45s linear infinite; will-change: transform; }
  .hiw-viewport:active .hiw-track { animation-play-state: paused; }
  @media (hover: hover) {
    .hiw-viewport:hover .hiw-track { animation-play-state: paused; }
  }
  .hiw-viewport {
    -webkit-mask-image: linear-gradient(to right, transparent, black 6%, black 94%, transparent);
    mask-image: linear-gradient(to right, transparent, black 6%, black 94%, transparent);
  }
  @media (max-width: 639px) {
    .hiw-track { animation-duration: 35s; }
  }
  @media (prefers-reduced-motion: reduce) {
    .hiw-track { animation: none; }
    .hiw-viewport { overflow-x: auto; -webkit-mask-image: none; mask-image: none; }
    .hiw-copy { display: none; }
  }
`;

const CARD =
  "flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_12px_32px_-12px_rgba(15,23,42,0.14)] transition-colors duration-300 hover:border-blue-300";

function Caption({ title, text }) {
  return (
    <div className="flex flex-1 flex-col justify-center px-4 py-3 sm:px-5">
      <h3 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">{title}</h3>
      <p className="mt-1 text-[13px] leading-snug text-slate-500 sm:text-sm">{text}</p>
    </div>
  );
}

function ImageCard({ item, tall = false }) {
  return (
    <article
      className={`group ${CARD} ${tall ? "h-[588px] w-[252px] sm:h-[656px] sm:w-[300px]" : "h-[288px] sm:h-[320px]"}`}
    >
      <div
        className={`w-full shrink-0 overflow-hidden bg-slate-100 ${tall ? "aspect-[9/16]" : "aspect-video"}`}
      >
        <img
          src={img(item.id, 640)}
          srcSet={`${img(item.id, 400)} 400w, ${img(item.id, 720)} 720w`}
          sizes={tall ? "(min-width: 640px) 300px, 252px" : "(min-width: 640px) 360px, 272px"}
          alt={item.title}
          loading="lazy"
          decoding="async"
          draggable="false"
          className="h-full w-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover:-translate-y-[2%] motion-safe:group-hover:scale-110"
        />
      </div>
      <Caption {...item} />
    </article>
  );
}

const COLUMN = "flex w-[272px] shrink-0 flex-col gap-3 sm:w-[360px] sm:gap-4";

function Group({ copy = false }) {
  return (
    <div
      aria-hidden={copy || undefined}
      className={`flex shrink-0 gap-3 pr-3 sm:gap-4 sm:pr-4 ${copy ? "hiw-copy" : ""}`}
    >
      <ImageCard item={ITEMS.team} tall />
      <div className={COLUMN}>
        <ImageCard item={ITEMS.planning} />
        <ImageCard item={ITEMS.charts} />
      </div>
      <ImageCard item={ITEMS.tasks} tall />
      <div className={COLUMN}>
        <ImageCard item={ITEMS.notes} />
        <article className="flex h-[288px] flex-col justify-between rounded-3xl bg-blue-600 p-6 text-white sm:h-[320px] sm:p-8">
          <MessagesSquare aria-hidden="true" className="h-8 w-8" strokeWidth={1.75} />
          <div>
            <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">Talk in real time</h3>
            <p className="mt-2 text-sm leading-relaxed text-blue-100">
              Discuss work in SprintLab without losing context across other apps.
            </p>
          </div>
        </article>
      </div>
    </div>
  );
}

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative isolate overflow-hidden border-y border-slate-100 bg-slate-50 py-14 sm:py-20"
    >
      <style>{MARQUEE_CSS}</style>

      {/* background texture: faded line grid plus a soft blue glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] bg-[size:32px_32px] opacity-60 sm:bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(37,99,235,0.10),transparent)]"
      />

      <div className="mx-auto mb-8 w-full max-w-6xl px-5 sm:mb-12 sm:px-6">
        <h2 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-slate-800 sm:text-4xl">
          From new workspace to first sprint in minutes
        </h2>
      </div>

      <div className="hiw-viewport w-full overflow-hidden">
        <div className="hiw-track flex w-max pb-10 pt-2">
          <Group />
          <Group copy />
        </div>
      </div>
    </section>
  );
}