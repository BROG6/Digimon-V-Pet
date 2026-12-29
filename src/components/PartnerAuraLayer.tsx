import React from 'react';
import { PartnerAuraId } from '../types/digimon';

interface PartnerAuraLayerProps {
  auraId?: PartnerAuraId | null;
  isOverclocked?: boolean;
  /**
   * When true (sleeping, fainted, sitting, etc.), anchors and compresses the aura
   * tightly along the ground plane so it hugs a resting silhouette instead of floating.
   */
  lowPose?: boolean;
}

export const PartnerAuraLayer: React.FC<PartnerAuraLayerProps> = ({
  auraId,
  isOverclocked = false,
  lowPose = false,
}) => {
  // Wrapper hugs the sprite footprint from the bottom ground line up.
  const wrapClass = lowPose
    ? 'pointer-events-none absolute left-[-16%] right-[-16%] bottom-[-6%] h-[68%] flex items-end justify-center'
    : 'pointer-events-none absolute left-[-20%] right-[-20%] bottom-[-6%] h-[106%] flex items-end justify-center';

  const overclockNode = isOverclocked ? (
    <div aria-hidden="true" className={wrapClass}>
      <svg
        viewBox="0 0 64 56"
        preserveAspectRatio="xMidYMax meet"
        className="w-full h-full overflow-visible"
        style={{ shapeRendering: 'crispEdges' }}
      >
        {/* Ground pulse ring */}
        <ellipse
          cx="32"
          cy="51"
          rx={lowPose ? 26 : 22}
          ry={lowPose ? 4.2 : 3.6}
          fill="rgba(244,63,94,0.28)"
          stroke="#fb7185"
          strokeWidth="1.2"
          strokeDasharray="3 2"
        />
        {/* Body-contoured overdrive shell */}
        <path
          d={
            lowPose
              ? 'M12 50 C10 38, 18 28, 32 26 C46 28, 54 38, 52 50 Z'
              : 'M14 50 C11 36, 15 16, 32 10 C49 16, 53 36, 50 50 Z'
          }
          fill="rgba(244,63,94,0.18)"
          stroke="rgba(250,204,21,0.72)"
          strokeWidth="1.2"
          strokeDasharray="4 3"
          className="animate-pulse"
        />
        {/* Side surge arcs */}
        <path
          d={
            lowPose
              ? 'M11 46 L16 40 L14 37 L20 32 M53 46 L48 40 L50 37 L44 32'
              : 'M12 44 L18 35 L15 31 L21 20 M52 44 L46 35 L49 31 L43 20'
          }
          fill="none"
          stroke="#fde047"
          strokeWidth="1.4"
          strokeLinecap="square"
          className="animate-pulse"
        />
        <rect x="9" y={lowPose ? 38 : 28} width="2.5" height="2.5" fill="#fde047" className="animate-ping" />
        <rect x="52.5" y={lowPose ? 36 : 22} width="2.5" height="2.5" fill="#fb7185" className="animate-ping" />
      </svg>
    </div>
  ) : null;

  if (!auraId || auraId === 'none') return overclockNode;

  const renderBaseAura = () => {
    if (auraId === 'crest_flame') {
      return (
        <div aria-hidden="true" className={wrapClass}>
          <svg
            viewBox="0 0 64 56"
            preserveAspectRatio="xMidYMax meet"
            className="w-full h-full overflow-visible"
            style={{ shapeRendering: 'crispEdges' }}
          >
            {/* Warm ember ground pool */}
            <ellipse
              cx="32"
              cy="51"
              rx={lowPose ? 26 : 21}
              ry={lowPose ? 4 : 3.5}
              fill="rgba(249,115,22,0.34)"
            />
            <ellipse
              cx="32"
              cy="51"
              rx={lowPose ? 19 : 15}
              ry={lowPose ? 2.6 : 2.2}
              fill="rgba(253,224,71,0.32)"
            />
            {/* Layered body-hugging pixel flame tongues */}
            <path
              d={
                lowPose
                  ? 'M12 50 L14 40 L18 44 L21 31 L26 39 L32 27 L38 39 L43 31 L46 44 L50 40 L52 50 Z'
                  : 'M14 50 L13 38 L18 41 L19 24 L24 30 L27 14 L32 22 L37 11 L40 28 L45 22 L46 40 L51 37 L50 50 Z'
              }
              fill="rgba(249,115,22,0.30)"
              stroke="rgba(251,146,60,0.62)"
              strokeWidth="1"
              className="animate-pulse"
            />
            {/* Inner bright flame silhouette */}
            <path
              d={
                lowPose
                  ? 'M18 50 L21 41 L26 44 L32 34 L38 44 L43 41 L46 50 Z'
                  : 'M20 50 L20 38 L24 41 L28 26 L32 31 L36 24 L40 40 L44 37 L44 50 Z'
              }
              fill="rgba(253,224,71,0.22)"
            />
            {/* Crisp rising pixel embers */}
            <rect x="11" y={lowPose ? 34 : 24} width="2.5" height="2.5" fill="#fb923c" className="animate-ping" />
            <rect x="50" y={lowPose ? 31 : 19} width="2.5" height="2.5" fill="#fde047" className="animate-pulse" />
            <rect x="18" y={lowPose ? 26 : 12} width="2" height="2" fill="#fde047" className="animate-pulse" />
            <rect x="44" y={lowPose ? 29 : 14} width="2" height="2" fill="#ef4444" className="animate-ping" />
            <rect x="30" y={lowPose ? 21 : 5} width="2" height="2" fill="#fef08a" className="animate-pulse" />
          </svg>
        </div>
      );
    }

    if (auraId === 'cyber_grid') {
      return (
        <div aria-hidden="true" className={wrapClass}>
          <svg
            viewBox="0 0 64 56"
            preserveAspectRatio="xMidYMax meet"
            className="w-full h-full overflow-visible"
            style={{ shapeRendering: 'crispEdges' }}
          >
            {/* Isometric ground holo-pad */}
            <ellipse
              cx="32"
              cy="51"
              rx={lowPose ? 26 : 22}
              ry={lowPose ? 4.4 : 3.8}
              fill="rgba(6,182,212,0.22)"
              stroke="#22d3ee"
              strokeWidth="1.2"
            />
            <ellipse
              cx="32"
              cy="51"
              rx={lowPose ? 18 : 15}
              ry={lowPose ? 2.6 : 2.2}
              fill="none"
              stroke="#67e8f9"
              strokeWidth="0.9"
              strokeDasharray="3 2"
            />
            {/* Tailored hexagonal projection frame hugging body */}
            <path
              d={
                lowPose
                  ? 'M12 49 L12 36 L20 29 L44 29 L52 36 L52 49'
                  : 'M14 49 L14 26 L22 14 L42 14 L50 26 L50 49'
              }
              fill="rgba(6,182,212,0.12)"
              stroke="rgba(34,211,238,0.65)"
              strokeWidth="1.1"
              strokeDasharray="4 2"
            />
            {/* Corner bracket ticks */}
            <path
              d={
                lowPose
                  ? 'M10 38 L10 33 L15 33 M54 38 L54 33 L49 33'
                  : 'M12 20 L12 13 L19 13 M52 20 L52 13 L45 13'
              }
              fill="none"
              stroke="#67e8f9"
              strokeWidth="1.5"
            />
            {/* Vertical data scanline rails */}
            <rect x="17" y={lowPose ? 34 : 22} width="1.2" height={lowPose ? 14 : 26} fill="rgba(103,232,249,0.35)" className="animate-pulse" />
            <rect x="46" y={lowPose ? 34 : 22} width="1.2" height={lowPose ? 14 : 26} fill="rgba(103,232,249,0.35)" className="animate-pulse" />
            {/* Floating pixel bits */}
            <rect x="9" y={lowPose ? 36 : 26} width="2.5" height="2.5" fill="#67e8f9" className="animate-pulse" />
            <rect x="52" y={lowPose ? 38 : 30} width="2.5" height="2.5" fill="#38bdf8" className="animate-ping" />
            <rect x="28" y={lowPose ? 26 : 11} width="8" height="1.5" fill="#22d3ee" />
          </svg>
        </div>
      );
    }

    if (auraId === 'dark_miasma') {
      return (
        <div aria-hidden="true" className={wrapClass}>
          <svg
            viewBox="0 0 64 56"
            preserveAspectRatio="xMidYMax meet"
            className="w-full h-full overflow-visible"
            style={{ shapeRendering: 'crispEdges' }}
          >
            {/* Dark creeping mist pool */}
            <ellipse
              cx="32"
              cy="51"
              rx={lowPose ? 27 : 23}
              ry={lowPose ? 4.6 : 4}
              fill="rgba(59,7,100,0.48)"
              stroke="rgba(192,132,252,0.55)"
              strokeWidth="1"
            />
            {/* Jagged shadow wisps clinging tightly to the body */}
            <path
              d={
                lowPose
                  ? 'M10 50 L13 42 L19 46 L23 33 L29 40 L35 30 L41 40 L46 34 L50 44 L54 41 L54 50 Z'
                  : 'M12 50 L15 39 L12 31 L20 34 L22 18 L28 27 L32 14 L36 27 L42 18 L44 34 L52 31 L49 40 L52 50 Z'
              }
              fill="rgba(107,33,168,0.34)"
              stroke="rgba(216,180,254,0.48)"
              strokeWidth="1"
              className="animate-pulse"
            />
            <path
              d={
                lowPose
                  ? 'M16 50 L20 42 L28 45 L32 36 L36 45 L44 42 L48 50 Z'
                  : 'M18 50 L21 36 L27 40 L32 24 L37 40 L43 36 L46 50 Z'
              }
              fill="rgba(236,72,153,0.16)"
            />
            {/* Drifting miasma pixel shards */}
            <rect x="9" y={lowPose ? 36 : 24} width="2.5" height="2.5" fill="#c084fc" className="animate-ping" />
            <rect x="52" y={lowPose ? 34 : 20} width="2.5" height="2.5" fill="#f472b6" className="animate-pulse" />
            <rect x="20" y={lowPose ? 28 : 11} width="2" height="2" fill="#e879f9" className="animate-pulse" />
            <rect x="42" y={lowPose ? 27 : 13} width="2" height="2" fill="#a855f7" className="animate-ping" />
          </svg>
        </div>
      );
    }

    if (auraId === 'sakura_breeze') {
      return (
        <div aria-hidden="true" className={wrapClass}>
          <svg
            viewBox="0 0 64 56"
            preserveAspectRatio="xMidYMax meet"
            className="w-full h-full overflow-visible"
            style={{ shapeRendering: 'crispEdges' }}
          >
            {/* Soft petal ground halo */}
            <ellipse
              cx="32"
              cy="51"
              rx={lowPose ? 26 : 21}
              ry={lowPose ? 4 : 3.4}
              fill="rgba(244,114,182,0.26)"
              stroke="rgba(251,207,232,0.58)"
              strokeWidth="0.9"
            />
            {/* Gentle swirling wind ribbons hugging the sprite */}
            <path
              d={
                lowPose
                  ? 'M12 46 Q22 36, 36 42 T52 38'
                  : 'M14 44 Q18 28, 34 32 T50 20'
              }
              fill="none"
              stroke="rgba(249,168,212,0.62)"
              strokeWidth="1.2"
              strokeDasharray="6 3"
              className="animate-pulse"
            />
            <path
              d={
                lowPose
                  ? 'M14 42 Q28 32, 46 37'
                  : 'M16 34 Q28 18, 48 28'
              }
              fill="none"
              stroke="rgba(253,224,71,0.45)"
              strokeWidth="1"
              strokeDasharray="4 3"
            />
            {/* Scattered pixel sakura petals */}
            <rect x="10" y={lowPose ? 35 : 22} width="3" height="2" fill="#f9a8d4" className="animate-bounce" />
            <rect x="50" y={lowPose ? 33 : 18} width="3" height="2" fill="#fbcfe8" className="animate-pulse" />
            <rect x="20" y={lowPose ? 28 : 12} width="2.5" height="2" fill="#fde047" className="animate-pulse" />
            <rect x="42" y={lowPose ? 30 : 15} width="3" height="2" fill="#f472b6" className="animate-bounce" />
            <rect x="15" y={lowPose ? 46 : 45} width="2.5" height="1.5" fill="#fbcfe8" />
            <rect x="46" y={lowPose ? 47 : 46} width="2.5" height="1.5" fill="#f9a8d4" />
          </svg>
        </div>
      );
    }

    if (auraId === 'lightning_surge') {
      return (
        <div aria-hidden="true" className={wrapClass}>
          <svg
            viewBox="0 0 64 56"
            preserveAspectRatio="xMidYMax meet"
            className="w-full h-full overflow-visible"
            style={{ shapeRendering: 'crispEdges' }}
          >
            {/* Electric ground corona */}
            <ellipse
              cx="32"
              cy="51"
              rx={lowPose ? 26 : 22}
              ry={lowPose ? 4 : 3.5}
              fill="rgba(250,204,21,0.28)"
              stroke="rgba(34,211,238,0.72)"
              strokeWidth="1"
              strokeDasharray="4 2"
            />
            {/* Inner static glow contoured to silhouette */}
            <path
              d={
                lowPose
                  ? 'M14 50 C14 38, 22 30, 32 29 C42 30, 50 38, 50 50 Z'
                  : 'M16 50 C14 34, 18 18, 32 13 C46 18, 50 34, 48 50 Z'
              }
              fill="rgba(250,204,21,0.14)"
              className="animate-pulse"
            />
            {/* Crisp zigzag lightning arcs hugging left & right */}
            <path
              d={
                lowPose
                  ? 'M12 46 L17 40 L14 39 L20 32'
                  : 'M14 44 L19 35 L15 33 L21 21 L18 19 L23 13'
              }
              stroke="#fde047"
              strokeWidth="1.6"
              fill="none"
              className="animate-pulse"
            />
            <path
              d={
                lowPose
                  ? 'M52 46 L47 40 L50 39 L44 32'
                  : 'M50 44 L45 35 L49 33 L43 21 L46 19 L41 13'
              }
              stroke="#22d3ee"
              strokeWidth="1.6"
              fill="none"
              className="animate-pulse"
            />
            {/* Static pixel sparks */}
            <rect x="9" y={lowPose ? 38 : 30} width="2.5" height="2.5" fill="#fef08a" className="animate-ping" />
            <rect x="52" y={lowPose ? 37 : 28} width="2.5" height="2.5" fill="#67e8f9" className="animate-ping" />
            <rect x="30" y={lowPose ? 24 : 7} width="2" height="3" fill="#fef08a" className="animate-pulse" />
          </svg>
        </div>
      );
    }

    return null;
  };

  return (
    <>
      {overclockNode}
      {renderBaseAura()}
    </>
  );
};
