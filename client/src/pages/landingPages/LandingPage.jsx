import Navbar from "../../components/landing/Navbar";
import Hero from "../../components/landing/Hero";
import Features from "../../components/landing/Features";
import HowItWorks from "../../components/landing/HowItWorks";
import CtaBanner from "../../components/landing/CtaBanner";
import Footer from "../../components/landing/Footer";
import TeamShowcase from "../../components/landing/TeamShowcase";
import SprintLabAccordion from "../../components/landing/SprintLabAccordion";

export default function LandingPage() {

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white font-sans">
      <Navbar/>

      <main>
        <Hero/>
        <Features />
        <TeamShowcase />
        <HowItWorks />
        <CtaBanner/>
        <SprintLabAccordion />
      </main>

      <Footer />

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up {
          animation: fadeInUp 0.6s ease-out both;
        }
      `}</style>
    </div>
  );
}