import { useState } from "react";
import { Wrench, ChevronDown } from "lucide-react";

const COLUMNS = [
  { title: "Product", links: ["Features", "How it works", "Pricing", "Changelog"] },
  { title: "Company", links: ["About", "Careers", "Blog"] },
  { title: "Resources", links: ["Help center", "API docs", "Status"] },
];

const CONTENT = {
  "Features": [
    "SprintLab brings tasks, sprints and team communication into one workspace.",
    "Use boards to track progress, separate workspaces to organise teams, and real-time chat to discuss work where it happens.",
  ],
  "How it works": [
    "1. Create a workspace for your team or project.",
    "2. Invite your teammates.",
    "3. Add tasks and assign an owner to each one.",
    "4. Move tasks across the board as work progresses.",
  ],
  "Pricing": [
    "You can get started with SprintLab for free.",
    "Details of any future paid plans will be shared before they are introduced.",
  ],
  "Changelog": [
    "Latest: Real-time chat, so teams can discuss work inside SprintLab.",
    "Also available: live board updates and team workspaces.",
  ],
  "About": [
    "SprintLab is built to keep projects organised from start to finish.",
    "Our aim is simple: less time chasing status updates and more time doing the work.",
  ],
  "Careers": [
    "We don't have any open positions listed at the moment.",
    "Please check back later for new opportunities.",
  ],
  "Blog": [
    "Our blog is on the way.",
    "We plan to share product updates and practical ideas on running better sprints.",
  ],
  "Help center": [
    "Getting started: sign up, create a workspace and invite your team.",
    "Board not updating? Check your internet connection and refresh the page.",
  ],
  "API docs": [
    "Public API documentation is not available yet.",
    "It will be published here once the API is ready for external use.",
  ],
  "Status": [
    "A live status page is not available yet.",
    "If something isn't working, refresh the page and try again in a few minutes.",
  ],
  "Privacy": [
    "We use the information you provide, such as account and workspace details, to run SprintLab.",
    "A complete privacy policy will be published here.",
  ],
  "Terms": [
    "Use SprintLab lawfully, keep your account secure and respect other members of your workspace.",
    "Complete terms of service will be published here.",
  ],
};

function AccordionItem({ label, open, onToggle, size = "text-sm" }) {
  const panelId = `footer-${label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={`${size} flex items-center gap-1.5 text-left transition-colors ${open ? "text-white" : "text-neutral-400 hover:text-white"
          }`}
      >
        {label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>

      {/* animates height from 0 to auto */}
      <div
        id={panelId}
        className={`grid transition-all duration-300 ease-in-out ${open ? "grid-rows-[1fr] opacity-100 visible" : "grid-rows-[0fr] opacity-0 invisible"
          }`}
      >
        <div className="overflow-hidden">
          <div className="mt-2 border-l-2 border-blue-500 bg-neutral-950 py-2 pl-3 pr-2">
            {CONTENT[label].map((text) => (
              <p key={text} className="mb-2 last:mb-0 text-xs leading-relaxed text-neutral-400">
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

  const renderItem = (label, size) => (
    <AccordionItem
      key={label}
      label={label}
      size={size}
      open={active === label}
      onToggle={() => setActive(active === label ? null : label)}
    />
  );

  return (
    <footer className="bg-black bg-[radial-gradient(#404040_1px,transparent_1px)] bg-[size:22px_22px] border-t border-neutral-800 px-5 sm:px-6 py-14">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:justify-between gap-10 mb-12">
          <div className="max-w-xs">
            <div className="flex items-center gap-2 mb-3">
              <Wrench className="h-6 w-6 text-blue-500" />
              <span className="text-xl font-semibold text-white">SprintLab</span>
            </div>
            <p className="text-sm leading-relaxed text-neutral-400">
              One clean workspace for tasks, sprints, and the people who ship them.
            </p>
          </div>

          {/* fixed column widths so opening an item doesn't shift the others */}
          <div className="grid grid-cols-1 sm:grid-cols-[repeat(3,11rem)] gap-8">
            {COLUMNS.map((col) => (
              <div key={col.title} className="flex flex-col items-start gap-3">
                <p className="text-sm font-semibold text-white">{col.title}</p>
                {col.links.map((link) => renderItem(link))}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-t border-neutral-800 pt-6">
          <p className="text-xs text-neutral-500">
            © {new Date().getFullYear()} SprintLab. All rights reserved.
          </p>
          <div className="grid w-full sm:w-auto sm:grid-cols-[repeat(2,14rem)] items-start gap-4">
            {["Privacy", "Terms"].map((label) => renderItem(label, "text-xs"))}
          </div>
        </div>
      </div>
    </footer>
  );
}