import { ArrowRight } from "lucide-react";
import HeroKanban from "./HeroKanban";
import { Link } from "react-router-dom";
import AnnouncementBanner from "./AnnouncementBanner";
import HeroVideo from "./HeroVideo";

export default function Hero() {
    return (
        <section className="relative overflow-hidden pt-20 pb-20 sm:pb-28">
            <AnnouncementBanner />
            {/* Faint grid behind the heading */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_35%_60%_at_50%_40%,black,transparent)]"
            />

            <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-12 sm:pt-20">
                {/* Centered text */}
                <div className="animate-fade-in-up flex flex-col items-center text-center">
                    <div className="text-slate-800 text-xs font-medium px-3 py-1.5 mb-5">
                        Now with real time workspace sync
                    </div>

                    <h1 className="max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-semibold text-slate-900 leading-[1.1] tracking-tight mb-5">
                        Keep your projects organized from start to finish.
                    </h1>

                    <p className="max-w-2xl text-base sm:text-lg text-slate-500 leading-relaxed mb-8">
                        SprintLab gives product teams one clean workspace for tasks,
                        sprints, and people so status updates stop living in chat
                        threads and start living where the work happens.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                        <Link
                            to="/signup"
                            className="group inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-medium px-5 py-3 transition-all duration-150 shadow-sm shadow-blue-200"
                        >
                            Get started for free
                            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </Link>
                        <Link
                            to="/login"
                            className="inline-flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 bg-white text-sm font-medium px-5 py-3 border border-slate-200 transition-colors duration-150"
                        >
                            Log in
                        </Link>
                    </div>
                </div>

                {/* Kanban at the bottom */}
                <div className="scale-[var(--outer,1)] mt-15 rounded-3xl border border-slate-200 bg-slate-100 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:32px_32px] bg-center p-3 sm:p-8">
                    <div className="animate-fade-in-up [animation-delay:120ms] mt-16">
                        <HeroVideo />
                    </div>
                </div>
            </div>
        </section>
    );
}