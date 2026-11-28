import { useState } from "react";
import { Mail } from "lucide-react";
import HeroKanban from "./HeroKanban";
import { Link, useNavigate } from "react-router-dom";
import AnnouncementBanner from "./AnnouncementBanner";
import HeroVideo from "./HeroVideo";

export default function Hero() {
    const [email, setEmail] = useState("");
    const navigate = useNavigate();

    function handleSignup(e) {
        e.preventDefault();
        const trimmed = email.trim();
        navigate("/signup", trimmed ? { state: { email: trimmed } } : undefined);
    }

    return (
        <section className="relative overflow-hidden pt-20 pb-14 sm:pb-28">
            <AnnouncementBanner />
            {/* Faint grid behind the heading */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_35%_60%_at_50%_40%,black,transparent)]"
            />

            <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-8 sm:pt-20">
                {/* Centered text */}
                <div className="animate-fade-in-up flex flex-col items-center text-center">

                    <h1 className="max-w-5xl text-3xl sm:text-5xl lg:text-7xl font-semibold text-slate-900 leading-[1.12] tracking-tight mb-4 sm:mb-5">
                        Keep your projects organized from start to finish.
                    </h1>

                    <p className="max-w-5xl text-base sm:text-2xl text-slate-500 leading-relaxed mb-7 sm:mb-8">
                        SprintLab gives product teams one clean workspace for projets to manage.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-2.5 bg-slate-100 rounded-2xl sm:rounded-full p-2 sm:p-1.5 w-full max-w-md sm:max-w-none sm:w-auto">
                        <form
                            onSubmit={handleSignup}
                            className="flex items-center bg-white border border-slate-200 rounded-full pl-3.5 sm:pl-4 pr-1.5 py-1.5 w-full sm:w-auto focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 transition-all"
                        >
                            <Mail className="h-4 w-4 text-slate-500 shrink-0 mr-2 sm:mr-2.5" aria-hidden="true" />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter work email"
                                aria-label="Work email"
                                className="min-w-0 flex-1 sm:w-56 md:w-64 bg-transparent text-sm text-slate-800 placeholder:text-slate-500 focus:outline-none"
                            />
                            <button
                                type="submit"
                                className="shrink-0 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-medium px-4 sm:px-5 py-2 rounded-full transition-all duration-150 cursor-pointer"
                            >
                                Sign up
                            </button>
                        </form>

                        <span className="text-xs sm:text-sm text-slate-600 px-1 select-none">or</span>

                        <Link
                            to="/login"
                            className="w-full sm:w-auto inline-flex items-center justify-center bg-white hover:bg-slate-50 active:scale-[0.98] text-slate-800 text-sm font-medium px-5 py-2.5 rounded-full border border-slate-200 transition-all duration-150"
                        >
                            Log in
                        </Link>
                    </div>
                </div>

                {/* Kanban at the bottom */}
                <div className="scale-[var(--outer,1)] mt-10 sm:mt-16 rounded-2xl sm:rounded-3xl border border-slate-200 bg-slate-100 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:32px_32px] bg-center p-2.5 sm:p-8">
                    <div className="animate-fade-in-up [animation-delay:120ms]">
                        <HeroVideo />
                    </div>
                </div>
            </div>
        </section>
    );
}