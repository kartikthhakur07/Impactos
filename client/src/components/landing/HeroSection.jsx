import { useEffect, useRef, useState } from 'react';
import { apiUrl } from '../../api.js';

export default function HeroSection({ user, onEnterDashboard, authError }) {
  const authHref = apiUrl('/api/auth/github');
  const svgRef = useRef(null);
  const [gaze, setGaze] = useState({
    headX: 0,
    headY: 0,
    headTilt: 0,
    faceX: 0,
    faceY: 0,
    pupilX: 0,
    pupilY: 0,
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) return;

    function handleMove(e) {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      // Anchor gaze center on her eyes inside the SVG (approx 43% x, 60% y)
      const eyeCenterX = rect.left + rect.width * 0.43;
      const eyeCenterY = rect.top + rect.height * 0.6;

      const dx = e.clientX - eyeCenterX;
      const dy = e.clientY - eyeCenterY;
      const dist = Math.hypot(dx, dy) || 1;
      const clampedFactor = Math.min(dist / 260, 1);
      const ux = (dx / dist) * clampedFactor;
      const uy = (dy / dist) * clampedFactor;

      setGaze({
        headX: ux * 5.5,
        headY: uy * 3.5,
        headTilt: ux * 2.5,
        faceX: ux * 3.5,
        faceY: uy * 2.5,
        pupilX: ux * 7.5,
        pupilY: uy * 5.5,
      });
    }

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  return (
    <section id="product" className="l-hero-scene">
      {/* Top-left hanging polaroids */}
      <svg className="l-deco-polaroids l-sway" viewBox="0 0 260 150" fill="none" aria-hidden="true">
        <path d="M-10 10 Q 120 48, 250 18" stroke="#171717" strokeWidth="2.5" fill="none" />
        {/* Pin 1 */}
        <g transform="translate(26, 22) rotate(12)">
          <rect x="20" y="-6" width="8" height="14" rx="2" fill="#F5B49A" stroke="#171717" strokeWidth="2" />
          <rect x="0" y="4" width="48" height="54" rx="3" fill="#FFFFFF" stroke="#171717" strokeWidth="2.5" />
          <rect x="6" y="10" width="36" height="32" fill="#FAF7F0" stroke="#171717" strokeWidth="2" />
          <path d="M6 36 L18 24 L28 34 L34 28 L42 36" fill="#F5B49A" stroke="#171717" strokeWidth="2" strokeLinejoin="round" />
        </g>
        {/* Pin 2 */}
        <g transform="translate(96, 36) rotate(-5)">
          <rect x="20" y="-6" width="8" height="14" rx="2" fill="#F5B49A" stroke="#171717" strokeWidth="2" />
          <rect x="0" y="4" width="48" height="54" rx="3" fill="#FFFFFF" stroke="#171717" strokeWidth="2.5" />
          <rect x="6" y="10" width="36" height="32" fill="#FAF7F0" stroke="#171717" strokeWidth="2" />
          <circle cx="24" cy="24" r="7" fill="#F5B49A" stroke="#171717" strokeWidth="2" />
          <path d="M14 40 C16 32, 32 32, 34 40" stroke="#171717" strokeWidth="2" />
        </g>
        {/* Pin 3 */}
        <g transform="translate(170, 26) rotate(-14)">
          <rect x="20" y="-6" width="8" height="14" rx="2" fill="#F5B49A" stroke="#171717" strokeWidth="2" />
          <rect x="0" y="4" width="48" height="54" rx="3" fill="#FFFFFF" stroke="#171717" strokeWidth="2.5" />
          <rect x="6" y="10" width="36" height="32" fill="#FAF7F0" stroke="#171717" strokeWidth="2" />
          <path d="M6 34 L20 22 L30 32 L42 24 L42 42 L6 42 Z" fill="#C9D6B8" stroke="#171717" strokeWidth="2" />
        </g>
      </svg>

      {/* Top-right hanging wall calendar + bookshelf */}
      <svg className="l-deco-wall-right" viewBox="0 0 240 310" fill="none" aria-hidden="true">
        {/* Hanging calendar */}
        <g className="l-sway-slow" transform="translate(110, 14)">
          <path d="M50 0 L18 28 M50 0 L82 28" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="50" cy="2" r="3" fill="#171717" />
          <rect x="10" y="28" width="84" height="106" rx="4" fill="#FFFFFF" stroke="#171717" strokeWidth="2.8" />
          <rect x="18" y="36" width="68" height="44" fill="#FAF7F0" stroke="#171717" strokeWidth="2" />
          <path d="M18 72 L38 52 L54 68 L66 56 L86 72 L86 80 L18 80 Z" fill="#F5B49A" stroke="#171717" strokeWidth="2" />
          <circle cx="72" cy="48" r="5" fill="#F5B49A" stroke="#171717" strokeWidth="1.8" />
          <path d="M24 94 H30 M40 94 H46 M56 94 H62 M72 94 H78 M24 108 H30 M40 108 H46 M56 108 H62 M72 108 H78 M24 122 H30 M40 122 H46" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" />
        </g>

        {/* Bookshelf & trailing plant */}
        <g transform="translate(12, 185)">
          <rect x="12" y="70" width="128" height="10" rx="3" fill="#E5D5C3" stroke="#171717" strokeWidth="2.5" />
          <path d="M28 80 V90 M124 80 V90" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" />
          {/* Books */}
          <rect x="24" y="24" width="14" height="46" rx="2" fill="#F5B49A" stroke="#171717" strokeWidth="2.4" />
          <rect x="38" y="18" width="16" height="52" rx="2" fill="#C9D6B8" stroke="#171717" strokeWidth="2.4" />
          <rect x="54" y="28" width="13" height="42" rx="2" fill="#FAF7F0" stroke="#171717" strokeWidth="2.4" />
          <rect x="67" y="42" width="38" height="14" rx="2" fill="#E5E1D8" stroke="#171717" strokeWidth="2.4" />
          <rect x="67" y="56" width="38" height="14" rx="2" fill="#C9D6B8" stroke="#171717" strokeWidth="2.4" />
          {/* Small pot & vine */}
          <path d="M110 48 H132 L129 70 H113 Z" fill="#FAF7F0" stroke="#171717" strokeWidth="2.4" />
          <path d="M121 48 C118 32, 108 26, 100 30 M121 48 C126 30, 140 24, 148 34 M121 48 C136 46, 148 64, 146 86" stroke="#171717" strokeWidth="2.2" fill="none" />
          <ellipse cx="100" cy="30" rx="6" ry="4" fill="#9BB686" stroke="#171717" strokeWidth="2" />
          <ellipse cx="146" cy="34" rx="6" ry="4" fill="#9BB686" stroke="#171717" strokeWidth="2" />
          <ellipse cx="146" cy="64" rx="5" ry="4" fill="#9BB686" stroke="#171717" strokeWidth="2" />
          <ellipse cx="144" cy="86" rx="5" ry="4" fill="#9BB686" stroke="#171717" strokeWidth="2" />
        </g>
      </svg>

      {/* Main centered headline */}
      <div className="landing-container l-hero-centered">
        <h1 className="l-hero-title-center">
          You built it. But do you
          <br />
          <span className="l-marker">understand it?</span>
        </h1>

        {authError && (
          <p className="state-message state-error" role="alert">
            {authError}
          </p>
        )}

        {/* Middle 3-column stage: Left caption | Center Developer | Right caption */}
        <div className="l-stage">
          <div className="l-stage-left">
            <svg className="l-taped-polaroid l-doodle-float" viewBox="0 0 110 120" fill="none" aria-hidden="true">
              <rect x="46" y="4" width="16" height="16" rx="2" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />
              <rect x="12" y="14" width="84" height="96" rx="4" fill="#FFFFFF" stroke="#171717" strokeWidth="2.8" />
              <rect x="20" y="22" width="68" height="58" fill="#FAF7F0" stroke="#171717" strokeWidth="2" />
              <path d="M20 70 L42 46 L58 64 L70 50 L88 70 L88 80 L20 80 Z" fill="#9BB686" stroke="#171717" strokeWidth="2" />
              <circle cx="72" cy="36" r="6" fill="#F5B49A" stroke="#171717" strokeWidth="2" />
              <path d="M24 90 H84 M24 98 H64" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <p className="l-stage-note-left">
              Connect your GitHub.
              <br />
              Discover what you know.
            </p>
            <svg className="l-peach-underline" viewBox="0 0 150 14" fill="none" aria-hidden="true">
              <path d="M4 8 Q 75 2, 146 9" stroke="#F5B49A" strokeWidth="5" strokeLinecap="round" />
            </svg>
            <svg className="l-curved-arrow" viewBox="0 0 60 56" fill="none" aria-hidden="true">
              <path d="M8 6 C 8 34, 28 46, 52 44 M44 37 L53 44 L44 51" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="l-stage-center">
            <svg
              ref={svgRef}
              viewBox="0 0 480 340"
              className="l-center-dev-svg"
              role="img"
              aria-label="Developer peeking over laptop with ImpactOS checklist and tulip vase"
            >
              {/* Left </> peach speech bubble */}
              <g className="l-doodle-float">
                <path
                  d="M66 138 C64 114, 92 102, 118 108 C140 112, 144 138, 128 152 C114 164, 96 158, 86 170 L82 154 C68 152, 66 144, 66 138 Z"
                  fill="#F5B49A"
                  stroke="#171717"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <text x="104" y="140" textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="20" fill="#171717">
                  &lt;/&gt;
                </text>
              </g>

              {/* Top-right checklist speech bubble */}
              <g>
                <path
                  d="M240 14 C272 8, 370 8, 386 20 C400 32, 400 120, 384 132 C370 144, 308 142, 280 142 L262 164 L262 140 C236 138, 224 124, 224 78 C224 36, 226 18, 240 14 Z"
                  fill="#FFFFFF"
                  stroke="#171717"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <rect x="244" y="38" width="16" height="16" rx="4" fill="#FAF7F0" stroke="#171717" strokeWidth="2.4" />
                <path d="M247 46 L251 50 L257 42" fill="none" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                <text x="270" y="51" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="16" fill="#171717">Analyze</text>

                <rect x="244" y="70" width="16" height="16" rx="4" fill="#FAF7F0" stroke="#171717" strokeWidth="2.4" />
                <path d="M247 78 L251 82 L257 74" fill="none" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                <text x="270" y="83" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="16" fill="#171717">Interview</text>

                <rect x="244" y="102" width="16" height="16" rx="4" fill="#FAF7F0" stroke="#171717" strokeWidth="2.4" />
                <path d="M247 110 L251 114 L257 106" fill="none" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                <text x="270" y="115" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="16" fill="#171717">Improve</text>
              </g>

              {/* Spark lines left */}
              <path d="M62 214 L38 202 M56 232 L32 232 M64 250 L44 264" stroke="#171717" strokeWidth="3.2" strokeLinecap="round" />

              {/* Developer head peeking over laptop (unified head + face + eyes tracking cursor) */}
              <g
                style={{
                  transform: `translate(${gaze.headX}px, ${gaze.headY}px) rotate(${gaze.headTilt}deg)`,
                  transformOrigin: '206px 255px',
                  transition: 'transform 0.08s ease-out',
                }}
              >
                <path d="M114 268 C110 174, 146 140, 206 140 C266 140, 300 174, 296 268 Z" fill="#171717" />
                <path d="M128 268 C128 188, 158 160, 206 160 C254 160, 284 188, 284 268 Z" fill="#F5B49A" stroke="#171717" strokeWidth="3.2" />

                <g
                  style={{
                    transform: `translate(${gaze.faceX}px, ${gaze.faceY}px)`,
                    transition: 'transform 0.08s ease-out',
                  }}
                >
                  <path d="M206 144 C204 162, 196 172, 190 178 M206 146 C212 162, 218 172, 224 176" fill="none" stroke="#171717" strokeWidth="3" strokeLinecap="round" />

                  {/* Eyes */}
                  <circle cx="170" cy="204" r="20" fill="#FFFFFF" stroke="#171717" strokeWidth="3.2" />
                  <circle cx="242" cy="204" r="20" fill="#FFFFFF" stroke="#171717" strokeWidth="3.2" />
                  <g
                    style={{
                      transform: `translate(${gaze.pupilX}px, ${gaze.pupilY}px)`,
                      transition: 'transform 0.06s ease-out',
                    }}
                  >
                    <circle cx="170" cy="204" r="9" fill="#171717" />
                    <circle cx="242" cy="204" r="9" fill="#171717" />
                    <circle cx="173" cy="200" r="3" fill="#FFFFFF" />
                    <circle cx="245" cy="200" r="3" fill="#FFFFFF" />
                  </g>
                  <path d="M204 206 C201 214, 206 218, 210 216" fill="none" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
                </g>
              </g>

              {/* Hands */}
              <path d="M118 248 C118 224, 168 222, 182 246 C172 256, 126 256, 118 248 Z" fill="#F5B49A" stroke="#171717" strokeWidth="3.2" />
              <path d="M294 248 C294 224, 244 222, 230 246 C240 256, 286 256, 294 248 Z" fill="#F5B49A" stroke="#171717" strokeWidth="3.2" />

              {/* Laptop */}
              <path
                d="M96 250 C96 242, 104 236, 116 236 L296 236 C308 236, 316 242, 316 250 L306 326 C304 334, 296 338, 286 338 L126 338 C116 338, 108 334, 106 326 Z"
                fill="#E5E1D8"
                stroke="#171717"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* ImpactOS emblem on laptop */}
              <rect x="184" y="268" width="44" height="44" rx="10" fill="#171717" />
              <rect x="195" y="278" width="22" height="5" rx="2" fill="#FAF7F0" />
              <rect x="195" y="286" width="22" height="5" rx="2" fill="#FAF7F0" />
              <rect x="202" y="291" width="8" height="7" fill="#FAF7F0" />
              <rect x="192" y="297" width="28" height="5" rx="2" fill="#FAF7F0" />

              {/* Books + steaming mug */}
              <rect x="326" y="316" width="84" height="20" rx="7" fill="#F5B49A" stroke="#171717" strokeWidth="3" />
              <line x1="340" y1="326" x2="396" y2="326" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="330" y="294" width="76" height="20" rx="7" fill="#FAF7F0" stroke="#171717" strokeWidth="3" />
              <line x1="344" y1="304" x2="392" y2="304" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />

              <path className="l-steam" d="M356 244 C352 234, 360 226, 356 218 M370 244 C366 234, 374 226, 370 218" fill="none" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M388 262 C400 262, 402 282, 388 282" fill="none" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
              <rect x="342" y="252" width="46" height="40" rx="8" fill="#F5B49A" stroke="#171717" strokeWidth="3" />
              <text x="365" y="278" textAnchor="middle" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="14" fill="#171717">
                &lt;/&gt;
              </text>

              {/* Vase of tulips on far right */}
              <path d="M416 278 H452 L448 338 H420 Z" fill="#FAF7F0" stroke="#171717" strokeWidth="3" strokeLinejoin="round" />
              <path d="M434 278 V218 M428 278 L416 226 M440 278 L452 228" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M406 216 C406 200, 426 200, 426 216 C426 226, 406 226, 406 216 Z" fill="#F5B49A" stroke="#171717" strokeWidth="2.5" />
              <path d="M424 206 C424 190, 444 190, 444 206 C444 216, 424 216, 424 206 Z" fill="#F5B49A" stroke="#171717" strokeWidth="2.5" />
              <path d="M442 218 C442 202, 462 202, 462 218 C462 228, 442 228, 442 218 Z" fill="#F5B49A" stroke="#171717" strokeWidth="2.5" />
            </svg>
          </div>

          <div className="l-stage-right">
            <p className="l-stage-note-right">
              Understand your codebase, practise real technical interviews and become a better developer through the projects you&apos;ve already built.
            </p>
            <svg className="l-peach-underline" viewBox="0 0 180 14" fill="none" aria-hidden="true">
              <path d="M4 9 Q 90 2, 176 8" stroke="#F5B49A" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Peach Desk Surface with Plant + Desk Calendar | CTAs | Open Notebook */}
      <div className="l-desk-surface">
        <div className="landing-container l-desk-grid">
          {/* Left desk items: plant + spiral calendar */}
          <svg className="l-desk-left-svg" viewBox="0 0 260 120" fill="none" aria-hidden="true">
            {/* Potted plant */}
            <path d="M24 64 H68 L62 108 H30 Z" fill="#FAF7F0" stroke="#171717" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M20 56 H72 V64 H20 Z" fill="#FAF7F0" stroke="#171717" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M46 56 V20 M46 42 L26 26 M46 36 L68 24" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="46" cy="14" rx="9" ry="12" fill="#9BB686" stroke="#171717" strokeWidth="2.5" />
            <ellipse cx="22" cy="24" rx="11" ry="7" transform="rotate(-24 22 24)" fill="#9BB686" stroke="#171717" strokeWidth="2.5" />
            <ellipse cx="70" cy="22" rx="11" ry="7" transform="rotate(24 70 22)" fill="#9BB686" stroke="#171717" strokeWidth="2.5" />

            {/* Spiral desk calendar */}
            <g transform="translate(96, 18)">
              <rect x="0" y="14" width="128" height="88" rx="6" fill="#FFFFFF" stroke="#171717" strokeWidth="2.8" />
              <path d="M16 14 C16 4, 24 4, 24 14 M36 14 C36 4, 44 4, 44 14 M56 14 C56 4, 64 4, 64 14 M76 14 C76 4, 84 4, 84 14 M96 14 C96 4, 104 4, 104 14" stroke="#171717" strokeWidth="2.5" fill="none" />
              <path d="M12 34 H116 M12 52 H116 M12 70 H116 M12 88 H116 M32 34 V88 M54 34 V88 M76 34 V88 M98 34 V88" stroke="#171717" strokeWidth="2" />
              <rect x="76" y="70" width="22" height="18" fill="#F5B49A" />
              <path d="M81 74 L93 84 M93 74 L81 84" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          </svg>

          {/* Center CTAs */}
          <div className="l-desk-ctas">
            {user ? (
              <button type="button" className="l-btn-primary" onClick={onEnterDashboard}>
                Get started →
              </button>
            ) : (
              <a href={authHref} className="l-btn-primary">
                Get started →
              </a>
            )}
            <a href="#how-it-works" className="l-btn-secondary">
              <span className="l-play-icon" aria-hidden="true">▶</span> See how it works
            </a>
          </div>

          {/* Right desk items: open notebook with diagram + pencil */}
          <svg className="l-desk-right-svg" viewBox="0 0 260 120" fill="none" aria-hidden="true">
            <g transform="translate(36, 12)">
              {/* Left page */}
              <path d="M10 18 L92 10 V88 L10 96 Z" fill="#FFFFFF" stroke="#171717" strokeWidth="2.8" strokeLinejoin="round" />
              {/* Right page */}
              <path d="M92 10 L178 18 V96 L92 88 Z" fill="#FFFFFF" stroke="#171717" strokeWidth="2.8" strokeLinejoin="round" />
              {/* Node graph on left page */}
              <line x1="36" y1="42" x2="62" y2="34" stroke="#171717" strokeWidth="2.2" />
              <line x1="36" y1="42" x2="54" y2="68" stroke="#171717" strokeWidth="2.2" />
              <line x1="62" y1="34" x2="72" y2="56" stroke="#171717" strokeWidth="2.2" />
              <circle cx="36" cy="42" r="6" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />
              <circle cx="62" cy="34" r="6" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />
              <circle cx="72" cy="56" r="5" fill="#171717" />
              <circle cx="54" cy="68" r="6" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />
              {/* Notes + sticky on right page */}
              <path d="M108 34 H160 M108 46 H154" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="112" y="54" width="38" height="24" rx="2" fill="#F5B49A" stroke="#171717" strokeWidth="2" />
            </g>
            {/* Pencil */}
            <g transform="translate(88, 102)">
              <rect x="14" y="0" width="90" height="10" rx="2" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />
              <path d="M14 0 L2 5 L14 10 Z" fill="#FAF7F0" stroke="#171717" strokeWidth="2.2" strokeLinejoin="round" />
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
}
