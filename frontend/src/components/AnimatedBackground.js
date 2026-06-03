import React from 'react';

export default function AnimatedBackground() {
  return (
    <div className="animated-bg" aria-hidden="true">
      {/* Mesh gradient base */}
      <div className="mesh-gradient" />

      {/* Large slow orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
      <div className="orb orb-4" />
      <div className="orb orb-5" />

      {/* Medium floating orbs */}
      <div className="orb orb-6" />
      <div className="orb orb-7" />
      <div className="orb orb-8" />

      {/* Sparkle dots */}
      {[...Array(18)].map((_, i) => (
        <div key={i} className={`spark spark-${i + 1}`} />
      ))}

      {/* Grid overlay */}
      <div className="grid-overlay" />

      {/* Noise texture */}
      <div className="noise-overlay" />
    </div>
  );
}
