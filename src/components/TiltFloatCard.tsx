import { useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

interface TiltFloatCardProps {
  children: ReactNode;
  className?: string;
  floatVariant?: 'none' | 'slow' | 'delayed';
  maxTilt?: number;
  glowColor?: string;
}

/**
 * Accessible 3D perspective card with subtle mouse-reactive tilt, specular sheen,
 * and optional gentle levitation. Automatically disables 3D/float motion when
 * prefers-reduced-motion is active.
 */
export function TiltFloatCard({
  children,
  className = '',
  floatVariant = 'none',
  maxTilt = 5,
  glowColor = 'rgba(15, 90, 75, 0.10)',
}: TiltFloatCardProps) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const floatClass =
    prefersReduced || floatVariant === 'none'
      ? ''
      : floatVariant === 'slow'
      ? 'animate-float-slow'
      : 'animate-float-delayed';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 2 * maxTilt;
    const rx = (0.5 - py) * 2 * maxTilt;
    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  return (
    <div className={`perspective-1200 ${floatClass}`}>
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: prefersReduced
            ? undefined
            : `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(${
                tilt.active ? '-3px' : '0px'
              })`,
          transition: tilt.active
            ? 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 180ms ease'
            : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 320ms ease',
        }}
        className={`relative overflow-hidden ${className}`}
      >
        {!prefersReduced && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              opacity: tilt.active ? 1 : 0,
              background: `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, ${glowColor}, transparent 70%)`,
            }}
          />
        )}
        <div className="relative z-[1] h-full">{children}</div>
      </div>
    </div>
  );
}
