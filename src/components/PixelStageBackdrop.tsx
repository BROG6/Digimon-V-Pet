import React from 'react';

interface PixelStageBackdropProps {
  src: string;
  alt: string;
  fallbackClassName?: string;
  scrimClassName?: string;
  scanlines?: boolean;
  rivets?: boolean;
  imgClassName?: string;
  children?: React.ReactNode;
}

/**
 * Shared HD pixel-art Digimon arcade stage backdrop with crisp pixel scaling,
 * readability scrim, fallback gradient container, optional CRT scanlines, and corner rivets.
 */
export const PixelStageBackdrop: React.FC<PixelStageBackdropProps> = ({
  src,
  alt,
  fallbackClassName = 'bg-slate-950',
  scrimClassName = 'bg-slate-950/35',
  scanlines = true,
  rivets = true,
  imgClassName = '',
  children,
}) => (
  <>
    <div className={`absolute inset-0 pointer-events-none ${fallbackClassName}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`w-full h-full object-cover select-none [image-rendering:pixelated] ${imgClassName}`}
      />
      <div className={`absolute inset-0 ${scrimClassName}`} />
      {scanlines && (
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(2,6,23,0.85) 3px)',
          }}
        />
      )}
    </div>
    {rivets && (
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
        <span className="absolute top-1.5 left-1.5 w-1.5 h-1.5 bg-amber-300/70 border border-slate-950" />
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-amber-300/70 border border-slate-950" />
        <span className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 bg-amber-300/70 border border-slate-950" />
        <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 bg-amber-300/70 border border-slate-950" />
      </div>
    )}
    {children}
  </>
);
