import React from 'react';

/**
 * Embedded Editorial 3D Visual #1:
 * Volumetric Isometric Glass DNS Prism & Glowing Blue-Purple Data Layers
 * 100% self-contained inline SVG — zero external image URLs, never breaks.
 */
export const EditorialSculpturePrism: React.FC<{ className?: string; frame?: number }> = ({
  className = '',
  frame = 0,
}) => {
  const floatY = Math.sin(frame * 0.08) * 6;
  const glowPulse = 0.65 + Math.sin(frame * 0.1) * 0.2;

  return (
    <svg
      viewBox="0 0 420 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label="3D Editorial Glass DNS Prism Sculpture"
    >
      <defs>
        <radialGradient id="prismAura" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#8957e5" stopOpacity={glowPulse} />
          <stop offset="48%" stopColor="#2f81f7" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0d1117" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="topFace" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#79c0ff" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#a371f7" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#d2a8ff" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="leftFace" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1f6feb" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#3b2667" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id="rightFace" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8957e5" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#161b22" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="glassPlate" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#58a6ff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#a371f7" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id="ringStroke" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#58a6ff" />
          <stop offset="50%" stopColor="#d2a8ff" />
          <stop offset="100%" stopColor="#3fb950" />
        </linearGradient>
        <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Deep Backdrop Glow */}
      <ellipse cx="210" cy="168" rx="170" ry="118" fill="url(#prismAura)" />

      {/* Perspective Grid Floor */}
      <g opacity="0.28" stroke="#58a6ff" strokeWidth="0.75">
        <path d="M55 245 L210 185 L365 245 L210 305 Z" fill="rgba(47,129,247,0.06)" />
        <line x1="107" y1="225" x2="262" y2="285" />
        <line x1="158" y1="205" x2="313" y2="265" />
        <line x1="107" y1="265" x2="262" y2="205" />
        <line x1="158" y1="285" x2="313" y2="225" />
      </g>

      {/* Floating Glass Slab Base */}
      <g transform={`translate(0, ${floatY * 0.45})`}>
        <polygon
          points="210,165 322,210 210,255 98,210"
          fill="url(#glassPlate)"
          stroke="#58a6ff"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <polygon
          points="98,210 210,255 210,267 98,222"
          fill="rgba(31,111,235,0.28)"
          stroke="#58a6ff"
          strokeOpacity="0.35"
        />
        <polygon
          points="322,210 210,255 210,267 322,222"
          fill="rgba(137,87,229,0.28)"
          stroke="#a371f7"
          strokeOpacity="0.35"
        />
      </g>

      {/* Main 3D Crystal Cube Sculpture */}
      <g transform={`translate(0, ${floatY})`}>
        {/* Left Face */}
        <polygon
          points="210,136 124,98 124,182 210,220"
          fill="url(#leftFace)"
          stroke="rgba(121,192,255,0.5)"
          strokeWidth="1.2"
        />
        {/* Right Face */}
        <polygon
          points="210,136 296,98 296,182 210,220"
          fill="url(#rightFace)"
          stroke="rgba(210,168,255,0.5)"
          strokeWidth="1.2"
        />
        {/* Top Luminous Face */}
        <polygon
          points="210,58 296,98 210,136 124,98"
          fill="url(#topFace)"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="1.4"
        />

        {/* Inner Refracted Core */}
        <polygon
          points="210,82 256,102 210,122 164,102"
          fill="rgba(255,255,255,0.26)"
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="1"
        />
        <line x1="210" y1="136" x2="210" y2="220" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />

        {/* Glowing Orbit Halo */}
        <ellipse
          cx="210"
          cy="142"
          rx="126"
          ry="40"
          transform="rotate(-14 210 142)"
          stroke="url(#ringStroke)"
          strokeWidth="2.2"
          strokeDasharray="10 6"
          filter="url(#softGlow)"
          opacity="0.9"
        />

        {/* Floating Specular Nodes */}
        <circle cx="96" cy="126" r="6" fill="#58a6ff" filter="url(#softGlow)" />
        <circle cx="324" cy="112" r="5" fill="#d2a8ff" filter="url(#softGlow)" />
        <circle cx="292" cy="212" r="4.5" fill="#3fb950" filter="url(#softGlow)" />
      </g>
    </svg>
  );
};

/**
 * Embedded Editorial 3D Visual #2:
 * Iridescent 3D Torus Orb & Neural Shield Core
 * 100% self-contained inline SVG — zero external image URLs, never breaks.
 */
export const EditorialSculptureOrb: React.FC<{ className?: string; frame?: number }> = ({
  className = '',
  frame = 0,
}) => {
  const rot = (frame * 1.4) % 360;
  const floatY = Math.cos(frame * 0.07) * 5;

  return (
    <svg
      viewBox="0 0 420 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label="3D Editorial Iridescent Shield Orb Sculpture"
    >
      <defs>
        <radialGradient id="orbBgGlow" cx="50%" cy="50%" r="52%">
          <stop offset="0%" stopColor="#58a6ff" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#8957e5" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#0d1117" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sphereGrad" cx="34%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#e2e8ff" />
          <stop offset="22%" stopColor="#79c0ff" />
          <stop offset="58%" stopColor="#6e40c9" />
          <stop offset="92%" stopColor="#161b22" />
          <stop offset="100%" stopColor="#0d1117" />
        </radialGradient>
        <linearGradient id="torusA" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#58a6ff" />
          <stop offset="50%" stopColor="#a371f7" />
          <stop offset="100%" stopColor="#f778ba" />
        </linearGradient>
        <linearGradient id="torusB" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3fb950" />
          <stop offset="50%" stopColor="#58a6ff" />
          <stop offset="100%" stopColor="#d2a8ff" />
        </linearGradient>
        <filter id="orbGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle cx="210" cy="160" r="136" fill="url(#orbBgGlow)" />

      {/* Back Orbit Rings */}
      <g transform={`translate(0, ${floatY})`}>
        <ellipse
          cx="210"
          cy="160"
          rx="145"
          ry="52"
          transform={`rotate(${-24 + rot * 0.15} 210 160)`}
          stroke="url(#torusA)"
          strokeWidth="12"
          strokeOpacity="0.22"
        />
        <ellipse
          cx="210"
          cy="160"
          rx="145"
          ry="52"
          transform={`rotate(${-24 + rot * 0.15} 210 160)`}
          stroke="url(#torusA)"
          strokeWidth="2.5"
          filter="url(#orbGlow)"
        />
        <ellipse
          cx="210"
          cy="160"
          rx="132"
          ry="46"
          transform={`rotate(${32 - rot * 0.12} 210 160)`}
          stroke="url(#torusB)"
          strokeWidth="2"
          strokeDasharray="6 6"
          opacity="0.85"
        />

        {/* Metallic Iridescent 3D Sphere */}
        <circle cx="210" cy="160" r="72" fill="url(#sphereGrad)" stroke="rgba(210,168,255,0.45)" strokeWidth="1.5" />

        {/* Specular Highlight */}
        <ellipse cx="186" cy="130" rx="22" ry="12" transform="rotate(-30 186 130)" fill="rgba(255,255,255,0.42)" />

        {/* Engraved Shield Emblem Inside Core */}
        <path
          d="M210 124 L238 135 V158 C238 176 226 190 210 197 C194 190 182 176 182 158 V135 L210 124 Z"
          fill="rgba(13,17,23,0.45)"
          stroke="#d2a8ff"
          strokeWidth="2"
          filter="url(#orbGlow)"
        />
        <path
          d="M199 160 L207 168 L223 151"
          stroke="#79c0ff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Floating Satellite Dots */}
        <circle cx="88" cy="198" r="6" fill="#a371f7" filter="url(#orbGlow)" />
        <circle cx="332" cy="124" r="5" fill="#58a6ff" filter="url(#orbGlow)" />
        <circle cx="272" cy="84" r="4" fill="#f778ba" filter="url(#orbGlow)" />
      </g>
    </svg>
  );
};

/**
 * Reusable Horizontal Marquee Strip (GitHub Dark × Mona Sans aesthetic)
 */
export const MarqueeStrip: React.FC<{ items?: string[]; className?: string }> = ({
  items = [
    'MONA SANS VARIABLE',
    'DOH RFC 8484',
    'GITHUB #0D1117',
    'ZERO TRACKERS',
    'NRD ANTI-PHISHING',
    'REMOTION PLAYER',
    'ANYCAST EDGE',
    '300K FREE QUOTA',
    'FASTTRACK READY',
  ],
  className = '',
}) => {
  const doubled = [...items, ...items];
  return (
    <div
      className={`overflow-hidden border-y border-[#30363d]/80 bg-[#161b22]/70 py-2.5 select-none ${className}`}
    >
      <div className="animate-marquee items-center gap-6">
        {doubled.map((item, idx) => (
          <span key={idx} className="inline-flex items-center gap-6 text-[11px] font-semibold tracking-[0.18em] text-[#8b949e]">
            <span className={idx % 2 === 0 ? 'text-[#58a6ff]' : 'text-[#d2a8ff]'}>{item}</span>
            <span className="h-1 w-1 rounded-full bg-[#30363d]" />
          </span>
        ))}
      </div>
    </div>
  );
};
