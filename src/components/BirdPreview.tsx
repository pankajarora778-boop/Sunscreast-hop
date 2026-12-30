import React from 'react';
import type { SkinDef } from '../game/types';

interface BirdPreviewProps {
  skin: SkinDef;
  size?: number;
}

export const BirdPreview: React.FC<BirdPreviewProps> = ({ skin, size = 56 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-34 -32 68 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Tail trail hint */}
      <path
        d="M-30 16 L-12 6"
        stroke={skin.trailStart}
        strokeWidth="7"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Back wing */}
      <path
        d="M-2 -2 L-22 -18 L-8 6 Z"
        fill={skin.bodyDark}
        stroke={skin.outline}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Tail */}
      <path
        d="M-10 6 L-25 19 L-14 15 L-18 24 L-4 11 Z"
        fill={skin.wingAccent}
        stroke={skin.outline}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Torso */}
      <path
        d="M-13 8 L-4 -9 L10 -13 L15 -4 L9 10 L-6 13 Z"
        fill={skin.bodyMid}
        stroke={skin.outline}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Highlight */}
      <path
        d="M-2 -8 L10 -13 L14 -4 L4 3 Z"
        fill={skin.bodyLight}
      />
      {/* Beak */}
      <path
        d="M14 -8 L26 -6 L14 -2 Z"
        fill={skin.bodyLight}
        stroke={skin.outline}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Eye */}
      <circle cx="9" cy="-6" r="2.4" fill={skin.outline} />
      <circle cx="9.8" cy="-6.8" r="0.9" fill="#ffffff" />
      {/* Front wing */}
      <path
        d="M2 -1 L-19 -22 L-26 -6 L-6 8 Z"
        fill={skin.bodyLight}
        stroke={skin.outline}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M-4 -3 L-17 -14 L-15 -4 Z"
        fill={skin.wingAccent}
      />
    </svg>
  );
};
