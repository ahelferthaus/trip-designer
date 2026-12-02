import { useEffect, useState, useRef } from "react";

function seededValue(index: number, salt: number): number {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

const STATIC_STARS = Array.from({ length: 80 }, (_, index) => ({
  id: index,
  x: seededValue(index, 1) * 100,
  y: seededValue(index, 2) * 100,
  size: seededValue(index, 3) * 2 + 1,
  duration: seededValue(index, 4) * 3 + 2,
  delay: seededValue(index, 5) * 5,
}));

/**
 * Renders animated space effects over the background:
 * - Twinkling stars (CSS-only, always visible)
 * - Shooting stars every 3-5 seconds
 * - Comet every 2 minutes
 */
export default function SpaceEffects() {
  const [shootingStars, setShootingStars] = useState<Array<{ id: number; x: number; y: number; delay: number }>>([]);
  const [comet, setComet] = useState<{ id: number; y: number } | null>(null);
  const nextId = useRef(0);

  // Shooting stars every 3-5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const id = nextId.current++;
      const star = {
        id,
        x: Math.random() * 60 + 10, // start position (% from left)
        y: Math.random() * 40 + 5,  // start position (% from top)
        delay: 0,
      };
      setShootingStars(prev => [...prev.slice(-3), star]); // keep max 4
      // Remove after animation
      setTimeout(() => {
        setShootingStars(prev => prev.filter(s => s.id !== id));
      }, 1500);
    }, Math.random() * 10000 + 25000); // 25-35 seconds

    return () => clearInterval(interval);
  }, []);

  // Comet every 2 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      const id = nextId.current++;
      setComet({ id, y: Math.random() * 40 + 10 });
      setTimeout(() => setComet(null), 8000);
    }, 60000); // 1 minute — more frequent comets

    // First comet after 10 seconds
    const initial = setTimeout(() => {
      const id = nextId.current++;
      setComet({ id, y: Math.random() * 40 + 10 });
      setTimeout(() => setComet(null), 8000);
    }, 10000);

    return () => { clearInterval(interval); clearTimeout(initial); };
  }, []);

  return (
    <>
      {/* Twinkling star field */}
      <div className="star-field">
        {STATIC_STARS.map(s => (
          <div
            key={s.id}
            className="star"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              "--twinkle-duration": `${s.duration}s`,
              "--twinkle-delay": `${s.delay}s`,
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* Shooting stars */}
      {shootingStars.map(s => (
        <div
          key={s.id}
          className="shooting-star"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            animation: `shooting-star 1.2s ease-out forwards`,
          }}
        />
      ))}

      {/* Comet — bright and dramatic */}
      {comet && (
        <div
          key={comet.id}
          className="comet"
          style={{
            top: `${comet.y}%`,
            left: "-250px",
            animation: `comet 4s ease-in-out forwards`,
          }}
        />
      )}
    </>
  );
}
