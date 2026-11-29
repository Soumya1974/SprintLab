import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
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

    // fade-up stagger for centered menu items
    const stagger = (i) => ({ transitionDelay: mobileOpen ? `${80 + i * 50}ms` : "0ms" });
    const itemClass = `transition-all duration-300 ease-out ${mobileOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"}`;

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
                                src="/logosprint.webp"
                                alt="SprintLab logo"
                                className="h-7 w-7 sm:h-8 sm:w-8 md:h-9 md:w-9 shrink-0 aspect-square object-cover transition-transform duration-300"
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

            {/* full-screen centered mobile menu */}
            <div
                aria-hidden={!mobileOpen}
                className={`md:hidden fixed inset-0 z-50 bg-white/95 backdrop-blur-md flex flex-col transition-all duration-300 ease-out ${
                    mobileOpen ? "opacity-100 scale-100 visible" : "opacity-0 scale-95 invisible pointer-events-none"
                }`}
            >
                <div className="flex shrink-0 items-center justify-between h-20 px-5">
                    <Link to="/" onClick={closeMenu} className="flex items-center gap-2">
                        <img
                            src="/logosprint.webp"
                            alt="SprintLab logo"
                            className="h-7 w-7 shrink-0 aspect-square object-cover"
                        />
                        <span className="font-semibold text-slate-800 text-2xl">SprintLab</span>
                    </Link>

                    <button
                        onClick={closeMenu}
                        aria-label="Close menu"
                        className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:scale-90 transition-all"
                    >
                        <X className="h-6 w-6" />
                    </button>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center px-6 pb-12 text-center">
                    <div className="w-full max-w-xs flex flex-col items-center gap-2 mb-8">
                        {LINKS.map((link, i) => (
                            <div key={link.label} className={`w-full ${itemClass}`} style={stagger(i)}>
                                <a
                                    href={link.href}
                                    onClick={closeMenu}
                                    className="block w-full rounded-xl px-4 py-3 text-xl font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    {link.label}
                                </a>
                            </div>
                        ))}
                    </div>

                    <div
                        className={`w-full max-w-xs flex flex-col gap-3 pt-6 ${itemClass}`}
                        style={stagger(LINKS.length)}
                    >
                        <Link
                            to="/login"
                            onClick={closeMenu}
                            className="w-full text-center text-base font-medium text-slate-700 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
                        >
                            Log in
                        </Link>
                        <Link
                            to="/signup"
                            onClick={closeMenu}
                            className="w-full text-center text-base font-medium text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] py-3 rounded-xl transition-all"
                        >
                            Sign up
                        </Link>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes navDrop {
                    from { opacity: 0; transform: translateY(-100%); }
                    to { opacity: 1; transform: none; }
                }
            `}</style>
        </>
    );
}