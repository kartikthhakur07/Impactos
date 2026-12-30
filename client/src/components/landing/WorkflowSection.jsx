import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    num: '01',
    title: 'Connect',
    text: 'Connect your repository.',
  },
  {
    num: '02',
    title: 'Understand',
    text: 'Explore your codebase.',
  },
  {
    num: '03',
    title: 'Practise',
    text: "Explain what you've built.",
  },
  {
    num: '04',
    title: 'Improve',
    text: 'Become a better developer.',
  },
];

export default function WorkflowSection() {
  const sectionRef = useRef(null);
  const desktopPathRef = useRef(null);
  const mobilePathRef = useRef(null);

  useLayoutEffect(() => {
    const root = sectionRef.current;
    if (!root) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // Desktop & Tablet: Pinned horizontal scroll-driven storytelling (170vh)
      mm.add('(min-width: 901px)', () => {
        const pathEl = desktopPathRef.current;
        const totalLength = pathEl ? pathEl.getTotalLength() : 900;

        if (pathEl) {
          gsap.set(pathEl, {
            strokeDasharray: totalLength,
            strokeDashoffset: totalLength,
          });
        }

        const graphLine = root.querySelector('.hw-graph-line');
        const graphLen = graphLine ? graphLine.getTotalLength() : 120;
        if (graphLine) {
          gsap.set(graphLine, { strokeDasharray: graphLen, strokeDashoffset: graphLen });
        }

        const stepCards = gsap.utils.toArray('.hw-step', root);
        const stepLabels = gsap.utils.toArray('.hw-step-meta', root);
        const pastels = gsap.utils.toArray('.hw-pastel', root);
        const bubbles = gsap.utils.toArray('.hw-bubble', root);
        const checks = gsap.utils.toArray('.hw-check', root);

        gsap.set(stepCards, { opacity: 0, y: 20, scale: 0.96 });
        gsap.set(stepLabels, { opacity: 0, y: 12 });
        gsap.set(pastels, { opacity: 0 });
        gsap.set(bubbles, { opacity: 0, scale: 0.85, transformOrigin: 'bottom center' });
        gsap.set(checks, { opacity: 0, scale: 0.6, transformOrigin: 'center' });

        let completed = false;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: '+=170%',
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onLeave: (self) => {
              if (completed) return;
              completed = true;
              const scrollDistance = self.end - self.start;
              self.kill(true);
              root.classList.add('hw-completed');
              if (pathEl) gsap.set(pathEl, { strokeDashoffset: 0 });
              if (graphLine) gsap.set(graphLine, { strokeDashoffset: 0 });
              if (scrollDistance > 0) {
                window.scrollTo(0, Math.max(0, window.scrollY - scrollDistance));
              }
              ScrollTrigger.refresh();
            },
          },
        });

        // 0–25%: Step 01 — Connect
        tl.to(stepCards[0], { opacity: 1, y: 0, scale: 1, duration: 0.14, ease: 'power2.out' }, 0)
          .to('.hw-step-1 .hw-pastel', { opacity: 1, duration: 0.08 }, 0.08)
          .to('.hw-connect-ring', { scale: 1.15, opacity: 1, duration: 0.1, yoyo: true, repeat: 1 }, 0.06)
          .to(stepLabels[0], { opacity: 1, y: 0, duration: 0.1 }, 0.1)

          // 25–50%: Draw line 1->2 + Step 02 — Understand
          .to(
            pathEl,
            { strokeDashoffset: totalLength * 0.66, duration: 0.14, ease: 'none' },
            0.22
          )
          .to(stepCards[1], { opacity: 1, y: 0, scale: 1, duration: 0.12, ease: 'power2.out' }, 0.32)
          .to('.hw-step-2 .hw-pastel', { opacity: 1, duration: 0.08 }, 0.38)
          .to('.hw-magnifier', { x: 10, y: -6, rotation: -6, duration: 0.14, ease: 'sine.inOut' }, 0.36)
          .to(stepLabels[1], { opacity: 1, y: 0, duration: 0.1 }, 0.4)

          // 50–75%: Draw line 2->3 + Step 03 — Practise
          .to(
            pathEl,
            { strokeDashoffset: totalLength * 0.33, duration: 0.14, ease: 'none' },
            0.5
          )
          .to(stepCards[2], { opacity: 1, y: 0, scale: 1, duration: 0.12, ease: 'power2.out' }, 0.6)
          .to('.hw-step-3 .hw-pastel', { opacity: 1, duration: 0.08 }, 0.64)
          .to(bubbles, { opacity: 1, scale: 1, duration: 0.08, stagger: 0.05 }, 0.64)
          .to(stepLabels[2], { opacity: 1, y: 0, duration: 0.1 }, 0.68)

          // 75–100%: Draw line 3->4 + Step 04 — Improve
          .to(pathEl, { strokeDashoffset: 0, duration: 0.14, ease: 'none' }, 0.76)
          .to(stepCards[3], { opacity: 1, y: 0, scale: 1, duration: 0.12, ease: 'power2.out' }, 0.84)
          .to('.hw-step-4 .hw-pastel', { opacity: 1, duration: 0.08 }, 0.88)
          .to(graphLine, { strokeDashoffset: 0, duration: 0.12, ease: 'power1.out' }, 0.88)
          .to(checks, { opacity: 1, scale: 1, duration: 0.06, stagger: 0.03 }, 0.9)
          .to(stepLabels[3], { opacity: 1, y: 0, duration: 0.08 }, 0.92);
      });

      // Mobile: Vertical storytelling sequence without pinning
      mm.add('(max-width: 900px)', () => {
        const mPath = mobilePathRef.current;
        if (mPath) {
          const mLen = mPath.getTotalLength();
          gsap.set(mPath, { strokeDasharray: mLen, strokeDashoffset: mLen });
          gsap.to(mPath, {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hw-stages',
              start: 'top 75%',
              end: 'bottom 65%',
              scrub: 0.6,
              once: true,
            },
          });
        }

        const stepCards = gsap.utils.toArray('.hw-step', root);
        stepCards.forEach((card) => {
          gsap.from(card, {
            opacity: 0,
            y: 22,
            duration: 0.5,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 82%',
              once: true,
            },
          });
        });
      });

      document.fonts?.ready?.then(() => {
        ScrollTrigger.refresh();
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section id="how-it-works" ref={sectionRef} className="hw-section">
      <div className="landing-container hw-inner">
        <div className="hw-header">
          <span className="hw-eyebrow">HOW IT WORKS</span>
          <h2 className="l-section-heading">From writing code to understanding it.</h2>
        </div>

        <div className="hw-stages">
          {/* Continuous hand-drawn horizontal SVG path (Desktop) */}
          <svg
            className="hw-connector-desktop"
            viewBox="0 0 1120 120"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              ref={desktopPathRef}
              d="M 110 62 C 190 42, 270 82, 360 60 C 450 40, 540 80, 640 58 C 740 38, 840 80, 960 60"
              stroke="#171717"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* Continuous hand-drawn vertical SVG path (Mobile) */}
          <svg
            className="hw-connector-mobile"
            viewBox="0 0 40 640"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              ref={mobilePathRef}
              d="M 20 20 C 12 140, 28 240, 20 340 C 12 440, 28 540, 20 620"
              stroke="#171717"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>

          {/* 01 — Connect */}
          <article className="hw-step hw-step-1">
            <div className="hw-art-wrap">
              <svg viewBox="0 0 220 160" className="hw-art-svg" role="img" aria-label="Laptop displaying the official GitHub Octocat logo">
                {/* Pastel accent */}
                <circle className="hw-pastel" cx="110" cy="68" r="52" fill="#F5B49A" fillOpacity="0.35" />
                <circle className="hw-connect-ring" cx="110" cy="68" r="44" stroke="#171717" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.5" />

                {/* Hand-drawn laptop */}
                <rect x="44" y="24" width="132" height="86" rx="8" fill="#FFFFFF" stroke="#171717" strokeWidth="2.6" />
                <rect x="52" y="32" width="116" height="70" rx="4" fill="#FAF7F0" stroke="#171717" strokeWidth="1.8" />
                <path d="M26 112 H194 L184 128 H36 Z" fill="#E5E1D8" stroke="#171717" strokeWidth="2.6" strokeLinejoin="round" />
                <line x1="92" y1="119" x2="128" y2="119" stroke="#171717" strokeWidth="2" strokeLinecap="round" />

                {/* Official GitHub Octocat SVG */}
                <g transform="translate(92, 49) scale(1.5)">
                  <path
                    fill="#171717"
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
                  />
                </g>
              </svg>
            </div>
            <div className="hw-step-meta">
              <span className="hw-step-label">{STEPS[0].num} — {STEPS[0].title}</span>
              <p className="hw-step-text">{STEPS[0].text}</p>
            </div>
          </article>

          {/* 02 — Understand */}
          <article className="hw-step hw-step-2">
            <div className="hw-art-wrap">
              <svg viewBox="0 0 220 160" className="hw-art-svg" role="img" aria-label="Source code window with connected files and magnifying glass">
                <circle className="hw-pastel" cx="110" cy="74" r="52" fill="#C7D8BC" fillOpacity="0.4" />

                {/* Code window */}
                <rect x="34" y="24" width="128" height="92" rx="7" fill="#FFFFFF" stroke="#171717" strokeWidth="2.5" />
                <line x1="34" y1="42" x2="162" y2="42" stroke="#171717" strokeWidth="2" />
                <circle cx="46" cy="33" r="2.5" fill="#171717" />
                <circle cx="55" cy="33" r="2.5" fill="#171717" />
                <circle cx="64" cy="33" r="2.5" fill="#171717" />

                {/* Code lines */}
                <line x1="48" y1="56" x2="112" y2="56" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="48" y1="68" x2="136" y2="68" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="58" y1="80" x2="120" y2="80" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="48" y1="92" x2="98" y2="92" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />

                {/* Connected file node */}
                <rect x="148" y="88" width="42" height="46" rx="5" fill="#FAF7F0" stroke="#171717" strokeWidth="2.3" />
                <line x1="156" y1="102" x2="182" y2="102" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
                <line x1="156" y1="112" x2="176" y2="112" stroke="#171717" strokeWidth="2" strokeLinecap="round" />

                {/* Magnifying glass */}
                <g className="hw-magnifier">
                  <circle cx="122" cy="72" r="24" fill="#FFFFFF" fillOpacity="0.88" stroke="#171717" strokeWidth="3" />
                  <path d="M112 72 L120 72 M116 64 L130 64 M114 80 L126 80" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
                  <line x1="140" y1="90" x2="162" y2="114" stroke="#171717" strokeWidth="4.5" strokeLinecap="round" />
                </g>
              </svg>
            </div>
            <div className="hw-step-meta">
              <span className="hw-step-label">{STEPS[1].num} — {STEPS[1].title}</span>
              <p className="hw-step-text">{STEPS[1].text}</p>
            </div>
          </article>

          {/* 03 — Practise */}
          <article className="hw-step hw-step-3">
            <div className="hw-art-wrap">
              <svg viewBox="0 0 220 160" className="hw-art-svg" role="img" aria-label="Laptop with technical interview conversation bubbles">
                <circle className="hw-pastel" cx="110" cy="74" r="52" fill="#D9D2EC" fillOpacity="0.45" />

                {/* Laptop */}
                <rect x="46" y="48" width="128" height="72" rx="7" fill="#FFFFFF" stroke="#171717" strokeWidth="2.5" />
                <path d="M30 120 H190 L180 134 H40 Z" fill="#E5E1D8" stroke="#171717" strokeWidth="2.5" strokeLinejoin="round" />

                {/* Sequential conversation bubbles */}
                <g className="hw-bubble">
                  <path
                    d="M36 22 C36 16, 108 16, 108 22 L108 44 C108 50, 74 50, 68 50 L58 58 L60 50 C36 50, 36 48, 36 44 Z"
                    fill="#F5B49A"
                    stroke="#171717"
                    strokeWidth="2.3"
                    strokeLinejoin="round"
                  />
                  <line x1="48" y1="30" x2="94" y2="30" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="48" y1="39" x2="80" y2="39" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
                </g>

                <g className="hw-bubble">
                  <path
                    d="M112 58 C112 52, 186 52, 186 58 L186 80 C186 86, 166 86, 162 86 L166 95 L152 86 C112 86, 112 84, 112 80 Z"
                    fill="#FFFFFF"
                    stroke="#171717"
                    strokeWidth="2.3"
                    strokeLinejoin="round"
                  />
                  <circle cx="136" cy="70" r="2.2" fill="#171717" />
                  <circle cx="148" cy="70" r="2.2" fill="#171717" />
                  <circle cx="160" cy="70" r="2.2" fill="#171717" />
                </g>
              </svg>
            </div>
            <div className="hw-step-meta">
              <span className="hw-step-label">{STEPS[2].num} — {STEPS[2].title}</span>
              <p className="hw-step-text">{STEPS[2].text}</p>
            </div>
          </article>

          {/* 04 — Improve */}
          <article className="hw-step hw-step-4">
            <div className="hw-art-wrap">
              <svg viewBox="0 0 220 160" className="hw-art-svg" role="img" aria-label="Completed checklist and upward growth graph">
                <circle className="hw-pastel" cx="110" cy="74" r="52" fill="#C7D8BC" fillOpacity="0.4" />

                {/* Checklist card */}
                <rect x="34" y="28" width="76" height="96" rx="7" fill="#FFFFFF" stroke="#171717" strokeWidth="2.5" />
                <rect x="44" y="44" width="14" height="14" rx="3" fill="#FAF7F0" stroke="#171717" strokeWidth="2" />
                <path className="hw-check" d="M47 51 L50 54 L56 47" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="65" y1="51" x2="98" y2="51" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />

                <rect x="44" y="68" width="14" height="14" rx="3" fill="#FAF7F0" stroke="#171717" strokeWidth="2" />
                <path className="hw-check" d="M47 75 L50 78 L56 71" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="65" y1="75" x2="98" y2="75" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />

                <rect x="44" y="92" width="14" height="14" rx="3" fill="#F5B49A" stroke="#171717" strokeWidth="2" />
                <path className="hw-check" d="M47 99 L50 102 L56 95" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="65" y1="99" x2="94" y2="99" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />

                {/* Upward growth graph */}
                <path d="M124 124 H192 M124 124 V42" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" />
                <path
                  className="hw-graph-line"
                  d="M128 112 L148 94 L164 100 L186 52 M176 54 L186 52 L188 62"
                  stroke="#171717"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            </div>
            <div className="hw-step-meta">
              <span className="hw-step-label">{STEPS[3].num} — {STEPS[3].title}</span>
              <p className="hw-step-text">{STEPS[3].text}</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
