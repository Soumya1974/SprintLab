import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const BASE = "https://res.cloudinary.com/jekcarsz/image/upload";
const ID = "v1795894938/Screenshot_2026-11-29_010916_hdti6e.png";
const img = (width) => `${BASE}/f_auto,q_auto,c_limit,w_${width}/${ID}`;

// Each arrow draws its line, then its head, holds, fades and repeats.
// Without motion (reduced-motion setting) the arrows just stay fully drawn.
const ARROW_CSS = `
  @media (prefers-reduced-motion: no-preference) {
    .cta-line, .cta-head {
      stroke-dasharray: 1 2;
      animation: 3s ease-in-out infinite both;
      animation-delay: inherit;
    }
    .cta-line { animation-name: cta-line; }
    .cta-head { animation-name: cta-head; }
  }
  @keyframes cta-line {
    0% { stroke-dashoffset: 1; opacity: 0; }
    5% { opacity: 1; }
    40%, 85% { stroke-dashoffset: 0; opacity: 1; }
    100% { stroke-dashoffset: 0; opacity: 0; }
  }
  @keyframes cta-head {
    0%, 38% { stroke-dashoffset: 1; opacity: 0; }
    40% { opacity: 1; }
    55%, 85% { stroke-dashoffset: 0; opacity: 1; }
    100% { stroke-dashoffset: 0; opacity: 0; }
  }
`;

export default function CtaBanner() {

    const NOTES = [
        {
            title: "Plan your tasks",
            text: "See what needs doing next.",
            box: "left-0 top-0",
            arrow: "left-24 top-16",
            flip: "",
        },
        {
            title: "Track progress",
            text: "Follow work from start to finish.",
            box: "right-0 top-0 text-right",
            arrow: "right-24 top-16",
            flip: "-scale-x-100",
        },
        {
            title: "Work as a team",
            text: "Keep everyone on the same page.",
            box: "left-1/4 bottom-0",
            arrow: "left-[12%] bottom-12",
            flip: "-scale-y-100",
        },
    ];

    function Arrow({ className, delay }) {
        return (
            <svg
                aria-hidden="true"
                viewBox="0 0 64 64"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`h-16 w-16 text-blue-600 ${className}`}
                style={{ animationDelay: delay }}
            >
                <path className="cta-line" pathLength="1" d="M6 6 C 38 8, 52 26, 52 54" />
                <path className="cta-head" pathLength="1" d="M44 46 L52 55 L59 45" />
            </svg>
        );
    }

    return (
        <section className="relative overflow-hidden bg-white px-5 sm:px-6 py-14 sm:py-28">
            <style>{ARROW_CSS}</style>

            {/* faint grid, same as the hero */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
            />

            <div className="relative max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
                <div className="min-w-0">
                    <h2 className="text-3xl sm:text-5xl font-semibold text-slate-800 tracking-tight leading-[1.1] mb-4 sm:mb-5">
                        Organize work.
                        <br />
                        Ship faster.
                    </h2>
                    <p className="max-w-md text-base sm:text-lg text-slate-500 leading-relaxed mb-7 sm:mb-8">
                        Bring your tasks, sprints and team conversations into one
                        workspace, and keep every project moving forward.
                    </p>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-start gap-3">
                        <Link
                            to="/signup"
                            className="group inline-flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-medium px-6 py-3 shadow-sm transition-all"
                        >
                            Get started for free
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                        <a
                            href="#features"
                            className="inline-flex justify-center items-center border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium px-6 py-3 transition-colors"
                        >
                            Explore features
                        </a>
                    </div>
                </div>

                <div className="min-w-0">
                    <div className="relative sm:py-28">
                        <img
                            src={img(1200)}
                            srcSet={`${img(640)} 640w, ${img(1200)} 1200w, ${img(1600)} 1600w`}
                            sizes="(min-width: 1024px) 560px, 100vw"
                            alt="SprintLab preview"
                            loading="lazy"
                            decoding="async"
                            className="w-full h-auto rounded-xl border border-slate-200 shadow-xl"
                        />

                        {NOTES.map((note, i) => (
                            <div key={note.title} className="hidden sm:block">
                                <div className={`absolute max-w-52 ${note.box}`}>
                                    <p className="text-sm font-semibold text-slate-800">{i + 1}. {note.title}</p>
                                    <p className="text-xs text-slate-500">{note.text}</p>
                                </div>
                                <div className={`absolute z-10 ${note.arrow}`}>
                                    <Arrow className={note.flip} delay={`${i * 0.6}s`} />
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* mobile version */}
                    <ol className="mt-5 space-y-3 sm:hidden">
                        {NOTES.map((note, i) => (
                            <li key={note.title} className="text-sm text-slate-500">
                                <span className="font-semibold text-slate-800">{i + 1}. {note.title}:</span> {note.text}
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}