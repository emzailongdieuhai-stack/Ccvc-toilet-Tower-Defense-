import React from 'react';
import { UNITS } from '../game/catalog';
import { UnitId } from '../game/types';

interface UnitPortraitProps {
  unitId: UnitId;
  size?: number;
}

export const UnitPortrait: React.FC<UnitPortraitProps> = ({ unitId, size = 34 }) => {
  const def = UNITS[unitId] || UNITS.cameraman_basic;
  const color = def.accentColor;
  const isTitan =
    unitId.includes('titan') ||
    unitId.includes('overlord') ||
    unitId.includes('watchman') ||
    unitId.includes('crocodilo');

  if (unitId === 'so_hien_vien') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <clipPath id="shv-portrait-clip">
            <rect x="2.5" y="2.5" width="35" height="35" rx="8" />
          </clipPath>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="9" fill="#1e1b08" stroke="#fde047" strokeWidth="2.2" />
        <image
          href="/assets/aistudio/Screenshot_20261203-151416_3_d749fe05.jpg"
          x="2.5"
          y="2.5"
          width="35"
          height="35"
          preserveAspectRatio="xMidYMin slice"
          clipPath="url(#shv-portrait-clip)"
        />
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="8"
          fill="none"
          stroke="#38bdf8"
          strokeOpacity="0.65"
          strokeWidth="0.9"
        />
        <polygon points="20,0.5 22.5,5 17.5,5" fill="#fde047" />
      </svg>
    );
  }

  if (unitId === 'truong_sinh_dieu_de') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <clipPath id="tsdd-portrait-clip">
            <rect x="2.5" y="2.5" width="35" height="35" rx="8" />
          </clipPath>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="9" fill="#061d2e" stroke="#38bdf8" strokeWidth="2.2" />
        <image
          href="/assets/aistudio/images_288c255a.jpeg"
          x="2.5"
          y="2.5"
          width="35"
          height="35"
          preserveAspectRatio="xMidYMid slice"
          clipPath="url(#tsdd-portrait-clip)"
        />
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="8"
          fill="none"
          stroke="#fde047"
          strokeOpacity="0.82"
          strokeWidth="1.1"
        />
        <polygon points="20,0.4 23,5.2 17,5.2" fill="#38bdf8" />
        <polygon points="14,1.2 15.8,4.6 12.2,4.6" fill="#fde047" />
        <polygon points="26,1.2 27.8,4.6 24.2,4.6" fill="#4ade80" />
      </svg>
    );
  }

  if (unitId === 'so_tan') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <clipPath id="sotan-portrait-clip">
            <rect x="2.5" y="2.5" width="35" height="35" rx="8" />
          </clipPath>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="9" fill="#2e1805" stroke="#facc15" strokeWidth="2.4" />
        <image
          href="/assets/aistudio/images__1__fbd310bd.jpeg"
          x="2.5"
          y="2.5"
          width="35"
          height="35"
          preserveAspectRatio="xMidYMin slice"
          clipPath="url(#sotan-portrait-clip)"
        />
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="8"
          fill="none"
          stroke="#c084fc"
          strokeOpacity="0.88"
          strokeWidth="1.2"
        />
        <polygon points="20,0.3 23.2,5.5 16.8,5.5" fill="#fde047" />
        <polygon points="13,1.2 15,4.8 11,4.8" fill="#c084fc" />
        <polygon points="27,1.2 29,4.8 25,4.8" fill="#c084fc" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="9"
        fill="#0f172a"
        stroke={color}
        strokeWidth={isTitan ? '2' : '1.4'}
      />
      {/* Shoulders */}
      <path
        d="M9 35C9 29 13 26 20 26C27 26 31 29 31 35"
        fill="#1e293b"
        stroke={color}
        strokeOpacity="0.6"
        strokeWidth="1.2"
      />
      {unitId.includes('clover') ? (
        <>
          <circle cx="17" cy="14" r="3.6" fill="#22c55e" fillOpacity="0.85" />
          <circle cx="23" cy="14" r="3.6" fill="#22c55e" fillOpacity="0.85" />
          <circle cx="17" cy="20" r="3.6" fill="#16a34a" fillOpacity="0.9" />
          <circle cx="23" cy="20" r="3.6" fill="#16a34a" fillOpacity="0.9" />
          <path d="M20 21V26" stroke="#86efac" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : unitId.includes('pot_o_gold') ? (
        <>
          <rect x="12" y="13" width="16" height="11" rx="3" fill="#14532d" stroke="#facc15" strokeWidth="1.5" />
          <circle cx="17" cy="12" r="2.2" fill="#facc15" />
          <circle cx="20.5" cy="11" r="2.4" fill="#fde047" />
          <circle cx="23.5" cy="12.5" r="2" fill="#facc15" />
        </>
      ) : unitId.includes('clock') ? (
        <>
          <circle cx="20" cy="17" r="9" fill="#422006" stroke={color} strokeWidth="2" />
          <path d="M20 12V17L24 19" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </>
      ) : unitId.includes('drill') ? (
        <>
          <polygon points="20,6 28,23 12,23" fill={color} fillOpacity="0.85" stroke="#fef08a" strokeWidth="1.2" />
          <line x1="15" y1="15" x2="25" y2="15" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="14" y1="19" x2="26" y2="19" stroke="#0f172a" strokeWidth="1.4" />
        </>
      ) : unitId.includes('speaker') ? (
        <>
          <rect x="11" y="9" width="18" height="16" rx="3" fill="#18181b" stroke={color} strokeWidth="1.6" />
          <circle cx="20" cy="17" r="5" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.6" />
          <circle cx="20" cy="17" r="2" fill={color} />
        </>
      ) : unitId.includes('tv') || unitId.includes('cinema') ? (
        <>
          <rect x="9" y="10" width="22" height="15" rx="2.5" fill="#1e1b4b" stroke={color} strokeWidth="1.7" />
          <rect x="12" y="13" width="16" height="9" rx="1" fill={color} fillOpacity="0.35" />
          <path d="M15 10L12 6M25 10L28 6" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="11" y="10" width="18" height="14" rx="2.5" fill="#334155" stroke="#94a3b8" strokeWidth="1.3" />
          <circle cx="20" cy="17" r="5.2" fill="#0f172a" stroke={color} strokeWidth="1.8" />
          <circle cx="20" cy="17" r="2.2" fill={color} />
        </>
      )}
      {isTitan && (
        <polygon points="20,2 22,6 18,6" fill="#facc15" />
      )}
    </svg>
  );
};
