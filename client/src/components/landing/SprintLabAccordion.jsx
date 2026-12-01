import { useState } from "react";

const BASE = "https://res.cloudinary.com/jekcarsz/image/upload";
const ID = "v1795994310/easy_xtxhyr.jpg";
const img = (width) => `${BASE}/f_auto,q_auto,c_limit,w_${width}/${ID}`;

const ITEMS = [
    {
        title: "Everything your team needs, in one place",
        description:
            "Bring tasks, projects and team conversations into a single workspace. Keep everyone aligned without switching between tools.",
    },
    {
        title: "Stay on top of every sprint",
        description:
            "Organise tasks, assign responsibilities and track progress through a clear workflow. Know what needs attention and what is done.",
    },
    {
        title: "Work together in real time",
        description:
            "Keep conversations connected to your work with team chat and live board updates. Make decisions without losing context.",
    },
    {
        title: "Keep your projects organised",
        description:
            "Create dedicated workspaces for different teams and projects. Manage members and tasks without losing the bigger picture.",
    },
];

export default function SprintLabAccordion() {
    const [active, setActive] = useState(0);

    return (
        <section className="overflow-x-clip bg-white px-5 sm:px-6 py-14 sm:py-28">
            <div className="max-w-6xl mx-auto grid lg:grid-cols-[2fr_3fr] gap-8 sm:gap-12 lg:gap-16">

                <div className="min-w-0 self-start border-y border-slate-200 divide-y divide-slate-200">
                    {ITEMS.map(({ title, description }, i) => {
                        const open = active === i;

                        return (
                            <div
                                key={title}
                                className={`border-l-2 transition-colors duration-300 ${open
                                        ? "border-l-blue-600 bg-slate-50"
                                        : "border-l-transparent bg-white hover:bg-slate-50"
                                    }`}
                            >
                                <h3>
                                    <button
                                        type="button"
                                        aria-expanded={open}
                                        aria-controls={`panel-${i}`}
                                        onClick={() => setActive(open ? null : i)}
                                        className={`w-full p-5 text-left text-base sm:px-6 sm:text-lg font-semibold tracking-tight transition-colors ${open ? "text-blue-600" : "text-slate-800"}`}
                                    >
                                        {title}
                                    </button>
                                </h3>

                                <div
                                    id={`panel-${i}`}
                                    className={`grid transition-all duration-300 ease-in-out ${open ? "grid-rows-[1fr] opacity-100 visible" : "grid-rows-[0fr] opacity-0 invisible"
                                        }`}
                                >
                                    <div className="overflow-hidden">
                                        <p className="px-5 pb-5 sm:px-6 sm:pb-6 text-sm sm:text-base leading-relaxed text-slate-500">
                                            {description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="min-w-0 order-first lg:order-none self-start lg:sticky lg:top-28">
                    <h2 className="text-3xl sm:text-4xl font-semibold text-slate-800 tracking-tight leading-tight mb-4">
                        A better way to work together
                    </h2>
                    <p className="max-w-md text-base text-slate-500 leading-relaxed mb-6 sm:mb-8">
                        Everything you need to organise work, collaborate with your team and keep projects moving.
                    </p>
                    <img
                        src={img(1024)}
                        srcSet={`${img(640)} 640w, ${img(1024)} 1024w, ${img(1280)} 1280w`}
                        sizes="(min-width: 1024px) 640px, 100vw"
                        alt="SprintLab teamwork"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-auto border border-slate-200 shadow-lg shadow-slate-200/60"
                    />
                </div>
            </div>
        </section>
    );
}