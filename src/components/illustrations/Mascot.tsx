import { useId, type CSSProperties } from 'react';
import { starPath } from './star-path';

export type MascotPose =
  'idle' | 'floating' | 'cheer' | 'holdStar' | 'hugStar' | 'levelComplete' | 'reveal';

interface PoseRig {
  armLeft: number;
  armRight: number;
  waveAmp: number;
  waveDuration: number;
  happy: boolean;
  star: 'none' | 'raised' | 'hug';
}

// Arm angles rotate clockwise around each shoulder; 0° hangs straight down.
const POSES: Record<MascotPose, PoseRig> = {
  idle: { armLeft: 18, armRight: -18, waveAmp: 3, waveDuration: 3.2, happy: false, star: 'none' },
  floating: {
    armLeft: 55,
    armRight: -55,
    waveAmp: 6,
    waveDuration: 2.8,
    happy: false,
    star: 'none',
  },
  cheer: {
    armLeft: 140,
    armRight: -140,
    waveAmp: 12,
    waveDuration: 0.45,
    happy: true,
    star: 'none',
  },
  holdStar: {
    armLeft: 40,
    armRight: -124,
    waveAmp: 4,
    waveDuration: 2.4,
    happy: false,
    star: 'raised',
  },
  hugStar: { armLeft: -32, armRight: 32, waveAmp: 2, waveDuration: 2.6, happy: true, star: 'hug' },
  levelComplete: {
    armLeft: 140,
    armRight: -124,
    waveAmp: 6,
    waveDuration: 0.9,
    happy: true,
    star: 'raised',
  },
  reveal: {
    armLeft: 145,
    armRight: -145,
    waveAmp: 14,
    waveDuration: 0.5,
    happy: true,
    star: 'none',
  },
};

const FUR = '#C98E5A';
const FUR_DARK = '#A86F45';
const FUR_LIGHT = '#F3D5B5';
const FACE = '#3A2530';

interface MascotProps {
  pose?: MascotPose;
  className?: string;
  /** Accessible name; omit for decorative use. */
  label?: string;
  /** Turns off the head, blink and arm loops (small decorative uses). */
  still?: boolean;
}

/**
 * The teddy bear astronaut. Each body part is its own SVG group so poses can
 * animate arms, head, eyes and props independently (see "Mascot rig" in index.css).
 */
export function Mascot({ pose = 'idle', className, label, still = false }: MascotProps) {
  const id = useId().replace(/:/g, '');
  const rig = POSES[pose];
  const style = {
    '--arm-l': `${rig.armLeft}deg`,
    '--arm-r': `${rig.armRight}deg`,
    '--wave-amp': `${rig.waveAmp}deg`,
    '--wave-duration': `${rig.waveDuration}s`,
  } as CSSProperties;

  const star = (cx: number, cy: number, r: number) => (
    <g>
      <circle cx={cx} cy={cy} r={r * 1.9} fill={`url(#${id}-glow)`} />
      <path
        d={starPath(cx, cy, r)}
        fill={`url(#${id}-gold)`}
        stroke="#E7B35D"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d={starPath(cx - r * 0.12, cy - r * 0.12, r * 0.42)} fill="#FFF6D8" opacity={0.75} />
    </g>
  );

  const arm = (side: 'l' | 'r') => {
    const x = side === 'l' ? 64 : 136;
    return (
      <g className={`m-arm-${side}`}>
        <g>
          <rect
            x={x - 10}
            y={143}
            width={20}
            height={40}
            rx={10}
            fill="#FFF4E4"
            stroke="#D9CFEA"
            strokeWidth={2}
          />
          <rect x={x - 10} y={170} width={20} height={6} rx={3} fill="#E7B35D" />
          <circle cx={x} cy={185} r={11} fill={FUR} stroke={FUR_DARK} strokeWidth={1.5} />
          <ellipse cx={x} cy={187} rx={5} ry={4} fill={FUR_LIGHT} />
        </g>
      </g>
    );
  };

  return (
    <svg
      viewBox="-12 -14 228 254"
      className={`mascot ${still ? 'mascot-still' : ''} ${className ?? ''}`}
      style={style}
      data-pose={pose}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <radialGradient id={`${id}-glass`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.08} />
          <stop offset="75%" stopColor="#E5DDF4" stopOpacity={0.18} />
          <stop offset="100%" stopColor="#B8AED9" stopOpacity={0.45} />
        </radialGradient>
        <linearGradient id={`${id}-suit`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFAF2" />
          <stop offset="100%" stopColor="#EDE3F7" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE3A3" />
          <stop offset="100%" stopColor="#F2B950" />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0%" stopColor="#FFD580" stopOpacity={0.75} />
          <stop offset="100%" stopColor="#FFD580" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-fur`} cx="45%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#D9A272" />
          <stop offset="100%" stopColor={FUR} />
        </radialGradient>
      </defs>

      <g>
        {/* Backpack */}
        <rect
          x={50}
          y={138}
          width={100}
          height={60}
          rx={22}
          fill="#B8AED9"
          stroke="#968CC4"
          strokeWidth={2}
        />
        <rect x={44} y={150} width={10} height={30} rx={5} fill="#968CC4" />
        <rect x={146} y={150} width={10} height={30} rx={5} fill="#968CC4" />

        {/* Legs and boots */}
        <rect
          x={71}
          y={196}
          width={22}
          height={26}
          rx={10}
          fill={`url(#${id}-suit)`}
          stroke="#D9CFEA"
          strokeWidth={2}
        />
        <rect
          x={107}
          y={196}
          width={22}
          height={26}
          rx={10}
          fill={`url(#${id}-suit)`}
          stroke="#D9CFEA"
          strokeWidth={2}
        />
        <ellipse cx={81} cy={223} rx={15} ry={8} fill="#8F86C2" />
        <ellipse cx={119} cy={223} rx={15} ry={8} fill="#8F86C2" />
        <ellipse cx={78} cy={220} rx={6} ry={2.5} fill="#B8AED9" />
        <ellipse cx={116} cy={220} rx={6} ry={2.5} fill="#B8AED9" />

        {/* Suit */}
        <path
          d="M60 162 Q60 132 100 132 Q140 132 140 162 L140 188 Q140 212 100 212 Q60 212 60 188 Z"
          fill={`url(#${id}-suit)`}
          stroke="#D9CFEA"
          strokeWidth={2}
        />
        <rect
          x={83}
          y={158}
          width={34}
          height={24}
          rx={8}
          fill="#E5DDF4"
          stroke="#B8AED9"
          strokeWidth={2}
        />
        <path
          d={starPath(93, 170, 6)}
          fill="#FFD580"
          stroke="#E7B35D"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <circle cx={106} cy={166} r={2.6} fill="#F4A6A6" />
        <circle cx={110} cy={174} r={2.6} fill="#8ABCF0" />
        <path
          d="M70 196 Q100 204 130 196"
          stroke="#E5DDF4"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
      </g>

      {rig.star === 'hug' && star(100, 182, 19)}

      {arm('l')}
      {arm('r')}

      {/* Head inside the helmet */}
      <g className="m-head">
        <circle cx={64} cy={50} r={15} fill={FUR} stroke={FUR_DARK} strokeWidth={1.5} />
        <circle cx={136} cy={50} r={15} fill={FUR} stroke={FUR_DARK} strokeWidth={1.5} />
        <circle cx={64} cy={51} r={8} fill="#EBC09A" />
        <circle cx={136} cy={51} r={8} fill="#EBC09A" />
        <ellipse
          cx={100}
          cy={86}
          rx={44}
          ry={40}
          fill={`url(#${id}-fur)`}
          stroke={FUR_DARK}
          strokeWidth={1.5}
        />
        <ellipse cx={100} cy={102} rx={19} ry={14} fill={FUR_LIGHT} />
        <ellipse cx={72} cy={98} rx={7.5} ry={4.5} fill="#F29CA3" opacity={0.55} />
        <ellipse cx={128} cy={98} rx={7.5} ry={4.5} fill="#F29CA3" opacity={0.55} />

        {rig.happy ? (
          <g stroke={FACE} strokeWidth={3.2} strokeLinecap="round" fill="none">
            <path d="M76 86 Q82 78 88 86" />
            <path d="M112 86 Q118 78 124 86" />
          </g>
        ) : (
          <g className="m-eyes">
            <circle cx={82} cy={84} r={5.6} fill={FACE} />
            <circle cx={118} cy={84} r={5.6} fill={FACE} />
            <circle cx={84} cy={82} r={1.9} fill="#FFFFFF" />
            <circle cx={120} cy={82} r={1.9} fill="#FFFFFF" />
          </g>
        )}

        <ellipse cx={100} cy={95} rx={6.5} ry={4.8} fill={FACE} />
        <ellipse cx={98} cy={93.6} rx={2} ry={1.2} fill="#FFFFFF" opacity={0.7} />
        {rig.happy ? (
          <g>
            <path d="M91 101 Q100 114 109 101 Z" fill="#7A3B47" />
            <ellipse cx={100} cy={107} rx={4} ry={2.4} fill="#F29CA3" />
          </g>
        ) : (
          <path
            d="M100 99.5 V103 M93 102.5 Q96.5 106.5 100 103 Q103.5 106.5 107 102.5"
            stroke={FACE}
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
        )}
      </g>

      {/* Helmet */}
      <circle cx={100} cy={80} r={64} fill={`url(#${id}-glass)`} stroke="#E5DDF4" strokeWidth={5} />
      <path
        d="M55 64 A50 50 0 0 1 86 32"
        stroke="#FFFFFF"
        strokeOpacity={0.75}
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
      <circle cx={96} cy={27} r={3} fill="#FFFFFF" opacity={0.7} />
      <line
        x1={100}
        y1={16}
        x2={100}
        y2={2}
        stroke="#B8AED9"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={100} cy={-1} r={9} fill={`url(#${id}-glow)`} />
      <circle cx={100} cy={-1} r={5.5} fill="#FFD580" stroke="#E7B35D" strokeWidth={1.5} />

      {/* Collar ring */}
      <ellipse cx={100} cy={141} rx={40} ry={9} fill="#E7B35D" />
      <ellipse cx={100} cy={139} rx={36} ry={5} fill="#FFD580" />

      {/* Drawn last so the raised star sits in front of the helmet, held up by the paw. */}
      {rig.star === 'raised' && star(176, 104, 22)}
    </svg>
  );
}
