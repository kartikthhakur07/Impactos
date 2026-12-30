import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const FEATURES = [
  {
    id: 'intelligence',
    title: 'Project Intelligence',
    accent: '#F5B49A',
    accentSoft: 'rgba(245, 180, 154, 0.24)',
    description: 'Understand how your code fits together.',
    icon: (
      <svg viewBox="0 0 32 32" className="ft-row-icon" fill="none" aria-hidden="true">
        <rect x="3" y="5" width="26" height="22" rx="4" fill="#F5B49A" stroke="#171717" strokeWidth="2" />
        <line x1="3" y1="11" x2="29" y2="11" stroke="#171717" strokeWidth="1.8" />
        <path d="M12 16 L8 19 L12 22 M20 16 L24 19 L20 22 M17 15 L15 23" stroke="#171717" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    preview: (
      <div className="ft-preview-grid">
        <div className="ft-mini-tree">
          <div className="ft-mini-label">Repository files</div>
          <div className="ft-tree-line"><code>client/src/App.jsx</code></div>
          <div className="ft-tree-line"><code>server/index.js</code></div>
          <div className="ft-tree-line"><code>server/db.js</code></div>
        </div>
        <div className="ft-mini-diagram">
          <div className="ft-mini-label">Architecture flow</div>
          <div className="ft-flow-pills">
            <span className="ft-pill">Client</span>
            <span aria-hidden="true">→</span>
            <span className="ft-pill ft-pill-peach">Express API</span>
            <span aria-hidden="true">→</span>
            <span className="ft-pill">Postgres</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'interviews',
    title: 'AI Technical Interviews',
    accent: '#D9D2EC',
    accentSoft: 'rgba(217, 210, 236, 0.35)',
    description: 'Explain your code with confidence.',
    icon: (
      <svg viewBox="0 0 32 32" className="ft-row-icon" fill="none" aria-hidden="true">
        <path
          d="M4 9 C4 6, 28 6, 28 9 L28 20 C28 23, 18 23, 14 23 L9 28 L10 23 C4 23, 4 22, 4 20 Z"
          fill="#D9D2EC"
          stroke="#171717"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="11" cy="15" r="1.5" fill="#171717" />
        <circle cx="16" cy="15" r="1.5" fill="#171717" />
        <circle cx="21" cy="15" r="1.5" fill="#171717" />
      </svg>
    ),
    preview: (
      <div className="ft-mini-viva">
        <div className="ft-mini-head">
          <span className="ft-mini-label">Question 1 of 5 · Voice (en-IN) or text</span>
          <code>server/index.js</code>
        </div>
        <p className="ft-mini-q">Why does `/api/analyze` check `commit_sha` before calling the AI?</p>
        <div className="ft-mini-answer">
          <span>Mark: <strong>CLEAR</strong> — Cached commits return directly from PostgreSQL.</span>
        </div>
      </div>
    ),
  },
  {
    id: 'coaching',
    title: 'Project Coaching',
    accent: '#F7E3A1',
    accentSoft: 'rgba(247, 227, 161, 0.38)',
    description: 'Discover what to improve next.',
    icon: (
      <svg viewBox="0 0 32 32" className="ft-row-icon" fill="none" aria-hidden="true">
        <circle cx="16" cy="13" r="8" fill="#F7E3A1" stroke="#171717" strokeWidth="2" />
        <path d="M12.5 21 H19.5 M13.5 25 H18.5" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    preview: (
      <div className="ft-mini-coach">
        <div className="ft-mini-head">
          <span className="ft-mini-label">Focused improvement · Max 3</span>
          <code>server/db.js</code>
        </div>
        <ul className="ft-mini-checks">
          <li>✓ Parameterize query inputs before saving</li>
          <li>✓ Read curated OWASP guide &amp; test edge case</li>
          <li>→ Click &ldquo;Check again&rdquo; after pushing your fix</li>
        </ul>
      </div>
    ),
  },
  {
    id: 'learning',
    title: 'Personalized Learning',
    accent: '#C7D8BC',
    accentSoft: 'rgba(199, 216, 188, 0.38)',
    description: 'Turn knowledge gaps into daily progress.',
    icon: (
      <svg viewBox="0 0 32 32" className="ft-row-icon" fill="none" aria-hidden="true">
        <rect x="4" y="6" width="24" height="21" rx="4" fill="#C7D8BC" stroke="#171717" strokeWidth="2" />
        <path d="M4 12 H28 M11 4 V8 M21 4 V8" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
        <circle cx="11" cy="18" r="1.5" fill="#171717" />
        <circle cx="16" cy="18" r="1.5" fill="#171717" />
        <circle cx="21" cy="18" r="1.5" fill="#171717" />
      </svg>
    ),
    preview: (
      <div className="ft-preview-grid">
        <div>
          <div className="ft-mini-label">Today (IST)</div>
          <div className="ft-tree-line">✓ Add input validation (20 min)</div>
          <div className="ft-tree-line">○ Review error status codes (15 min)</div>
        </div>
        <div>
          <div className="ft-mini-label">Completed tasks heatmap</div>
          <div className="ft-mini-heatmap" aria-hidden="true">
            {[0, 1, 2, 0, 1, 3, 2, 1, 0, 2, 3, 1].map((lvl, i) => (
              <span key={i} className={`ft-hm ft-hm-${lvl}`} />
            ))}
          </div>
        </div>
      </div>
    ),
  },
];

export default function FeaturesSection() {
  const sectionRef = useRef(null);
  const [activeId, setActiveId] = useState(null);

  useLayoutEffect(() => {
    const root = sectionRef.current;
    if (!root) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const ctx = gsap.context(() => {
      const markerPath = root.querySelector('.ft-marker-path');
      const baselinePath = root.querySelector('.ft-baseline-path');
      const folderOutline = root.querySelector('.ft-folder-outline');
      const devDrawPaths = gsap.utils.toArray('.ft-draw', root);

      [markerPath, baselinePath, folderOutline, ...devDrawPaths].forEach((el) => {
        if (!el || typeof el.getTotalLength !== 'function') return;
        const len = el.getTotalLength();
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
      });

      gsap.set('.ft-head-anim', { opacity: 0, y: 18 });
      gsap.set('.ft-folder-layer', { opacity: 0, y: 10 });
      gsap.set('.ft-row', { opacity: 0, y: 12 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root,
          start: 'top 76%',
          once: true,
        },
      });

      tl.to('.ft-head-anim', { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, 0)
        .to(markerPath, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' }, 0.2)
        .to(devDrawPaths, { strokeDashoffset: 0, duration: 0.65, stagger: 0.04, ease: 'power1.out' }, 0.25)
        .to('.ft-folder-layer', { opacity: 1, y: 0, duration: 0.35, stagger: 0.08, ease: 'power2.out' }, 0.3)
        .to(folderOutline, { strokeDashoffset: 0, duration: 0.6, ease: 'power1.out' }, 0.35)
        .to('.ft-row', { opacity: 1, y: 0, duration: 0.32, stagger: 0.08, ease: 'power2.out' }, 0.5)
        .to(baselinePath, { strokeDashoffset: 0, duration: 0.65, ease: 'power2.out' }, 0.55);

      document.fonts?.ready?.then(() => {
        ScrollTrigger.refresh();
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const isCoachingActive = activeId === 'coaching';

  return (
    <section id="features" ref={sectionRef} className="ft-section">
      <div className="landing-container">
        <div className="ft-layout">
          {/* Left Column (~40%): Typography + Illustrated Developer */}
          <div className="ft-left">
            <div className="ft-head-anim">
              <span className="hw-eyebrow">FEATURES</span>
              <h2 className="ft-headline">
                Everything you
                <br />
                need to{' '}
                <span className="ft-grow-wrap">
                  grow.
                  <svg className="ft-marker-svg" viewBox="0 0 130 22" fill="none" aria-hidden="true">
                    <path
                      className="ft-marker-path"
                      d="M4 13 Q 65 4, 126 12"
                      stroke="#F5B49A"
                      strokeWidth="16"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h2>
              <p className="ft-sub">Your codebase. Your classroom.</p>
            </div>

            <div className="ft-dev-wrap">
              <svg
                viewBox="0 0 340 270"
                className="ft-dev-svg"
                role="img"
                aria-label="ImpactOS developer character studying at a laptop with books, mug, and lightbulb"
              >
                {/* Lightbulb above character (illuminates when Project Coaching is selected) */}
                <g className={`ft-bulb ${isCoachingActive ? 'ft-bulb-lit' : ''}`}>
                  <circle
                    cx="155"
                    cy="42"
                    r="18"
                    fill={isCoachingActive ? '#F7E3A1' : '#FAF7F0'}
                    stroke="#171717"
                    strokeWidth="2.6"
                  />
                  <path
                    className="ft-draw"
                    d="M149 60 H161 M151 65 H159 M155 14 V20 M127 25 L132 30 M183 25 L178 30 M120 43 H126 M184 43 H190"
                    stroke="#171717"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </g>

                {/* Developer head peeking over laptop */}
                <path
                  className="ft-draw"
                  d="M106 164 C102 114, 130 92, 168 92 C206 92, 230 114, 226 164 Z"
                  fill="#171717"
                />
                <path
                  className="ft-draw"
                  d="M116 164 C116 124, 138 106, 168 106 C198 106, 216 124, 216 164 Z"
                  fill="#F5B49A"
                  stroke="#171717"
                  strokeWidth="2.6"
                />
                {/* Eyes with subtle periodic blink */}
                <g className="ft-eyes">
                  <circle cx="148" cy="136" r="12" fill="#FFFFFF" stroke="#171717" strokeWidth="2.4" />
                  <circle cx="188" cy="136" r="12" fill="#FFFFFF" stroke="#171717" strokeWidth="2.4" />
                  <circle cx="150" cy="137" r="5.5" fill="#171717" />
                  <circle cx="190" cy="137" r="5.5" fill="#171717" />
                </g>

                {/* Stack of books */}
                <rect x="44" y="218" width="210" height="22" rx="7" fill="#FFFFFF" stroke="#171717" strokeWidth="2.5" />
                <rect x="56" y="194" width="186" height="22" rx="7" fill="#E5E1D8" stroke="#171717" strokeWidth="2.5" />

                {/* Laptop with ImpactOS emblem */}
                <rect x="74" y="138" width="102" height="56" rx="8" fill="#E5E1D8" stroke="#171717" strokeWidth="2.6" />
                <rect x="114" y="154" width="22" height="22" rx="5" fill="#171717" />
                <rect x="119" y="159" width="12" height="3" rx="1" fill="#FAF7F0" />
                <rect x="119" y="164" width="12" height="3" rx="1" fill="#FAF7F0" />
                <rect x="117" y="169" width="16" height="3" rx="1" fill="#FAF7F0" />

                {/* Coffee mug */}
                <path d="M276 206 C286 206, 288 224, 276 224" fill="none" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="240" y="198" width="36" height="36" rx="7" fill="#F5B49A" stroke="#171717" strokeWidth="2.5" />
                <path d="M252 190 C250 183, 255 178, 252 172 M264 190 C262 183, 267 178, 264 172" fill="none" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Right Column (~60%): Interactive Hand-Drawn Folder */}
          <div className={`ft-folder-stage ${activeId ? 'ft-folder-shifted' : ''}`}>
            {/* Overlapping paper layers behind folder */}
            <div className="ft-folder-layer ft-layer-back" aria-hidden="true" />
            <div className="ft-folder-layer ft-layer-mid" aria-hidden="true" />

            {/* Peach folder tab */}
            <div className="ft-folder-tab" aria-hidden="true">
              <span>ImpactOS.workspace</span>
            </div>

            {/* Foreground folder surface */}
            <div className="ft-folder-body">
              <svg
                className="ft-folder-svg-border"
                viewBox="0 0 600 420"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <rect
                  className="ft-folder-outline"
                  x="2"
                  y="2"
                  width="596"
                  height="416"
                  rx="12"
                  fill="none"
                  stroke="#242424"
                  strokeWidth="2.5"
                />
              </svg>

              <div className="ft-rows">
                {FEATURES.map((feat) => {
                  const isOpen = activeId === feat.id;
                  return (
                    <div
                      key={feat.id}
                      className={`ft-row ${isOpen ? 'ft-row-open' : ''}`}
                      style={isOpen ? { backgroundColor: feat.accentSoft } : undefined}
                    >
                      <button
                        type="button"
                        className="ft-row-btn"
                        aria-expanded={isOpen}
                        onClick={() => setActiveId(isOpen ? null : feat.id)}
                      >
                        <div className="ft-row-left">
                          {feat.icon}
                          <span className="ft-row-title">
                            {feat.title}
                            <span
                              className="ft-title-underline"
                              style={{ backgroundColor: feat.accent }}
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                        <span
                          className={`ft-row-arrow ${isOpen ? 'ft-row-arrow-open' : ''}`}
                          aria-hidden="true"
                        >
                          →
                        </span>
                      </button>

                      <div className={`ft-row-panel ${isOpen ? 'ft-row-panel-open' : ''}`}>
                        <div className="ft-row-panel-inner">
                          <p className="ft-row-desc">{feat.description}</p>
                          <div className="ft-preview-box">{feat.preview}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Continuous organic baseline */}
        <svg className="ft-baseline-svg" viewBox="0 0 1200 18" preserveAspectRatio="none" aria-hidden="true">
          <path
            className="ft-baseline-path"
            d="M 4 10 Q 300 4, 600 10 T 1196 9"
            fill="none"
            stroke="#242424"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </section>
  );
}
