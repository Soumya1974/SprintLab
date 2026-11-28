import { useState } from "react";
import { LayoutGrid, ListChecks, MessageSquare, FolderKanban, Plus, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const ITEMS = [
    {
        icon: LayoutGrid,
        title: "Everything your team needs, in one place",
        description:
            "Bring tasks, projects and team conversations into a single workspace. Keep everyone aligned without switching between tools.",
    },
    {
        icon: ListChecks,
        title: "Stay on top of every sprint",
        description:
            "Organise tasks, assign responsibilities and track progress through a clear workflow. Know what needs attention and what is done.",
    },
    {
        icon: MessageSquare,
        title: "Work together in real time",
        description:
            "Keep conversations connected to your work with team chat and live board updates. Make decisions without losing context.",
    },
    {
        icon: FolderKanban,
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

                <div className="min-w-0 space-y-3">
                    {ITEMS.map(({ icon: Icon, title, description }, i) => {
                        const open = active === i;

                        return (
                            <div
                                key={title}
                                className={`border transition-all duration-300 ${open
                                        ? "border-blue-500 bg-white shadow-lg shadow-slate-200/70"
                                        : "border-slate-200 bg-slate-50 hover:border-slate-300"
                                    }`}
                            >
                                <h3>
                                    <button
                                        type="button"
                                        aria-expanded={open}
                                        aria-controls={`panel-${i}`}
                                        onClick={() => setActive(open ? null : i)}
                                        className="flex w-full items-center gap-3 sm:gap-4 p-4 sm:p-5 text-left"
                                    >
                                        <span
                                            className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${open ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-600"
                                                }`}
                                        >
                                            <Icon className="h-5 w-5" />
                                        </span>
                                        <span className="flex-1 text-base sm:text-lg font-semibold text-slate-800">{title}</span>
                                        <Plus
                                            className={`h-5 w-5 shrink-0 transition-transform duration-300 ${open ? "rotate-45 text-blue-600" : "text-slate-400"
                                                }`}
                                        />
                                    </button>
                                </h3>

                                <div
                                    id={`panel-${i}`}
                                    className={`grid transition-all duration-300 ease-in-out ${open ? "grid-rows-[1fr] opacity-100 visible" : "grid-rows-[0fr] opacity-0 invisible"
                                        }`}
                                >
                                    <div className="overflow-hidden">
                                        <p className="px-4 pb-5 sm:pl-20 sm:pr-6 sm:pb-6 text-sm sm:text-base leading-relaxed text-slate-500">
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
                    <p className="max-w-md text-base text-slate-500 leading-relaxed lg:mb-8">
                        Everything you need to organise work, collaborate with your team and keep projects moving.
                    </p>
                </div>
            </div>
        </section>
    );
}