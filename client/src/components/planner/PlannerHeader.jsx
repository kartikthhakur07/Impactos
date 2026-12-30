export default function PlannerHeader() {
  return (
    <header className="pl-header">
      <div>
        <h1 className="pl-title">Planner</h1>
        <p className="pl-subtitle">Small steps. Real progress.</p>
      </div>

      {/* Compact hand-drawn developer + notebook + books + checklist + mug */}
      <svg
        viewBox="0 0 240 110"
        className="pl-header-art"
        role="img"
        aria-label="Developer studying with notebook, checklist, and coffee mug"
      >
        {/* Checklist on left */}
        <rect x="12" y="42" width="40" height="54" rx="5" fill="#FFFFFF" stroke="#171717" strokeWidth="2.2" />
        <path d="M20 56 L23 59 L28 53 M20 70 L23 73 L28 67" stroke="#171717" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <line x1="32" y1="56" x2="46" y2="56" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
        <line x1="32" y1="70" x2="46" y2="70" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
        <rect x="19" y="80" width="26" height="8" rx="2" fill="#B7C99B" />

        {/* Developer + open notebook */}
        <path d="M78 66 C76 34, 96 20, 120 20 C144 20, 164 34, 162 66 Z" fill="#171717" />
        <path d="M86 66 C86 42, 100 30, 120 30 C140 30, 154 42, 154 66 Z" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />
        <circle cx="108" cy="48" r="8" fill="#FFFFFF" stroke="#171717" strokeWidth="2" />
        <circle cx="132" cy="48" r="8" fill="#FFFFFF" stroke="#171717" strokeWidth="2" />
        <circle cx="109" cy="49" r="3.5" fill="#171717" />
        <circle cx="133" cy="49" r="3.5" fill="#171717" />

        {/* Open notebook */}
        <path d="M72 72 L120 66 L168 72 L164 98 L120 92 L76 98 Z" fill="#FFFFFF" stroke="#171717" strokeWidth="2.2" strokeLinejoin="round" />
        <line x1="120" y1="66" x2="120" y2="92" stroke="#171717" strokeWidth="1.8" />
        <line x1="84" y1="78" x2="110" y2="76" stroke="#171717" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="84" y1="86" x2="106" y2="84" stroke="#171717" strokeWidth="1.8" strokeLinecap="round" />

        {/* Books + Coffee Mug on right */}
        <rect x="180" y="84" width="46" height="12" rx="4" fill="#FAF8F4" stroke="#171717" strokeWidth="2" />
        <rect x="184" y="72" width="38" height="12" rx="4" fill="#B7C99B" stroke="#171717" strokeWidth="2" />
        <path d="M196 36 C194 30, 198 26, 196 20 M206 36 C204 30, 208 26, 206 20" fill="none" stroke="#171717" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M216 48 C224 48, 224 62, 216 62" fill="none" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
        <rect x="190" y="42" width="26" height="28" rx="5" fill="#F5B49A" stroke="#171717" strokeWidth="2.2" />

        {/* Baseline */}
        <line x1="6" y1="100" x2="234" y2="100" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </header>
  );
}
