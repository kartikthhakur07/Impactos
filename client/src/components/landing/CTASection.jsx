import { apiUrl } from '../../api.js';

export default function CTASection({ user, onEnterDashboard }) {
  const authHref = apiUrl('/api/auth/github');

  return (
    <section className="l-cta l-reveal">
      <div className="landing-container l-cta-inner">
        <div>
          <h2 className="l-cta-title">Become the developer behind your code.</h2>
          <p className="l-cta-sub">Start with a project you&apos;ve already built.</p>
        </div>

        <div className="l-cta-right">
          <svg width="68" height="54" viewBox="0 0 68 54" fill="none" aria-hidden="true">
            <path
              d="M10 18 L4 27 L10 36 M58 18 L64 27 L58 36 M40 10 L28 44"
              stroke="#171717"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {user ? (
            <button type="button" className="l-btn-primary" onClick={onEnterDashboard}>
              Get started →
            </button>
          ) : (
            <a href={authHref} className="l-btn-primary">
              Get started →
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
