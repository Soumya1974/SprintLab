import { useState } from "react";
import { X, ArrowRight } from "lucide-react";

export default function AnnouncementBanner() {
    const [visible, setVisible] = useState(true);

    return (
        <div
            inert={!visible ? true : undefined}
            className={`relative grid transition-all duration-300 ease-in-out ${
                visible ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
        >
            <div className="overflow-hidden">
                <div className="relative bg-blue-50 px-10 py-3 sm:px-12 sm:py-4 text-center animate-[bannerSlide_0.5s_ease-out_0.3s_both]">
                    <p className="text-xs sm:text-[15px] leading-relaxed text-slate-700">
                        Introducing real-time chat in SprintLab: discuss work and keep your team aligned in one place.{" "}
                        <a
                            href="#features"
                            className="group inline-flex items-center gap-1 font-medium text-blue-600 underline underline-offset-4 hover:text-blue-800"
                        >
                            Explore the feature
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </a>
                    </p>

                    <button
                        onClick={() => setVisible(false)}
                        aria-label="Dismiss announcement"
                        className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-blue-100 hover:text-slate-900 transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>
            </div>

            <style>{`
                @keyframes bannerSlide {
                    from { opacity: 0; transform: translateY(-100%); }
                    to { opacity: 1; transform: none; }
                }
            `}</style>
        </div>
    );
}