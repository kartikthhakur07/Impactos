import { apiUrl } from '../../api.js';

export default function Footer() {
  const year = new Date().getFullYear();
  const authHref = apiUrl('/api/auth/github');

  return (
    <footer className="l-footer-dark">
      <div className="landing-container">
        <div className="l-footer-grid">
          <div className="l-footer-brand-col">
            <a href="#top" className="l-footer-brand">
              <img src="/logo.png" alt="ImpactOS logo" className="l-brand-logo" />
              <span className="l-brand-name">ImpactOS</span>
            </a>
            <p className="l-footer-desc">
              Understand, explain, and improve the projects you&apos;ve already built.
            </p>
            <img
              src="/footer-dev.jpg"
              alt="Hand-drawn developer working on a laptop"
              className="l-footer-art"
              loading="lazy"
            />
          </div>

          <div className="l-footer-col">
            <h3 className="l-footer-heading">Product</h3>
            <ul className="l-footer-list">
              <li><a href="#product" className="l-footer-link">Overview</a></li>
              <li><a href="#how-it-works" className="l-footer-link">How it works</a></li>
              <li><a href="#features" className="l-footer-link">Features</a></li>
              <li><a href={authHref} className="l-footer-link">Get started</a></li>
            </ul>
          </div>

          <div className="l-footer-col">
            <h3 className="l-footer-heading">Capabilities</h3>
            <ul className="l-footer-list">
              <li><a href="#features" className="l-footer-link">Project Intelligence</a></li>
              <li><a href="#features" className="l-footer-link">AI Technical Interviews</a></li>
              <li><a href="#features" className="l-footer-link">Project Coaching</a></li>
              <li><a href="#features" className="l-footer-link">Daily Learning Planner</a></li>
            </ul>
          </div>

          <div className="l-footer-col">
            <h3 className="l-footer-heading">Connect</h3>
            <ul className="l-footer-list">
              <li>
                <a
                  href="https://github.com/kartikthhakur07/Impactos"
                  target="_blank"
                  rel="noreferrer"
                  className="l-footer-link"
                >
                  GitHub Repository ↗
                </a>
              </li>
              <li><a href={authHref} className="l-footer-link">Sign in with GitHub</a></li>
              <li><a href="#top" className="l-footer-link">Back to top ↑</a></li>
            </ul>
            <p className="l-footer-note">
              Supports public GitHub repositories. Uses free-tier AI models.
            </p>
          </div>
        </div>

        <div className="l-footer-bottom">
          <span>© {year} ImpactOS. All rights reserved.</span>
          <span>Understand what you build.</span>
        </div>
      </div>
    </footer>
  );
}
