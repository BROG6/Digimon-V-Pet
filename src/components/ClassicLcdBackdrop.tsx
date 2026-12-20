import React from 'react';

export type ClassicLcdVariant =
  | 'dm-1997'
  | 'dm-pendulum'
  | 'dm-d2-sky'
  | 'dm-d3-matrix'
  | 'dm-d-ark';

interface ClassicLcdBackdropProps {
  variant: ClassicLcdVariant;
  isNightTime?: boolean;
  compact?: boolean;
}

export const ClassicLcdBackdrop: React.FC<ClassicLcdBackdropProps> = ({
  variant,
  isNightTime = false,
  compact = false,
}) => {
  const dotOpacity = compact ? 'opacity-15' : 'opacity-20';

  if (variant === 'dm-pendulum') {
    // 1998 Pendulum Grey — silver-pewter LCD, crisp angular mountains & subtle grid
    const sky = isNightTime ? '#1e293b' : '#cbd5e1';
    const cloud = isNightTime ? '#334155' : '#f1f5f9';
    const ridgeFar = isNightTime ? '#334155' : '#94a3b8';
    const ridgeNear = isNightTime ? '#1f2937' : '#64748b';
    const ground = isNightTime ? '#0f172a' : '#475569';
    const line = isNightTime ? '#64748b' : '#1e293b';
    const pebble = isNightTime ? '#334155' : '#334155';
    return (
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className={`absolute inset-0 ${dotOpacity}`}
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(15,23,42,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.28) 1px, transparent 1px)',
            backgroundSize: compact ? '6px 6px' : '10px 10px',
          }}
        />
        <svg
          viewBox="0 0 240 120"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="xMidYMax slice"
          shapeRendering="crispEdges"
        >
          <rect x="0" y="0" width="240" height="120" fill={sky} opacity="0.25" />
          {/* Crisp rectangular pixel clouds */}
          <g fill={cloud} opacity={isNightTime ? '0.45' : '0.8'}>
            <rect x="16" y="16" width="28" height="4" />
            <rect x="22" y="12" width="16" height="4" />
            <rect x="176" y="22" width="32" height="4" />
            <rect x="184" y="18" width="14" height="4" />
          </g>
          {/* Twin angular Pendulum peaks */}
          <path
            d="M0 94 L0 70 L10 70 L10 60 L20 60 L20 50 L30 50 L30 42 L40 42 L40 50 L50 50 L50 62 L62 62 L62 76 L92 76 L92 66 L104 66 L104 54 L116 54 L116 66 L132 66 L132 78 L168 78 L168 62 L180 62 L180 48 L192 48 L192 36 L204 36 L204 48 L216 48 L216 64 L228 64 L228 74 L240 74 L240 94 Z"
            fill={ridgeFar}
          />
          {/* Closer stepped ridge + tiny pixel antenna/beacon */}
          <path
            d="M0 94 L0 80 L28 80 L28 72 L46 72 L46 82 L84 82 L84 86 L154 86 L154 78 L184 78 L184 70 L208 70 L208 80 L240 80 L240 94 Z"
            fill={ridgeNear}
          />
          <g fill={line}>
            <rect x="195" y="24" width="2" height="12" />
            <rect x="197" y="24" width="8" height="4" />
            <rect x="34" y="34" width="2" height="8" />
            <rect x="36" y="34" width="6" height="4" />
          </g>
          {/* Stepped stone deck */}
          <rect x="0" y="94" width="240" height="26" fill={ground} />
          <rect x="0" y="94" width="240" height="3" fill={line} />
          <g fill={pebble}>
            <rect x="0" y="104" width="240" height="2" opacity="0.45" />
            <rect x="28" y="97" width="2" height="23" opacity="0.45" />
            <rect x="84" y="97" width="2" height="23" opacity="0.45" />
            <rect x="140" y="97" width="2" height="23" opacity="0.45" />
            <rect x="196" y="97" width="2" height="23" opacity="0.45" />
          </g>
        </svg>
      </div>
    );
  }

  if (variant === 'dm-d2-sky') {
    // 1999 D-2 Digivice — seafoam teal pocket LCD, rolling pixel waves & coastal cliffs
    const cloud = isNightTime ? '#115e59' : '#ccfbf1';
    const cliff = isNightTime ? '#134e4a' : '#2dd4bf';
    const cliffDark = isNightTime ? '#042f2e' : '#0f766e';
    const wave = isNightTime ? '#0d9488' : '#14b8a6';
    const waveLight = isNightTime ? '#2dd4bf' : '#99f6e4';
    const floor = isNightTime ? '#042f2e' : '#0d9488';
    const rim = isNightTime ? '#5eead4' : '#134e4a';
    return (
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className={`absolute inset-0 ${dotOpacity}`}
          style={{
            backgroundImage: 'radial-gradient(rgba(4,47,46,0.5) 1px, transparent 1px)',
            backgroundSize: '4px 4px',
          }}
        />
        <svg
          viewBox="0 0 240 120"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="xMidYMax slice"
          shapeRendering="crispEdges"
        >
          {/* Floating coastal pixel clouds */}
          <g fill={cloud} opacity={isNightTime ? '0.45' : '0.85'}>
            <rect x="30" y="18" width="22" height="5" />
            <rect x="36" y="13" width="12" height="5" />
            <rect x="150" y="14" width="30" height="5" />
            <rect x="158" y="9" width="14" height="5" />
          </g>
          {/* Distant coastal cliffs flanking horizon */}
          <path
            d="M0 84 L0 54 L16 54 L16 62 L34 62 L34 72 L48 72 L48 84 Z"
            fill={cliff}
          />
          <path
            d="M192 84 L192 70 L208 70 L208 58 L224 58 L224 48 L240 48 L240 84 Z"
            fill={cliff}
          />
          <rect x="0" y="76" width="44" height="8" fill={cliffDark} opacity="0.5" />
          <rect x="196" y="76" width="44" height="8" fill={cliffDark} opacity="0.5" />
          {/* Rolling pixel ocean band */}
          <rect x="0" y="82" width="240" height="12" fill={wave} />
          <g fill={waveLight} opacity="0.75">
            <rect x="8" y="84" width="14" height="2" />
            <rect x="44" y="88" width="18" height="2" />
            <rect x="92" y="84" width="16" height="2" />
            <rect x="138" y="89" width="20" height="2" />
            <rect x="184" y="85" width="14" height="2" />
          </g>
          {/* Pier / sandy shoreline deck */}
          <rect x="0" y="94" width="240" height="26" fill={floor} />
          <rect x="0" y="94" width="240" height="3" fill={rim} />
          <g fill={cliffDark} opacity="0.6">
            <rect x="16" y="102" width="16" height="3" />
            <rect x="64" y="109" width="12" height="3" />
            <rect x="114" y="103" width="20" height="3" />
            <rect x="172" y="110" width="16" height="3" />
            <rect x="210" y="102" width="12" height="3" />
          </g>
        </svg>
      </div>
    );
  }

  if (variant === 'dm-d3-matrix') {
    // 2000 D-3 Link — warm golden-amber dot-matrix grid & twin cyber towers
    const gridColor = isNightTime ? 'rgba(245,158,11,0.22)' : 'rgba(120,53,15,0.22)';
    const towerFar = isNightTime ? '#78350f' : '#d97706';
    const towerNear = isNightTime ? '#451a03' : '#92400e';
    const node = isNightTime ? '#fbbf24' : '#fef3c7';
    const ground = isNightTime ? '#291509' : '#78350f';
    const rim = isNightTime ? '#f59e0b' : '#451a03';
    return (
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, ${gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`,
            backgroundSize: compact ? '7px 7px' : '12px 12px',
          }}
        />
        <svg
          viewBox="0 0 240 120"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="xMidYMax slice"
          shapeRendering="crispEdges"
        >
          {/* Floating pixel data nodes */}
          <g fill={node} opacity={isNightTime ? '0.65' : '0.85'}>
            <rect x="24" y="20" width="6" height="6" />
            <rect x="68" y="14" width="4" height="4" />
            <rect x="164" y="18" width="6" height="6" />
            <rect x="206" y="26" width="4" height="4" />
          </g>
          {/* Distant blocky cyber skyline */}
          <path
            d="M0 94 L0 64 L14 64 L14 52 L28 52 L28 70 L46 70 L46 58 L60 58 L60 76 L88 76 L88 82 L152 82 L152 74 L178 74 L178 50 L194 50 L194 42 L210 42 L210 60 L226 60 L226 68 L240 68 L240 94 Z"
            fill={towerFar}
            opacity="0.7"
          />
          {/* Closer twin D-3 pillars with glowing pixel windows */}
          <rect x="10" y="66" width="22" height="28" fill={towerNear} />
          <rect x="206" y="60" width="24" height="34" fill={towerNear} />
          <g fill={node} opacity="0.85">
            <rect x="14" y="72" width="4" height="3" />
            <rect x="24" y="72" width="4" height="3" />
            <rect x="14" y="80" width="4" height="3" />
            <rect x="24" y="80" width="4" height="3" />
            <rect x="212" y="66" width="4" height="3" />
            <rect x="222" y="66" width="4" height="3" />
            <rect x="212" y="74" width="4" height="3" />
            <rect x="222" y="74" width="4" height="3" />
            <rect x="212" y="82" width="4" height="3" />
            <rect x="222" y="82" width="4" height="3" />
          </g>
          {/* Perspective digital tile deck */}
          <rect x="0" y="94" width="240" height="26" fill={ground} />
          <rect x="0" y="94" width="240" height="3" fill={rim} />
          <g fill={towerFar} opacity="0.5">
            <rect x="0" y="102" width="240" height="2" />
            <rect x="0" y="111" width="240" height="2" />
            <rect x="30" y="97" width="3" height="23" />
            <rect x="76" y="97" width="3" height="23" />
            <rect x="120" y="97" width="3" height="23" />
            <rect x="164" y="97" width="3" height="23" />
            <rect x="210" y="97" width="3" height="23" />
          </g>
        </svg>
      </div>
    );
  }

  if (variant === 'dm-d-ark') {
    // 2001 D-Ark Tamer — cool slate-blue pocket LCD, pagoda/city silhouettes & subtle diagonal lines
    const streak = isNightTime ? '#334155' : '#e0e7ff';
    const far = isNightTime ? '#1e293b' : '#64748b';
    const near = isNightTime ? '#0f172a' : '#334155';
    const floor = isNightTime ? '#020617' : '#334155';
    const rim = isNightTime ? '#94a3b8' : '#0f172a';
    const tile = isNightTime ? '#1e293b' : '#475569';
    return (
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className={`absolute inset-0 ${dotOpacity}`}
          style={{
            backgroundImage: 'radial-gradient(rgba(15,23,42,0.5) 1px, transparent 1px)',
            backgroundSize: '4px 4px',
          }}
        />
        <svg
          viewBox="0 0 240 120"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="xMidYMax slice"
          shapeRendering="crispEdges"
        >
          {/* Card-slash style stepped diagonal pixel lines in sky */}
          <g fill={streak} opacity={isNightTime ? '0.28' : '0.5'}>
            <rect x="10" y="18" width="44" height="2" />
            <rect x="30" y="24" width="28" height="2" />
            <rect x="172" y="14" width="52" height="2" />
            <rect x="190" y="20" width="38" height="2" />
          </g>
          {/* Stepped Shinjuku-meets-pagoda horizon */}
          <path
            d="M0 94 L0 74 L12 74 L12 68 L18 68 L18 58 L28 58 L28 68 L34 68 L34 74 L48 74 L48 80 L76 80 L76 74 L100 74 L100 84 L144 84 L144 76 L168 76 L168 62 L182 62 L182 54 L196 54 L196 48 L210 48 L210 62 L222 62 L222 70 L240 70 L240 94 Z"
            fill={far}
            opacity="0.72"
          />
          {/* Closer stepped silhouette with classic arched roof eaves */}
          <g fill={near}>
            <rect x="6" y="76" width="30" height="18" />
            <rect x="2" y="74" width="38" height="4" />
            <rect x="10" y="68" width="22" height="6" />
            <rect x="6" y="66" width="30" height="3" />
            <rect x="196" y="72" width="36" height="22" />
            <rect x="192" y="70" width="44" height="4" />
          </g>
          {/* Cobblestone pixel ground */}
          <rect x="0" y="94" width="240" height="26" fill={floor} />
          <rect x="0" y="94" width="240" height="3" fill={rim} />
          <g fill={tile}>
            <rect x="10" y="101" width="20" height="4" />
            <rect x="44" y="108" width="24" height="4" />
            <rect x="86" y="101" width="18" height="4" />
            <rect x="122" y="109" width="22" height="4" />
            <rect x="160" y="102" width="24" height="4" />
            <rect x="200" y="109" width="20" height="4" />
          </g>
        </svg>
      </div>
    );
  }

  // Default: 'dm-1997' — Authentic 1997 Digital Monster Ver.1 olive-green dot matrix
  return (
    <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
      <div
        className={`absolute inset-0 ${dotOpacity}`}
        style={{
          backgroundImage: 'radial-gradient(rgba(15,26,5,0.55) 1px, transparent 1px)',
          backgroundSize: '4px 4px',
        }}
      />
      <svg
        viewBox="0 0 240 120"
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMax slice"
        shapeRendering="crispEdges"
      >
        <g fill={isNightTime ? '#365314' : '#e6f2b6'} opacity={isNightTime ? '0.6' : '0.85'}>
          <rect x="20" y="18" width="24" height="6" />
          <rect x="26" y="12" width="12" height="6" />
          <rect x="164" y="24" width="32" height="6" />
          <rect x="172" y="18" width="16" height="6" />
        </g>
        <path
          d="M0 94 L0 74 L12 74 L12 66 L24 66 L24 58 L36 58 L36 66 L48 66 L48 74 L60 74 L60 82 L82 82 L82 70 L94 70 L94 56 L106 56 L106 46 L118 46 L118 56 L130 56 L130 70 L144 70 L144 78 L168 78 L168 64 L182 64 L182 54 L196 54 L196 64 L212 64 L212 76 L240 76 L240 94 Z"
          fill={isNightTime ? '#1f3607' : '#8da84e'}
        />
        <g fill={isNightTime ? '#142404' : '#5e732b'}>
          <rect x="18" y="80" width="8" height="14" />
          <rect x="14" y="84" width="16" height="6" />
          <rect x="210" y="78" width="8" height="16" />
          <rect x="206" y="82" width="16" height="6" />
        </g>
        <rect x="0" y="94" width="240" height="26" fill={isNightTime ? '#1a2e05' : '#738c38'} />
        <rect x="0" y="94" width="240" height="3" fill={isNightTime ? '#4d7c0f' : '#3a4d12'} />
        <g fill={isNightTime ? '#365314' : '#5a7028'}>
          <rect x="12" y="102" width="10" height="3" />
          <rect x="52" y="108" width="14" height="3" />
          <rect x="108" y="104" width="12" height="3" />
          <rect x="156" y="110" width="16" height="3" />
          <rect x="198" y="101" width="10" height="3" />
        </g>
      </svg>
    </div>
  );
};
