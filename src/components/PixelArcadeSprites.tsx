import React from 'react';

interface PixelSpriteProps {
  className?: string;
}

/**
 * Crisp 16x16 Digimon Digi-Core Data Orb (collectible)
 */
export const PixelDataCoreOrb: React.FC<PixelSpriteProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`[image-rendering:pixelated] drop-shadow-[0_0_8px_rgba(34,211,238,0.85)] ${className}`}
    aria-hidden="true"
  >
    {/* Dark outer digital outline */}
    <rect x="5" y="1" width="6" height="1" fill="#083344" />
    <rect x="3" y="2" width="2" height="1" fill="#083344" />
    <rect x="11" y="2" width="2" height="1" fill="#083344" />
    <rect x="2" y="3" width="1" height="2" fill="#083344" />
    <rect x="13" y="3" width="1" height="2" fill="#083344" />
    <rect x="1" y="5" width="1" height="6" fill="#083344" />
    <rect x="14" y="5" width="1" height="6" fill="#083344" />
    <rect x="2" y="11" width="1" height="2" fill="#083344" />
    <rect x="13" y="11" width="1" height="2" fill="#083344" />
    <rect x="3" y="13" width="2" height="1" fill="#083344" />
    <rect x="11" y="13" width="2" height="1" fill="#083344" />
    <rect x="5" y="14" width="6" height="1" fill="#083344" />

    {/* Base cyan Digi-Core sphere */}
    <rect x="5" y="2" width="6" height="12" fill="#0891b2" />
    <rect x="3" y="3" width="10" height="10" fill="#0891b2" />
    <rect x="2" y="5" width="12" height="6" fill="#0891b2" />

    {/* Bright mid-tone */}
    <rect x="5" y="3" width="6" height="9" fill="#06b6d4" />
    <rect x="3" y="4" width="9" height="7" fill="#06b6d4" />
    <rect x="4" y="4" width="7" height="6" fill="#22d3ee" />

    {/* Inner circuit cross & white specular glint */}
    <rect x="4" y="4" width="3" height="2" fill="#a5f3fc" />
    <rect x="4" y="4" width="2" height="1" fill="#ffffff" />
    <rect x="7" y="6" width="2" height="4" fill="#cffafe" />
    <rect x="6" y="7" width="4" height="2" fill="#cffafe" />
    <rect x="7" y="7" width="2" height="2" fill="#ffffff" />

    {/* Orbiting corner data pixels */}
    <rect x="1" y="2" width="1" height="1" fill="#67e8f9" />
    <rect x="14" y="13" width="1" height="1" fill="#67e8f9" />
  </svg>
);

/**
 * Crisp 16x16 Embossed Gold Digi-Bit Coin
 */
export const PixelGoldDigiBit: React.FC<PixelSpriteProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`[image-rendering:pixelated] drop-shadow-[0_0_8px_rgba(251,191,36,0.8)] ${className}`}
    aria-hidden="true"
  >
    {/* Dark bronze border */}
    <rect x="5" y="1" width="6" height="1" fill="#451a03" />
    <rect x="3" y="2" width="2" height="1" fill="#451a03" />
    <rect x="11" y="2" width="2" height="1" fill="#451a03" />
    <rect x="2" y="3" width="1" height="2" fill="#451a03" />
    <rect x="13" y="3" width="1" height="2" fill="#451a03" />
    <rect x="1" y="5" width="1" height="6" fill="#451a03" />
    <rect x="14" y="5" width="1" height="6" fill="#451a03" />
    <rect x="2" y="11" width="1" height="2" fill="#451a03" />
    <rect x="13" y="11" width="1" height="2" fill="#451a03" />
    <rect x="3" y="13" width="2" height="1" fill="#451a03" />
    <rect x="11" y="13" width="2" height="1" fill="#451a03" />
    <rect x="5" y="14" width="6" height="1" fill="#451a03" />

    {/* Gold rim */}
    <rect x="5" y="2" width="6" height="12" fill="#d97706" />
    <rect x="3" y="3" width="10" height="10" fill="#d97706" />
    <rect x="2" y="5" width="12" height="6" fill="#d97706" />

    {/* Bright coin face */}
    <rect x="5" y="3" width="6" height="10" fill="#f59e0b" />
    <rect x="3" y="4" width="10" height="8" fill="#f59e0b" />
    <rect x="4" y="4" width="8" height="7" fill="#fbbf24" />
    <rect x="4" y="3" width="5" height="1" fill="#fef08a" />
    <rect x="3" y="5" width="1" height="4" fill="#fef08a" />

    {/* Embossed "D" Digi-Bit mark */}
    <rect x="5" y="5" width="2" height="6" fill="#78350f" />
    <rect x="7" y="5" width="3" height="1" fill="#78350f" />
    <rect x="7" y="10" width="3" height="1" fill="#78350f" />
    <rect x="10" y="6" width="1" height="4" fill="#78350f" />
    <rect x="7" y="6" width="2" height="4" fill="#fde68a" />
  </svg>
);

/**
 * Crisp 16x16 Glowing Crest Digi-Soul Prism (Fever / Powerup)
 */
export const PixelCrestPrism: React.FC<PixelSpriteProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`[image-rendering:pixelated] drop-shadow-[0_0_10px_rgba(236,72,153,0.9)] ${className}`}
    aria-hidden="true"
  >
    {/* Outline */}
    <rect x="7" y="1" width="2" height="1" fill="#500724" />
    <rect x="6" y="2" width="1" height="1" fill="#500724" />
    <rect x="9" y="2" width="1" height="1" fill="#500724" />
    <rect x="5" y="3" width="1" height="2" fill="#500724" />
    <rect x="10" y="3" width="1" height="2" fill="#500724" />
    <rect x="4" y="5" width="1" height="6" fill="#500724" />
    <rect x="11" y="5" width="1" height="6" fill="#500724" />
    <rect x="5" y="11" width="1" height="2" fill="#500724" />
    <rect x="10" y="11" width="1" height="2" fill="#500724" />
    <rect x="6" y="13" width="1" height="1" fill="#500724" />
    <rect x="9" y="13" width="1" height="1" fill="#500724" />
    <rect x="7" y="14" width="2" height="1" fill="#500724" />

    {/* Facets */}
    <rect x="7" y="2" width="2" height="12" fill="#db2777" />
    <rect x="6" y="3" width="4" height="10" fill="#ec4899" />
    <rect x="5" y="5" width="6" height="6" fill="#f472b6" />
    <rect x="6" y="4" width="2" height="6" fill="#fbcfe8" />
    <rect x="7" y="6" width="2" height="3" fill="#ffffff" />

    {/* Sparkle pixels */}
    <rect x="2" y="3" width="1" height="2" fill="#fde047" />
    <rect x="1" y="4" width="3" height="1" fill="#fde047" />
    <rect x="13" y="11" width="1" height="2" fill="#67e8f9" />
    <rect x="12" y="12" width="3" height="1" fill="#67e8f9" />
  </svg>
);

/**
 * Crisp 20x20 Digimon Virus Glitch / Kuramon-style Black Gear Hazard
 */
export const PixelVirusBug: React.FC<PixelSpriteProps> = ({ className = 'w-10 h-10' }) => (
  <svg
    viewBox="0 0 20 20"
    shapeRendering="crispEdges"
    className={`[image-rendering:pixelated] drop-shadow-[0_0_9px_rgba(244,63,94,0.85)] ${className}`}
    aria-hidden="true"
  >
    {/* Dark pixel spikes & Black Gear teeth */}
    <rect x="9" y="1" width="2" height="2" fill="#f43f5e" />
    <rect x="9" y="17" width="2" height="2" fill="#f43f5e" />
    <rect x="1" y="9" width="2" height="2" fill="#f43f5e" />
    <rect x="17" y="9" width="2" height="2" fill="#f43f5e" />
    <rect x="3" y="3" width="2" height="2" fill="#be123c" />
    <rect x="15" y="3" width="2" height="2" fill="#be123c" />
    <rect x="3" y="15" width="2" height="2" fill="#be123c" />
    <rect x="15" y="15" width="2" height="2" fill="#be123c" />

    {/* Dark obsidian shell */}
    <rect x="6" y="3" width="8" height="14" fill="#1e1b4b" />
    <rect x="4" y="5" width="12" height="10" fill="#1e1b4b" />
    <rect x="3" y="7" width="14" height="6" fill="#1e1b4b" />

    {/* Inner crimson virus core */}
    <rect x="6" y="5" width="8" height="10" fill="#881337" />
    <rect x="5" y="6" width="10" height="8" fill="#9f1239" />
    <rect x="6" y="6" width="8" height="3" fill="#be123c" />

    {/* Single menacing pixel eye */}
    <rect x="7" y="7" width="6" height="4" fill="#090d16" />
    <rect x="8" y="8" width="4" height="2" fill="#fde047" />
    <rect x="9" y="8" width="2" height="2" fill="#ef4444" />
    <rect x="9" y="8" width="1" height="1" fill="#ffffff" />

    {/* Jagged pixel fangs */}
    <rect x="7" y="12" width="1" height="2" fill="#fecdd3" />
    <rect x="9" y="13" width="2" height="1" fill="#fecdd3" />
    <rect x="12" y="12" width="1" height="2" fill="#fecdd3" />
  </svg>
);

/**
 * Crisp 16x16 Golden Digi-Crest Star (Reflex Sparring high-value target)
 */
export const PixelCrestStar: React.FC<PixelSpriteProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`[image-rendering:pixelated] drop-shadow-[0_0_10px_rgba(250,204,21,0.9)] ${className}`}
    aria-hidden="true"
  >
    {/* Dark outline */}
    <rect x="7" y="1" width="2" height="2" fill="#78350f" />
    <rect x="7" y="13" width="2" height="2" fill="#78350f" />
    <rect x="1" y="7" width="2" height="2" fill="#78350f" />
    <rect x="13" y="7" width="2" height="2" fill="#78350f" />

    {/* Gold 8-point crest body */}
    <rect x="7" y="2" width="2" height="12" fill="#f59e0b" />
    <rect x="2" y="7" width="12" height="2" fill="#f59e0b" />
    <rect x="5" y="4" width="6" height="8" fill="#fbbf24" />
    <rect x="4" y="5" width="8" height="6" fill="#fbbf24" />
    <rect x="3" y="3" width="2" height="2" fill="#fde047" />
    <rect x="11" y="3" width="2" height="2" fill="#fde047" />
    <rect x="3" y="11" width="2" height="2" fill="#d97706" />
    <rect x="11" y="11" width="2" height="2" fill="#d97706" />

    {/* Inner glowing cyan Digi-Core */}
    <rect x="6" y="6" width="4" height="4" fill="#fef08a" />
    <rect x="7" y="7" width="2" height="2" fill="#22d3ee" />
    <rect x="7" y="6" width="1" height="1" fill="#ffffff" />
  </svg>
);

/**
 * Crisp 20x20 Dark Virus Fireball / Meteor (Reflex Sparring hazard)
 */
export const PixelDarkSpireMeteor: React.FC<PixelSpriteProps> = ({ className = 'w-10 h-10' }) => (
  <svg
    viewBox="0 0 20 20"
    shapeRendering="crispEdges"
    className={`[image-rendering:pixelated] drop-shadow-[0_0_10px_rgba(249,115,22,0.85)] ${className}`}
    aria-hidden="true"
  >
    {/* Flame plume tail at top */}
    <rect x="9" y="1" width="2" height="2" fill="#fde047" />
    <rect x="7" y="2" width="2" height="2" fill="#f97316" />
    <rect x="11" y="2" width="2" height="2" fill="#f97316" />
    <rect x="6" y="4" width="8" height="3" fill="#ea580c" />
    <rect x="8" y="3" width="4" height="3" fill="#fbbf24" />

    {/* Jagged meteor core */}
    <rect x="5" y="6" width="10" height="10" fill="#4c0519" />
    <rect x="4" y="8" width="12" height="6" fill="#4c0519" />
    <rect x="6" y="16" width="8" height="2" fill="#4c0519" />

    <rect x="6" y="7" width="8" height="9" fill="#9f1239" />
    <rect x="5" y="9" width="10" height="5" fill="#e11d48" />
    <rect x="7" y="9" width="6" height="5" fill="#f97316" />
    <rect x="8" y="10" width="4" height="3" fill="#fde047" />
    <rect x="9" y="11" width="2" height="1" fill="#ffffff" />

    {/* Sparks */}
    <rect x="3" y="5" width="1" height="1" fill="#fb923c" />
    <rect x="16" y="6" width="1" height="1" fill="#fb923c" />
  </svg>
);
