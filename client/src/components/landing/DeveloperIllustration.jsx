import { useEffect, useState } from 'react';

export default function DeveloperIllustration() {
  const [pupilOffset, setPupilOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) return;

    function handleMove(e) {
      const nx = (e.clientX / window.innerWidth - 0.5) * 4;
      const ny = (e.clientY / window.innerHeight - 0.5) * 3;
      setPupilOffset({ x: nx, y: ny });
    }

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  return (
    <svg
      viewBox="0 0 520 430"
      className="l-dev-svg"
      role="img"
      aria-label="Hand-drawn illustration of a developer peeking over a laptop with ImpactOS checklist"
    >
      {/* Left </> peach doodle */}
      <g className="l-doodle-float">
        <path
          d="M42 108 C38 82, 72 68, 102 74 C128 79, 134 108, 114 126 C96 140, 74 134, 62 148 L56 130 C44 126, 44 118, 42 108 Z"
          fill="#F5B49A"
          stroke="#171717"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <text
          x="84"
          y="112"
          textAnchor="middle"
          fontFamily="DM Sans, sans-serif"
          fontWeight="700"
          fontSize="24"
          fill="#171717"
        >
          &lt;/&gt;
        </text>
      </g>

      {/* Hand-drawn speech bubble: Analyze, Interview, Improve */}
      <g>
        <path
          d="M294 28 C332 22, 446 22, 466 36 C482 48, 482 148, 464 162 C446 176, 376 174, 344 174 L322 198 L322 172 C292 170, 276 154, 276 102 C276 54, 278 32, 294 28 Z"
          fill="#FFFFFF"
          stroke="#171717"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Checkboxes */}
        <rect x="298" y="54" width="18" height="18" rx="4" fill="#FAF7F0" stroke="#171717" strokeWidth="2.5" />
        <path d="M302 63 L306 67 L313 59" fill="none" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="326" y="69" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="18" fill="#171717">
          Analyze
        </text>

        <rect x="298" y="92" width="18" height="18" rx="4" fill="#FAF7F0" stroke="#171717" strokeWidth="2.5" />
        <path d="M302 101 L306 105 L313 97" fill="none" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="326" y="107" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="18" fill="#171717">
          Interview
        </text>

        <rect x="298" y="130" width="18" height="18" rx="4" fill="#FAF7F0" stroke="#171717" strokeWidth="2.5" />
        <path d="M302 139 L306 143 L313 135" fill="none" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="326" y="145" fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="18" fill="#171717">
          Improve
        </text>
      </g>

      {/* Hair & Head peeking over laptop */}
      <path
        d="M116 254 C112 184, 152 146, 224 146 C296 146, 336 184, 332 254 Z"
        fill="#171717"
      />
      <path
        d="M132 254 C132 198, 166 168, 224 168 C282 168, 316 198, 316 254 Z"
        fill="#F5B49A"
        stroke="#171717"
        strokeWidth="3.5"
      />
      {/* Hair part */}
      <path
        d="M224 150 C222 170, 214 182, 206 188 M224 152 C230 172, 238 182, 246 186"
        fill="none"
        stroke="#171717"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Expressive eyes */}
      <circle cx="182" cy="222" r="24" fill="#FFFFFF" stroke="#171717" strokeWidth="3.5" />
      <circle cx="266" cy="222" r="24" fill="#FFFFFF" stroke="#171717" strokeWidth="3.5" />
      <circle
        cx={187 + pupilOffset.x}
        cy={223 + pupilOffset.y}
        r="11"
        fill="#171717"
      />
      <circle
        cx={261 + pupilOffset.x}
        cy={223 + pupilOffset.y}
        r="11"
        fill="#171717"
      />
      <circle cx={191 + pupilOffset.x} cy={218 + pupilOffset.y} r="3.5" fill="#FFFFFF" />
      <circle cx={265 + pupilOffset.x} cy={218 + pupilOffset.y} r="3.5" fill="#FFFFFF" />

      {/* Nose / smirk */}
      <path
        d="M222 224 C218 232, 224 238, 229 235"
        fill="none"
        stroke="#171717"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Hands gripping laptop */}
      <path
        d="M126 274 C126 248, 186 246, 202 272 C192 284, 134 284, 126 274 Z"
        fill="#F5B49A"
        stroke="#171717"
        strokeWidth="3.5"
      />
      <path
        d="M322 274 C322 248, 262 246, 246 272 C256 284, 314 284, 322 274 Z"
        fill="#F5B49A"
        stroke="#171717"
        strokeWidth="3.5"
      />

      {/* Grey/Cream Laptop */}
      <path
        d="M98 278 C98 268, 108 262, 122 262 L326 262 C340 262, 350 268, 350 278 L340 384 C338 394, 328 400, 316 400 L132 400 C120 400, 110 394, 108 384 Z"
        fill="#E5E1D8"
        stroke="#171717"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* ImpactOS emblem on laptop lid */}
      <rect x="200" y="308" width="48" height="48" rx="11" fill="#171717" />
      <rect x="212" y="319" width="24" height="6" rx="2" fill="#FAF7F0" />
      <rect x="212" y="328" width="24" height="6" rx="2" fill="#FAF7F0" />
      <rect x="220" y="334" width="8" height="8" fill="#FAF7F0" />
      <rect x="209" y="340" width="30" height="6" rx="2" fill="#FAF7F0" />

      {/* Stack of books on right */}
      <rect x="372" y="368" width="108" height="24" rx="8" fill="#FAF7F0" stroke="#171717" strokeWidth="3.5" />
      <line x1="388" y1="380" x2="464" y2="380" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="378" y="340" width="96" height="26" rx="8" fill="#D5D0C7" stroke="#171717" strokeWidth="3.5" />
      <line x1="394" y1="353" x2="458" y2="353" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" />

      {/* Steaming </> mug on books */}
      <path d="M410 278 C406 266, 414 256, 410 246" fill="none" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
      <path d="M428 278 C424 266, 432 256, 428 246" fill="none" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M454 300 C468 300, 470 324, 454 324"
        fill="none"
        stroke="#171717"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect x="394" y="288" width="60" height="50" rx="10" fill="#F5B49A" stroke="#171717" strokeWidth="3.5" />
      <text
        x="424"
        y="320"
        textAnchor="middle"
        fontFamily="DM Sans, sans-serif"
        fontWeight="700"
        fontSize="16"
        fill="#171717"
      >
        &lt;/&gt;
      </text>

      {/* Motion lines */}
      <path d="M62 292 L44 288 M60 310 L40 312 M66 328 L50 338" stroke="#171717" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}
