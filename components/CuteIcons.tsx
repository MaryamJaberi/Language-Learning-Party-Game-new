import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

/** Cute smiling golden star badge — replaces generic fire emoji for daily streak */
export const CuteStreakStarIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="cuteStarGrad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFE26A" />
        <stop offset="1" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
    <path
      d="M18 3.2C19.1 3.2 20.1 3.8 20.6 4.8L23.4 10.4L29.6 11.3C30.7 11.5 31.6 12.3 31.9 13.3C32.2 14.4 31.9 15.5 31.1 16.3L26.6 20.7L27.7 26.9C27.9 28 27.4 29.1 26.5 29.8C25.6 30.4 24.4 30.5 23.4 30L18 27.1L12.6 30C11.6 30.5 10.4 30.4 9.5 29.8C8.6 29.1 8.1 28 8.3 26.9L9.4 20.7L4.9 16.3C4.1 15.5 3.8 14.4 4.1 13.3C4.4 12.3 5.3 11.5 6.4 11.3L12.6 10.4L15.4 4.8C15.9 3.8 16.9 3.2 18 3.2Z"
      fill="url(#cuteStarGrad)"
      stroke="#D97706"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="14.5" cy="17.5" r="1.4" fill="#451A03" />
    <circle cx="21.5" cy="17.5" r="1.4" fill="#451A03" />
    <circle cx="12.2" cy="19.8" r="1.3" fill="#FB7185" fillOpacity="0.65" />
    <circle cx="23.8" cy="19.8" r="1.3" fill="#FB7185" fillOpacity="0.65" />
    <path d="M15.6 20.6C16.4 21.8 19.6 21.8 20.4 20.6" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Cute smiling flashcard treasure box for Leitner Review */
export const CuteLeitnerIcon: React.FC<IconProps> = ({ size = 24, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="13" width="24" height="17" rx="5.5" fill="#FDE68A" stroke="#D97706" strokeWidth="1.8" />
    <rect x="9" y="7" width="18" height="9" rx="3.5" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.6" />
    <path d="M13 11.5H23" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="14.2" cy="21" r="1.4" fill="#78350F" />
    <circle cx="21.8" cy="21" r="1.4" fill="#78350F" />
    <circle cx="11.8" cy="23.2" r="1.2" fill="#FB7185" fillOpacity="0.55" />
    <circle cx="24.2" cy="23.2" r="1.2" fill="#FB7185" fillOpacity="0.55" />
    <path d="M15.8 23.6C16.6 24.7 19.4 24.7 20.2 23.6" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Cute smiling open picture book for Picture Dictionary */
export const CuteBookIcon: React.FC<IconProps> = ({ size = 24, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <path
      d="M5.5 10.5C5.5 8.8 6.8 7.5 8.5 7.5H15C16.7 7.5 18 8.8 18 10.5V27.5C18 26.4 17.1 25.5 16 25.5H8.5C6.8 25.5 5.5 24.2 5.5 22.5V10.5Z"
      fill="#DBEAFE"
      stroke="#2563EB"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M30.5 10.5C30.5 8.8 29.2 7.5 27.5 7.5H21C19.3 7.5 18 8.8 18 10.5V27.5C18 26.4 18.9 25.5 20 25.5H27.5C29.2 25.5 30.5 24.2 30.5 22.5V10.5Z"
      fill="#EFF6FF"
      stroke="#2563EB"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="11.5" cy="14" r="2.2" fill="#FBBF24" />
    <path d="M8.8 20.5L11.2 18L13.2 19.6L15 17.5" stroke="#10B981" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M21.5 13.5H27M21.5 17.5H26M21.5 21.5H24.8" stroke="#3B82F6" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

/** Cute smiling compass/target badge for Placement Level Test */
export const CuteLevelCompassIcon: React.FC<IconProps> = ({ size = 24, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <circle cx="18" cy="18" r="13" fill="#CCFBF1" stroke="#0F9D8E" strokeWidth="1.9" />
    <circle cx="18" cy="18" r="8.5" fill="#FFFFFF" stroke="#14B8A6" strokeWidth="1.5" strokeDasharray="3 2.5" />
    <path d="M22.5 13.5L19.6 19.6L13.5 22.5L16.4 16.4L22.5 13.5Z" fill="#0F9D8E" />
    <circle cx="18" cy="18" r="1.8" fill="#FDE68A" />
  </svg>
);

/** Cute playful sparkle rocket for Start Practice CTA */
export const CuteRocketIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <path
      d="M27.8 8.2C22.4 7.7 16.6 10.1 12.6 14.1L10.3 16.4L19.6 25.7L21.9 23.4C25.9 19.4 28.3 13.6 27.8 8.2Z"
      fill="#FFFFFF"
      stroke="#E0E7FF"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="20.5" cy="15.5" r="2.7" fill="#38BDF8" />
    <path d="M10.3 16.4L6.8 17.5L11.2 21.9" fill="#FDE047" />
    <path d="M19.6 25.7L18.5 29.2L14.1 24.8" fill="#FDE047" />
    <path d="M8.5 27.5C9.5 24.5 11.5 23 13 23C13 24.5 11.5 26.5 8.5 27.5Z" fill="#FB923C" />
  </svg>
);

/** Cute smiling ribbon medal for Daily Quests */
export const CuteQuestMedalIcon: React.FC<IconProps> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <path d="M12 22L9.5 31L15 28L18 31.5V22" fill="#38BDF8" />
    <path d="M24 22L26.5 31L21 28L18 31.5V22" fill="#2563EB" />
    <circle cx="18" cy="14.5" r="9.5" fill="#FDE68A" stroke="#D97706" strokeWidth="1.8" />
    <circle cx="15" cy="13.8" r="1.2" fill="#78350F" />
    <circle cx="21" cy="13.8" r="1.2" fill="#78350F" />
    <path d="M15.8 16.8C16.6 17.8 19.4 17.8 20.2 16.8" stroke="#78350F" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** Cute crossed lightning/swords badge for 1v1 Duel */
export const CuteDuelIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="28" height="28" rx="9" fill="#FEE2E2" />
    <path d="M11 25L24 12M24 12H18.5M24 12V17.5" stroke="#E11D48" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M25 25L12 12M12 12H17.5M12 12V17.5" stroke="#FB7185" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Cute smiling party crown for Group Party Game */
export const CutePartyIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="28" height="28" rx="9" fill="#DBEAFE" />
    <path
      d="M8.5 23.5L10.5 13L15.5 17.5L18 11.5L20.5 17.5L25.5 13L27.5 23.5H8.5Z"
      fill="#FBBF24"
      stroke="#2563EB"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <circle cx="18" cy="10.5" r="1.5" fill="#2563EB" />
  </svg>
);
