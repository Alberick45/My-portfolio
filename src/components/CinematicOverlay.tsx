import React from 'react';

// Film grain as an inline SVG noise tile (no extra asset to load).
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

/**
 * Colour-grading layers that sit above the 3D room: warm key light, cool shadows,
 * soft bloom, lens vignette and fine film grain. Purely visual; never intercepts input.
 */
const CinematicOverlay: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[35]">
    {/* Warm highlights / cool shadows split-tone */}
    <div
      className="absolute inset-0"
      style={{
        mixBlendMode: 'soft-light',
        background:
          'linear-gradient(180deg, rgba(255,176,96,0.14) 0%, rgba(255,176,96,0) 45%, rgba(60,100,160,0.12) 100%)',
      }}
    />
    {/* Soft bloom from the practical lamps */}
    <div
      className="absolute inset-0"
      style={{
        mixBlendMode: 'screen',
        background:
          'radial-gradient(ellipse 55% 40% at 50% 28%, rgba(255,214,150,0.10) 0%, rgba(255,214,150,0) 70%)',
      }}
    />
    {/* Lens vignette */}
    <div
      className="absolute inset-0"
      style={{
        background:
          'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 85%, rgba(0,0,0,0.62) 100%)',
      }}
    />
    {/* Film grain */}
    <div
      className="absolute inset-0 opacity-[0.07]"
      style={{ mixBlendMode: 'overlay', backgroundImage: GRAIN, backgroundSize: '220px 220px' }}
    />
  </div>
);

export default CinematicOverlay;
