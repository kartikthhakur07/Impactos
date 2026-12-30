import { useEffect } from 'react';
import '../../styles/landing.css';
import Navbar from './Navbar.jsx';
import HeroSection from './HeroSection.jsx';
import WorkflowSection from './WorkflowSection.jsx';
import FeaturesSection from './FeaturesSection.jsx';
import PhilosophySection from './PhilosophySection.jsx';
import CTASection from './CTASection.jsx';
import Footer from './Footer.jsx';

export default function LandingPage({ user, authError, onEnterDashboard, onLogout }) {
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const nodes = document.querySelectorAll('.l-reveal');

    if (media.matches || !('IntersectionObserver' in window)) {
      nodes.forEach((el) => el.classList.add('l-reveal-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('l-reveal-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 }
    );

    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div id="top" className="landing-root">
      <Navbar user={user} onEnterDashboard={onEnterDashboard} onLogout={onLogout} />
      <main>
        <HeroSection user={user} onEnterDashboard={onEnterDashboard} authError={authError} />
        <WorkflowSection />
        <FeaturesSection />
        <PhilosophySection />
        <CTASection user={user} onEnterDashboard={onEnterDashboard} />
      </main>
      <Footer />
    </div>
  );
}
