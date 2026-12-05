// Storybook-style SVG drawings: the kid figure (built from clothing layers),
// clothing item icons and weather icons. Everything is drawn in code so any
// combination of clothes composes automatically.

const O = '#3d2b1f'; // outline colour
const SW = 3; // outline width

export const SKINS = ['#fbd9b8', '#e0ac7e', '#8f5c3c']; // light, medium, dark
export const HAIRS = ['#3b2416', '#7a4a24', '#d9a441', '#1f1a17', '#b5522b'];
export const SHIRT_COLORS = ['#ffcf3f', '#ff8fb1', '#7ec8e3', '#9ad97a', '#c79bf2', '#ff9f5a'];
export const PANTS_COLORS = ['#4a6fa5', '#2f3b5c', '#8a8f98', '#c9a66b', '#5fae6e', '#3a3a3a'];
export const SWEAT_COLORS = ['#f08a4b', '#6c7a89', '#3f6fb5', '#c2456b', '#4f9a6a', '#e8c547'];
export const COAT_COLORS = ['#7b5cd6', '#2f4a8a', '#d94f4f', '#3f8f6b', '#ff8fb1', '#f2b632'];

export const COLORS = {
  sweatshirt: '#f08a4b',
  coat: '#7b5cd6',
  pants: '#4a6fa5',
  shorts: '#5fae6e',
  sneakers: '#e5534b',
  boots: '#f6c23e',
  sandals: '#a8703f',
  beanie: '#d94f70',
  gloves: '#d94f70',
  scarf: '#d94f70',
  cap: '#3fa7a0',
  umbrella: '#e5534b',
  bottle: '#8fd0f2',
  sunscreen: '#ffd166',
  backpack: '#e98a3c',
};

const lerp = (a, b, t) => a + (b - a) * t;

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = c(n >> 16), g = c((n >> 8) & 255), b = c(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// A limb/sleeve: thick round line with a darker outline line underneath.
function limb(x1, y1, x2, y2, w, color) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${O}" stroke-width="${w + SW * 2}" stroke-linecap="round"/>` +
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
}

function partial(x1, y1, x2, y2, frac, w, color) {
  return limb(x1, y1, lerp(x1, x2, frac), lerp(y1, y2, frac), w, color);
}

const shape = (d, fill, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const line = (d, color = O, w = SW, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

// Body geometry (viewBox -10 -60 270 470, centre x = 120)
const ARM_L = [92, 172, 70, 262];
const ARM_R = [148, 172, 170, 262];
const LEG_L = [108, 262, 105, 366];
const LEG_R = [132, 262, 135, 366];

const TORSO = {
  shirt: 'M84,168 Q86,152 106,148 L134,148 Q154,152 156,168 L152,270 Q120,278 88,270 Z',
  sweatshirt: 'M78,166 Q80,146 104,142 L136,142 Q160,146 162,166 L160,280 L80,280 Z',
  // puffer: much wider than the body, scalloped sides, reaches mid-thigh
  coat: 'M84,150 Q100,140 120,142 Q140,140 156,150 Q176,158 174,172 Q184,190 174,208 Q184,226 174,244 Q184,262 174,280 Q184,298 172,318 Q146,330 120,327 Q94,330 68,318 Q56,298 66,280 Q56,262 66,244 Q56,226 66,208 Q56,190 66,172 Q64,158 84,150 Z',
};

function drawShoes(kind, skin) {
  let s = '';
  for (const [x, flip] of [[104, -1], [136, 1]]) {
    const y = 378;
    if (kind === 'sneakers') {
      const c = COLORS.sneakers;
      s += shape(`M${x - 17},${y + 8} Q${x - 17},${y - 12} ${x},${y - 12} Q${x + 17},${y - 12} ${x + 17},${y + 8} Z`, c);
      s += shape(`M${x - 19},${y + 6} L${x + 19},${y + 6} Q${x + 19},${y + 13} ${x + 12},${y + 13} L${x - 12},${y + 13} Q${x - 19},${y + 13} ${x - 19},${y + 6} Z`, '#ffffff');
      s += line(`M${x - 6},${y - 4} L${x + 6},${y - 4} M${x - 6},${y + 1} L${x + 6},${y + 1}`, '#ffffff', 2.5);
    } else if (kind === 'sandals') {
      s += shape(`M${x - 13},${y + 6} Q${x - 13},${y - 12} ${x},${y - 12} Q${x + 13},${y - 12} ${x + 13},${y + 6} Z`, skin);
      s += shape(`M${x - 18},${y + 6} L${x + 18},${y + 6} Q${x + 18},${y + 13} ${x + 11},${y + 13} L${x - 11},${y + 13} Q${x - 18},${y + 13} ${x - 18},${y + 6} Z`, COLORS.sandals);
      s += line(`M${x - 13},${y - 4} L${x + 13},${y - 4} M${x - 12},${y + 2} L${x + 12},${y + 2}`, shade(COLORS.sandals, -0.1), 5);
    } else if (kind === 'boots') {
      const c = COLORS.boots;
      s += shape(`M${x - 15},${y - 46} L${x + 15},${y - 46} L${x + 15},${y - 6} Q${x + 15 + flip * 6},${y - 4} ${x + 18 * 1},${y + 6} L${x + 18},${y + 9} L${x - 18},${y + 9} L${x - 18},${y + 6} Q${x - 18},${y - 4} ${x - 15},${y - 8} Z`, c);
      s += shape(`M${x - 20},${y + 6} L${x + 20},${y + 6} L${x + 20},${y + 13} L${x - 20},${y + 13} Z`, '#5a4636');
      s += line(`M${x - 15},${y - 38} L${x + 15},${y - 38}`, shade(c, -0.15), 4);
      s += line(`M${x - 8},${y - 30} L${x - 8},${y - 10}`, '#fff8d6', 4, 'opacity="0.8"');
    }
  }
  return s;
}

const circ = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${O}" stroke-width="${SW}"/>`;

// hair styles: 'short', 'curly', 'long'
function backHair(style, hair) {
  if (style === 'long') {
    return shape('M64,98 Q58,34 120,32 Q182,34 176,98 L182,176 Q168,190 152,172 L152,120 L88,120 L88,172 Q72,190 58,176 Z', hair);
  }
  if (style === 'curly') {
    // volume behind the ears
    return [[62, 96], [178, 96], [64, 120], [176, 120], [74, 138], [166, 138]].map(([x, y]) => circ(x, y, 15, hair)).join('');
  }
  return '';
}

function frontHair(style, hair, covered, bow) {
  if (style === 'curly') {
    if (covered) return [[66, 98], [174, 98], [70, 118], [170, 118]].map(([x, y]) => circ(x, y, 12, hair)).join('');
    let s = shape('M66,96 Q62,40 120,38 Q178,40 174,96 Q120,70 66,96 Z', hair);
    for (let a = -172; a <= -8; a += 16.4) {
      const r = (a * Math.PI) / 180;
      s += circ(120 + Math.cos(r) * 50, 94 + Math.sin(r) * 52, 14, hair);
    }
    for (let x = 84; x <= 156; x += 18) s += circ(x, 70 + Math.abs(x - 120) * 0.12, 11, hair);
    return s;
  }
  if (covered) {
    return style === 'long'
      ? shape('M70,84 Q66,112 72,128 L80,128 Q78,104 84,86 Z', hair) + shape('M170,84 Q174,112 168,128 L160,128 Q162,104 156,86 Z', hair)
      : '';
  }
  if (style === 'long') {
    let s = shape('M66,100 Q60,36 120,34 Q180,36 174,100 Q168,72 150,62 Q140,80 118,74 Q98,84 82,70 Q70,80 66,100 Z', hair);
    if (bow) {
      s += shape('M150,52 L166,42 L168,62 Z', '#ff6b9a') + shape('M150,52 L136,40 L134,60 Z', '#ff6b9a') +
        `<circle cx="150" cy="52" r="5" fill="#ff6b9a" stroke="${O}" stroke-width="${SW}"/>`;
    }
    return s;
  }
  return shape('M68,96 Q64,38 120,36 Q176,38 172,96 Q164,74 146,68 Q136,82 118,74 Q100,84 86,72 Q74,80 68,96 Z', hair);
}

export const hairStyleOf = (child) => child.hairStyle || (child.look === 'girl' ? 'long' : 'short');

function face(skin, mood) {
  let s = '';
  s += `<circle cx="68" cy="106" r="11" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>`;
  s += `<circle cx="172" cy="106" r="11" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>`;
  s += `<circle cx="120" cy="98" r="52" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>`;
  // eyes
  s += `<ellipse cx="102" cy="104" rx="5.5" ry="7.5" fill="${O}"/><ellipse cx="138" cy="104" rx="5.5" ry="7.5" fill="${O}"/>`;
  s += `<circle cx="104" cy="101" r="2" fill="#fff"/><circle cx="140" cy="101" r="2" fill="#fff"/>`;
  // brows
  s += line('M94,90 Q101,86 108,89') + line('M132,89 Q139,86 146,90');
  // cheeks
  const cheek = mood === 'cold' ? '#ff6f7d' : '#ff9a9a';
  const op = mood === 'cold' ? 0.75 : 0.5;
  s += `<ellipse cx="90" cy="120" rx="9" ry="6" fill="${cheek}" opacity="${op}"/><ellipse cx="150" cy="120" rx="9" ry="6" fill="${cheek}" opacity="${op}"/>`;
  // nose + smile
  s += line('M119,110 Q122,114 119,117', shade(skin, -0.3), 2.5);
  s += shape('M106,124 Q120,140 134,124 Q120,130 106,124 Z', '#c2453f');
  if (mood === 'hot') {
    s += shape('M164,66 Q172,78 168,84 Q160,86 160,78 Q160,72 164,66 Z', '#8fd0f2');
  }
  if (mood === 'cold') {
    s += `<g opacity="0.85" fill="#ffffff" stroke="#b9d4ee" stroke-width="2"><circle cx="152" cy="136" r="7"/><circle cx="164" cy="132" r="9"/><circle cx="178" cy="128" r="6"/></g>`;
  }
  return s;
}

function drawTop(kind, color, look) {
  let s = shape(TORSO.shirt, color);
  if (kind === 'longsleeve') {
    // stripes
    for (let y = 172; y < 268; y += 16) {
      const half = lerp(35, 32, (y - 168) / 100);
      s += line(`M${120 - half + 1},${y} L${120 + half - 1},${y}`, shade(color, 0.22), 6);
    }
    s += `<path d="${TORSO.shirt}" fill="none" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  } else {
    // tee motif
    s += look === 'girl'
      ? shape('M120,224 Q100,206 106,196 Q112,186 120,196 Q128,186 134,196 Q140,206 120,224 Z', '#ffffff')
      : shape('M120,186 L126,200 L141,201 L129,210 L133,225 L120,216 L107,225 L111,210 L99,201 L114,200 Z', '#ffffff');
  }
  return s;
}

function drawSweatshirt(hood = true, c = COLORS.sweatshirt) {
  let ticks = '';
  for (let x = 86; x <= 154; x += 8) ticks += `M${x},282 L${x},292 `;
  return shape(TORSO.sweatshirt, c) +
    // ribbed hem band
    shape('M80,278 L160,278 L158,294 Q120,300 82,294 Z', shade(c, -0.15)) + line(ticks, shade(c, -0.3), 2) +
    // big kangaroo pocket
    shape('M96,226 L144,226 L152,266 L88,266 Z', shade(c, -0.08)) +
    (hood
      // hood resting on the shoulders behind the neck (the head covers its top)
      ? shape('M76,174 Q66,130 98,122 L142,122 Q174,130 164,174 Q120,190 76,174 Z', c) +
        shape('M90,168 Q84,138 106,132 L134,132 Q156,138 150,168 Q120,180 90,168 Z', shade(c, -0.18))
      : '') +
    // drawstrings
    line('M112,170 L109,202 M128,170 L131,202', '#ffffff', 4) +
    `<circle cx="109" cy="204" r="3.5" fill="#ffffff" stroke="${O}" stroke-width="2"/><circle cx="131" cy="204" r="3.5" fill="#ffffff" stroke="${O}" stroke-width="2"/>`;
}

function drawCoat(c = COLORS.coat) {
  let s = shape(TORSO.coat, c);
  // puffy bands: highlight arc at the top of each band, seam at the bottom
  for (const y of [184, 220, 256, 292]) s += line(`M${80},${y} Q120,${y - 8} ${160},${y}`, shade(c, 0.28), 5, 'opacity="0.7"');
  for (const y of [208, 244, 280]) s += line(`M68,${y} Q120,${y + 10} 172,${y}`, shade(c, -0.22), 3);
  s += line('M120,152 L120,326', shade(c, -0.32), 3);
  s += shape('M115,176 L125,176 L125,190 L115,190 Z', '#e9e4ff');
  s += shape('M80,262 L106,262 L106,274 L80,274 Z', shade(c, -0.1));
  s += shape('M134,262 L160,262 L160,274 L134,274 Z', shade(c, -0.1));
  // fur collar
  for (let x = 88; x <= 152; x += 8) {
    const t = (x - 120) / 32;
    s += `<circle cx="${x}" cy="${(140 + 12 * (1 - t * t)).toFixed(1)}" r="9" fill="#f7f3ea" stroke="${O}" stroke-width="2.5"/>`;
  }
  return s;
}

function drawScarf() {
  const c = COLORS.scarf;
  return shape('M130,156 L146,232 L128,236 L118,160 Z', c) +
    line('M124,196 L141,193 M126,210 L143,207', '#ffffff', 3) +
    line('M131,237 L130,246 M137,236 L137,245 M143,234 L144,243', c, 3) +
    shape('M92,138 Q120,156 148,138 L150,160 Q120,180 90,160 Z', c) +
    line('M100,148 L101,164 M113,153 L113,170 M127,153 L127,170 M140,148 L139,164', '#ffffff', 3);
}

function drawBeanie() {
  const c = COLORS.beanie;
  return shape('M64,88 Q62,30 120,28 Q178,30 176,88 Z', c) +
    line('M90,44 L88,86 M120,32 L120,86 M150,44 L152,86', shade(c, -0.12), 3) +
    shape('M60,80 Q120,70 180,80 L180,96 Q120,86 60,96 Z', shade(c, -0.12)) +
    `<circle cx="120" cy="24" r="13" fill="#ffffff" stroke="${O}" stroke-width="${SW}"/>`;
}

function drawCap() {
  const c = COLORS.cap;
  return shape('M136,76 Q196,70 208,86 Q194,98 136,90 Z', shade(c, -0.12)) +
    shape('M68,84 Q70,32 120,30 Q170,32 172,84 Q120,76 68,84 Z', c) +
    `<circle cx="120" cy="30" r="5" fill="${shade(c, -0.2)}" stroke="${O}" stroke-width="2"/>`;
}

function drawUmbrellaShaft(hx = 170) {
  return line(`M178,-22 L${hx},276`, O, 7) + line(`M178,-22 L${hx},276`, '#8a6a4f', 3.5) +
    line(`M${hx},276 Q${hx},290 ${hx - 12},288`, O, 6) + line(`M${hx},276 Q${hx},290 ${hx - 12},288`, '#8a6a4f', 3);
}

function drawUmbrellaCanopy() {
  const c = COLORS.umbrella;
  const d = 'M98,2 Q178,-84 258,2 Q238,-12 218,2 Q198,-12 178,2 Q158,-12 138,2 Q118,-12 98,2 Z';
  return line('M178,-50 L178,-62', O, 5) +
    shape(d, c) +
    line('M178,-40 Q156,-24 138,2 M178,-40 Q200,-24 218,2', shade(c, -0.15), 3) +
    shape('M178,-42 Q190,-30 198,-12 Q188,-20 178,-14 Z', shade(c, 0.25), 'stroke-width="0"');
}

function drawBottle() {
  return shape('M36,336 L58,336 L60,346 L60,390 Q60,394 56,394 L38,394 Q34,394 34,390 L34,346 Z', '#dff3fb') +
    shape('M35,360 L59,360 L59,390 Q59,393 56,393 L38,393 Q35,393 35,390 Z', COLORS.bottle, 'stroke-width="0"') +
    `<path d="M36,336 L58,336 L60,346 L60,390 Q60,394 56,394 L38,394 Q34,394 34,390 L34,346 Z" fill="none" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    shape('M40,324 L54,324 L54,336 L40,336 Z', '#3fa7a0');
}


// ---------- toddler (look: 'baby') ----------
// Same viewBox as the kid, but toddler proportions: a big head, a round body
// with a nappy bump, short chubby limbs, and baby versions of the clothes
// (bodysuit, booties, mittens, a sun hat instead of a cap). Babies don't hold
// umbrellas or wear scarves.
export const isBaby = (child) => child.look === 'baby';

const B_ARM_L = [90, 196, 54, 254];
const B_ARM_R = [150, 196, 186, 254];
const B_LEG_L = [100, 318, 98, 358];
const B_LEG_R = [140, 318, 142, 358];
const B_BODY = 'M84,180 Q120,166 156,180 Q186,230 178,294 Q120,310 62,294 Q54,230 84,180 Z';
const B_SWEAT = 'M82,178 Q120,164 158,178 Q184,226 178,298 Q120,314 62,298 Q56,226 82,178 Z';
const B_COAT = 'M80,176 Q120,160 160,176 Q186,192 180,214 Q192,236 180,256 Q192,278 178,300 Q120,322 62,300 Q48,278 60,256 Q48,236 60,214 Q54,192 80,176 Z';
const B_SEAT = 'M62,272 L178,272 Q190,328 146,332 L94,332 Q50,328 62,272 Z';

function babyFace(skin, mood) {
  let s = '';
  s += circ(50, 122, 13, skin) + circ(190, 122, 13, skin);
  s += `<circle cx="120" cy="112" r="72" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>`;
  // big low-set eyes
  s += `<ellipse cx="97" cy="126" rx="7.5" ry="9.5" fill="${O}"/><ellipse cx="143" cy="126" rx="7.5" ry="9.5" fill="${O}"/>`;
  s += `<circle cx="100" cy="122" r="3" fill="#fff"/><circle cx="146" cy="122" r="3" fill="#fff"/>`;
  s += line('M90,108 Q97,104 104,107', O, 2.5) + line('M136,107 Q143,104 150,108', O, 2.5);
  const cheek = mood === 'cold' ? '#ff6f7d' : '#ff9a9a';
  s += `<ellipse cx="80" cy="146" rx="11" ry="7" fill="${cheek}" opacity="${mood === 'cold' ? 0.75 : 0.55}"/>` +
    `<ellipse cx="160" cy="146" rx="11" ry="7" fill="${cheek}" opacity="${mood === 'cold' ? 0.75 : 0.55}"/>`;
  s += `<ellipse cx="120" cy="140" rx="4" ry="3" fill="${shade(skin, -0.18)}"/>`;
  s += shape('M110,152 Q120,162 130,152 Q120,156 110,152 Z', '#c2453f');
  if (mood === 'hot') s += shape('M172,74 Q180,86 176,92 Q168,94 168,86 Q168,80 172,74 Z', '#8fd0f2');
  if (mood === 'cold') s += `<g opacity="0.85" fill="#ffffff" stroke="#b9d4ee" stroke-width="2"><circle cx="150" cy="168" r="6"/><circle cx="161" cy="164" r="8"/><circle cx="174" cy="160" r="5"/></g>`;
  return s;
}

function babyHair(style, hair, girl) {
  let s = '';
  if (style === 'curly') {
    for (const [x, y] of [[96, 50], [112, 42], [128, 42], [144, 50], [120, 54]]) s += circ(x, y, 11, hair);
  } else {
    // a little curl on top
    s += shape('M112,46 Q108,22 128,22 Q144,24 140,38 Q136,30 128,32 Q122,34 124,46 Z', hair);
  }
  if (style === 'long') {
    // two tiny pigtails
    s += circ(60, 66, 10, hair) + circ(180, 66, 10, hair) + circ(68, 74, 4, '#ff6b9a') + circ(172, 74, 4, '#ff6b9a');
  }
  if (girl) {
    s += shape('M140,52 L156,42 L158,62 Z', '#ff6b9a') + shape('M140,52 L126,42 L124,62 Z', '#ff6b9a') +
      `<circle cx="140" cy="52" r="5" fill="#ff6b9a" stroke="${O}" stroke-width="${SW}"/>`;
  }
  return s;
}

function babyFeet(kind, skin) {
  let s = '';
  for (const x of [100, 140]) {
    const y = 374;
    if (kind === 'boots') {
      s += shape(`M${x - 15},${y - 34} L${x + 15},${y - 34} L${x + 16},${y + 4} L${x + 19},${y + 10} L${x - 19},${y + 10} L${x - 16},${y + 4} Z`, COLORS.boots);
      s += line(`M${x - 15},${y - 26} L${x + 15},${y - 26}`, shade(COLORS.boots, -0.15), 4);
    } else if (kind === 'sandals') {
      s += `<ellipse cx="${x}" cy="${y}" rx="18" ry="11" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>`;
      s += line(`M${x - 15},${y - 2} L${x + 15},${y - 2}`, COLORS.sandals, 6);
      s += shape(`M${x - 20},${y + 6} L${x + 20},${y + 6} L${x + 20},${y + 12} L${x - 20},${y + 12} Z`, COLORS.sandals);
    } else {
      // soft booties
      s += `<ellipse cx="${x}" cy="${y}" rx="20" ry="13" fill="${COLORS.sneakers}" stroke="${O}" stroke-width="${SW}"/>`;
      s += line(`M${x - 13},${y - 8} Q${x},${y - 14} ${x + 13},${y - 8}`, '#ffffff', 4);
      s += `<circle cx="${x}" cy="${y - 1}" r="3.5" fill="#ffffff" stroke="${O}" stroke-width="2"/>`;
    }
  }
  return s;
}

// a kid's chosen colour for a garment (undefined for items with a fixed colour):
// long sleeves fall back to the T-shirt colour, pants/shorts/coat to the default
export function colorOf(child, item) {
  if (!child) return undefined;
  if (item === 'tee') return child.color || SHIRT_COLORS[0];
  if (item === 'longsleeve') return child.color2 || child.color || SHIRT_COLORS[0];
  if (item === 'pants' || item === 'shorts') return child.pants || COLORS[item];
  if (item === 'coat') return child.coat || COLORS.coat;
  if (item === 'sweatshirt') return child.sweat || COLORS.sweatshirt;
  return undefined;
}

function drawBaby(child, outfit, opts) {
  const skin = SKINS[Math.min(child.skin ?? 0, SKINS.length - 1)];
  const hair = HAIRS[child.hair] ?? HAIRS[0];
  const shirtColor = colorOf(child, outfit.shirt);
  const layers = outfit.layers || [];
  const acc = outfit.acc || [];
  const has = (k) => layers.includes(k) || acc.includes(k);
  const coatC = colorOf(child, 'coat');
  const sweatC = colorOf(child, 'sweatshirt');
  const mood = opts.mood || 'ok';
  const girl = false; // toddlers: no hairstyle choice, one look
  let s = `<ellipse cx="120" cy="394" rx="70" ry="10" fill="#000" opacity="0.08"/>`;

  // hood resting behind the head
  if (has('sweatshirt') && !has('coat')) s += shape('M66,196 Q56,150 92,140 L148,140 Q184,150 174,196 Q120,214 66,196 Z', sweatC);

  // legs, bottoms, feet
  s += limb(...B_LEG_L, 36, skin) + limb(...B_LEG_R, 36, skin);
  const shorts = outfit.bottom === 'shorts';
  const bc = colorOf(child, outfit.bottom);
  s += partial(...B_LEG_L, shorts ? 0.3 : 0.92, 42, bc) + partial(...B_LEG_R, shorts ? 0.3 : 0.92, 42, bc);
  s += shape(B_SEAT, bc); // round nappy bump under the bottoms
  s += babyFeet(outfit.shoes, skin);

  // arms + sleeves
  const seg = (arm, f0, f1, w, c) => {
    const [x1, y1, x2, y2] = arm;
    return limb(lerp(x1, x2, f0), lerp(y1, y2, f0), lerp(x1, x2, f1), lerp(y1, y2, f1), w, c);
  };
  for (const arm of [B_ARM_L, B_ARM_R]) {
    s += limb(...arm, 24, skin);
    s += partial(...arm, outfit.shirt === 'tee' ? 0.32 : 0.84, 26, shirtColor);
    if (has('sweatshirt')) s += partial(...arm, 0.8, 32, sweatC) + seg(arm, 0.78, 0.88, 35, shade(sweatC, -0.15));
    if (has('coat')) for (const [f0, f1] of [[0, 0.4], [0.34, 0.72], [0.64, 0.92]]) s += seg(arm, f0, f1, 42, coatC);
    const [, , hx, hy] = arm;
    s += has('gloves')
      ? `<ellipse cx="${hx}" cy="${hy + 4}" rx="16" ry="18" fill="${COLORS.gloves}" stroke="${O}" stroke-width="${SW}"/>` +
        shape(`M${hx - 15},${hy - 10} L${hx + 15},${hy - 10} L${hx + 15},${hy - 3} L${hx - 15},${hy - 3} Z`, '#ffffff')
      : `<circle cx="${hx}" cy="${hy + 2}" r="13" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>`;
  }

  // body: bodysuit, then hoodie / puffer
  s += shape(B_BODY, shirtColor);
  if (outfit.shirt === 'longsleeve') {
    for (let y = 196; y < 290; y += 16) s += line(`M80,${y} L160,${y}`, shade(shirtColor, 0.22), 6);
    s += `<path d="${B_BODY}" fill="none" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  } else {
    // little heart / star motif
    s += girl
      ? shape('M120,246 Q102,230 108,220 Q114,212 120,222 Q126,212 132,220 Q138,230 120,246 Z', '#ffffff')
      : shape('M120,210 L125,222 L138,223 L128,231 L131,244 L120,236 L109,244 L112,231 L102,223 L115,222 Z', '#ffffff');
  }
  if (has('sweatshirt')) {
    s += shape(B_SWEAT, sweatC) +
      shape('M98,240 L142,240 L150,274 L90,274 Z', shade(sweatC, -0.08)) +
      line('M112,184 L110,212 M128,184 L130,212', '#ffffff', 4);
  }
  if (has('coat')) {
    const c = coatC;
    s += shape(B_COAT, c);
    for (const y of [214, 256]) s += line(`M62,${y} Q120,${y + 10} 178,${y}`, shade(c, -0.22), 3);
    for (const y of [196, 236, 278]) s += line(`M84,${y} Q120,${y - 8} 156,${y}`, shade(c, 0.28), 5, 'opacity="0.7"');
    s += line('M120,170 L120,314', shade(c, -0.32), 3);
  }
  if (!has('sweatshirt') && !has('coat')) s += shape('M106,178 Q120,190 134,178 Z', skin);

  // head
  s += babyFace(skin, mood);
  if (has('beanie')) {
    const c = COLORS.beanie;
    s += shape('M48,108 Q46,34 120,32 Q194,34 192,108 Z', c) +
      line('M90,44 L86,102 M120,36 L120,102 M150,44 L154,102', shade(c, -0.12), 3) +
      shape('M44,98 Q120,86 196,98 L196,116 Q120,104 44,116 Z', shade(c, -0.12)) +
      `<circle cx="120" cy="28" r="14" fill="#ffffff" stroke="${O}" stroke-width="${SW}"/>`;
  } else if (has('cap')) {
    // baby sun hat: soft crown + wide floppy brim
    const c = COLORS.cap;
    s += shape('M58,80 Q60,30 120,28 Q180,30 182,80 Z', c) +
      shape('M22,84 Q120,58 218,84 Q226,100 204,100 Q120,82 36,100 Q14,100 22,84 Z', shade(c, -0.1)) +
      line('M60,76 Q120,66 180,76', shade(c, -0.25), 3);
  } else {
    s += babyHair('short', hair, false);
  }

  const tall = opts.tall ?? has('umbrella');
  const vb = tall ? '-10 -66 270 470' : '-10 -6 270 410';
  return `<svg class="kid-svg${tall ? ' tall' : ''}" viewBox="${vb}" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" role="img">${s}</svg>`;
}

/**
 * Draw the kid wearing an outfit.
 * child: { look: 'boy'|'girl'|'baby', skin, hair, color, color2?, pants?, sweat?, coat? }
 * outfit: { shirt, bottom, shoes, layers: [], acc: [] }
 */
export function drawKid(child, outfit, opts = {}) {
  if (isBaby(child)) return drawBaby(child, outfit, opts);
  const skin = SKINS[Math.min(child.skin ?? 0, SKINS.length - 1)];
  const hair = HAIRS[child.hair] ?? HAIRS[0];
  const shirtColor = colorOf(child, outfit.shirt);
  const layers = outfit.layers || [];
  const acc = outfit.acc || [];
  const has = (k) => layers.includes(k) || acc.includes(k);
  const coatC = colorOf(child, 'coat');
  const sweatC = colorOf(child, 'sweatshirt');
  const mood = opts.mood || 'ok';

  let s = '';
  // ground shadow
  s += `<ellipse cx="120" cy="394" rx="78" ry="10" fill="#000" opacity="0.08"/>`;
  if (opts.bottle) s += drawBottle();

  // puffy coat sleeves can't hang straight: splay the arms a little
  const spread = has('coat') ? 20 : 0;
  const arms = [[ARM_L[0], ARM_L[1], ARM_L[2] - spread, ARM_L[3]], [ARM_R[0], ARM_R[1], ARM_R[2] + spread, ARM_R[3]]];
  if (has('umbrella')) s += drawUmbrellaShaft(arms[1][2]);
  const style = hairStyleOf(child);
  s += backHair(style, hair);

  // legs + bottoms
  s += limb(...LEG_L, 24, skin) + limb(...LEG_R, 24, skin);
  const bc = colorOf(child, outfit.bottom);
  const shorts = outfit.bottom === 'shorts';
  const bf = shorts ? 0.38 : 0.94;
  const bw = shorts ? 36 : 30;
  s += partial(...LEG_L, bf, bw, bc) + partial(...LEG_R, bf, bw, bc);
  if (shorts) s += line('M90,304 L122,304 M118,304 L150,304', shade(bc, -0.25), 4);
  s += shape('M88,252 L152,252 L154,286 Q120,292 86,286 Z', bc);
  s += line('M120,262 L120,290', shade(bc, -0.2), 3);
  s += drawShoes(outfit.shoes, skin);

  // arms: skin, then sleeves from inner to outer layer
  const seg = (arm, f0, f1, w, c) => {
    const [x1, y1, x2, y2] = arm;
    return limb(lerp(x1, x2, f0), lerp(y1, y2, f0), lerp(x1, x2, f1), lerp(y1, y2, f1), w, c);
  };
  arms.forEach((arm, side) => {
    s += limb(...arm, 20, skin);
    s += partial(...arm, outfit.shirt === 'tee' ? 0.3 : 0.86, 21, shirtColor);
    if (has('sweatshirt')) {
      s += partial(...arm, 0.8, 28, sweatC);
      s += seg(arm, 0.78, 0.88, 31, shade(sweatC, -0.15)); // ribbed cuff
    }
    if (has('coat')) {
      // stacked round segments → puffy "sausage" sleeve
      for (const [f0, f1] of [[0, 0.36], [0.3, 0.64], [0.58, 0.9]]) s += seg(arm, f0, f1, 40, coatC);
    }
    const [, , hx, hy] = arm;
    if (has('gloves')) {
      const tx = side === 0 ? hx + 12 : hx - 12;
      s += `<ellipse cx="${tx}" cy="${hy - 2}" rx="7" ry="8" fill="${COLORS.gloves}" stroke="${O}" stroke-width="${SW}"/>`;
      s += `<ellipse cx="${hx}" cy="${hy + 4}" rx="14" ry="17" fill="${COLORS.gloves}" stroke="${O}" stroke-width="${SW}"/>`;
      s += shape(`M${hx - 14},${hy - 12} L${hx + 14},${hy - 12} L${hx + 14},${hy - 4} L${hx - 14},${hy - 4} Z`, '#ffffff');
    } else {
      s += `<circle cx="${hx}" cy="${hy + 2}" r="11.5" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>`;
    }
  });

  // neck + torso layers
  s += shape('M109,128 L131,128 L131,160 L109,160 Z', skin);
  s += drawTop(outfit.shirt, shirtColor, child.look);
  if (!has('sweatshirt') && !has('coat')) s += shape('M106,148 Q120,166 134,148 Z', skin);
  if (has('sweatshirt')) s += drawSweatshirt(!has('coat'), sweatC);
  if (has('coat')) s += drawCoat(coatC);
  if (has('scarf')) s += drawScarf();

  // head
  // younger kids get a slightly bigger head, older a slightly smaller one
  const age = child.age ?? 6;
  const k = age <= 5 ? 1.1 : age >= 9 ? 0.95 : 1;
  s += `<g transform="translate(120 128) scale(${k}) translate(-120 -128)">`;
  s += face(skin, mood);
  const hat = has('beanie') ? 'beanie' : has('cap') ? 'cap' : null;
  s += frontHair(style, hair, !!hat, child.look === 'girl');
  if (hat === 'beanie') s += drawBeanie();
  if (hat === 'cap') s += drawCap();
  s += '</g>';

  if (has('umbrella')) s += drawUmbrellaCanopy();

  // leave room above the head only when an umbrella is drawn (opts.tall keeps
  // all figures of one kid at the same scale)
  const tall = opts.tall ?? has('umbrella');
  const vb = tall ? '-10 -66 270 470' : '-10 -6 270 410';
  return `<svg class="kid-svg${tall ? ' tall' : ''}" viewBox="${vb}" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" role="img">${s}</svg>`;
}

// ---------- item icons (viewBox 0 0 100 100) ----------

const ICONS = {
  tee: (c = SHIRT_COLORS[0]) => shape('M30,22 L42,16 Q50,26 58,16 L70,22 L88,38 L77,50 L68,43 L68,86 L32,86 L32,43 L23,50 L12,38 Z', c) +
    shape('M50,44 L53,51 L60,51 L54,56 L56,63 L50,59 L44,63 L46,56 L40,51 L47,51 Z', '#fff'),
  longsleeve: (c = SHIRT_COLORS[0]) => shape('M32,18 L42,14 Q50,24 58,14 L68,18 L86,66 L75,70 L67,42 L67,88 L33,88 L33,42 L25,70 L14,66 Z', c) +
    line('M35,50 L65,50 M35,62 L65,62 M35,74 L65,74', shade(c, 0.22), 5) +
    `<path d="M32,18 L42,14 Q50,24 58,14 L68,18 L86,66 L75,70 L67,42 L67,88 L33,88 L33,42 L25,70 L14,66 Z" fill="none" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>`,
  sweatshirt: (c = COLORS.sweatshirt) => shape('M30,26 Q24,2 50,2 Q76,2 70,26 Q50,36 30,26 Z', c) +
    shape('M37,23 Q35,9 50,9 Q65,9 63,23 Q50,30 37,23 Z', shade(c, -0.2)) +
    shape('M29,18 L42,13 Q50,22 58,13 L71,18 L88,66 L76,70 L69,44 L69,84 L31,84 L31,44 L24,70 L12,66 Z', c) +
    shape('M31,82 L69,82 L69,92 L31,92 Z', shade(c, -0.15)) +
    shape('M76,68 L88,64 L91,73 L79,77 Z', shade(c, -0.15)) +
    shape('M24,68 L12,64 L9,73 L21,77 Z', shade(c, -0.15)) +
    shape('M38,58 L62,58 L65,76 L35,76 Z', shade(c, -0.08)) +
    line('M45,26 L44,44 M55,26 L56,44', '#ffffff', 3),
  coat: (c = COLORS.coat) => {
    let s = '';
    for (const [x1, x2] of [[26, 13], [74, 87]]) {
      s += limb(x1, 24, lerp(x1, x2, 0.5), 50, 17, c) + limb(lerp(x1, x2, 0.45), 46, x2, 76, 17, c);
    }
    s += shape('M30,12 Q50,20 70,12 Q84,14 81,28 Q88,38 81,48 Q88,58 81,68 Q88,80 80,92 Q50,100 20,92 Q12,80 19,68 Q12,58 19,48 Q12,38 19,28 Q16,14 30,12 Z', c);
    for (const y of [40, 60, 79]) s += line(`M19,${y} Q50,${y + 6} 81,${y}`, shade(c, -0.22), 2.5);
    for (const y of [26, 46, 66]) s += line(`M28,${y} Q50,${y - 4} 72,${y}`, shade(c, 0.28), 3.5, 'opacity="0.7"');
    s += line('M50,18 L50,96', shade(c, -0.32), 2.5);
    for (let x = 34; x <= 66; x += 8) s += `<circle cx="${x}" cy="${(12 + 7 * (1 - ((x - 50) / 16) ** 2)).toFixed(1)}" r="6" fill="#f7f3ea" stroke="${O}" stroke-width="2"/>`;
    return s;
  },
  shorts: (c = COLORS.shorts) => shape('M26,28 L74,28 L79,70 L55,70 L50,48 L45,70 L21,70 Z', c),
  pants: (c = COLORS.pants) => shape('M30,10 L70,10 L75,92 L56,92 L50,38 L44,92 L25,92 Z', c) +
    line('M30,20 L70,20', shade(c, -0.2), 3),
  sneakers: () => shape('M12,62 Q12,40 30,40 L46,40 Q52,52 68,53 Q88,55 90,68 L90,70 L12,70 Z', COLORS.sneakers) +
    shape('M10,68 L92,68 L92,74 Q92,80 86,80 L16,80 Q10,80 10,74 Z', '#fff') +
    line('M36,46 L44,52 M32,52 L40,58', '#fff', 3),
  sandals: () => shape('M10,70 Q10,62 20,62 L82,62 Q92,62 92,70 Q92,78 82,78 L20,78 Q10,78 10,70 Z', COLORS.sandals) +
    line('M30,62 Q40,40 54,62 M58,62 Q68,46 78,62', shade(COLORS.sandals, -0.15), 6),
  boots: () => shape('M28,12 L58,12 L58,58 Q82,60 86,74 L86,86 L28,86 Z', COLORS.boots) +
    shape('M26,84 L88,84 L88,92 L26,92 Z', '#5a4636') + line('M28,24 L58,24', shade(COLORS.boots, -0.15), 4) +
    line('M37,32 L37,70', '#fff8d6', 5, 'opacity="0.8"'),
  umbrella: () => line('M50,22 L50,80 Q50,90 40,88', O, 6) + line('M50,22 L50,80 Q50,90 40,88', '#8a6a4f', 3) +
    shape('M8,52 Q50,-6 92,52 Q81,44 71,52 Q60,44 50,52 Q40,44 29,52 Q19,44 8,52 Z', COLORS.umbrella),
  beanie: () => shape('M18,70 Q16,20 50,18 Q84,20 82,70 Z', COLORS.beanie) +
    shape('M14,64 L86,64 L86,80 L14,80 Z', shade(COLORS.beanie, -0.12)) +
    `<circle cx="50" cy="16" r="10" fill="#fff" stroke="${O}" stroke-width="${SW}"/>`,
  gloves: () => shape('M22,88 L22,44 Q22,28 38,28 Q54,28 54,44 L54,88 Z', COLORS.gloves) +
    shape('M54,56 Q66,46 70,56 Q72,64 56,72 Z', COLORS.gloves) +
    shape('M20,80 L56,80 L56,92 L20,92 Z', '#fff'),
  scarf: () => shape('M14,30 Q50,46 86,30 L88,46 Q50,62 12,46 Z', COLORS.scarf) +
    shape('M58,50 L68,90 L54,92 L46,54 Z', COLORS.scarf) +
    line('M24,38 L24,50 M40,42 L40,54 M60,42 L60,54 M76,38 L76,50', '#fff', 3) +
    line('M56,93 L55,99 M61,92 L61,99 M66,91 L67,98', COLORS.scarf, 3),
  cap: () => shape('M56,56 Q90,52 97,64 Q88,74 56,68 Z', shade(COLORS.cap, -0.12)) +
    shape('M10,64 Q12,22 44,20 Q76,22 78,64 Q44,58 10,64 Z', COLORS.cap) +
    `<circle cx="44" cy="20" r="4" fill="${shade(COLORS.cap, -0.2)}" stroke="${O}" stroke-width="2"/>`,
  bottle: () => shape('M38,24 L62,24 L66,36 L66,88 Q66,92 62,92 L38,92 Q34,92 34,88 L34,36 Z', '#dff3fb') +
    shape('M35,54 L65,54 L65,88 Q65,91 62,91 L38,91 Q35,91 35,88 Z', COLORS.bottle, 'stroke-width="0"') +
    `<path d="M38,24 L62,24 L66,36 L66,88 Q66,92 62,92 L38,92 Q34,92 34,88 L34,36 Z" fill="none" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    shape('M40,10 L60,10 L60,24 L40,24 Z', '#3fa7a0'),
  sunscreen: () => shape('M30,30 L70,30 L64,90 L36,90 Z', COLORS.sunscreen) +
    shape('M40,14 L60,14 L60,30 L40,30 Z', '#e5534b') +
    `<circle cx="50" cy="58" r="10" fill="#ff9f1c" stroke="${O}" stroke-width="2"/>` +
    line('M50,42 L50,46 M50,70 L50,74 M34,58 L38,58 M62,58 L66,58', '#ff9f1c', 3),
  backpack: () => line('M36,30 Q36,12 50,12 Q64,12 64,30', O, 5) +
    shape('M24,36 Q24,26 34,26 L66,26 Q76,26 76,36 L76,86 Q76,92 70,92 L30,92 Q24,92 24,86 Z', COLORS.backpack) +
    shape('M34,58 L66,58 L66,80 L34,80 Z', shade(COLORS.backpack, -0.1)) +
    line('M24,46 L76,46', shade(COLORS.backpack, -0.2), 3),
};

export function itemIcon(name, color) {
  const fn = ICONS[name];
  if (!fn) return '';
  return `<svg class="item-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${fn(color || undefined)}</svg>`;
}

// ---------- weather icons (viewBox 0 0 100 100) ----------

const sun = (cx, cy, r) => {
  let rays = '';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    rays += `M${cx + Math.cos(a) * (r + 6)},${cy + Math.sin(a) * (r + 6)} L${cx + Math.cos(a) * (r + 14)},${cy + Math.sin(a) * (r + 14)} `;
  }
  return line(rays, '#f7a928', 5) + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffd23f" stroke="#f7a928" stroke-width="3"/>`;
};
const moon = (cx, cy) => `<path d="M${cx + 6},${cy - 24} A24,24 0 1,0 ${cx + 22},${cy + 14} A19,19 0 1,1 ${cx + 6},${cy - 24} Z" fill="#ffe8a3" stroke="#e0b94f" stroke-width="3"/>`;
const cloud = (dx = 0, dy = 0, fill = '#ffffff', stroke = '#8aa0b8') =>
  `<path transform="translate(${dx},${dy})" d="M28,72 Q12,72 12,58 Q12,44 28,44 Q30,28 48,28 Q62,28 68,40 Q88,38 90,56 Q90,72 74,72 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>`;
const drops = (n) => {
  let d = '';
  const xs = n === 2 ? [38, 62] : [30, 50, 70];
  for (const x of xs) d += `M${x},78 L${x - 5},92 `;
  return line(d, '#3d8fe0', 5);
};

export function weatherIcon(kind, night = false) {
  let s = '';
  switch (kind) {
    case 'clear': s = night ? moon(44, 50) : sun(50, 50, 20); break;
    case 'partly': s = (night ? moon(38, 36) : sun(38, 36, 16)) + cloud(8, 12); break;
    case 'cloudy': s = cloud(-8, -6, '#eef2f7') + cloud(6, 6); break;
    case 'fog': s = cloud(0, -8, '#eef2f7') + line('M18,78 L82,78 M26,90 L74,90', '#9aa9b9', 5); break;
    case 'drizzle': s = cloud(0, -10) + drops(2); break;
    case 'rain': s = cloud(0, -10, '#dfe7f0', '#6f86a0') + drops(3); break;
    case 'storm': s = cloud(0, -12, '#c9d3df', '#5c6f86') + `<path d="M52,58 L40,78 L52,78 L44,96 L64,70 L52,70 L60,58 Z" fill="#ffd23f" stroke="#e0a21f" stroke-width="2.5" stroke-linejoin="round"/>`; break;
    case 'snow': s = cloud(0, -10) + `<g fill="#9fc9ef"><circle cx="32" cy="84" r="5"/><circle cx="50" cy="92" r="5"/><circle cx="68" cy="84" r="5"/></g>`; break;
    case 'sunrise': { // tomorrow morning: a sun rising over the horizon
      let rays = '';
      for (const a of [-150, -120, -90, -60, -30]) {
        const r = (a * Math.PI) / 180;
        rays += `M${50 + Math.cos(r) * 30},${66 + Math.sin(r) * 30} L${50 + Math.cos(r) * 40},${66 + Math.sin(r) * 40} `;
      }
      s = line(rays, '#f7a928', 5) +
        `<path d="M28,66 A22,22 0 0,1 72,66 Z" fill="#ffd23f" stroke="#f7a928" stroke-width="3"/>` +
        line('M10,68 L90,68', '#f2a65a', 5) + line('M24,80 L76,80', '#f2a65a', 4, 'opacity="0.6"');
      break;
    }
    case 'wind': s = line('M14,38 L60,38 Q74,38 74,28 Q74,18 64,20 M14,54 L78,54 Q90,54 90,64 Q90,74 80,72 M14,70 L52,70', '#7d93ab', 6); break;
    default: s = cloud();
  }
  return `<svg class="wx-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

// A little sky arc with the sun placed by hour (right = morning, for RTL reading).
export function skyClock(hour) {
  const t = Math.max(0, Math.min(1, (hour - 6) / 12));
  const a = Math.PI * t; // 0 at right, PI at left
  const cx = 50 + Math.cos(a) * 36, cy = 70 - Math.sin(a) * 40;
  return `<svg class="sky-svg" viewBox="0 0 100 80" xmlns="http://www.w3.org/2000/svg">` +
    line('M10,70 Q10,22 50,22 Q90,22 90,70', '#c9b89a', 3, 'stroke-dasharray="4 7"') +
    line('M4,72 L96,72', '#a9d18e', 5) +
    `<circle cx="${cx}" cy="${cy}" r="11" fill="#ffd23f" stroke="#f7a928" stroke-width="3"/></svg>`;
}

export function arrowIcon() {
  return `<svg class="arrow-svg" viewBox="0 0 120 60" xmlns="http://www.w3.org/2000/svg">` +
    `<path d="M112,30 Q70,6 28,26" fill="none" stroke="#c9a77c" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 13"/>` +
    `<path d="M36,12 L14,30 L40,40 Z" fill="#c9a77c" stroke="#c9a77c" stroke-width="4" stroke-linejoin="round"/></svg>`;
}
