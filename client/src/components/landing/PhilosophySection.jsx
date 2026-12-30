export default function PhilosophySection() {
  return (
    <section className="l-philosophy l-reveal">
      <div className="landing-container l-philosophy-inner">
        <h2 className="l-philosophy-title">
          Building is easy.
          <br />
          Understanding is the real skill.
        </h2>

        <p className="l-philosophy-desc">
          AI can help you write code. ImpactOS helps you understand it, explain it and improve it with confidence.
        </p>

        <div className="l-loop" aria-label="Continuous learning loop">
          <span className="l-loop-node">Your project</span>
          <svg width="30" height="18" viewBox="0 0 30 18" fill="none" aria-hidden="true">
            <path
              d="M2 9 H26 M21 4 L27 9 L21 14"
              stroke="#171717"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="l-loop-node l-loop-node-accent">Your knowledge</span>
          <svg width="30" height="18" viewBox="0 0 30 18" fill="none" aria-hidden="true">
            <path
              d="M2 9 H26 M21 4 L27 9 L21 14"
              stroke="#171717"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="l-loop-node">Your improvement</span>
        </div>
      </div>
    </section>
  );
}
