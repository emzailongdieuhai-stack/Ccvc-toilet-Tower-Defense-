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

  if (unitId.startsWith('mc_')) {
    const palette: Record<string, { bg: string; border: string; head: string; face: string; eye: string; accent: string }> = {
      mc_steve_cameraman: { bg: '#0c2d48', border: '#22c55e', head: '#1e293b', face: '#0f172a', eye: '#38bdf8', accent: '#06b6d4' },
      mc_skeleton_sniper: { bg: '#1e293b', border: '#cbd5e1', head: '#e2e8f0', face: '#cbd5e1', eye: '#0f172a', accent: '#38bdf8' },
      mc_creeper_speakerman: { bg: '#0f2e16', border: '#4ade80', head: '#3eb449', face: '#22c55e', eye: '#052e16', accent: '#ef4444' },
      mc_blaze_speaker: { bg: '#3b1908', border: '#f59e0b', head: '#fbbf24', face: '#f59e0b', eye: '#7c2d12', accent: '#f97316' },
      mc_enderman_tv_man: { bg: '#1a0a2e', border: '#a855f7', head: '#160f24', face: '#d946ef', eye: '#ffffff', accent: '#c084fc' },
      mc_iron_golem_titan: { bg: '#1f2937', border: '#cbd5e1', head: '#cbd5e1', face: '#94a3b8', eye: '#ef4444', accent: '#22c55e' },
      mc_wither_tv_titan: { bg: '#0f172a', border: '#818cf8', head: '#1e293b', face: '#6366f1', eye: '#e0e7ff', accent: '#818cf8' },
      mc_herobrine_overlord: { bg: '#082f49', border: '#22d3ee', head: '#c9966b', face: '#b58057', eye: '#ffffff', accent: '#22d3ee' },
    };
    const p = palette[unitId] || palette.mc_steve_cameraman;
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <rect x="1.5" y="1.5" width="37" height="37" rx="7" fill={p.bg} stroke={p.border} strokeWidth="2.4" />
        {/* Pixel grass top stripe */}
        <rect x="3" y="31" width="34" height="6" fill="#7c5332" />
        <rect x="3" y="29" width="34" height="4" fill="#4ca647" />
        {/* Blocky head */}
        <rect x="10" y="9" width="20" height="19" fill={p.head} stroke="#0f172a" strokeWidth="1.2" />
        <rect x="12" y="12" width="16" height="13" fill={p.face} />
        {unitId === 'mc_creeper_speakerman' ? (
          <>
            <rect x="13" y="13" width="4" height="4" fill={p.eye} />
            <rect x="23" y="13" width="4" height="4" fill={p.eye} />
            <rect x="17" y="17" width="6" height="5" fill={p.eye} />
            <rect x="15" y="20" width="3" height="5" fill={p.eye} />
            <rect x="22" y="20" width="3" height="5" fill={p.eye} />
          </>
        ) : unitId === 'mc_steve_cameraman' ? (
          <>
            <circle cx="20" cy="18.5" r="5" fill={p.eye} stroke="#e0f2fe" strokeWidth="1.3" />
            <rect x="29" y="8" width="4" height="18" fill="#38bdf8" />
            <rect x="27" y="21" width="8" height="3" fill="#0ea5e9" />
          </>
        ) : (
          <>
            <rect x="13" y="15" width="5" height="3.2" fill={p.eye} />
            <rect x="22" y="15" width="5" height="3.2" fill={p.eye} />
            {unitId === 'mc_herobrine_overlord' && (
              <rect x="10" y="8" width="20" height="4.5" fill="#5c3a21" />
            )}
            {unitId === 'mc_wither_tv_titan' && (
              <>
                <rect x="3" y="11" width="7" height="7" fill="#1e293b" stroke="#818cf8" strokeWidth="1" />
                <rect x="30" y="11" width="7" height="7" fill="#1e293b" stroke="#818cf8" strokeWidth="1" />
              </>
            )}
            {unitId === 'mc_iron_golem_titan' && (
              <rect x="18" y="18" width="4" height="6" fill="#64748b" />
            )}
          </>
        )}
        {/* Accent badge corner */}
        <rect x="4" y="4" width="6" height="6" fill={p.accent} />
      </svg>
    );
  }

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

  if (unitId === 'long_dieu_thien') {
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
          <clipPath id="ldt-portrait-clip">
            <rect x="2.5" y="2.5" width="35" height="35" rx="8" />
          </clipPath>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="9" fill="#072247" stroke="#7dd3fc" strokeWidth="2.3" />
        <image
          href="/assets/aistudio/images__1__19d34f19.jpeg"
          x="2.5"
          y="2.5"
          width="35"
          height="35"
          preserveAspectRatio="xMidYMin slice"
          clipPath="url(#ldt-portrait-clip)"
        />
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="8"
          fill="none"
          stroke="#f8fafc"
          strokeOpacity="0.88"
          strokeWidth="1.0"
        />
        <polygon points="20,0.4 23.2,5.4 16.8,5.4" fill="#f8fafc" />
        <polygon points="12.5,1.4 14.8,4.8 10.6,4.8" fill="#38bdf8" />
        <polygon points="27.5,1.4 29.4,4.8 25.2,4.8" fill="#fde047" />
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

  if (unitId === 'dj_tv_man') {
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
          <clipPath id="djtv-portrait-clip">
            <rect x="2.5" y="2.5" width="35" height="35" rx="8" />
          </clipPath>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="9" fill="#180a2e" stroke="#e879f9" strokeWidth="2.3" />
        <image
          href="/assets/aistudio/Dj_Tv_Man_v2_bf576022.webp"
          x="2.5"
          y="2.5"
          width="35"
          height="35"
          preserveAspectRatio="xMidYMid slice"
          clipPath="url(#djtv-portrait-clip)"
        />
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="8"
          fill="none"
          stroke="#a855f7"
          strokeOpacity="0.85"
          strokeWidth="1.1"
        />
        <circle cx="8" cy="8" r="1.8" fill="#e879f9" />
        <circle cx="32" cy="8" r="1.8" fill="#a855f7" />
      </svg>
    );
  }

  if (unitId === 'titan_fanman') {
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
          <clipPath id="fanman-portrait-clip">
            <rect x="2.5" y="2.5" width="35" height="35" rx="8" />
          </clipPath>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="9" fill="#061b29" stroke="#22d3ee" strokeWidth="2.3" />
        <image
          href="/assets/aistudio/TitanFanman_c93660c6.webp"
          x="2.5"
          y="2.5"
          width="35"
          height="35"
          preserveAspectRatio="xMidYMin slice"
          clipPath="url(#fanman-portrait-clip)"
        />
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="8"
          fill="none"
          stroke="#f97316"
          strokeOpacity="0.88"
          strokeWidth="1.15"
        />
        <polygon points="20,0.4 23,5.2 17,5.2" fill="#22d3ee" />
        <circle cx="8" cy="8" r="1.7" fill="#f97316" />
        <circle cx="32" cy="8" r="1.7" fill="#22d3ee" />
      </svg>
    );
  }

  if (unitId === 'glitch_converter') {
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
          <linearGradient id="gc-bg-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#090d1f" />
            <stop offset="55%" stopColor="#1e1136" />
            <stop offset="100%" stopColor="#082433" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="9" fill="url(#gc-bg-grad)" stroke="#e879f9" strokeWidth="2.3" />
        <rect x="2.3" y="2.3" width="35.4" height="35.4" rx="7.8" fill="none" stroke="#22d3ee" strokeOpacity="0.7" strokeWidth="1" />
        {/* Back chronal gyro rings */}
        <circle cx="20" cy="20" r="14" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1.6" strokeDasharray="5 3" />
        <circle cx="20" cy="20" r="10.5" stroke="#e879f9" strokeOpacity="0.55" strokeWidth="1.3" />
        {/* Twin glitch pylon wings */}
        <polygon points="6,11 11,15 10,27 5,22" fill="#2b3654" stroke="#22d3ee" strokeWidth="1" />
        <polygon points="34,11 29,15 30,27 35,22" fill="#2b3654" stroke="#e879f9" strokeWidth="1" />
        {/* Mech torso & chest core */}
        <rect x="12" y="21" width="16" height="12" rx="3" fill="#13192f" stroke="#475569" strokeWidth="1.1" />
        <polygon points="20,23.5 23.5,27 20,30.5 16.5,27" fill="#22d3ee" stroke="#e879f9" strokeWidth="1.2" />
        {/* Cyber helmet & split glitch visor */}
        <polygon points="13,11 27,11 25.5,20 14.5,20" fill="#0f172a" stroke="#64748b" strokeWidth="1.1" />
        <rect x="14.5" y="13.8" width="5" height="2.6" rx="0.8" fill="#22d3ee" />
        <rect x="20.5" y="13.8" width="5" height="2.6" rx="0.8" fill="#e879f9" />
        {/* Glitch pixel shards */}
        <rect x="6" y="7" width="4" height="2" fill="#22d3ee" />
        <rect x="30" y="7" width="4" height="2" fill="#f43f5e" />
        <rect x="28" y="30" width="5" height="2" fill="#e879f9" />
        <polygon points="20,0.4 23,5.2 17,5.2" fill="#e879f9" />
      </svg>
    );
  }

  if (unitId === 'santa_tv_man_error') {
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
          <linearGradient id="se-bg-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1b030c" />
            <stop offset="55%" stopColor="#3b0714" />
            <stop offset="100%" stopColor="#09040f" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="9" fill="url(#se-bg-grad)" stroke="#ff2a55" strokeWidth="2.4" />
        <rect x="2.4" y="2.4" width="35.2" height="35.2" rx="7.6" fill="none" stroke="#22d3ee" strokeOpacity="0.65" strokeWidth="1" />
        {/* Back Error Dimensional Halo */}
        <circle cx="20" cy="19" r="14" stroke="#facc15" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="4 3" />
        {/* Curved Ram Horns */}
        <path d="M12 13 C8 6, 4 10, 6 16" stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <path d="M28 13 C32 6, 36 10, 34 16" stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <path d="M6 16 L4.5 14" stroke="#fde047" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M34 16 L35.5 14" stroke="#fde047" strokeWidth="1.5" strokeLinecap="round" />
        {/* Crimson Velvet Knit Coat + Sash & Golden Bell */}
        <path d="M9 26 L31 26 L33 37 L7 37 Z" fill="#991b1b" stroke="#450a0a" strokeWidth="1" />
        <line x1="12" y1="26" x2="27" y2="37" stroke="#451a03" strokeWidth="2.6" />
        <rect x="18" y="30" width="4" height="3.2" rx="0.6" stroke="#facc15" strokeWidth="1" fill="#78350f" />
        {/* Smoky-frost fur neck collar */}
        <path d="M11 24 Q15 27 20 25 Q25 27 29 24 L27 28 L20 27 L13 28 Z" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="0.8" />
        {/* Tilted Crimson Santa Hat */}
        <path d="M12 12 L20 4.5 L28 12 Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="0.9" />
        <rect x="11" y="11" width="18" height="3.2" rx="1.6" fill="#f1f5f9" />
        <circle cx="20" cy="4.2" r="2.2" fill="#ff2a55" stroke="#fde047" strokeWidth="0.8" />
        {/* Golden-Bezel CRT TV Head & Blazing Crimson-Gold Eye */}
        <rect x="11" y="13.5" width="18" height="11.5" rx="2.2" fill="#0f172a" stroke="#facc15" strokeWidth="1.4" />
        <rect x="12.6" y="15" width="14.8" height="8.5" rx="1.4" fill="#2a0308" />
        <circle cx="20" cy="19.2" r="3.6" fill="#ff2a55" stroke="#facc15" strokeWidth="1.1" />
        <ellipse cx="20" cy="19.2" rx="1" ry="2.6" fill="#050105" />
        {/* Golden Bell accent + Glitch Pixels */}
        <polygon points="30,27 34,27 35,33 29,33" fill="#facc15" stroke="#b45309" strokeWidth="0.8" />
        <circle cx="32" cy="33.5" r="1.1" fill="#fde047" />
        <rect x="5" y="7" width="4.2" height="1.8" fill="#22d3ee" />
        <rect x="30.5" y="6.5" width="4.2" height="1.8" fill="#ff2a55" />
        <rect x="29" y="21" width="4.5" height="1.6" fill="#22d3ee" />
      </svg>
    );
  }

  const isNightmare = def.eventTag === 'Nightmare';

  if (isNightmare) {
    const isBossTier =
      unitId === 'titan_nightmare_tv_man' ||
      unitId === 'titan_abyss_overlord' ||
      unitId === 'titan_shadow_clockman' ||
      unitId === 'titan_blood_eclipse' ||
      unitId === 'nightmare_sovereign_titan';
    const isTv =
      unitId === 'dread_tv_man' ||
      unitId === 'titan_nightmare_tv_man' ||
      unitId === 'hollow_knight_tv_man';
    const isSpeaker =
      unitId === 'phantom_speakerman' ||
      unitId === 'blood_moon_speakerwoman' ||
      unitId === 'curse_bell_speakerman';
    const isClock = unitId === 'titan_shadow_clockman';
    const isEclipseTitan =
      unitId === 'titan_blood_eclipse' || unitId === 'nightmare_sovereign_titan';
    const isAbyss = unitId === 'titan_abyss_overlord' || unitId === 'void_stalker_cameraman';
    const eyeGlow = isAbyss ? '#a855f7' : isEclipseTitan ? '#ff2a55' : color;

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
          <linearGradient id={`nm-bg-${unitId}`} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isAbyss ? '#16072b' : '#240512'} />
            <stop offset="55%" stopColor="#0e0619" />
            <stop offset="100%" stopColor="#05030a" />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="9"
          fill={`url(#nm-bg-${unitId})`}
          stroke={eyeGlow}
          strokeWidth={isBossTier ? '2.3' : '1.6'}
        />
        <rect
          x="2.3"
          y="2.3"
          width="35.4"
          height="35.4"
          rx="7.8"
          fill="none"
          stroke="#e11d48"
          strokeOpacity="0.35"
          strokeWidth="0.9"
        />

        {/* Blood Moon Eclipse Halo */}
        {(isBossTier || unitId === 'blood_moon_speakerwoman' || unitId === 'dread_tv_man') && (
          <>
            <circle cx="20" cy="18" r="13.5" stroke={eyeGlow} strokeOpacity="0.4" strokeWidth="1.4" strokeDasharray={isEclipseTitan ? '4 2.5' : undefined} />
            <circle cx="20" cy="18" r="10.8" fill={isEclipseTitan ? '#4c0519' : '#1e1036'} fillOpacity="0.4" stroke="#f43f5e" strokeOpacity="0.35" strokeWidth="0.9" />
          </>
        )}

        {/* Curved Shadow Horns */}
        {(isBossTier || unitId === 'reaper_cameraman' || unitId === 'dread_tv_man' || unitId === 'hollow_knight_tv_man' || unitId === 'blood_moon_speakerwoman') && (
          <>
            <path d="M12 13 C8.5 7, 5.5 6.5, 4.5 9.5 C7.5 11.5, 9.5 13.5, 11.5 16" fill="#1f102c" stroke={eyeGlow} strokeWidth="1" />
            <path d="M28 13 C31.5 7, 34.5 6.5, 35.5 9.5 C32.5 11.5, 30.5 13.5, 28.5 16" fill="#1f102c" stroke={eyeGlow} strokeWidth="1" />
          </>
        )}

        {/* Armored Obsidian Coat / Shoulders */}
        <path
          d="M8.5 36 C8.5 28.5 12.5 25.5 20 25.5 C27.5 25.5 31.5 28.5 31.5 36 Z"
          fill="#11091d"
          stroke={eyeGlow}
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
        <polygon points="17.5,27 22.5,27 20,33" fill={eyeGlow} fillOpacity="0.85" />

        {/* Unit-Specific Head Silhouette */}
        {isClock ? (
          <>
            <circle cx="20" cy="17.5" r="8.8" fill="#0d0818" stroke={eyeGlow} strokeWidth="1.8" />
            <circle cx="20" cy="17.5" r="6.2" fill="#1e1033" stroke="#f43f5e" strokeWidth="1" />
            <path d="M20 12.5 V17.5 L24 19.5" stroke="#fda4af" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="20" cy="17.5" r="1.4" fill="#fde047" />
          </>
        ) : isAbyss && unitId === 'titan_abyss_overlord' ? (
          <>
            <polygon points="10,12 20,6.5 30,12 28,23.5 12,23.5" fill="#07030e" stroke="#c084fc" strokeWidth="1.6" />
            <circle cx="20" cy="16.5" r="5" fill="#020105" stroke="#a855f7" strokeWidth="1.8" />
            <circle cx="20" cy="16.5" r="2.2" fill="#f43f5e" />
            <circle cx="20" cy="16.5" r="0.9" fill="#ffffff" />
          </>
        ) : isEclipseTitan ? (
          <>
            <polygon points="9.5,11.5 30.5,11.5 28.5,23.5 11.5,23.5" fill="#120618" stroke="#fb7185" strokeWidth="1.7" />
            <rect x="12" y="13.8" width="16" height="7.4" rx="1.2" fill="#2a0410" />
            <ellipse cx="20" cy="17.5" rx="5.2" ry="2.4" fill="#ff2a55" />
            <ellipse cx="20" cy="17.5" rx="1.2" ry="2.6" fill="#050106" />
            <line x1="12" y1="11.5" x2="28" y2="11.5" stroke="#facc15" strokeWidth="1.1" />
          </>
        ) : isTv ? (
          <>
            <rect x="9.5" y="11" width="21" height="13.5" rx="2.4" fill="#0e071a" stroke={eyeGlow} strokeWidth="1.6" />
            <rect x="12" y="13.4" width="16" height="8.7" rx="1.2" fill="#23071d" />
            <ellipse cx="16.5" cy="17.8" rx="1.9" ry="1.2" fill={eyeGlow} />
            <ellipse cx="23.5" cy="17.8" rx="1.9" ry="1.2" fill={eyeGlow} />
            {unitId === 'hollow_knight_tv_man' && (
              <path d="M16 14.5 L20 21 L24 14.5" stroke="#e2e8f0" strokeOpacity="0.6" strokeWidth="1" fill="none" />
            )}
          </>
        ) : isSpeaker ? (
          <>
            <rect x="11" y="10.5" width="18" height="14.5" rx="2.8" fill="#120a1c" stroke={eyeGlow} strokeWidth="1.6" />
            <circle cx="20" cy="17.8" r="5" fill="#2a0616" stroke={eyeGlow} strokeWidth="1.6" />
            <circle cx="20" cy="17.8" r="2.1" fill={eyeGlow} />
            {unitId === 'blood_moon_speakerwoman' && (
              <path d="M17.5 11.5 A4.5 4.5 0 1 1 22.5 11.5" stroke="#fda4af" strokeWidth="1" fill="none" />
            )}
          </>
        ) : (
          <>
            <rect x="11.5" y="11" width="17" height="13.2" rx="2.4" fill="#160f24" stroke="#64748b" strokeWidth="1.2" />
            <circle cx="20" cy="17.6" r="5" fill="#07030e" stroke={eyeGlow} strokeWidth="1.8" />
            <circle cx="20" cy="17.6" r="2" fill={eyeGlow} />
          </>
        )}

        {/* Signature Weapon / Accessory Motif */}
        {unitId === 'reaper_cameraman' && (
          <path d="M6 34 L30 9 Q36 10 34 17 Q30 13 24 16" stroke="#e2e8f0" strokeWidth="1.6" fill="none" />
        )}
        {unitId === 'shadow_blade_camerawoman' && (
          <>
            <line x1="7" y1="31" x2="15" y2="21" stroke="#c084fc" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="33" y1="31" x2="25" y2="21" stroke="#f43f5e" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        {unitId === 'soul_lantern_cameraman' && (
          <>
            <rect x="29" y="21" width="5.5" height="7" rx="1.2" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1" />
            <circle cx="31.7" cy="24.5" r="1.4" fill="#ffffff" />
          </>
        )}
        {unitId === 'curse_bell_speakerman' && (
          <>
            <polygon points="30,22 34,22 35,28 29,28" fill="#a855f7" stroke="#f5d0fe" strokeWidth="0.9" />
            <circle cx="32" cy="28.5" r="1" fill="#fde047" />
          </>
        )}
        {isBossTier && (
          <polygon points="20,1.2 22.8,5.6 17.2,5.6" fill={isEclipseTitan ? '#facc15' : '#fb7185'} />
        )}
      </svg>
    );
  }

  const isXmas = def.eventTag === 'Christmas';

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
        fill={isXmas ? (unitId.includes('krampus') ? '#26080d' : '#081b2e') : '#0f172a'}
        stroke={color}
        strokeWidth={isTitan ? '2' : '1.4'}
      />
      {/* Shoulders */}
      <path
        d="M9 35C9 29 13 26 20 26C27 26 31 29 31 35"
        fill={isXmas ? '#172554' : '#1e293b'}
        stroke={color}
        strokeOpacity="0.6"
        strokeWidth="1.2"
      />
      {unitId === 'snowglobe_tv_man' ? (
        <>
          <circle cx="20" cy="16" r="9.5" fill="#0ea5e9" fillOpacity="0.22" stroke="#bae6fd" strokeWidth="1.7" />
          <rect x="13.5" y="12.5" width="13" height="8" rx="1.5" fill="#1e1b4b" stroke={color} strokeWidth="1.3" />
          <circle cx="16" cy="10" r="1.1" fill="#ffffff" />
          <circle cx="24" cy="10.5" r="1.1" fill="#ffffff" />
          <rect x="13" y="24" width="14" height="3" rx="1" fill="#b45309" stroke="#fde047" strokeWidth="0.9" />
        </>
      ) : unitId === 'titan_yeti_tv_man' ? (
        <>
          <path d="M10 13L7 6L14 10" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.2" />
          <path d="M30 13L33 6L26 10" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.2" />
          <rect x="9" y="10" width="22" height="15" rx="3" fill="#0c4a6e" stroke="#7dd3fc" strokeWidth="1.8" />
          <rect x="12" y="13" width="16" height="9" rx="1.2" fill="#38bdf8" fillOpacity="0.45" />
        </>
      ) : unitId === 'titan_krampus' || unitId === 'krampus_cameraman' ? (
        <>
          <path d="M13 10C10 5 8 4 6 6C9 9 11 11 13 13" fill="#dc2626" stroke="#fca5a5" strokeWidth="1" />
          <path d="M27 10C30 5 32 4 34 6C31 9 29 11 27 13" fill="#dc2626" stroke="#fca5a5" strokeWidth="1" />
          <rect x="11" y="11" width="18" height="14" rx="2.5" fill="#450a0a" stroke={color} strokeWidth="1.5" />
          <circle cx="20" cy="18" r="4.6" fill="#09090b" stroke={color} strokeWidth="1.8" />
          <circle cx="20" cy="18" r="2" fill={color} />
        </>
      ) : unitId === 'hot_cocoa_speakerwoman' ? (
        <>
          <rect x="12" y="12" width="15" height="13" rx="3" fill="#7c2d12" stroke="#fdba74" strokeWidth="1.6" />
          <path d="M27 14.5H29.5C30.8 14.5 31.5 15.5 31.5 17C31.5 18.5 30.8 19.5 29.5 19.5H27" stroke="#fdba74" strokeWidth="1.6" />
          <ellipse cx="19.5" cy="12" rx="6.5" ry="2" fill="#451a03" stroke="#fef3c7" strokeWidth="1" />
          <circle cx="17" cy="11.5" r="1.4" fill="#fffbeb" />
          <circle cx="21" cy="11.5" r="1.4" fill="#fffbeb" />
        </>
      ) : unitId === 'wreath_camerawoman' ? (
        <>
          <circle cx="20" cy="17" r="9.5" fill="none" stroke="#16a34a" strokeWidth="4.2" />
          <circle cx="14" cy="12" r="1.6" fill="#ef4444" />
          <circle cx="26" cy="12" r="1.6" fill="#ef4444" />
          <circle cx="20" cy="25" r="1.8" fill="#facc15" />
          <circle cx="20" cy="17" r="4.2" fill="#0f172a" stroke="#f43f5e" strokeWidth="1.5" />
        </>
      ) : unitId === 'nutcracker_cameraman' ? (
        <>
          <rect x="13" y="6" width="14" height="6" rx="1.5" fill="#b91c1c" stroke="#facc15" strokeWidth="1.2" />
          <rect x="12" y="12" width="16" height="13" rx="2" fill="#334155" stroke="#facc15" strokeWidth="1.5" />
          <rect x="15" y="20" width="10" height="4" rx="1" fill="#fef08a" />
          <circle cx="20" cy="16" r="3.4" fill="#0f172a" stroke="#facc15" strokeWidth="1.5" />
        </>
      ) : unitId === 'titan_santa_tv_man' ? (
        <>
          <path d="M11 11L20 3L29 11Z" fill="#dc2626" stroke="#ffffff" strokeWidth="1.2" />
          <circle cx="20" cy="3" r="1.8" fill="#ffffff" />
          <rect x="9" y="11" width="22" height="14" rx="2.5" fill="#7f1d1d" stroke="#fde047" strokeWidth="1.7" />
          <rect x="12" y="14" width="16" height="8" rx="1" fill="#ef4444" fillOpacity="0.45" />
        </>
      ) : unitId.includes('clover') ? (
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
          <circle cx="20" cy="17" r="9" fill={isXmas ? '#0f2942' : '#422006'} stroke={color} strokeWidth="2" />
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
      {isXmas && unitId !== 'titan_santa_tv_man' && unitId !== 'titan_yeti_tv_man' && !unitId.includes('krampus') && (
        <>
          <polygon points="15,8 20,2 25,8" fill="#ef4444" />
          <circle cx="20" cy="2.2" r="1.4" fill="#ffffff" />
        </>
      )}
      {isTitan && (
        <polygon points="20,2 22,6 18,6" fill="#facc15" />
      )}
    </svg>
  );
};
