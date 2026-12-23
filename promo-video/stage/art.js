/*
 * ARTE DO PALCO — curral ao fim de tarde, estilo HQ rural.
 * Desenho original em SVG: cenário em três planos de profundidade (serra, boiada,
 * curral), personagens com contorno de tinta, sombreamento em duas águas e luz
 * de contorno vinda do sol. Tudo determinístico: o palco só troca transforms.
 */
window.ART = (() => {
  const n = (v) => Math.round(v * 10) / 10;
  const g = (id) => `url(#${id})`;

  /* ------------------------------------------------ paleta --------------- */
  const C = {
    ink: '#2A1710',
    inkSoft: '#4A2A1A',
    skyTop: '#2F2743',
    skyA: '#5A3446',
    skyB: '#9E4A3E',
    skyC: '#D97044',
    skyD: '#F29E57',
    skyE: '#FFD08A',
    sun: '#FFF3D2',
    sunGlow: '#FFC873',
    hillFar: '#7C4136',
    hillMid: '#59302A',
    hillNear: '#3B211B',
    herd: '#2E1B15',
    herdRim: '#FFC387',
    wood: '#A96A38',
    woodDark: '#4B2A17',
    woodLit: '#FFC98A',
    dirt: '#7A4A2A',
    dirtDark: '#3A2114',
    dirtLit: '#E9A963',
    dust: '#FFD6A0',
    nvSkin: '#C3875B',
    nvSkinLit: '#EEB183',
    nvSkinDark: '#8E5A34',
    taSkin: '#B3774C',
    taSkinLit: '#DFA271',
    taSkinDark: '#7E4C2B',
    straw: '#E5C07C',
    strawDark: '#B28B4A',
    felt: '#5B4030',
    feltDark: '#33231A',
    denim: '#3F6180',
    denimDark: '#263D52',
    jeans: '#2E4560',
    jeansDark: '#1D2E42',
    terracotta: '#B4522F',
    terracottaDark: '#8B3A1F',
    cream: '#F3E3C4',
    lime: '#C9F45A'
  };

  /* ------------------------------------------------ defs ----------------- */
  const defs = `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.skyTop}"/>
      <stop offset=".26" stop-color="${C.skyA}"/>
      <stop offset=".46" stop-color="${C.skyB}"/>
      <stop offset=".63" stop-color="${C.skyC}"/>
      <stop offset=".78" stop-color="${C.skyD}"/>
      <stop offset=".92" stop-color="${C.skyE}"/>
      <stop offset="1" stop-color="#FFE6BC"/>
    </linearGradient>
    <radialGradient id="sunGlow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#FFF6DD" stop-opacity=".95"/>
      <stop offset=".22" stop-color="${C.sunGlow}" stop-opacity=".62"/>
      <stop offset=".55" stop-color="#FF9C48" stop-opacity=".26"/>
      <stop offset="1" stop-color="#FF8A3C" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sunCore" cx=".5" cy=".5" r=".5">
      <stop offset=".55" stop-color="${C.sun}"/>
      <stop offset=".86" stop-color="#FFE1A4"/>
      <stop offset="1" stop-color="#FFC676" stop-opacity=".9"/>
    </radialGradient>
    <linearGradient id="hillFarG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9A5546" stop-opacity=".92"/>
      <stop offset="1" stop-color="#6B3A31" stop-opacity=".98"/>
    </linearGradient>
    <linearGradient id="hillMidG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.hillMid}"/>
      <stop offset="1" stop-color="#42251F"/>
    </linearGradient>
    <linearGradient id="groundG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#B0774A"/>
      <stop offset=".18" stop-color="${C.dirt}"/>
      <stop offset=".55" stop-color="#57341F"/>
      <stop offset="1" stop-color="#2C190F"/>
    </linearGradient>
    <linearGradient id="railG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#D99A5B"/>
      <stop offset=".18" stop-color="${C.wood}"/>
      <stop offset=".75" stop-color="#7B4723"/>
      <stop offset="1" stop-color="${C.woodDark}"/>
    </linearGradient>
    <linearGradient id="postG" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#5C3419"/>
      <stop offset=".22" stop-color="#9E6334"/>
      <stop offset=".55" stop-color="#B97A42"/>
      <stop offset=".82" stop-color="#8B5228"/>
      <stop offset="1" stop-color="#4A2A14"/>
    </linearGradient>
    <radialGradient id="shadowG" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#1B0D06" stop-opacity=".72"/>
      <stop offset=".55" stop-color="#1B0D06" stop-opacity=".34"/>
      <stop offset="1" stop-color="#1B0D06" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="dustG" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#FFE3B6" stop-opacity=".62"/>
      <stop offset=".45" stop-color="#FFCE93" stop-opacity=".3"/>
      <stop offset="1" stop-color="#FFB877" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="nvSkinG" x1=".15" y1="0" x2=".85" y2="1">
      <stop offset="0" stop-color="${C.nvSkinLit}"/>
      <stop offset=".55" stop-color="${C.nvSkin}"/>
      <stop offset="1" stop-color="${C.nvSkinDark}"/>
    </linearGradient>
    <linearGradient id="taSkinG" x1=".15" y1="0" x2=".85" y2="1">
      <stop offset="0" stop-color="${C.taSkinLit}"/>
      <stop offset=".55" stop-color="${C.taSkin}"/>
      <stop offset="1" stop-color="${C.taSkinDark}"/>
    </linearGradient>
    <linearGradient id="denimG" x1=".1" y1="0" x2=".9" y2="1">
      <stop offset="0" stop-color="#5A80A2"/>
      <stop offset=".5" stop-color="${C.denim}"/>
      <stop offset="1" stop-color="${C.denimDark}"/>
    </linearGradient>
    <linearGradient id="jeansG" x1=".1" y1="0" x2=".9" y2="1">
      <stop offset="0" stop-color="#3B5674"/>
      <stop offset=".55" stop-color="${C.jeans}"/>
      <stop offset="1" stop-color="${C.jeansDark}"/>
    </linearGradient>
    <linearGradient id="strawG" x1="0" y1="0" x2=".35" y2="1">
      <stop offset="0" stop-color="#F4D89B"/>
      <stop offset=".55" stop-color="${C.straw}"/>
      <stop offset="1" stop-color="${C.strawDark}"/>
    </linearGradient>
    <linearGradient id="feltG" x1="0" y1="0" x2=".4" y2="1">
      <stop offset="0" stop-color="#75563F"/>
      <stop offset=".6" stop-color="${C.felt}"/>
      <stop offset="1" stop-color="${C.feltDark}"/>
    </linearGradient>
    <linearGradient id="leatherG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8A5530"/>
      <stop offset="1" stop-color="#4A2A14"/>
    </linearGradient>
    <linearGradient id="bootG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6D4626"/>
      <stop offset=".62" stop-color="#4C2E18"/>
      <stop offset="1" stop-color="#2A180B"/>
    </linearGradient>
    <linearGradient id="phoneG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3C454F"/>
      <stop offset=".45" stop-color="#1B2026"/>
      <stop offset="1" stop-color="#0A0D11"/>
    </linearGradient>
    <linearGradient id="phoneScreenG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0E1B14"/>
      <stop offset="1" stop-color="#07100B"/>
    </linearGradient>
    <linearGradient id="steelG" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#EEF3F7"/>
      <stop offset=".4" stop-color="#AEB9C3"/>
      <stop offset=".62" stop-color="#E3EBF1"/>
      <stop offset="1" stop-color="#8E99A3"/>
    </linearGradient>
    <pattern id="plaid" width="46" height="46" patternUnits="userSpaceOnUse">
      <rect width="46" height="46" fill="${C.terracotta}"/>
      <rect width="46" height="11" fill="${C.terracottaDark}" opacity=".55"/>
      <rect width="11" height="46" fill="${C.terracottaDark}" opacity=".45"/>
      <rect x="26" width="3" height="46" fill="${C.cream}" opacity=".3"/>
      <rect y="28" width="46" height="3" fill="${C.cream}" opacity=".24"/>
    </pattern>
    <pattern id="stubble" width="6" height="6" patternUnits="userSpaceOnUse">
      <circle cx="1.6" cy="1.8" r=".9" fill="#3B2418" opacity=".55"/>
      <circle cx="4.4" cy="4.6" r=".75" fill="#3B2418" opacity=".45"/>
    </pattern>
    <filter id="softFar" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4.5"/>
    </filter>
    <filter id="softMid" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="1.8"/>
    </filter>
    <filter id="softNear" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="9"/>
    </filter>
    <filter id="dustBlur" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="16"/>
    </filter>
    <filter id="warmBloom" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="18" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>`;

  /* ------------------------------------------------ céu ------------------ */
  const sky = `
  <rect x="-260" y="-260" width="1600" height="1660" fill="${g('sky')}"/>
  <ellipse cx="700" cy="1010" rx="760" ry="620" fill="${g('sunGlow')}"/>
  <circle cx="700" cy="994" r="88" fill="${g('sunCore')}"/>
  <circle cx="700" cy="994" r="70" fill="#FFF8E2" opacity=".55"/>
  <g opacity=".26" fill="#FFE9C4">
    <path d="M700 994 L200 1800 L420 1800 Z"/>
    <path d="M700 994 L520 1800 L700 1800 Z"/>
    <path d="M700 994 L860 1800 L1010 1800 Z"/>
    <path d="M700 994 L1180 1700 L1240 1800 Z"/>
  </g>
  <g fill="#FFE2B8" opacity=".9">
    <ellipse cx="250" cy="742" rx="250" ry="17" opacity=".22"/>
    <ellipse cx="392" cy="786" rx="150" ry="12" opacity=".18"/>
    <ellipse cx="880" cy="668" rx="278" ry="19" opacity=".2"/>
    <ellipse cx="742" cy="716" rx="166" ry="12" opacity=".16"/>
    <ellipse cx="1010" cy="826" rx="210" ry="14" opacity=".14"/>
    <ellipse cx="120" cy="884" rx="180" ry="12" opacity=".12"/>
  </g>
  <g stroke="#3A2130" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round">
    <path d="M812 512 q12 -10 24 0 q12 -10 24 0"/>
    <path d="M878 548 q9 -8 18 0 q9 -8 18 0"/>
    <path d="M766 566 q7 -7 15 0 q8 -7 15 0"/>
  </g>`;

  /* ------------------------------------------------ serras ---------------- */
  const hills = `
  <g opacity=".95">
    <path d="M-260 1128 C -40 1074, 120 1092, 268 1062 C 420 1032, 520 1074, 660 1058
             C 830 1038, 940 1082, 1080 1056 C 1160 1040, 1220 1058, 1340 1070
             L 1340 1240 L -260 1240 Z" fill="${g('hillFarG')}"/>
    <path d="M-260 1156 C 40 1116, 210 1148, 380 1128 C 540 1110, 700 1146, 860 1126
             C 1010 1108, 1130 1136, 1340 1122 L 1340 1260 L -260 1260 Z" fill="#6F3D33" opacity=".55"/>
  </g>
  <path d="M-260 1194 C -20 1160, 150 1188, 320 1168 C 500 1146, 640 1176, 800 1160
           C 960 1144, 1100 1170, 1340 1152 L 1340 1300 L -260 1300 Z" fill="${g('hillMidG')}"/>
  <path d="M-260 1240 C 40 1214, 220 1238, 400 1222 C 560 1208, 700 1230, 860 1218
           C 1000 1206, 1140 1224, 1340 1212 L 1340 1330 L -260 1330 Z" fill="#2B1712" opacity=".92"/>
  <g fill="#3E2018" opacity=".85">
    <path d="M60 1206 q10 -46 22 0 q6 20 -11 20 q-16 0 -11 -20z"/>
    <path d="M112 1212 q8 -34 17 0 q5 16 -8 16 q-12 0 -9 -16z"/>
    <path d="M962 1198 q9 -40 20 0 q5 18 -10 18 q-14 0 -10 -18z"/>
    <path d="M1016 1206 q7 -30 15 0 q4 14 -7 14 q-11 0 -8 -14z"/>
  </g>`;



  /* ------------------------------------------------ boiada --------------- */
  // boi Nelore em silhueta, virado para a esquerda (origem nos cascos)
  function cow(i, tone, rim) {
    const leg = (k, x, w) =>
      `<g id="lg-${i}-${k}" data-x="${x}" transform="translate(${x} -64)"><path d="M${-w / 2} 0 h${w} l${-w * 0.18} 62 h${-w * 0.62} z" fill="${tone}"/>
        <path d="M${(-w * 0.34).toFixed(1)} 60 h${(w * 0.66).toFixed(1)} l1 8 h${(-w * 0.7).toFixed(1)} z" fill="#1A0E09"/></g>`;
    return `
    <g id="herd-${i}">
      ${leg(0, -58, 17)}${leg(1, -34, 15)}${leg(2, 54, 18)}${leg(3, 76, 15)}
      <path d="M96 -128 C 112 -104, 118 -84, 110 -58" stroke="${tone}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M110 -58 q-8 12 -2 20 q8 -6 8 -18z" fill="${tone}"/>
      <path d="M-90 -70 C -98 -112, -78 -148, -30 -154 C 20 -160, 68 -148, 90 -120
               C 102 -102, 102 -80, 96 -66 C 58 -56, -50 -56, -90 -70 Z" fill="${tone}"/>
      <path d="M-62 -140 C -68 -166, -48 -178, -26 -174 C -6 -170, 6 -158, 4 -142
               C -18 -152, -44 -150, -62 -140 Z" fill="${tone}"/>
      <path d="M-92 -128 C -112 -138, -128 -134, -140 -120 L -128 -92
               C -108 -96, -96 -104, -90 -112 Z" fill="${tone}"/>
      <path d="M-114 -132 C -108 -104, -110 -86, -104 -74 L -96 -80 C -100 -96, -100 -114, -104 -130 Z" fill="${tone}"/>
      <path d="M-176 -128 C -166 -144, -148 -148, -136 -138 L -132 -112
               C -142 -100, -160 -100, -170 -108 Z" fill="${tone}"/>
      <ellipse cx="-170" cy="-111" rx="13" ry="10" fill="${tone}"/>
      <path d="M-182 -116 q-6 4 -4 10" stroke="${tone}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M-142 -136 q-18 -10 -26 0 q10 11 26 3 z" fill="${tone}"/>
      <path d="M-146 -140 q-8 -16 2 -22 q8 8 4 22" stroke="${tone}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M-10 -150 C 30 -156, 70 -146, 88 -122" stroke="${rim}" stroke-width="3" fill="none" opacity=".55"/>
      <path d="M-60 -160 C -40 -172, -18 -172, 0 -162" stroke="${rim}" stroke-width="3" fill="none" opacity=".5"/>
      <path d="M-86 -104 C -60 -96, -10 -94, 30 -98" stroke="#120A06" stroke-width="3" fill="none" opacity=".25"/>
    </g>`;
  }

  const HERD = [
    { x: -120, y: 1186, s: 0.30, o: 0.75, tone: '#6E4436', rim: '#FFD9A6', sp: 16 },
    { x: 80, y: 1192, s: 0.27, o: 0.65, tone: '#7A4A38', rim: '#FFD9A6', sp: 18 },
    { x: 250, y: 1182, s: 0.32, o: 0.80, tone: '#653C30', rim: '#FFD9A6', sp: 14 },
    { x: 470, y: 1190, s: 0.26, o: 0.60, tone: '#7F4E3A', rim: '#FFD9A6', sp: 19 },
    { x: 640, y: 1184, s: 0.31, o: 0.78, tone: '#6B4234', rim: '#FFD9A6', sp: 15 },
    { x: 820, y: 1192, s: 0.28, o: 0.66, tone: '#764836', rim: '#FFD9A6', sp: 17 },
    { x: 990, y: 1184, s: 0.33, o: 0.82, tone: '#5F392E', rim: '#FFD9A6', sp: 14 },
    { x: 1160, y: 1190, s: 0.27, o: 0.62, tone: '#7C4C39', rim: '#FFD9A6', sp: 18 },
    { x: -60, y: 1248, s: 0.44, o: 0.92, tone: '#3C231A', rim: '#FFC387', sp: 26 },
    { x: 210, y: 1252, s: 0.41, o: 0.88, tone: '#452619', rim: '#FFC387', sp: 28 },
    { x: 520, y: 1250, s: 0.46, o: 0.95, tone: '#372018', rim: '#FFC387', sp: 25 },
    { x: 860, y: 1254, s: 0.42, o: 0.90, tone: '#412417', rim: '#FFC387', sp: 27 },
    { x: 1120, y: 1248, s: 0.45, o: 0.93, tone: '#39211A', rim: '#FFC387', sp: 26 }
  ];

  const herd = `
  <g id="herdLayer">
    ${HERD.map((b, i) => `<g class="herd-anim" transform="translate(${b.x} ${b.y}) scale(${b.s})" opacity="${b.o}"
        data-x="${b.x}" data-y="${b.y}" data-s="${b.s}" data-sp="${b.sp}">${cow(i, b.tone, b.rim)}</g>`).join('')}
  </g>`;

  const dustBank = `
  <g id="dustBank" opacity=".85">
    <ellipse cx="180" cy="1246" rx="240" ry="54" fill="${g('dustG')}"/>
    <ellipse cx="520" cy="1262" rx="300" ry="62" fill="${g('dustG')}"/>
    <ellipse cx="880" cy="1240" rx="260" ry="56" fill="${g('dustG')}"/>
    <ellipse cx="1160" cy="1266" rx="220" ry="50" fill="${g('dustG')}"/>
  </g>`;


  /* ------------------------------------------------ curral ---------------- */
  function post(x, w, h, tilt) {
    const top = 1920 - h;
    return `<g transform="translate(${x} 0) rotate(${tilt})">
      <path d="M${-w / 2} ${top} h${w} l${3} ${h + 40} h${-w - 6} z" fill="${g('postG')}"
        stroke="#3A2112" stroke-width="2.5"/>
      <path d="M${-w / 2} ${top} h${w * 0.26} l2 ${h + 40} h${-w * 0.26 - 2} z" fill="#FFD49B" opacity=".22"/>
      <path d="M${w / 2 - 5} ${top} h5 l2 ${h + 40} h-5 z" fill="#2E1A0C" opacity=".5"/>
      <ellipse cx="0" cy="${top + 3}" rx="${w / 2}" ry="5" fill="#E8B876" opacity=".6"/>
      <g stroke="#40230F" stroke-width="2" opacity=".45" fill="none">
        <path d="M${-w * 0.2} ${top + 40} q${w * 0.18} ${h * 0.3} -2 ${h * 0.6}"/>
        <path d="M${w * 0.16} ${top + 90} q${-w * 0.14} ${h * 0.2} 3 ${h * 0.45}"/>
      </g>
      <circle cx="${-w * 0.1}" cy="${top + h * 0.4}" r="3.4" fill="#3B2110" opacity=".55"/>
      <circle cx="${w * 0.08}" cy="${top + h * 0.66}" r="2.6" fill="#3B2110" opacity=".45"/>
      <circle cx="${w * 0.1}" cy="${top + h * 0.2}" r="3" fill="#26150B"/>
    </g>`;
  }

  function rail(y, sag, thick) {
    return `<g>
      <path d="M-320 ${y} C 120 ${y + sag}, 760 ${y + sag}, 1400 ${y - 4} L 1400 ${y + thick}
                C 760 ${y + sag + thick}, 120 ${y + sag + thick}, -320 ${y + thick} Z" fill="${g('railG')}"/>
      <path d="M-320 ${y + 1} C 120 ${y + sag + 1}, 760 ${y + sag + 1}, 1400 ${y - 3} L 1400 ${y + 12}
                C 760 ${y + sag + 12}, 120 ${y + sag + 12}, -320 ${y + 12} Z" fill="${C.woodLit}" opacity=".33"/>
      <g stroke="#3E2210" stroke-width="2" opacity=".38" fill="none">
        <path d="M-320 ${y + thick * 0.62} C 140 ${y + sag + thick * 0.62}, 740 ${y + sag + thick * 0.6}, 1400 ${y + thick * 0.3}"/>
        <path d="M-300 ${y + thick * 0.86} C 180 ${y + sag + thick * 0.86}, 700 ${y + sag + thick * 0.84}, 1360 ${y + thick * 0.7}"/>
      </g>
      <path d="M-320 ${y + thick} C 120 ${y + sag + thick}, 760 ${y + sag + thick}, 1400 ${y + thick - 4}
               L 1400 ${y + thick + 5} C 760 ${y + sag + thick + 5}, 120 ${y + sag + thick + 5}, -320 ${y + thick + 5} Z"
        fill="#FFDFAF" opacity=".22"/>
    </g>`;
  }

  const corral = `
  <g id="corral">
    <g opacity=".55" fill="#1F1109">
      <ellipse cx="80" cy="1602" rx="62" ry="13"/>
      <ellipse cx="368" cy="1610" rx="66" ry="14"/>
      <ellipse cx="668" cy="1606" rx="66" ry="14"/>
      <ellipse cx="962" cy="1598" rx="62" ry="13"/>
      <ellipse cx="1212" cy="1604" rx="58" ry="12"/>
    </g>
    ${post(-140, 46, 372, -0.8)}
    ${post(112, 50, 398, 0.4)}
    ${post(392, 52, 410, -0.3)}
    ${post(686, 52, 404, 0.5)}
    ${post(982, 50, 396, -0.4)}
    ${post(1246, 46, 376, 0.7)}
    ${rail(1334, 12, 40)}
    ${rail(1432, 9, 42)}
    ${rail(1534, 14, 44)}
    <g fill="#2A1609" opacity=".5">
      <circle cx="112" cy="1404" r="4"/><circle cx="392" cy="1438" r="4"/>
      <circle cx="686" cy="1424" r="4"/><circle cx="982" cy="1442" r="4"/>
    </g>
  </g>`;


  /* ------------------------------------------------ chão ----------------- */
  const rnd = (() => {
    let s = 20261221;
    return () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  })();

  const prints = Array.from({ length: 26 }, () => {
    const x = -160 + rnd() * 1400;
    const y = 1600 + rnd() * 700;
    const s = 0.6 + rnd() * 0.9;
    return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})" fill="#2A170D" opacity="${n(
      0.16 + rnd() * 0.16
    )}">
      <path d="M0 0 q-9 5 -10 12 q8 4 16 -1 q2 -7 -6 -11z"/>
    </g>`;
  }).join('');

  const straws = Array.from({ length: 34 }, () => {
    const x = -180 + rnd() * 1440;
    const y = 1590 + rnd() * 620;
    const a = -40 + rnd() * 80;
    const l = 10 + rnd() * 16;
    return `<path d="M${n(x)} ${n(y)} l${n(l)} ${n(-2)}" stroke="#D79A55" stroke-width="${n(
      1.4 + rnd() * 1.4
    )}" opacity="${n(0.3 + rnd() * 0.35)}" stroke-linecap="round" transform="rotate(${n(a)} ${n(x)} ${n(y)})"/>`;
  }).join('');

  const tufts = Array.from({ length: 22 }, () => {
    const x = -180 + rnd() * 1440;
    const y = 1560 + rnd() * 90;
    const h = 18 + rnd() * 26;
    return `<g transform="translate(${n(x)} ${n(y)})" fill="none" stroke="#4E3420" stroke-width="2.4" opacity="${n(
      0.4 + rnd() * 0.4
    )}" stroke-linecap="round">
      <path d="M0 0 q-6 ${n(-h * 0.6)} -12 ${n(-h)}"/>
      <path d="M0 0 q0 ${n(-h * 0.7)} 3 ${n(-h * 1.05)}"/>
      <path d="M0 0 q7 ${n(-h * 0.55)} 14 ${n(-h * 0.9)}"/>
    </g>`;
  }).join('');

  const ground = `
  <g id="ground">
    <rect x="-320" y="1560" width="1500" height="1000" fill="${g('groundG')}"/>
    <rect x="-320" y="1560" width="1500" height="26" fill="#FFCB8C" opacity=".35"/>
    <path d="M-320 1584 C 120 1570, 700 1578, 1180 1568 L 1180 1604 C 700 1614, 120 1606, -320 1620 Z"
      fill="#EFAE6E" opacity=".22"/>
    <g opacity=".45" stroke="#2E1A0F" stroke-width="2" fill="none">
      <path d="M-300 1660 C 120 1640, 640 1650, 1180 1636"/>
      <path d="M-300 1742 C 160 1718, 700 1728, 1180 1712"/>
      <path d="M-300 1860 C 200 1830, 760 1844, 1180 1826"/>
    </g>
    <ellipse cx="540" cy="1830" rx="620" ry="180" fill="#2A170E" opacity=".22"/>
    <ellipse cx="540" cy="2060" rx="720" ry="220" fill="#1E100A" opacity=".32"/>
    ${prints}
    ${straws}
    ${tufts}
    <g fill="#FFCE93" opacity=".18">
      <ellipse cx="240" cy="1700" rx="150" ry="26"/>
      <ellipse cx="860" cy="1760" rx="190" ry="30"/>
    </g>
  </g>`;

  /* ------------------------------------------------ primeiro plano -------- */
  const fore = `
  <g id="foreground" opacity=".94">
    <path d="M-320 2200 L-320 1860 q60 -46 116 -6 q30 22 22 66 q54 -40 110 -6 q40 24 34 70
             q60 -34 118 -2 q46 26 44 74 L 320 2200 Z" fill="#1B0E08"/>
    <path d="M1400 2200 L1400 1840 q-56 -40 -108 -4 q-28 22 -20 62 q-52 -34 -104 -2
             q-38 24 -32 68 q-56 -30 -110 0 L 900 2200 Z" fill="#1B0E08"/>
    <g stroke="#241208" stroke-width="7" fill="none" opacity=".8">
      <path d="M-40 1900 q20 -80 52 -120"/>
      <path d="M60 1936 q12 -62 42 -100"/>
      <path d="M980 1908 q-14 -66 -46 -110"/>
      <path d="M1060 1942 q-10 -54 -38 -92"/>
    </g>
    <g id="dustMotes"></g>
  </g>`;


/*
 * Personagens — construção em traço arredondado (membros em cápsula), sombreamento
 * em duas águas e luz de contorno. Origem nos pés; y negativo para cima.
 */
  /* ------------------------------------------------ peças ----------------- */
  const boot = `
    <path d="M-27 -88 L27 -88 L27 -46 C27 -36 33 -32 43 -30 C58 -27 66 -20 66 -9
             C66 0 60 5 51 5 L-32 5 C-41 5 -46 0 -46 -9 L-46 -31 C-46 -40 -40 -45 -33 -45
             C-28 -45 -27 -52 -27 -60 Z" fill="${g('bootG')}" stroke="#241208" stroke-width="3"/>
    <path d="M-27 -88 L27 -88 L27 -58 C6 -50 -14 -52 -27 -58 Z" fill="#8A5A33" opacity=".5"/>
    <path d="M-30 -44 L30 -44" stroke="#2A180D" stroke-width="3" opacity=".75"/>
    <path d="M-46 -8 C-46 2 -40 7 -30 7 L54 7 C62 7 68 2 68 -6 L68 4 C68 14 61 18 51 18
             L-32 18 C-43 18 -50 12 -50 3 Z" fill="#1A0E07"/>
    <path d="M-32 -84 q-9 4 -10 16" stroke="#FFDFAF" stroke-width="2.4" fill="none" opacity=".35"/>
    <path d="M30 -74 q9 3 9 12" stroke="#FFDFAF" stroke-width="2.2" fill="none" opacity=".28"/>
    <path d="M-20 -78 v22 M-2 -80 v24" stroke="#3A2414" stroke-width="2" opacity=".4" fill="none"/>`;

  const hand = (skin, ink, tone) => `
    <ellipse cx="0" cy="0" rx="19" ry="21" fill="${skin}" stroke="${ink}" stroke-width="2.6"/>
    <path d="M-19 -2 q-13 2 -14 12 q-1 10 10 11 q7 1 9 -6" fill="${skin}" stroke="${ink}" stroke-width="2.6"/>
    <path d="M-9 8 q9 5 18 1" stroke="${ink}" stroke-width="1.8" fill="none" opacity=".28"/>
    <path d="M-4 -14 q4 10 1 20 M6 -15 q3 9 1 18" stroke="${ink}" stroke-width="1.6" fill="none" opacity=".22"/>
    <path d="M-12 -12 q-4 8 -3 14" stroke="${tone}" stroke-width="2.4" fill="none" opacity=".5"/>`;

  const terere = `
    <g>
      <rect x="-22" y="-2" width="44" height="88" rx="11" fill="#7B4A26" stroke="#2B1A10" stroke-width="2.6"/>
      <rect x="-22" y="-2" width="15" height="88" rx="7" fill="#C08A4E" opacity=".45"/>
      <rect x="-22" y="-10" width="44" height="17" rx="7" fill="${g('steelG')}" stroke="#6E7A84" stroke-width="2.2"/>
      <ellipse cx="0" cy="1" rx="14" ry="5.5" fill="#5B3A1E" opacity=".85"/>
      <rect x="-8" y="-8" width="8" height="8" rx="2" fill="#DCEAF5" opacity=".8"/>
      <rect x="2" y="-6" width="7" height="7" rx="2" fill="#DCEAF5" opacity=".65"/>
      <path d="M-4 4 C -18 -32, -30 -64, -36 -92" stroke="${g('steelG')}" stroke-width="5.4" fill="none" stroke-linecap="round"/>
      <circle cx="-36" cy="-94" r="5.4" fill="#C9D2DA" stroke="#7C8791" stroke-width="1.4"/>
      <path d="M-16 22 q16 5 32 0" stroke="#6E4526" stroke-width="1.8" opacity=".45" fill="none"/>
    </g>`;

  const phone = `
    <g>
      <ellipse cx="2" cy="56" rx="54" ry="70" fill="#9FE8C0" opacity=".15"/>
      <rect x="-31" y="-8" width="62" height="118" rx="12" fill="${g('phoneG')}" stroke="#05080A" stroke-width="2.6"/>
      <rect x="-25" y="-2" width="50" height="106" rx="7" fill="${g('phoneScreenG')}"/>
      <rect x="-21" y="6" width="19" height="8" rx="2" fill="#C9F45A" opacity=".65"/>
      <rect x="-21" y="19" width="42" height="32" rx="4" fill="#2A4433"/>
      <path d="M-21 43 l12 -11 l10 7 l8 -5 l13 9 v6 h-43z" fill="#54795F" opacity=".65"/>
      <rect x="-21" y="56" width="32" height="5" rx="2.5" fill="#9DBBA6" opacity=".8"/>
      <rect x="-21" y="66" width="24" height="5" rx="2.5" fill="#6E8E78" opacity=".72"/>
      <rect x="-21" y="80" width="42" height="13" rx="4" fill="#C9F45A" opacity=".85"/>
      <rect x="-13" y="84" width="26" height="5" rx="2.5" fill="#22331F" opacity=".5"/>
    </g>`;


  /* ------------------------------------------------ corpo ----------------- */
  function body(o) {
    const id = o.id;
    const seam = o.shirt === 'plaid' ? '#7E2E16' : '#8FA9BF';
    const torsoFill = o.shirt === 'plaid' ? g('plaid') : g('denimG');
    return `
    <path d="M-17 -654 C -12 -646, 12 -646, 17 -654 L 15 -606 h-30 z" fill="${o.skinFlat}"
      stroke="#2A1510" stroke-width="2.2"/>
    <path d="M-16 -652 C -11 -645, 11 -645, 16 -652 L 15 -636 C 7 -630, -7 -630, -15 -636 Z"
      fill="${o.skinDark}" opacity=".42"/>
    <path d="M-13 -630 v22" stroke="#FFE3BC" stroke-width="4" fill="none" opacity=".14"/>
    <g id="${id}-legs">
      <g transform="translate(-46 -398) rotate(-1.6)">
        <path d="M0 0 L5 196" stroke="#2F4762" stroke-width="58" stroke-linecap="round" fill="none"/>
        <path d="M5 190 L9 316" stroke="#2F4762" stroke-width="47" stroke-linecap="round" fill="none"/>
        <path d="M-13 6 C -12 76, -8 150, -8 190" stroke="#1A2838" stroke-width="5" fill="none" opacity=".35"/>
        <path d="M-2 30 q12 8 16 2" stroke="#5B7C9C" stroke-width="4" fill="none" opacity=".3"/>
        <path d="M9 148 q13 6 15 -2" stroke="#5B7C9C" stroke-width="4" fill="none" opacity=".26"/>
        <path d="M-13 300 h46 v30 h-46 z" fill="#33506E" opacity=".5"/>
        <path d="M-13 300 h46" stroke="#16202E" stroke-width="3" opacity=".4"/>
        <g transform="translate(11 320) scale(-1 1)">${boot}</g>
      </g>
      <g transform="translate(48 -398) rotate(1.8)">
        <path d="M0 0 L-5 196" stroke="#2F4762" stroke-width="58" stroke-linecap="round" fill="none"/>
        <path d="M-5 190 L-9 316" stroke="#2F4762" stroke-width="47" stroke-linecap="round" fill="none"/>
        <path d="M13 6 C 12 76, 8 150, 8 190" stroke="#1A2838" stroke-width="5" fill="none" opacity=".3"/>
        <path d="M4 60 q-14 8 -16 2" stroke="#5B7C9C" stroke-width="4" fill="none" opacity=".26"/>
        <path d="M-9 148 q-13 6 -15 -2" stroke="#5B7C9C" stroke-width="4" fill="none" opacity=".22"/>
        <path d="M-33 300 h46 v30 h-46 z" fill="#33506E" opacity=".5"/>
        <path d="M-33 300 h46" stroke="#16202E" stroke-width="3" opacity=".4"/>
        <g transform="translate(-11 320)">${boot}</g>
      </g>
    </g>

    <path d="M0 -604 C -58 -604, -94 -594, -96 -566
             L -88 -470 C -86 -446, -84 -424, -82 -408
             L 82 -408 C 84 -424, 86 -446, 88 -470 L 96 -566
             C 94 -594, 58 -604, 0 -604 Z"
      fill="${torsoFill}" stroke="#2A1510" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M0 -604 C -58 -604, -94 -594, -96 -566 L -88 -470 C -86 -446, -84 -424, -82 -408
             L -6 -408 C -10 -470, -12 -540, 0 -604 Z" fill="#2A1409" opacity=".16"/>
    <path d="M0 -604 C 58 -604, 94 -594, 96 -566 L 88 -470 C 86 -446, 84 -424, 82 -408
             L 6 -408 C 10 -470, 12 -540, 0 -604 Z" fill="#FFD9A0" opacity=".12"/>
    <path d="M-92 -574 C -58 -592, 58 -592, 92 -574" stroke="${seam}" stroke-width="3" fill="none" opacity=".38"/>
    <path d="M-84 -462 C -50 -450, 50 -450, 84 -462" stroke="${seam}" stroke-width="2.6" fill="none" opacity=".26"/>

    <path d="M0 -612 L -34 -600 L -6 -556 L -52 -566 L -58 -598 C -30 -616, 30 -616, 58 -598
             L 52 -566 L 6 -556 L 34 -600 Z" fill="${o.collar}" stroke="#2A1510" stroke-width="2.8"
      stroke-linejoin="round"/>
    <path d="M-6 -556 L 0 -544 L 6 -556" fill="#2A1510" opacity=".5"/>

    <rect x="-10" y="-598" width="20" height="186" fill="${o.placket}" opacity=".4"/>
    <path d="M-10 -596 v182 M10 -596 v182" stroke="#2A1510" stroke-width="1.8" opacity=".22" fill="none"/>
    <g fill="${o.snap}">
      <circle cx="0" cy="-566" r="4.4"/><circle cx="0" cy="-524" r="4.4"/>
      <circle cx="0" cy="-482" r="4.4"/><circle cx="0" cy="-440" r="4.4"/>
    </g>
    <path d="M-80 -540 h48 v42 h-48 z" fill="${o.pocket}" stroke="#2A1510" stroke-width="2" opacity=".85"/>
    <path d="M-80 -540 h48 v12 h-48 z" fill="${o.pocketFlap}" stroke="#2A1510" stroke-width="2"/>
    <g stroke="${seam}" stroke-width="2.2" fill="none" opacity=".3">
      <path d="M-66 -500 q14 10 2 26"/><path d="M62 -484 q-12 14 2 26"/>
      <path d="M-40 -440 q16 8 30 2"/>
    </g>

    <path d="M-84 -420 h168 v34 h-168 z" fill="${g('leatherG')}" stroke="#2B1A0E" stroke-width="2.8"/>
    <path d="M-84 -420 h168 v8 h-168 z" fill="#B07A44" opacity=".4"/>
    <rect x="-19" y="-425" width="38" height="42" rx="6" fill="#C0A15A" stroke="#7E6128" stroke-width="2.2"/>
    <rect x="-10" y="-416" width="20" height="24" rx="3" fill="#8E7132"/>`;
  }


  /* ------------------------------------------------ chapéus -------------- */
  const strawHat = `
      <ellipse cx="0" cy="-132" rx="124" ry="27" fill="#6E4A24" opacity=".55"/>
      <ellipse cx="0" cy="-140" rx="124" ry="25" fill="${g('strawG')}" stroke="#5F3E1C" stroke-width="2.6"/>
      <path d="M-124 -140 C -70 -122, 70 -122, 124 -140" stroke="#8A6330" stroke-width="2.4" fill="none" opacity=".5"/>
      <path d="M-70 -144 C -68 -196, -34 -216, 0 -216 C 34 -216, 68 -196, 70 -144
               C 36 -130, -36 -130, -70 -144 Z" fill="${g('strawG')}" stroke="#5F3E1C" stroke-width="2.6"/>
      <path d="M-70 -144 C -68 -196, -34 -216, 0 -216 C 11 -216, 24 -212, 35 -205
               C 17 -208, 8 -178, 4 -144 Z" fill="#FFF0CC" opacity=".38"/>
      <path d="M-66 -166 h132 v14 C 66 -142, -66 -142, -66 -166 Z" fill="#4A3018"/>
      <rect x="-11" y="-170" width="22" height="21" rx="3" fill="#C9A24E" stroke="#7E6128" stroke-width="1.8"/>
      <rect x="-5.5" y="-165" width="11" height="10" rx="2" fill="#8E7132"/>
      <g stroke="#9A7338" stroke-width="1.8" opacity=".32" fill="none">
        <path d="M-48 -184 q48 16 96 0"/><path d="M-30 -200 q30 10 60 0"/>
        <path d="M-100 -138 q100 8 200 0"/>
      </g>
      <path d="M-124 -140 C -70 -122, 70 -122, 124 -140" stroke="#FFEBC2" stroke-width="2.6" fill="none" opacity=".55"/>
      <path d="M-104 -142 q-6 34 11 54" stroke="#5E3E1E" stroke-width="2.2" fill="none" opacity=".45"/>`;

  const feltHat = `
      <ellipse cx="0" cy="-128" rx="110" ry="22" fill="#241810" opacity=".5"/>
      <ellipse cx="0" cy="-136" rx="110" ry="20" fill="${g('feltG')}" stroke="#241710" stroke-width="2.6"/>
      <path d="M-110 -136 C -64 -120, 64 -120, 110 -136" stroke="#7E614B" stroke-width="2.2" fill="none" opacity=".38"/>
      <path d="M-58 -140 C -56 -186, -28 -204, 0 -204 C 28 -204, 56 -186, 58 -140
               C 30 -126, -30 -126, -58 -140 Z" fill="${g('feltG')}" stroke="#241710" stroke-width="2.6"/>
      <path d="M-58 -140 C -56 -186, -28 -204, 0 -204 C 9 -204, 22 -200, 31 -193
               C 13 -197, 8 -168, 4 -140 Z" fill="#8E7057" opacity=".33"/>
      <path d="M-5 -202 C -3 -180, -2 -158, 0 -140" stroke="#38261A" stroke-width="2.4" fill="none" opacity=".45"/>
      <path d="M-54 -158 h108 v11 C 54 -141, -54 -141, -54 -158 Z" fill="#2C1D13"/>
      <rect x="-9" y="-162" width="18" height="17" rx="3" fill="#B9BEC4" stroke="#70787F" stroke-width="1.8"/>
      <path d="M-110 -136 C -64 -120, 64 -120, 110 -136" stroke="#C4A98C" stroke-width="2.2" fill="none" opacity=".3"/>`;


  /* ------------------------------------------------ cabeça ---------------- */
  function head(o) {
    const id = o.id;
    const ink = '#2A1610';
    const skin = g(o.skinG);
    const dark = o.skinDark;
    return `
    <g id="${id}-head" transform="translate(0 -668)">
      <path d="M-54 -104 C -54 -136, -26 -152, 0 -152 C 26 -152, 54 -136, 54 -104
               C 54 -74, 48 -46, 36 -26 C 26 -8, 12 0, 0 0 C -12 0, -26 -8, -36 -26
               C -48 -46, -54 -74, -54 -104 Z" fill="${skin}" stroke="${ink}" stroke-width="3"/>
      <path d="M-54 -104 C -54 -136, -26 -152, 0 -152 C -16 -140, -26 -116, -28 -90
               C -30 -64, -38 -36, -48 -24 C -52 -50, -54 -78, -54 -104 Z" fill="${dark}" opacity=".26"/>
      <ellipse cx="-53" cy="-86" rx="10" ry="17" fill="${skin}" stroke="${ink}" stroke-width="2.6"/>
      <ellipse cx="53" cy="-86" rx="10" ry="17" fill="${skin}" stroke="${ink}" stroke-width="2.6"/>
      <path d="M-56 -79 q-4 8 2 13" stroke="${dark}" stroke-width="2.2" fill="none" opacity=".65"/>
      <path d="M56 -79 q4 8 -2 13" stroke="${dark}" stroke-width="2.2" fill="none" opacity=".65"/>
      <path d="M-54 -104 C -60 -80, -56 -56, -47 -46 L -43 -100 Z" fill="${o.hair}"/>
      <path d="M54 -104 C 60 -80, 56 -56, 47 -46 L 43 -100 Z" fill="${o.hair}"/>
      <path d="M-52 -116 C -32 -134, 32 -134, 52 -116 C 28 -126, -28 -126, -52 -116 Z" fill="${o.hair}"/>
      <path d="M-54 -108 C -30 -126, 30 -126, 54 -108 C 30 -116, -30 -116, -54 -108 Z" fill="#000" opacity=".12"/>

      <g id="${id}-eyes">
        <path d="M-42 -76 Q-26 -85 -10 -76 Q-26 -68 -42 -76 Z" fill="#FFF8EC" stroke="${ink}" stroke-width="2.4"/>
        <path d="M10 -76 Q26 -85 42 -76 Q26 -68 10 -76 Z" fill="#FFF8EC" stroke="${ink}" stroke-width="2.4"/>
        <g id="${id}-pupils">
          <circle cx="-26" cy="-76" r="6.4" fill="${o.iris}"/>
          <circle cx="26" cy="-76" r="6.4" fill="${o.iris}"/>
          <circle cx="-26" cy="-76" r="2.9" fill="#160E08"/>
          <circle cx="26" cy="-76" r="2.9" fill="#160E08"/>
          <circle cx="-23.8" cy="-78.6" r="1.9" fill="#FFFFFF" opacity=".95"/>
          <circle cx="28.2" cy="-78.6" r="1.9" fill="#FFFFFF" opacity=".95"/>
        </g>
        <ellipse id="${id}-lidL" cx="-26" cy="-88" rx="17" ry="0" fill="${o.skinFlat}"/>
        <ellipse id="${id}-lidR" cx="26" cy="-88" rx="17" ry="0" fill="${o.skinFlat}"/>
      </g>
      <path id="${id}-browL" d="M-43 -95 Q-26 -102 -10 -96" stroke="${o.brow}" stroke-width="${o.browW}"
        fill="none" stroke-linecap="round"/>
      <path id="${id}-browR" d="M10 -96 Q26 -102 43 -95" stroke="${o.brow}" stroke-width="${o.browW}"
        fill="none" stroke-linecap="round"/>
      <path d="M-3 -66 C 2 -60, 4 -54, 2 -49" stroke="${dark}" stroke-width="2.6" fill="none" opacity=".55"/>
      <path d="M-10 -48 q10 6 20 0" stroke="${ink}" stroke-width="2.2" fill="none" opacity=".7" stroke-linecap="round"/>
      <path d="M-6 -50 q6 3 11 0" stroke="${ink}" stroke-width="1.8" fill="none" opacity=".35"/>
      <path d="M0 -64 C 3 -58, 4 -52, 3 -48" stroke="#FFE3BC" stroke-width="2" fill="none" opacity=".35"/>
      <ellipse cx="-33" cy="-50" rx="13" ry="8" fill="${dark}" opacity=".12"/>
      <ellipse cx="33" cy="-50" rx="13" ry="8" fill="${dark}" opacity=".1"/>
      ${o.stache
        ? `<path d="M-22 -34 Q-11 -42 0 -35 Q11 -42 22 -34 Q11 -28 0 -31 Q-11 -28 -22 -34 Z"
             fill="${o.stacheColor}" stroke="#2A1B12" stroke-width="1.4"/>`
        : ''}
      <path id="${id}-mouthSmile" d="M-16 -24 Q0 -14 16 -24" stroke="#5A2418" stroke-width="4.2"
        fill="none" stroke-linecap="round" opacity="1"/>
      <path id="${id}-mouthTight" d="M-13 -24 Q0 -21 13 -24" stroke="#5A2418" stroke-width="3.8"
        fill="none" stroke-linecap="round" opacity="0"/>
      <ellipse id="${id}-mouthOpen" cx="0" cy="-21" rx="11" ry="2" fill="#4E1C14" stroke="#3E1C14" stroke-width="1.6"/>
      <ellipse id="${id}-tongue" cx="0" cy="-16" rx="6.5" ry="2" fill="#C8685C" opacity=".85"/>
      <path d="M-7 -8 q9 4 15 0" stroke="${dark}" stroke-width="2" fill="none" opacity=".2"/>
      ${o.stubble
        ? `<path d="M-46 -40 C -40 -6, -22 6, 0 6 C 22 6, 40 -6, 46 -40
             C 34 -14, 18 -6, 0 -6 C -18 -6, -34 -14, -46 -40 Z" fill="url(#stubble)" opacity=".42"/>`
        : ''}
      ${o.age
        ? `<g stroke="${dark}" stroke-width="1.8" fill="none" opacity=".38">
             <path d="M-48 -112 q12 -5 24 -2"/><path d="M-50 -103 q12 -4 22 -2"/>
             <path d="M40 -100 l9 -4 M40 -94 l10 -2"/>
             <path d="M-36 -34 q-7 8 -12 10"/><path d="M36 -34 q7 8 12 10"/>
           </g>`
        : ''}
      <path id="${id}-sweat" d="M50 -116 q8 11 3 18 q-9 4 -9 -5 q0 -7 6 -13z" fill="#A6E2F7"
        stroke="#7EC5E0" stroke-width="1.8" opacity="0"/>
      <path id="${id}-glow" d="M-50 -66 C -38 0, -12 12, 16 10 C 38 8, 50 -8, 52 -34
        C 38 2, 8 6, -14 -2 C -32 -9, -44 -34, -50 -66 Z" fill="#9FE8C0" opacity="0"/>
      ${o.hat === 'straw' ? strawHat : feltHat}
    </g>`;
  }


  /* ------------------------------------------------ personagem ------------ */
  function person(o) {
    const id = o.id;
    const ink = '#2A1610';
    const sleeve = o.shirt === 'plaid' ? C.terracotta : C.denim;
    const skin = g(o.skinG);
    const cuff = o.shirt === 'plaid' ? '#8B3A1F' : '#2A4460';
    const armB = `
      <g id="${id}-armB" transform="translate(-92 -600)">
        <path d="M0 -6 L0 96" stroke="#2A1510" stroke-width="50" stroke-linecap="round" fill="none"/>
        <path d="M0 -6 L0 96" stroke="${sleeve}" stroke-width="44" stroke-linecap="round" fill="none"/>
        <path d="M-16 -6 L-16 70" stroke="#000" stroke-width="10" stroke-linecap="round" fill="none" opacity=".12"/>
        <path d="M0 72 L0 94" stroke="${cuff}" stroke-width="50" stroke-linecap="round" fill="none"/>
        <path d="M0 72 L0 94" stroke="#2A1510" stroke-width="54" stroke-linecap="round" fill="none" opacity=".9"/>
        <path d="M0 72 L0 94" stroke="${cuff}" stroke-width="48" stroke-linecap="round" fill="none"/>
        <g id="${id}-foreB" transform="translate(0 96)">
          <circle cx="0" cy="0" r="21" fill="${sleeve}" stroke="#2A1510" stroke-width="3"/>
          <path d="M0 4 L0 98" stroke="#2A1510" stroke-width="42" stroke-linecap="round" fill="none"/>
          <path d="M0 4 L0 98" stroke="${o.skinFlat}" stroke-width="36" stroke-linecap="round" fill="none"/>
          <path d="M8 12 L8 92" stroke="${o.skinDark}" stroke-width="9" stroke-linecap="round" fill="none" opacity=".28"/>
          <g transform="translate(0 104)">
            ${o.accessoryB === 'phone' ? `<g id="${id}-phoneB" transform="translate(-4 8) rotate(9)" opacity="0">${phone}</g>` : ''}
            ${o.accessoryB === 'terere' ? `<g id="${id}-terereB" transform="translate(-2 12) rotate(-6)">${terere}</g>` : ''}
            ${hand(skin, ink, o.skinDark)}
          </g>
        </g>
      </g>`;
    const armF = `
      <g id="${id}-armF" transform="translate(92 -600)">
        <path d="M0 -6 L0 92" stroke="#2A1510" stroke-width="50" stroke-linecap="round" fill="none"/>
        <path d="M0 -6 L0 92" stroke="${sleeve}" stroke-width="44" stroke-linecap="round" fill="none"/>
        <path d="M-15 -6 L-15 66" stroke="#000" stroke-width="9" stroke-linecap="round" fill="none" opacity=".1"/>
        <path d="M0 68 L0 90" stroke="${cuff}" stroke-width="48" stroke-linecap="round" fill="none"/>
        <path d="M0 68 L0 90" stroke="#2A1510" stroke-width="52" stroke-linecap="round" fill="none"/>
        <path d="M0 68 L0 90" stroke="${cuff}" stroke-width="46" stroke-linecap="round" fill="none"/>
        <g id="${id}-foreF" transform="translate(0 92)">
          <path d="M-25 4 h50 v26 q-25 9 -50 0 z" fill="${cuff}" stroke="#2A1510" stroke-width="2.6"/>
          <circle cx="0" cy="0" r="20" fill="${sleeve}" stroke="#2A1510" stroke-width="3"/>
          <path d="M0 4 L0 100" stroke="#2A1510" stroke-width="40" stroke-linecap="round" fill="none"/>
          <path d="M0 4 L0 100" stroke="${o.skinFlat}" stroke-width="34" stroke-linecap="round" fill="none"/>
          <path d="M8 12 L8 94" stroke="${o.skinDark}" stroke-width="9" stroke-linecap="round" fill="none" opacity=".28"/>
          <g transform="translate(0 106)">
            ${o.accessory === 'terere' ? `<g id="${id}-terere" transform="translate(-2 12) rotate(7)">${terere}</g>` : ''}
            ${o.accessory === 'phone' ? `<g id="${id}-phone" transform="translate(4 6) rotate(-10)">${phone}</g>` : ''}
            ${hand(skin, ink, o.skinDark)}
          </g>
        </g>
      </g>`;
    return `
    <ellipse id="${id}-shadow" cx="0" cy="8" rx="152" ry="26" fill="${g('shadowG')}"/>
    <g id="${id}-root">
      ${body(o)}
      ${armB}
      ${armF}
      ${head(o)}
      <g id="${id}-rim" opacity=".5" fill="none" stroke-linecap="round">
        <path d="M60 -110 C 64 -80, 56 -44, 42 -22" stroke="#FFDCAE" stroke-width="4" opacity=".45"/>
        <path d="M96 -566 C 92 -500, 86 -440, 82 -412" stroke="#FFD9A6" stroke-width="4" opacity=".3"/>
      </g>
    </g>`;
  }

  /* ------------------------------------------------ elenco --------------- */
  const tiao = person({
    id: 'ta',
    skinG: 'taSkinG',
    skinFlat: C.taSkin,
    skinDark: C.taSkinDark,
    iris: '#4A3120',
    hair: '#241A12',
    brow: '#2E2118',
    browW: 7,
    shirt: 'denim',
    collar: '#4E6E8C',
    placket: '#2A4460',
    pocket: '#3B5C79',
    pocketFlap: '#4C6E8C',
    snap: '#C9D6E2',
    hat: 'felt',
    stubble: true,
    age: false,
    accessory: 'phone'
  });

  const nivaldo = person({
    id: 'nv',
    skinG: 'nvSkinG',
    skinFlat: C.nvSkin,
    skinDark: C.nvSkinDark,
    iris: '#3B2A1C',
    hair: '#3E3128',
    brow: '#4A4038',
    browW: 8.5,
    shirt: 'plaid',
    collar: '#C96A44',
    placket: '#8B3A1F',
    pocket: '#A8482A',
    pocketFlap: '#8B3A1F',
    snap: '#F0E0C0',
    hat: 'straw',
    stache: true,
    stacheColor: '#40342A',
    stubble: true,
    age: true,
    accessory: 'phone',
    accessoryB: 'terere'
  });

  return { defs, sky, hills, herd, dustBank, corral, ground, fore, tiao, nivaldo };
})();
