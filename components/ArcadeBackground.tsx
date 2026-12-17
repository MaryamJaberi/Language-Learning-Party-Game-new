import React from 'react';

/**
 * Calm, token-driven ambient backdrop aligned with DOŪR's modern Material-3 / EdTech palette.
 * Replaces legacy neon synthwave/CRT clutter while preserving the ArcadeBackground export.
 */
export const ArcadeBackground: React.FC = () => {
  return (
    <div
      className="arcade-bg-decor fixed inset-0 pointer-events-none overflow-hidden select-none z-[-1]"
      aria-hidden="true"
    >
      {/* Top-start soft lapis ambient wash */}
      <div
        className="absolute -top-24 -start-24 w-80 h-80 rounded-full blur-3xl opacity-[0.07]"
        style={{ background: 'radial-gradient(circle, var(--lapis) 0%, transparent 70%)' }}
      />

      {/* Bottom-end soft turquoise ambient wash */}
      <div
        className="absolute -bottom-24 -end-24 w-80 h-80 rounded-full blur-3xl opacity-[0.07]"
        style={{ background: 'radial-gradient(circle, var(--turq) 0%, transparent 70%)' }}
      />

      {/* Ultra-subtle dot grid for visual depth without noise */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'radial-gradient(var(--ink) 1px, transparent 1px)',
          backgroundSize: '28px 28px'
        }}
      />
    </div>
  );
};

export default ArcadeBackground;
