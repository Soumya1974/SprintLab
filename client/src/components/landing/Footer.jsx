
import { useState } from "react";
import { ChevronDown, ArrowUpRight } from "lucide-react";

const COLUMNS = [
  { title: "Product", links: ["Features", "How it works", "Pricing", "Changelog"] },
  { title: "Company", links: ["About", "Careers", "Blog"] },
  { title: "Resources", links: ["Help center", "API docs", "Status"] },
];

const CONTENT = {
  "Features": [
    "SprintLab brings tasks, sprints and team communication into one workspace.",
    "Use boards to track progress, organise teams and discuss work through real-time chat.",
  ],
  "How it works": [
    "1. Create a workspace for your team or project.",
    "2. Invite your teammates.",
    "3. Add tasks and assign owners.",
    "4. Move tasks across the board as work progresses.",
  ],
  "Pricing": [
    "Get started with SprintLab for free.",
    "Details of future paid plans will be shared before introduction.",
  ],
  "Changelog": [
    "Latest: Real-time chat for team communication.",
    "Also available: Live board updates and team workspaces.",
  ],
  "About": [
    "SprintLab keeps projects organised from start to finish.",
    "Less time chasing updates, more time getting work done.",
  ],
  "Careers": [
    "We don't have any open positions listed at the moment.",
    "Check back later for new opportunities.",
  ],
  "Blog": [
    "Our blog is on the way.",
    "We plan to share product updates and practical ideas.",
  ],
  "Help center": [
    "Getting started: Sign up, create a workspace and invite your team.",
    "Board not updating? Check your internet connection and refresh.",
  ],
  "API docs": [
    "Public API documentation is not available yet.",
    "Documentation will be published when the API is ready.",
  ],
  "Status": [
    "A live status page is not available yet.",
    "If something isn't working, refresh and try again.",
  ],
  "Privacy": [
    "We use the information you provide, such as account and workspace details, to run SprintLab.",
    "A complete privacy policy will be published here.",
  ],
  "Terms": [
    "Use SprintLab lawfully, keep your account secure and respect other workspace members.",
    "Complete terms of service will be published here.",
  ],
};

function FooterItem({ label, active, onToggle }) {
  const id = `footer-${label.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={active}
        aria-controls={id}
        className={`group flex w-full items-center justify-between gap-3 py-2 text-left text-sm transition-colors ${
          active ? "text-white" : "text-neutral-400 hover:text-white"
        }`}
      >
        {label}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${
            active ? "rotate-180 text-blue-500" : ""
          }`}
        />
      </button>

      <div
        id={id}
        aria-hidden={!active}
        className={`grid transition-all duration-300 ease-in-out ${
          active
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mb-4 mt-2 border-l-2 border-blue-500 bg-neutral-900/80 py-3 pl-3 pr-3">
            {CONTENT[label].map((text) => (
              <p
                key={text}
                className="mb-2 last:mb-0 text-xs leading-relaxed text-neutral-400"
              >
                {text}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Footer() {
  const [active, setActive] = useState(null);

  const renderItem = (label) => (
    <FooterItem
      key={label}
      label={label}
      active={active === label}
      onToggle={() => setActive(active === label ? null : label)}
    />
  );

  return (
    <footer className="relative overflow-hidden border-t border-neutral-800 bg-black px-5 sm:px-10 lg:px-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#262626_1px,transparent_1px),linear-gradient(to_bottom,#262626_1px,transparent_1px)] bg-[size:48px_48px] bg-center [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />

      <div className="relative mx-auto max-w-7xl">

        {/* Main footer */}
        <div className="grid grid-cols-1 gap-10 py-14 sm:py-20 md:grid-cols-[1.2fr_2fr] md:gap-24 lg:py-24">

          {/* Brand */}
          <div className="max-w-sm">
            <div className="mb-6 flex items-center gap-3">
              <img
                src="/logosprint.webp"
                alt="SprintLab logo"
                className="h-9 w-9 sm:h-11 sm:w-11 shrink-0 aspect-square object-cover"
              />
              <span className="text-2xl font-semibold tracking-tight text-white">
                SprintLab
              </span>
            </div>

            <p className="max-w-xs text-sm leading-7 text-neutral-400">
              One workspace for your team to plan work, track progress
              and get things done together.
            </p>
          </div>

          {/* Navigation */}
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-8">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-white">
                  {col.title}
                </h3>

                <div className="flex flex-col">
                  {col.links.map(renderItem)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom footer */}
        <div className="flex flex-col gap-4 border-t border-neutral-800 py-8 sm:flex-row sm:items-center sm:justify-between">

          <p className="text-xs text-neutral-500">
            © {new Date().getFullYear()} SprintLab. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            {["Privacy", "Terms"].map(renderItem)}
          </div>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-2 text-xs font-medium text-neutral-400 transition-colors hover:text-white"
          >
            Back to top
            <ArrowUpRight className="h-4 w-4 text-blue-500" />
          </button>
        </div>

      </div>
    </footer>
  );
}
