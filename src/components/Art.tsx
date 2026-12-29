import { useId } from 'react';

function useSvgId(prefix: string): string {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}

interface ArtProps {
  className?: string;
}

/**
 * The hero poster: a Persian arch framing a school facade, sun and courtyard.
 * Built from scratch for this site so it needs no external image asset.
 */
export function HeroArt({ className }: ArtProps) {
  const uid = useSvgId('hero');
  const archPath = 'M70 712 V300 A230 230 0 0 1 530 300 V712 Z';
  const archId = `${uid}-arch`;
  const girihId = `${uid}-girih`;
  const sunId = `${uid}-sun`;
  const iwanId = `${uid}-iwan`;

  return (
    <svg
      className={className}
      viewBox="0 0 600 740"
      role="img"
      aria-label="تصویرسازی ساختمان مدرسه در قاب یک طاق ایرانی با خورشید و حیاط"
    >
      <defs>
        <clipPath id={archId}>
          <path d={archPath} />
        </clipPath>
        <clipPath id={iwanId}>
          <path d="M216 610 V482 C216 432 248 396 290 370 C332 396 364 432 364 482 V610 Z" />
        </clipPath>
        <linearGradient id={sunId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F7CB68" />
          <stop offset="1" stopColor="#EF6A4B" />
        </linearGradient>
        <pattern
          id={girihId}
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          <g
            fill="none"
            stroke="#0F4F47"
            strokeWidth="1.4"
            opacity="0.85"
          >
            <path d="M20 2 L25 15 L38 20 L25 25 L20 38 L15 25 L2 20 L15 15 Z" />
            <circle cx="20" cy="20" r="5" />
          </g>
          <circle cx="20" cy="20" r="1.8" fill="#EF6A4B" />
        </pattern>
      </defs>

      {/* Decorative shapes outside the arch */}
      <circle cx="492" cy="88" r="58" fill="#EF6A4B" />
      <circle
        cx="492"
        cy="88"
        r="78"
        fill="none"
        stroke="#0C2F2C"
        strokeWidth="1.5"
        strokeDasharray="3 9"
        opacity="0.45"
      />
      <path
        d="M492 58 l8 19 19 8 -19 8 -8 19 -8 -19 -19 -8 19 -8z"
        fill="#F7F2E8"
      />
      <g stroke="#0C2F2C" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.6">
        <path d="M40 160 q12 -12 24 0 q12 -12 24 0" />
        <path d="M522 240 q10 -10 20 0 q10 -10 20 0" />
      </g>
      <circle cx="548" cy="648" r="30" fill="#F7F2E8" stroke="#0C2F2C" strokeWidth="1.5" />
      <path
        d="M548 628 l5 13 13 5 -13 5 -5 13 -5 -13 -13 -5 13 -5z"
        fill="#EF6A4B"
      />
      <ellipse cx="310" cy="718" rx="240" ry="16" fill="#0C2F2C" opacity="0.12" />

      {/* Offset arch for depth */}
      <path d={archPath} fill="#E2CFAF" opacity="0.7" transform="translate(-16 12)" />
      <path d={archPath} fill="#0C2F2C" />

      <g clipPath={`url(#${archId})`}>
        <rect x="70" y="70" width="460" height="650" fill="#0C2F2C" />

        {/* Sun and sky */}
        <circle cx="290" cy="270" r="145" fill={`url(#${sunId})`} />
        <circle
          cx="290"
          cy="270"
          r="164"
          fill="none"
          stroke="#F6E9D6"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          strokeDasharray="2 10"
        />
        <g fill="#F7F2E8" opacity="0.85">
          <path d="M126 132 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5z" />
          <circle cx="452" cy="176" r="4" />
          <circle cx="404" cy="122" r="2.5" />
          <circle cx="140" cy="238" r="2.5" />
          <circle cx="486" cy="272" r="3" />
        </g>
        <g stroke="#F7F2E8" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.8">
          <path d="M150 200 q11 -11 22 0 q11 -11 22 0" />
          <path d="M410 214 q9 -9 18 0 q9 -9 18 0" />
        </g>

        {/* Cypress trees behind the facade */}
        <g fill="#0F4F47">
          <path d="M128 448 C98 400 108 350 128 314 C148 350 158 400 128 448Z" />
          <path d="M152 440 C136 402 142 368 152 342 C162 368 168 402 152 440Z" opacity="0.8" />
          <path d="M458 448 C428 400 438 350 458 314 C478 350 488 400 458 448Z" />
          <path d="M434 440 C418 402 424 368 434 342 C444 368 450 402 434 440Z" opacity="0.8" />
        </g>

        {/* Facade */}
        <rect x="96" y="430" width="388" height="180" rx="6" fill="#F4E9D8" />
        <rect x="90" y="422" width="400" height="12" rx="3" fill="#E2CCAA" />
        <g fill="#D4B98F">
          {Array.from({ length: 15 }, (_, index) => (
            <rect
              key={index}
              x={104 + index * 27}
              y={434}
              width={9}
              height={5}
              rx={2}
              opacity="0.65"
            />
          ))}
        </g>

        {/* Side towers */}
        <g>
          <rect x="94" y="352" width="24" height="258" fill="#EFE2CD" />
          <path d="M92 352 L106 328 L120 352 Z" fill="#E0A83F" />
          <circle cx="106" cy="368" r="2.5" fill="#0C2F2C" />
          <rect x="102" y="390" width="8" height="24" rx="4" fill="#0C2F2C" opacity="0.85" />
          <rect x="102" y="428" width="8" height="24" rx="4" fill="#0C2F2C" opacity="0.85" />
          <rect x="102" y="466" width="8" height="24" rx="4" fill="#0C2F2C" opacity="0.85" />
          <rect x="482" y="352" width="24" height="258" fill="#EFE2CD" />
          <path d="M480 352 L494 328 L508 352 Z" fill="#E0A83F" />
          <circle cx="494" cy="368" r="2.5" fill="#0C2F2C" />
          <rect x="490" y="390" width="8" height="24" rx="4" fill="#0C2F2C" opacity="0.85" />
          <rect x="490" y="428" width="8" height="24" rx="4" fill="#0C2F2C" opacity="0.85" />
          <rect x="490" y="466" width="8" height="24" rx="4" fill="#0C2F2C" opacity="0.85" />
        </g>

        {/* Side arched windows */}
        {[160, 420].map((cx) => (
          <g key={cx}>
            <path
              d={`M${cx - 34} 554 V486 C${cx - 34} 460 ${cx - 15} 442 ${cx} 430 C${cx + 15} 442 ${cx + 34} 460 ${cx + 34} 486 V554 Z`}
              fill="#155A50"
              stroke="#F4E9D8"
              strokeWidth="2.5"
            />
            <line x1={cx} y1="440" x2={cx} y2="554" stroke="#F4E9D8" strokeWidth="2" opacity="0.6" />
            <line x1={cx - 34} y1="496" x2={cx + 34} y2="496" stroke="#F4E9D8" strokeWidth="2" opacity="0.6" />
            <path
              d={`M${cx} 470 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z`}
              fill="#E0A83F"
            />
            <rect x={cx - 40} y="554" width="80" height="8" rx="3" fill="#D6BE97" />
          </g>
        ))}

        {/* Central iwan */}
        <path
          d="M216 610 V482 C216 432 248 396 290 370 C332 396 364 432 364 482 V610 Z"
          fill="#0D3532"
        />
        <g clipPath={`url(#${iwanId})`}>
          <circle cx="290" cy="454" r="68" fill="#F0B24B" />
          <path
            d="M216 498 C250 480 330 480 364 498 V610 H216 Z"
            fill="#0F4A43"
          />
          <path d="M246 610 C232 566 238 526 246 494 C256 526 262 566 246 610Z" fill="#0A2C2A" />
          <path d="M334 610 C320 566 326 526 334 494 C344 526 350 566 334 610Z" fill="#0A2C2A" />
          <path
            d="M290 388 l6 15 15 6 -15 6 -6 15 -6 -15 -15 -6 15 -6z"
            fill="#F7F2E8"
          />
          <path d="M226 570 H354" stroke="#F0B24B" strokeWidth="2" opacity="0.6" />
        </g>
        <path
          d="M216 610 V482 C216 432 248 396 290 370 C332 396 364 432 364 482 V610"
          fill="none"
          stroke="#F4E9D8"
          strokeWidth="4"
        />
        <path
          d="M226 610 V486 C226 442 254 411 290 388 C326 411 354 442 354 486 V610"
          fill="none"
          stroke="#F4E9D8"
          strokeWidth="1.2"
          opacity="0.5"
        />

        {/* Tile band */}
        <rect x="96" y="572" width="388" height="38" fill="#EFE1C9" />
        <rect x="96" y="572" width="388" height="38" fill={`url(#${girihId})`} />
        <line x1="96" y1="572" x2="484" y2="572" stroke="#D6BE97" strokeWidth="3" />
        <line x1="96" y1="610" x2="484" y2="610" stroke="#D6BE97" strokeWidth="3" />

        {/* Steps and courtyard */}
        <rect x="86" y="610" width="408" height="12" rx="4" fill="#E7D4B5" />
        <rect x="76" y="622" width="428" height="12" rx="4" fill="#DCC7A6" />
        <rect x="70" y="634" width="460" height="86" fill="#EADCC6" />
        <rect x="234" y="634" width="112" height="86" fill="#F5ECDD" />
        <g stroke="#E2D0B5" strokeWidth="1.5">
          <line x1="70" y1="662" x2="234" y2="662" />
          <line x1="346" y1="662" x2="530" y2="662" />
          <line x1="70" y1="690" x2="234" y2="690" />
          <line x1="346" y1="690" x2="530" y2="690" />
        </g>

        {/* Reflecting pool */}
        <ellipse cx="290" cy="676" rx="74" ry="15" fill="#2F8B84" />
        <ellipse cx="290" cy="675" rx="58" ry="8" fill="#8CC9BF" opacity="0.55" />
        <ellipse cx="290" cy="676" rx="74" ry="15" fill="none" stroke="#F4E9D8" strokeWidth="2.5" />

        {/* Books and plant in the courtyard */}
        <g>
          <rect x="104" y="676" width="76" height="12" rx="3" fill="#EF6A4B" />
          <rect x="112" y="662" width="66" height="12" rx="3" fill="#F7F2E8" />
          <rect x="108" y="648" width="58" height="12" rx="3" fill="#155A50" />
          <line x1="114" y1="671" x2="114" y2="689" stroke="#F7F2E8" strokeWidth="2" opacity="0.7" />
          <line x1="122" y1="657" x2="122" y2="675" stroke="#0C2F2C" strokeWidth="2" opacity="0.5" />
          <line x1="118" y1="643" x2="118" y2="661" stroke="#E0A83F" strokeWidth="2" />
        </g>
        <g>
          <path d="M446 668 H486 L480 702 H452 Z" fill="#EF6A4B" />
          <rect x="442" y="662" width="48" height="8" rx="3" fill="#D9553A" />
          <path d="M466 662 C448 646 444 624 450 602 C466 618 474 640 466 662Z" fill="#3F7D4E" />
          <path d="M466 662 C482 640 496 632 510 628 C506 648 490 660 466 662Z" fill="#5C9A68" />
          <path d="M464 662 C450 640 436 632 424 628 C430 648 446 660 464 662Z" fill="#2F6A43" />
          <path d="M466 660 C462 632 464 606 472 584 C484 604 480 638 466 660Z" fill="#4D8C5B" />
        </g>

        {/* Foreground hairline */}
        <rect x="70" y="700" width="460" height="14" fill="#D8C2A1" />
      </g>

      {/* Arch rim */}
      <path d={archPath} fill="none" stroke="#F7F2E8" strokeWidth="2" opacity="0.55" transform="translate(-5 0) scale(1)" />
    </svg>
  );
}

/**
 * Wide courtyard view for the campus section.
 */
export function CampusArt({ className }: ArtProps) {
  const uid = useSvgId('campus');
  const skyId = `${uid}-sky`;
  const smallArches = [130, 270, 410, 690, 830, 970];

  return (
    <svg
      className={className}
      viewBox="0 0 1100 520"
      role="img"
      aria-label="تصویرسازی حیاط مدرسه با ردیفی از طاق‌های ایرانی، حوض فیروزه‌ای و درختان سرو"
    >
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6D28A" />
          <stop offset="1" stopColor="#F3E6D0" />
        </linearGradient>
      </defs>

      <rect width="1100" height="520" rx="34" fill="#F3E6D0" />
      <rect width="1100" height="310" fill={`url(#${skyId})`} />

      {/* Sun and birds */}
      <circle cx="836" cy="140" r="86" fill="#EF6A4B" opacity="0.92" />
      <circle
        cx="836"
        cy="140"
        r="108"
        fill="none"
        stroke="#0C2F2C"
        strokeWidth="1.5"
        strokeDasharray="3 10"
        opacity="0.35"
      />
      <g stroke="#0C2F2C" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.6">
        <path d="M150 102 q13 -13 26 0 q13 -13 26 0" />
        <path d="M236 146 q10 -10 20 0 q10 -10 20 0" />
      </g>
      <g fill="#F7F2E8" opacity="0.85">
        <path d="M640 70 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5z" />
        <circle cx="1020" cy="70" r="4" />
        <circle cx="728" cy="166" r="2.5" />
      </g>

      {/* Distant hills */}
      <path
        d="M0 286 C140 236 250 282 380 258 C520 232 650 278 790 252 C920 230 1010 262 1100 246 V330 H0 Z"
        fill="#D9C6A8"
      />

      {/* Cypress trees behind the building */}
      <g fill="#0F4F47">
        <path d="M116 300 C74 232 88 158 116 104 C144 158 158 232 116 300Z" />
        <path d="M158 292 C136 240 144 190 158 152 C172 190 180 240 158 292Z" opacity="0.8" />
        <path d="M984 300 C942 232 956 158 984 104 C1012 158 1026 232 984 300Z" />
        <path d="M942 292 C920 240 928 190 942 152 C956 190 964 240 942 292Z" opacity="0.8" />
      </g>

      {/* Side walls */}
      <rect x="62" y="246" width="48" height="196" fill="#EFE1CB" />
      <rect x="990" y="246" width="48" height="196" fill="#EFE1CB" />

      {/* Main facade */}
      <rect x="96" y="236" width="908" height="204" fill="#F7EEE0" />
      <rect x="88" y="226" width="924" height="14" rx="4" fill="#E0CBA8" />
      <g fill="#D0B58A">
        {Array.from({ length: 30 }, (_, index) => (
          <rect
            key={index}
            x={102 + index * 30.4}
            y={240}
            width={10}
            height={6}
            rx={2}
            opacity="0.6"
          />
        ))}
      </g>

      {/* Side towers */}
      <g>
        <rect x="66" y="152" width="40" height="290" fill="#EFE1CB" />
        <path d="M62 152 L86 116 L110 152 Z" fill="#E0A83F" />
        <circle cx="86" cy="176" r="4" fill="#0C2F2C" />
        <rect x="80" y="206" width="12" height="34" rx="6" fill="#0C2F2C" opacity="0.85" />
        <rect x="80" y="258" width="12" height="34" rx="6" fill="#0C2F2C" opacity="0.85" />
        <rect x="80" y="310" width="12" height="34" rx="6" fill="#0C2F2C" opacity="0.85" />
        <rect x="994" y="152" width="40" height="290" fill="#EFE1CB" />
        <path d="M990 152 L1014 116 L1038 152 Z" fill="#E0A83F" />
        <circle cx="1014" cy="176" r="4" fill="#0C2F2C" />
        <rect x="1008" y="206" width="12" height="34" rx="6" fill="#0C2F2C" opacity="0.85" />
        <rect x="1008" y="258" width="12" height="34" rx="6" fill="#0C2F2C" opacity="0.85" />
        <rect x="1008" y="310" width="12" height="34" rx="6" fill="#0C2F2C" opacity="0.85" />
      </g>

      {/* Side arches */}
      {smallArches.map((cx) => (
        <g key={cx}>
          <path
            d={`M${cx - 45} 426 V330 C${cx - 45} 290 ${cx - 25} 264 ${cx} 246 C${cx + 25} 264 ${cx + 45} 290 ${cx + 45} 330 V426 Z`}
            fill="#124A43"
          />
          <path
            d={`M${cx - 34} 426 V334 C${cx - 34} 300 ${cx - 18} 278 ${cx} 262 C${cx + 18} 278 ${cx + 34} 300 ${cx + 34} 334 V426`}
            fill="none"
            stroke="#F7EEE0"
            strokeWidth="2"
            opacity="0.55"
          />
          <line x1={cx} y1="270" x2={cx} y2="426" stroke="#F7EEE0" strokeWidth="2" opacity="0.45" />
          <line x1={cx - 45} y1="366" x2={cx + 45} y2="366" stroke="#F7EEE0" strokeWidth="2" opacity="0.45" />
          <path
            d={`M${cx} 330 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5z`}
            fill="#E0A83F"
          />
        </g>
      ))}

      {/* Central iwan */}
      <path
        d="M456 440 V322 C456 262 500 220 550 190 C600 220 644 262 644 322 V440 Z"
        fill="#0D3532"
      />
      <circle cx="550" cy="332" r="66" fill="#F0B24B" />
      <path d="M456 384 C500 362 600 362 644 384 V440 H456 Z" fill="#0F4A43" />
      <path d="M494 440 C478 392 484 350 494 316 C506 350 512 392 494 440Z" fill="#0A2C2A" />
      <path d="M606 440 C590 392 596 350 606 316 C618 350 624 392 606 440Z" fill="#0A2C2A" />
      <path
        d="M550 214 l8 19 19 8 -19 8 -8 19 -8 -19 -19 -8 19 -8z"
        fill="#F7F2E8"
      />
      <path
        d="M500 414 H600"
        stroke="#F0B24B"
        strokeWidth="2.5"
        opacity="0.6"
        strokeLinecap="round"
      />
      <path
        d="M456 440 V322 C456 262 500 220 550 190 C600 220 644 262 644 322 V440"
        fill="none"
        stroke="#F7EEE0"
        strokeWidth="5"
      />
      <path
        d="M470 440 V328 C470 276 507 240 550 212 C593 240 630 276 630 328 V440"
        fill="none"
        stroke="#F7EEE0"
        strokeWidth="1.5"
        opacity="0.55"
      />

      {/* Tile band */}
      <g opacity="0.9">
        <rect x="96" y="440" width="908" height="16" fill="#E6D2B2" />
        {Array.from({ length: 34 }, (_, index) => (
          <path
            key={index}
            d={`M${112 + index * 26} 448 l5 -7 5 7 -5 7z`}
            fill={index % 2 === 0 ? '#0F5C55' : '#EF6A4B'}
          />
        ))}
      </g>

      {/* Steps */}
      <rect x="398" y="456" width="304" height="10" rx="4" fill="#EFE1CB" />
      <rect x="374" y="466" width="352" height="10" rx="4" fill="#E4D1B2" />
      <rect x="348" y="476" width="404" height="44" fill="#DCC7A6" />

      {/* Courtyard */}
      <rect x="0" y="456" width="1100" height="64" fill="#E8D8BF" />
      <rect x="348" y="476" width="404" height="44" fill="#F3E8D6" />
      <g stroke="#E0CEB3" strokeWidth="1.5">
        <line x1="0" y1="486" x2="348" y2="486" />
        <line x1="752" y1="486" x2="1100" y2="486" />
        <line x1="0" y1="504" x2="348" y2="504" />
        <line x1="752" y1="504" x2="1100" y2="504" />
      </g>

      {/* Pool */}
      <path d="M380 484 H720 L780 518 H320 Z" fill="#2F8B84" />
      <path d="M412 490 H688 L722 510 H378 Z" fill="#7FC0B6" opacity="0.55" />
      <path d="M380 484 H720 L780 518 H320 Z" fill="none" stroke="#F7EEE0" strokeWidth="3" />
      <ellipse cx="550" cy="500" rx="46" ry="5" fill="#F0B24B" opacity="0.45" />

      {/* Foreground plants */}
      <g>
        <path d="M150 520 C122 494 112 470 112 446 C138 462 154 488 150 520Z" fill="#2F6A43" />
        <path d="M158 520 C178 490 200 478 224 474 C216 500 192 516 158 520Z" fill="#4D8C5B" />
        <path d="M154 520 C152 486 158 458 170 434 C184 460 176 496 154 520Z" fill="#3F7D4E" />
        <rect x="120" y="506" width="82" height="14" rx="5" fill="#EF6A4B" />
      </g>
      <g>
        <path d="M950 520 C922 494 912 470 912 446 C938 462 954 488 950 520Z" fill="#2F6A43" />
        <path d="M958 520 C978 490 1000 478 1024 474 C1016 500 992 516 958 520Z" fill="#4D8C5B" />
        <path d="M954 520 C952 486 958 458 970 434 C984 460 976 496 954 520Z" fill="#3F7D4E" />
        <rect x="920" y="506" width="82" height="14" rx="5" fill="#EF6A4B" />
      </g>
    </svg>
  );
}

/**
 * Four small illustrated tiles for the learning-path cards.
 */
export function PathArt({
  variant,
  className,
}: ArtProps & { variant: 'science' | 'math' | 'art' | 'humanities' }) {
  const uid = useSvgId(`path-${variant}`);

  if (variant === 'science') {
    const clipId = `${uid}-flask`;
    return (
      <svg className={className} viewBox="0 0 360 240" role="img" aria-label="تصویرسازی آزمایشگاه و علم">
        <defs>
          <clipPath id={clipId}>
            <path d="M158 92 H202 V128 C202 142 238 168 238 194 C238 218 216 228 180 228 C144 228 122 218 122 194 C122 168 158 142 158 128 Z" />
          </clipPath>
        </defs>
        <rect width="360" height="240" rx="28" fill="#0F3B37" />
        <circle cx="278" cy="58" r="46" fill="#F0B24B" opacity="0.9" />
        <circle cx="86" cy="176" r="70" fill="#155A50" />
        <g fill="none" stroke="#F7F2E8" strokeWidth="1.6" opacity="0.55">
          <ellipse cx="86" cy="130" rx="62" ry="22" transform="rotate(-28 86 130)" />
          <ellipse cx="86" cy="130" rx="62" ry="22" transform="rotate(28 86 130)" />
          <circle cx="86" cy="130" r="22" />
        </g>
        <circle cx="86" cy="130" r="7" fill="#EF6A4B" />
        <circle cx="136" cy="104" r="4" fill="#F0B24B" />
        <circle cx="34" cy="142" r="3" fill="#F7F2E8" />
        <path
          d="M158 92 H202 V128 C202 142 238 168 238 194 C238 218 216 228 180 228 C144 228 122 218 122 194 C122 168 158 142 158 128 Z"
          fill="#F7F2E8"
          opacity="0.2"
        />
        <g clipPath={`url(#${clipId})`}>
          <path d="M116 170 C142 158 164 182 190 170 C212 160 230 174 246 166 V236 H116 Z" fill="#EF6A4B" />
          <circle cx="162" cy="202" r="6" fill="#F7F2E8" opacity="0.65" />
          <circle cx="192" cy="190" r="4" fill="#F7F2E8" opacity="0.55" />
          <circle cx="208" cy="210" r="3" fill="#F7F2E8" opacity="0.55" />
        </g>
        <path
          d="M158 92 H202 V128 C202 142 238 168 238 194 C238 218 216 228 180 228 C144 228 122 218 122 194 C122 168 158 142 158 128 Z"
          fill="none"
          stroke="#F7F2E8"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <line x1="151" y1="92" x2="209" y2="92" stroke="#F7F2E8" strokeWidth="7" strokeLinecap="round" />
        <g stroke="#F7F2E8" strokeWidth="3" strokeLinecap="round" opacity="0.8">
          <line x1="160" y1="126" x2="172" y2="126" />
          <line x1="156" y1="140" x2="168" y2="140" />
          <line x1="143" y1="154" x2="155" y2="154" />
        </g>
        <g fill="none" stroke="#F7F2E8" strokeWidth="2" opacity="0.65">
          <circle cx="262" cy="128" r="6" />
          <circle cx="286" cy="152" r="9" />
          <circle cx="250" cy="166" r="3" />
        </g>
      </svg>
    );
  }

  if (variant === 'math') {
    return (
      <svg className={className} viewBox="0 0 360 240" role="img" aria-label="تصویرسازی هندسه و ریاضیات">
        <rect width="360" height="240" rx="28" fill="#F1D7A2" />
        <circle cx="286" cy="64" r="66" fill="#EF6A4B" opacity="0.85" />
        <circle cx="52" cy="206" r="58" fill="#F7F2E8" opacity="0.6" />
        <circle cx="166" cy="122" r="90" fill="#0C2F2C" />
        <g fill="none" stroke="#F7F2E8" opacity="0.55">
          <circle cx="166" cy="122" r="74" strokeWidth="1.4" />
          <circle cx="166" cy="122" r="52" strokeWidth="1.2" strokeDasharray="4 6" />
          <path d="M166 32 L228 154 L104 154 Z" strokeWidth="1.8" />
          <path d="M166 212 L95 108 L237 108 Z" strokeWidth="1.8" opacity="0.7" />
        </g>
        <g fill="none" stroke="#F0B24B" strokeWidth="3" strokeLinecap="round">
          <path d="M166 48 A74 74 0 0 1 236 148" />
          <path d="M96 148 L166 122 L220 90" />
        </g>
        <circle cx="166" cy="122" r="9" fill="#EF6A4B" />
        <circle cx="236" cy="148" r="5" fill="#F0B24B" />
        <circle cx="96" cy="148" r="5" fill="#F0B24B" />
        <circle cx="220" cy="90" r="4" fill="#F7F2E8" />
        <g stroke="#0C2F2C" strokeWidth="4" strokeLinecap="round" opacity="0.8">
          <line x1="54" y1="58" x2="92" y2="58" />
          <line x1="73" y1="39" x2="73" y2="77" />
          <line x1="286" y1="182" x2="322" y2="182" />
          <line x1="304" y1="164" x2="304" y2="200" />
        </g>
        <circle cx="304" cy="182" r="10" fill="#0C2F2C" />
        <circle cx="73" cy="58" r="10" fill="#0C2F2C" />
      </svg>
    );
  }

  if (variant === 'art') {
    return (
      <svg className={className} viewBox="0 0 360 240" role="img" aria-label="تصویرسازی هنر، قلم‌مو و بوم نقاشی">
        <rect width="360" height="240" rx="28" fill="#EF6A4B" />
        <circle cx="58" cy="54" r="54" fill="#F0B24B" opacity="0.9" />
        <circle cx="316" cy="210" r="66" fill="#C94F35" opacity="0.7" />
        <path d="M104 220 V96 C104 55 136 28 180 28 C224 28 256 55 256 96 V220 Z" fill="#F7F2E8" />
        <path d="M126 220 V100 C126 68 150 46 180 46 C210 46 234 68 234 100 V220 Z" fill="#0C2F2C" />
        <circle cx="180" cy="112" r="36" fill="#F0B24B" />
        <path d="M126 220 C138 170 152 156 180 156 C208 156 222 170 234 220 Z" fill="#155A50" />
        <path d="M144 192 C160 176 200 176 216 192" fill="none" stroke="#F7F2E8" strokeWidth="4" strokeLinecap="round" />
        <path d="M180 84 l6 15 15 6 -15 6 -6 15 -6 -15 -15 -6 15 -6z" fill="#F7F2E8" />
        <g transform="rotate(36 248 148)">
          <rect x="238" y="62" width="16" height="128" rx="8" fill="#F0B24B" />
          <rect x="238" y="188" width="16" height="22" fill="#F7F2E8" />
          <path d="M238 210 C238 228 246 238 246 238 C246 238 254 228 254 210 Z" fill="#0C2F2C" />
          <path d="M241 66 H251" stroke="#0C2F2C" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g fill="#F7F2E8">
          <circle cx="70" cy="150" r="9" />
          <circle cx="300" cy="98" r="6" />
          <circle cx="88" cy="188" r="4" />
        </g>
      </svg>
    );
  }

  return (
    <svg className={className} viewBox="0 0 360 240" role="img" aria-label="تصویرسازی کتاب، ادبیات و علوم انسانی">
      <rect width="360" height="240" rx="28" fill="#F7EEE0" />
      <circle cx="286" cy="62" r="58" fill="#F0B24B" />
      <circle cx="286" cy="62" r="74" fill="none" stroke="#0C2F2C" strokeWidth="1.5" strokeDasharray="3 8" opacity="0.4" />
      <path d="M46 190 C64 142 96 122 132 120 L110 206 C88 198 66 198 46 190 Z" fill="#EF6A4B" opacity="0.3" />
      <path d="M54 188 C102 168 146 174 180 198 C214 174 258 168 306 188 L294 212 C254 194 214 198 180 220 C146 198 106 194 66 212 Z" fill="#0C2F2C" />
      <path d="M68 174 C108 156 148 162 180 184 V124 C148 102 108 100 72 116 Z" fill="#F7F2E8" stroke="#0C2F2C" strokeWidth="3" strokeLinejoin="round" />
      <path d="M292 174 C252 156 212 162 180 184 V124 C212 102 252 100 288 116 Z" fill="#F7F2E8" stroke="#0C2F2C" strokeWidth="3" strokeLinejoin="round" />
      <line x1="180" y1="124" x2="180" y2="184" stroke="#0C2F2C" strokeWidth="3" />
      <g stroke="#0C2F2C" strokeWidth="2.5" strokeLinecap="round" opacity="0.45">
        <line x1="92" y1="126" x2="158" y2="138" />
        <line x1="88" y1="140" x2="158" y2="152" />
        <line x1="84" y1="154" x2="136" y2="164" />
        <line x1="202" y1="138" x2="268" y2="126" />
        <line x1="202" y1="152" x2="272" y2="140" />
        <line x1="224" y1="164" x2="276" y2="154" />
      </g>
      <g fill="none" stroke="#0C2F2C" strokeWidth="2.6" strokeLinecap="round">
        <path d="M196 102 q12 -12 24 0 q12 -12 24 0" />
        <path d="M222 72 q9 -9 18 0 q9 -9 18 0" />
      </g>
      <path d="M64 62 l5 13 13 5 -13 5 -5 13 -5 -13 -13 -5 13 -5z" fill="#EF6A4B" />
    </svg>
  );
}
