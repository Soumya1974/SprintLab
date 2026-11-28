import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const BASE = "https://res.cloudinary.com/jekcarsz/image/upload";
const ID = "v1795893395/Screenshot_2026-11-29_004323_kyq1bq.png";

// Cloudinary picks the best format and quality for each width
const img = (width) => `${BASE}/f_auto,q_auto,c_limit,w_${width}/${ID}`;

export default function TeamShowcase() {

    const frameRef = useRef(null);
    const [shown, setShown] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setShown(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.2 }
        );
        observer.observe(frameRef.current);
        return () => observer.disconnect();
    }, []);
    return (
        <section className="relative overflow-hidden bg-black px-5 sm:px-6 py-14 sm:py-28">
            {/* gray grid */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#262626_1px,transparent_1px),linear-gradient(to_bottom,#262626_1px,transparent_1px)] bg-[size:48px_48px] bg-center"
            />

            <div className="relative max-w-6xl mx-auto">
                <h2 className="text-3xl sm:text-5xl font-semibold text-white tracking-tight leading-tight mb-4">
                    Great teams get more done with SprintLab.
                </h2>
                <p className="max-w-3xl text-base sm:text-lg text-gray-400 leading-relaxed mb-8">
                    Bring your entire team together in one workspace to organize tasks, track progress, manage projects and turn ideas into completed work.
                </p>

                <Link
                    to="/signup"
                    className="group inline-flex w-full sm:w-auto justify-center items-center gap-2 border-2 border-white px-6 py-3 sm:px-8 sm:py-3.5 text-base font-medium text-white hover:bg-white hover:text-black transition-colors duration-200"
                >
                    Get started for free
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>

                <div
                    ref={frameRef}
                    className={`mt-10 sm:mt-20 transition-all duration-1000 ease-out motion-reduce:transition-none ${shown ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-12 scale-95"
                        }`}
                >
                    <div className="rounded-xl border border-neutral-700 bg-neutral-800/60 p-1.5 shadow-2xl transition-all duration-500 hover:-translate-y-2 hover:border-neutral-500 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                        <img
                            src={img(1600)}
                            srcSet={`${img(640)} 640w, ${img(1024)} 1024w, ${img(1600)} 1600w, ${img(2200)} 2200w`}
                            sizes="(min-width: 1200px) 1152px, 100vw"
                            alt="SprintLab workspace showing a project board"
                            loading="lazy"
                            decoding="async"
                            className="block w-full h-auto rounded-lg"
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}