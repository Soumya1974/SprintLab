import { ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

const BASE = "https://res.cloudinary.com/jekcarsz/image/upload";
const img = (id, width) => `${BASE}/f_auto,q_auto,c_limit,w_${width}/${id}`;

const DEFAULT_IMAGE = img("v1795994310/easy_xtxhyr.jpg", 1200);

export default function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  image = DEFAULT_IMAGE,
  imageAlt = "SprintLab workspace",
}) {
  const navigate = useNavigate();

  function handleBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  }

  return (
    <div className="min-h-screen w-full flex bg-white font-sans">
      {/* Left brand panel - fullscreen single image, desktop only */}
      <div className="hidden lg:flex lg:w-[46%] relative overflow-hidden bg-slate-900 flex-col justify-between p-10 animate-fade-in">
        <img
          src={image}
          alt={imageAlt}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/35 to-slate-950/45"
        />

        <Link to="/" className="relative z-10 flex items-center gap-2.5 w-fit">
          <img
            src="/logosprint.webp"
            alt="SprintLab logo"
            className="h-7 w-7 shrink-0 aspect-square object-cover"
          />
          <span className="font-semibold text-white text-lg tracking-tight">
            SprintLab
          </span>
        </Link>

        <div className="relative z-10 max-w-md mt-auto mb-6">
          <h2 className="text-2xl font-semibold text-white tracking-tight leading-snug mb-2">
            Plan sprints. Ship faster. Stay in sync.
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            Manage workspaces, tasks, and your team in one clean dashboard
            built for fast-moving product teams.
          </p>
        </div>

        <p className="relative z-10 text-xs text-slate-300/80">
          © {new Date().getFullYear()} SprintLab. All rights reserved.
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center px-5 sm:px-8 py-10">
        <div className="w-full max-w-md animate-fade-in-up">
          {/* Top navigation bar */}
          <div className="flex items-center justify-between lg:justify-start mb-6">
            <Link to="/" className="lg:hidden flex items-center gap-2">
              <img
                src="/logosprint.webp"
                alt="SprintLab logo"
                className="h-6 w-6 shrink-0 aspect-square object-cover"
              />
              <span className="font-semibold text-slate-900 text-base tracking-tight">
                SprintLab
              </span>
            </Link>

            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          </div>

          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mb-1.5">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-slate-500 mb-6">{subtitle}</p>
          )}

          {children}

          {footer && <div className="mt-6 text-center">{footer}</div>}
        </div>
      </div>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in-up { animation: fadeInUp 0.4s ease-out both; }
        .animate-fade-in { animation: fadeIn 0.5s ease-out both; }
      `}</style>
    </div>
  );
}