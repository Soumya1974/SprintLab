import { useState, useEffect } from "react";
import { Menu, X, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const LINKS = [
    { label: "Features", href: "#features" },
    { label: "How it works", href: "#how-it-works" },
    { label: "Pricing", href: "#pricing" },
];

export default function Navbar() {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const closeMenu = () => setMobileOpen(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 8);
        handleScroll();
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // lock page scroll and allow Esc to close the menu
    useEffect(() => {
        if (!mobileOpen) return;
        const handleKey = (e) => e.key === "Escape" && setMobileOpen(false);
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleKey);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", handleKey);
        };
    }, [mobileOpen]);

    // slide-in style for menu items, one after another
    const stagger = (i) => ({ transitionDelay: mobileOpen ? `${100 + i * 60}ms` : "0ms" });
    const itemClass = `transition-all duration-300 ${mobileOpen ? "opacity-100 translate-x-0" : "opacity-0 translate-x-6"}`;

    return (
        <>
            <header
                className={`fixed top-0 inset-x-0 w-full max-w-[100vw] z-40 border-b transition-all duration-300 animate-[navDrop_0.5s_ease-out] ${
                    scrolled
                        ? "bg-white/90 backdrop-blur-md border-slate-200 shadow-sm"
                        : "bg-white/0 border-transparent"
                }`}
            >
                <nav
                    className={`max-w-6xl mx-auto px-5 sm:px-6 flex items-center justify-between transition-all duration-300 ${
                        scrolled ? "h-18" : "h-20"
                    }`}
                >
                    {/* logo and links grouped together */}
                    <div className="flex items-center gap-8">
                        <Link to="/" className="flex items-center gap-2 group">
                            <img
                                src="/logo.webp"
                                alt="SprintLab logo"
                                className="h-7 w-7 sm:h-8 sm:w-8 md:h-9 md:w-9 shrink-0 aspect-square rounded-lg object-cover transition-transform duration-300 group-hover:-rotate-12"
                            />
                            <span className="font-semibold text-slate-800 text-2xl sm:text-3xl">SprintLab</span>
                        </Link>

                        <div className="hidden md:flex items-center gap-5">
                            {LINKS.map((link) => (
                                <a
                                    key={link.label}
                                    href={link.href}
                                    className="relative py-1 text-[18px] font-medium text-slate-600 hover:text-slate-900 transition-colors after:absolute after:left-0 after:bottom-0 after:h-0.5 after:w-full after:bg-blue-600 after:origin-left after:scale-x-0 after:transition-transform after:duration-300 hover:after:scale-x-100"
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* desktop actions */}
                    <div className="hidden md:flex items-center gap-1.5">
                        <Link to="/login" className="text-[18px] font-medium text-slate-600 hover:text-slate-900 px-3 py-2 transition-colors">
                            Log in
                        </Link>
                        <Link to="/signup" className="text-[18px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 px-3.5 py-2 border border-slate-200 transition-colors">
                            Sign up
                        </Link>
                        <Link to="/signup" className="text-[18px] font-medium text-white bg-blue-600 hover:bg-blue-700 hover:-translate-y-0.5 active:scale-[0.97] px-4 py-2 transition-all shadow-sm">
                            Get started
                        </Link>
                    </div>

                    <button
                        onClick={() => setMobileOpen(true)}
                        aria-label="Open menu"
                        aria-expanded={mobileOpen}
                        className="md:hidden flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:scale-90 transition-all"
                    >
                        <Menu className="h-6 w-6" />
                    </button>
                </nav>
            </header>

            {/* overlay and drawer are outside <header> on purpose */}
            <div
                onClick={closeMenu}
                className={`md:hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-300 ${
                    mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none"
                }`}
            />

            <aside
                className={`md:hidden fixed top-0 right-0 z-50 h-dvh w-[85%] max-w-xs bg-white shadow-2xl flex flex-col transition-all duration-300 ease-out ${
                    mobileOpen ? "translate-x-0 visible" : "translate-x-full invisible"
                }`}
            >
                <div className="flex shrink-0 items-center justify-between h-20 px-5 border-b border-slate-200">
                    <span className="font-semibold text-slate-800 text-lg">Menu</span>
                    <button
                        onClick={closeMenu}
                        aria-label="Close menu"
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:rotate-90 transition-all duration-300"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-3 py-3">
                    {LINKS.map((link, i) => (
                        <div key={link.label} className={itemClass} style={stagger(i)}>
                            <a
                                href={link.href}
                                onClick={closeMenu}
                                className="group flex items-center justify-between rounded-lg px-3 py-3.5 text-base font-medium text-slate-700 hover:bg-slate-50"
                            >
                                {link.label}
                                <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1" />
                            </a>
                        </div>
                    ))}
                </div>

                <div className={`flex flex-col gap-2.5 p-5 border-t border-slate-200 ${itemClass}`} style={stagger(LINKS.length)}>
                    <div className="grid grid-cols-2 gap-2.5">
                        <Link to="/login" onClick={closeMenu} className="text-center text-sm font-medium text-slate-700 py-3 rounded-lg border border-slate-200 hover:bg-slate-50">
                            Log in
                        </Link>
                        <Link to="/signup" onClick={closeMenu} className="text-center text-sm font-medium text-slate-700 py-3 rounded-lg border border-slate-200 hover:bg-slate-50">
                            Sign up
                        </Link>
                    </div>
                    <Link to="/signup" onClick={closeMenu} className="text-center text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] py-3 rounded-lg transition-all">
                        Get started
                    </Link>
                </div>
            </aside>

            <style>{`
                @keyframes navDrop {
                    from { opacity: 0; transform: translateY(-100%); }
                    to { opacity: 1; transform: none; }
                }
            `}</style>
        </>
    );
}