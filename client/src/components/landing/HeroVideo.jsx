import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";

const BASE = "https://res.cloudinary.com/jekcarsz/video/upload";
const ID = "v1795891735/sprintlab_l0idqw";

// auto format and quality, max 1600px wide, audio removed
const VIDEO_SRC = `${BASE}/f_auto:video,q_auto,c_limit,w_1600,ac_none/${ID}`;
const POSTER_SRC = `${BASE}/so_0,q_auto,c_limit,w_1600/${ID}.jpg`;

export default function HeroVideo() {
    const wrapperRef = useRef(null);
    const videoRef = useRef(null);
    const progressRef = useRef(null);

    const [load, setLoad] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [ended, setEnded] = useState(false);

    const timer = useRef(null);
    const started = useRef(false);        // has it played at least once?
    const pausedByScroll = useRef(false); // paused because it left the screen?

    // grow while scrolling
    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const el = wrapperRef.current;
        let frame = 0;

        const update = () => {
            frame = 0;
            const { top } = el.getBoundingClientRect();
            const vh = window.innerHeight;
            const progress = Math.min(Math.max((vh - top) / (vh * 0.8), 0), 1);
            el.style.setProperty("--outer", 0.9 + progress * 0.1);
            el.style.setProperty("--inner", 0.95 + progress * 0.05);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };

        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, []);

    // lazy load the video when it is close to the screen
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setLoad(true);
                    observer.disconnect();
                }
            },
            { rootMargin: "200px" }
        );
        observer.observe(wrapperRef.current);
        return () => observer.disconnect();
    }, []);

    // autoplay after 3s in view, pause when out of view
    useEffect(() => {
        const video = videoRef.current;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const observer = new IntersectionObserver(
            ([entry]) => {
                clearTimeout(timer.current);

                if (entry.intersectionRatio >= 0.4) {
                    if (pausedByScroll.current) {
                        pausedByScroll.current = false;
                        video.play().catch(() => { });
                    } else if (!started.current && !reduced) {
                        timer.current = setTimeout(() => video.play().catch(() => { }), 1000);
                    }
                } else if (!video.paused) {
                    pausedByScroll.current = true;
                    video.pause();
                }
            },
            { threshold: [0, 0.4] }
        );

        observer.observe(wrapperRef.current);
        return () => {
            clearTimeout(timer.current);
            observer.disconnect();
        };
    }, []);

    const togglePlay = () => {
        const video = videoRef.current;
        clearTimeout(timer.current);
        started.current = true;
        pausedByScroll.current = false;
        setLoad(true);
        if (video.paused) video.play().catch(() => { });
        else video.pause();
    };

    const updateProgress = (e) => {
        const { currentTime, duration } = e.target;
        if (duration) progressRef.current.style.transform = `scaleX(${currentTime / duration})`;
    };

    const Icon = playing ? Pause : ended ? RotateCcw : Play;
    const label = playing ? "Pause video" : ended ? "Replay video" : "Play video";

    return (
        <div ref={wrapperRef}>
            <div>
                <div className="relative aspect-video overflow-hidden rounded-xl bg-white shadow-xl scale-[var(--inner,1)]">
                    <video
                        ref={videoRef}
                        src={load ? VIDEO_SRC : undefined}
                        poster={POSTER_SRC}
                        preload="metadata"
                        muted
                        loop
                        playsInline
                        aria-label="SprintLab product demo"
                        className="h-full w-full object-contain"
                        onPlay={() => {
                            started.current = true;
                            setPlaying(true);
                            setEnded(false);
                        }}
                        onPause={() => setPlaying(false)}
                        onEnded={() => setEnded(true)}
                        onTimeUpdate={updateProgress}
                    />

                    <button
                        onClick={togglePlay}
                        aria-label={label}
                        className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-slate-900 active:scale-95 transition-all"
                    >
                        <Icon className="h-5 w-5" />
                    </button>

                    <div
                        ref={progressRef}
                        className="absolute bottom-0 left-0 h-1 w-full origin-left scale-x-0 bg-blue-600"
                    />
                </div>
            </div>
        </div>
    );
}