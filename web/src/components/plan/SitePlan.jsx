import { useEffect, useMemo, useRef, useState } from 'react';
import { STATUS_LABELS } from '../../utils/constants';
import { PLAN_COLORS } from '../../utils/planPalette';

// Phép chiếu isometric
const T = 34;
const TY = 17;
const OX = 200;
const OY = 150;
const FLOOR = 13;
const CELL = 1.6;
const LOT = 1.4;
const PAD = 0.5;
const SIZE = 2 * CELL + LOT;
const CX = SIZE / 2;
const CY = SIZE / 2;

const SIGN = Object.fromEntries(Object.entries(PLAN_COLORS).map(([k, v]) => [k, v.stroke]));

export const CRANE_SLOT = { col: 2, row: 0 };

// Dữ liệu mẫu. Khi nối API, truyền danh sách lô thật vào prop lots.
export const SAMPLE_LOTS = [
  { code: 'A1', status: 'available', kind: 'house', ridge: 'x', col: 0, row: 0, h: 30 },
  { code: 'A2', status: 'reserved', kind: 'tower', col: 1, row: 0, h: 92 },
  { code: 'B1', status: 'available', kind: 'shop', col: 0, row: 1, h: 40 },
  { code: 'B2', status: 'deposit', kind: 'tower', col: 1, row: 1, h: 74 },
  { code: 'B3', status: 'available', kind: 'house', ridge: 'y', col: 2, row: 1, h: 34 },
  { code: 'C1', status: 'sold', kind: 'villa', col: 0, row: 2, h: 20 },
  { code: 'C2', status: 'available', kind: 'house', ridge: 'x', col: 1, row: 2, h: 30 },
  { code: 'C3', status: 'reserved', kind: 'villa', col: 2, row: 2, h: 22 },
];

// Vật liệu: bê tông, gạch đất nung, đá kem, kim loại xanh xám
const MATERIALS = {
  concrete: { top: '#e9eef4', right: '#b5c0cf', left: '#d3dbe6', band: '#f6f8fb', roof: '#c3ccd9' },
  slate: { top: '#a9b8ca', right: '#5b6b82', left: '#758aa3', band: '#d2dbe7', roof: '#8c9bb0' },
  brick: { top: '#d9a68b', right: '#9c6446', left: '#bc7f61', band: '#ebc6b2', roof: '#a86f55' },
  cream: { top: '#f6f0e1', right: '#c4b89d', left: '#ddd3bb', band: '#fcf8ef', roof: '#8e6a52' },
};

const MAT_BY_KIND = {
  tower: ['concrete', 'slate'],
  house: ['brick', 'cream'],
  shop: ['cream', 'concrete'],
  villa: ['concrete', 'cream'],
};

const TREE_SPOTS = [[-0.2, 0.7], [-0.2, 2.6], [4.9, 0.7], [4.9, 2.9], [0.7, 4.9], [2.4, 4.9], [3.8, -0.2]];
const LAMP_SPOTS = [[1.5, 0.7], [1.5, 3.9], [3.1, 0.7], [3.1, 3.9]];
const ROADS = [1.5, 3.1];

// ===== Hàm hỗ trợ =====
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const pts = (arr) => arr.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const rand = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Pha màu: amount âm làm tối, dương làm sáng
function mix(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const target = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const ch = (v) => Math.round(v + (target - v) * p);
  return `rgb(${ch((n >> 16) & 255)}, ${ch((n >> 8) & 255)}, ${ch(n & 255)})`;
}

// Xoay mặt bằng quanh tâm. Pháp tuyến xoay cùng ma trận để biết mặt nào quay về người xem.
function rotator(deg) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return {
    pt: (x, y) => {
      const dx = x - CX;
      const dy = y - CY;
      return [CX + dx * c - dy * s, CY + dx * s + dy * c];
    },
    nv: (nx, ny) => [nx * c - ny * s, nx * s + ny * c],
  };
}

const proj = (rx, ry, z) => [OX + (rx - ry) * T, OY + (rx + ry) * TY - z];

const screenOf = (R, [x, y, z]) => {
  const [rx, ry] = R.pt(x, y);
  return proj(rx, ry, z);
};

const parcel = (col, row, inset = 0) => ({
  x0: col * CELL + inset,
  y0: row * CELL + inset,
  x1: col * CELL + LOT - inset,
  y1: row * CELL + LOT - inset,
});

// Các mặt tường hướng về người xem
function wallsOf(box, R) {
  const { x0, y0, x1, y1 } = box;
  const edges = [
    { a: [x0, y0], b: [x1, y0], n: [0, -1] },
    { a: [x1, y0], b: [x1, y1], n: [1, 0] },
    { a: [x1, y1], b: [x0, y1], n: [0, 1] },
    { a: [x0, y1], b: [x0, y0], n: [-1, 0] },
  ];
  return edges
    .map((e) => ({ a: R.pt(e.a[0], e.a[1]), b: R.pt(e.b[0], e.b[1]), n: R.nv(e.n[0], e.n[1]) }))
    .filter((e) => e.n[0] + e.n[1] > 0);
}

const wallPoint = (w, u, z) =>
  proj(w.a[0] + (w.b[0] - w.a[0]) * u, w.a[1] + (w.b[1] - w.a[1]) * u, z);

const wallQuad = (w, u0, u1, z0, z1) => [
  wallPoint(w, u0, z0),
  wallPoint(w, u1, z0),
  wallPoint(w, u1, z1),
  wallPoint(w, u0, z1),
];

const wallShade = (w, mat) => (Math.abs(w.n[0]) > Math.abs(w.n[1]) ? mat.right : mat.left);

// Dải sàn nhô ra mờ ở mỗi tầng
function bandsOn(w, box, id) {
  const out = [];
  const floors = Math.max(1, Math.round((box.z1 - box.z0) / FLOOR));
  for (let f = 1; f < floors; f += 1) {
    const z = box.z0 + f * FLOOR;
    out.push(
      <polygon key={`${id}-band${f}`} points={pts(wallQuad(w, 0, 1, z - 1.2, z + 1.2))} className="pl-band" />
    );
  }
  return out;
}

// Ô cửa sổ: mỗi tầng một hàng, có phản chiếu ở nửa trên
function windowsOn(w, box, o, id, fromFloor = 0) {
  const out = [];
  const floors = Math.max(1, Math.round((box.z1 - box.z0) / FLOOR));
  for (let f = fromFloor; f < floors; f += 1) {
    const zb = box.z0 + f * FLOOR;
    const z0 = zb + 3.5;
    const z1 = zb + FLOOR - 3;
    for (let b = 0; b < o.bays; b += 1) {
      const u0 = (b + 0.2) / o.bays;
      const u1 = (b + 0.8) / o.bays;
      const lit = rand(o.seed + f * 13 + b * 7) < o.lit;
      out.push(
        <polygon
          key={`${id}-win${f}-${b}`}
          points={pts(wallQuad(w, u0, u1, z0, z1))}
          className={lit ? 'pl-win pl-win-lit' : 'pl-win'}
        />
      );
      out.push(
        <polygon
          key={`${id}-shine${f}-${b}`}
          points={pts(wallQuad(w, u0, u1, z0 + (z1 - z0) * 0.5, z1))}
          className="pl-shine"
        />
      );
    }
  }
  return out;
}

// Mặt tiền cửa hàng: kính tầng trệt, mái che nhiều sọc
function shopOn(w, box, o, id) {
  const out = [];
  out.push(
    <polygon
      key={`${id}-shop`}
      points={pts(wallQuad(w, 0.06, 0.94, box.z0 + 4, box.z0 + FLOOR - 3))}
      className="pl-shopglass"
    />
  );
  const stripes = 6;
  for (let k = 0; k < stripes; k += 1) {
    const u0 = 0.04 + (0.92 * k) / stripes;
    const u1 = 0.04 + (0.92 * (k + 1)) / stripes;
    out.push(
      <polygon
        key={`${id}-aw${k}`}
        points={pts(wallQuad(w, u0, u1, box.z0 + FLOOR - 1, box.z0 + FLOOR + 3.5))}
        fill={k % 2 ? o.awning : '#f4efe4'}
        className="pl-awning"
      />
    );
  }
  return out;
}

function wideOn(w, box, id) {
  return [
    <polygon
      key={`${id}-wide`}
      points={pts(wallQuad(w, 0.08, 0.92, box.z0 + 3, box.z1 - 3))}
      className="pl-shopglass"
    />,
  ];
}

// Dải màu trạng thái trên đỉnh tường
function signOn(w, box, color, id) {
  return (
    <polygon
      key={`${id}-sign`}
      points={pts(wallQuad(w, 0.12, 0.88, box.z1 - 5.5, box.z1 - 2.5))}
      fill={color}
      className="pl-sign"
    />
  );
}

// Vẽ tường một khối: màu, dải sàn, cửa sổ hoặc kính, dấu trạng thái
function drawWalls(box, R, mat, o) {
  const out = [];
  const tall = box.z1 - box.z0 >= FLOOR * 0.8;
  wallsOf(box, R).forEach((w, i) => {
    const id = `${o.id}-w${i}`;
    out.push(
      <polygon key={id} points={pts(wallQuad(w, 0, 1, box.z0, box.z1))} fill={wallShade(w, mat)} className="pl-wall" />
    );
    if (!tall) return;
    if (o.bands) out.push(...bandsOn(w, box, id));
    if (o.glass === 'shop') {
      out.push(...shopOn(w, box, o, id));
      out.push(...windowsOn(w, box, o, id, 1));
    } else if (o.glass === 'wide') {
      out.push(...wideOn(w, box, id));
    } else if (o.bays) {
      out.push(...windowsOn(w, box, o, id, 0));
    }
    if (o.sign) out.push(signOn(w, box, o.sign, id));
  });
  return out;
}

// Mặt trên của khối, có thể thu vào để tạo gờ mái
function topOf(box, R, fill, inset, id) {
  const i = inset || 0;
  const { x0, y0, x1, y1, z1 } = box;
  const corners = [
    [x0 + i, y0 + i],
    [x1 - i, y0 + i],
    [x1 - i, y1 - i],
    [x0 + i, y1 - i],
  ];
  return (
    <polygon
      key={id}
      points={pts(corners.map(([x, y]) => screenOf(R, [x, y, z1])))}
      fill={fill}
      className="pl-roof"
    />
  );
}

// Mặt phẳng chỉ vẽ khi quay về người xem
function plane(R, pts3, n) {
  const [nx, ny] = R.nv(n[0], n[1]);
  if (nx + ny + n[2] <= 0) return null;
  return pts3.map((p) => screenOf(R, p));
}

// Mái dốc hai mặt, có đầu hồi và đường ngói
function gableRoof(box, R, mat, ridge, roofH, id) {
  const { x0, x1, y0, y1, z1: zt } = box;
  const zr = zt + roofH;
  const out = [];
  const add = (key, p3, n, fill, cls = 'pl-roof') => {
    const p = plane(R, p3, n);
    if (p) out.push(<polygon key={`${id}-${key}`} points={pts(p)} fill={fill} className={cls} />);
    return p;
  };

  if (ridge === 'y') {
    const xm = (x0 + x1) / 2;
    const d = (x1 - x0) / 2;
    const front = add('ra', [[x1, y0, zt], [x1, y1, zt], [xm, y1, zr], [xm, y0, zr]], [roofH, 0, d], mat.roof);
    add('rb', [[x0, y0, zt], [x0, y1, zt], [xm, y1, zr], [xm, y0, zr]], [-roofH, 0, d], mix(mat.roof, -0.14));
    add('g1', [[x0, y1, zt], [x1, y1, zt], [xm, y1, zr]], [0, 1, 0], mat.left, 'pl-wall');
    add('g0', [[x0, y0, zt], [x1, y0, zt], [xm, y0, zr]], [0, -1, 0], mat.right, 'pl-wall');
    if (front) {
      [0.33, 0.66].forEach((s, k) => {
        const x = x1 + (xm - x1) * s;
        const z = zt + roofH * s;
        const a = screenOf(R, [x, y0, z]);
        const b = screenOf(R, [x, y1, z]);
        out.push(<line key={`${id}-tile${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="pl-tile" />);
      });
    }
  } else {
    const ym = (y0 + y1) / 2;
    const d = (y1 - y0) / 2;
    const front = add('ra', [[x0, y1, zt], [x1, y1, zt], [x1, ym, zr], [x0, ym, zr]], [0, roofH, d], mat.roof);
    add('rb', [[x0, y0, zt], [x1, y0, zt], [x1, ym, zr], [x0, ym, zr]], [0, -roofH, d], mix(mat.roof, -0.14));
    add('g1', [[x1, y0, zt], [x1, y1, zt], [x1, ym, zr]], [1, 0, 0], mat.right, 'pl-wall');
    add('g0', [[x0, y0, zt], [x0, y1, zt], [x0, ym, zr]], [-1, 0, 0], mat.left, 'pl-wall');
    if (front) {
      [0.33, 0.66].forEach((s, k) => {
        const y = y1 + (ym - y1) * s;
        const z = zt + roofH * s;
        const a = screenOf(R, [x0, y, z]);
        const b = screenOf(R, [x1, y, z]);
        out.push(<line key={`${id}-tile${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="pl-tile" />);
      });
    }
  }
  return out;
}

// Giàn che trên sân thượng biệt thự
function pergolaOf(box, R, zTop, id) {
  const i = 0.45;
  const { x0, y0, x1, y1, z1 } = box;
  const c = [
    [x0 + i, y0 + i],
    [x1 - i, y0 + i],
    [x1 - i, y1 - i],
    [x0 + i, y1 - i],
  ];
  const top = c.map(([x, y]) => screenOf(R, [x, y, zTop]));
  const base = c.map(([x, y]) => screenOf(R, [x, y, z1]));
  const out = [<polygon key={`${id}-slats`} points={pts(top)} className="pl-pergola" />];
  base.forEach((b, k) => {
    out.push(
      <line key={`${id}-post${k}`} x1={b[0]} y1={b[1]} x2={top[k][0]} y2={top[k][1]} className="pl-post" />
    );
  });
  return out;
}

const pickMat = (lot) => MATERIALS[(MAT_BY_KIND[lot.kind] || ['concrete'])[hash(lot.code) % 2]] || MATERIALS.concrete;

// Chung cư: đế thấp, thân tháp lùi vào, mái có gờ và khối máy
function towerNodes(lot, R, g, night) {
  const mat = pickMat(lot);
  const id = lot.code;
  const floors = clamp(Math.round(lot.h / FLOOR), 4, 10);
  const H = floors * FLOOR * g;
  const podH = Math.min(H, 2 * FLOOR * g);
  const p = parcel(lot.col, lot.row, 0.08);
  const ti = 0.26;
  const pod = { ...p, z0: 0, z1: podH };
  const tower = { x0: p.x0 + ti, y0: p.y0 + ti, x1: p.x1 - ti, y1: p.y1 - ti, z0: podH, z1: H };
  const mech = {
    x0: tower.x0 + 0.5,
    y0: tower.y0 + 0.5,
    x1: tower.x1 - 0.5,
    y1: tower.y1 - 0.5,
    z0: H,
    z1: H + 9 * g,
  };
  const seed = hash(id) % 97;
  return [
    ...drawWalls(pod, R, mat, { id: `${id}-p`, bays: 4, glass: 'wide', lit: night ? 0.5 : 0.05, seed, bands: true }),
    topOf(pod, R, mat.roof, 0, `${id}-pt`),
    ...drawWalls(tower, R, mat, {
      id: `${id}-t`,
      bays: 4,
      lit: night ? 0.45 : 0.06,
      seed: seed + 5,
      bands: true,
      sign: SIGN[lot.status],
    }),
    topOf(tower, R, mat.top, 0, `${id}-tt`),
    topOf(tower, R, mat.roof, 0.14, `${id}-tr`),
    ...drawWalls(mech, R, mat, { id: `${id}-m`, bays: 0, lit: 0, seed, bands: false }),
    topOf(mech, R, mat.band, 0, `${id}-mt`),
  ];
}

// Nhà phố: hai hoặc ba tầng, mái dốc
function houseNodes(lot, R, g, night) {
  const mat = pickMat(lot);
  const id = lot.code;
  const floors = lot.h >= 48 ? 3 : 2;
  const H = floors * FLOOR * g;
  const box = { ...parcel(lot.col, lot.row, 0.2), z0: 0, z1: H };
  return [
    ...drawWalls(box, R, mat, { id, bays: 2, lit: night ? 0.5 : 0.07, seed: hash(id) % 89, bands: true }),
    ...gableRoof(box, R, mat, lot.ridge || 'x', 16 * g, id),
  ];
}

// Nhà phố kinh doanh: mặt tiền kính, mái che nhiều sọc theo trạng thái
function shopNodes(lot, R, g, night) {
  const mat = pickMat(lot);
  const id = lot.code;
  const floors = clamp(Math.round(lot.h / FLOOR), 2, 4);
  const H = floors * FLOOR * g;
  const box = { ...parcel(lot.col, lot.row, 0.1), z0: 0, z1: H };
  return [
    ...drawWalls(box, R, mat, {
      id,
      bays: 3,
      glass: 'shop',
      awning: SIGN[lot.status],
      lit: night ? 0.5 : 0.07,
      seed: hash(id) % 83,
      bands: true,
    }),
    topOf(box, R, mat.roof, 0, `${id}-top`),
  ];
}

// Biệt thự: một tầng, kính lớn, giàn che trên mái
function villaNodes(lot, R, g, night) {
  const mat = pickMat(lot);
  const id = lot.code;
  const H = FLOOR * 1.2 * g;
  const box = { ...parcel(lot.col, lot.row, 0.14), z0: 0, z1: H };
  return [
    ...drawWalls(box, R, mat, {
      id,
      glass: 'wide',
      lit: night ? 0.45 : 0.05,
      seed: hash(id) % 71,
      bands: false,
    }),
    topOf(box, R, mat.top, 0, `${id}-top`),
    ...(g > 0.6 ? pergolaOf(box, R, H + 9, id) : []),
  ];
}

function buildingFor(lot, R, g, night) {
  if (lot.kind === 'tower') return towerNodes(lot, R, g, night);
  if (lot.kind === 'house') return houseNodes(lot, R, g, night);
  if (lot.kind === 'shop') return shopNodes(lot, R, g, night);
  return villaNodes(lot, R, g, night);
}

// Cần cẩu đang thi công
function craneNodes(crane, R, g) {
  const id = 'crane';
  const p = parcel(crane.col, crane.row, 0.2);
  const cx = (p.x0 + p.x1) / 2;
  const cy = (p.y0 + p.y1) / 2;
  const mastH = 105 * g;
  const base = { x0: cx - 0.18, y0: cy - 0.18, x1: cx + 0.18, y1: cy + 0.18, z0: 0, z1: 9 * g };
  const foot = screenOf(R, [cx, cy, 9 * g]);
  const top = screenOf(R, [cx, cy, mastH]);
  const jibEnd = [cx + 0.9 * 1.5, cy + 0.42 * 1.5];
  const counter = [cx - 0.9 * 0.5, cy - 0.42 * 0.5];
  const jib = screenOf(R, [jibEnd[0], jibEnd[1], mastH - 6 * g]);
  const back = screenOf(R, [counter[0], counter[1], mastH - 4 * g]);
  const hook = screenOf(R, [jibEnd[0], jibEnd[1], mastH - 48 * g]);
  return [
    ...drawWalls(base, R, MATERIALS.concrete, { id, bays: 0, bands: false }),
    <line key="mast" x1={foot[0]} y1={foot[1]} x2={top[0]} y2={top[1]} className="pl-mast" />,
    <line key="jib" x1={top[0]} y1={top[1]} x2={jib[0]} y2={jib[1]} className="pl-mast" />,
    <line key="back" x1={top[0]} y1={top[1]} x2={back[0]} y2={back[1]} className="pl-mast" />,
    <line key="rope" x1={jib[0]} y1={jib[1]} x2={hook[0]} y2={hook[1]} className="pl-rope" />,
    <circle key="hook" cx={hook[0]} cy={hook[1]} r={2.4} className="pl-hook" />,
  ];
}

// Cây: thân và tán có điểm sáng
function treeNodes(R, gx, gy, k) {
  const base = screenOf(R, [gx, gy, 0]);
  const top = screenOf(R, [gx, gy, 18]);
  return [
    <line key={`tr${k}`} x1={base[0]} y1={base[1]} x2={top[0]} y2={top[1]} className="pl-trunk" />,
    <ellipse key={`tc${k}`} cx={top[0]} cy={top[1] - 7} rx={10} ry={9} className="pl-canopy" />,
    <ellipse key={`th${k}`} cx={top[0] - 3} cy={top[1] - 10} rx={4.5} ry={3.4} className="pl-canopy-hi" />,
  ];
}

// Đèn đường ban đêm
function lampNodes(R, gx, gy, k) {
  const base = screenOf(R, [gx, gy, 0]);
  const top = screenOf(R, [gx, gy, 24]);
  return [
    <line key={`lp${k}`} x1={base[0]} y1={base[1]} x2={top[0]} y2={top[1]} className="pl-pole" />,
    <circle key={`lg${k}`} cx={top[0]} cy={top[1]} r={13} className="pl-lamp-glow" />,
    <circle key={`lc${k}`} cx={top[0]} cy={top[1]} r={2.6} className="pl-lamp" />,
  ];
}

// Nền: mảnh đất, thảm cỏ từng lô, đường đi
function groundNodes(R, lots) {
  const corners = [
    [-PAD, -PAD],
    [SIZE + PAD, -PAD],
    [SIZE + PAD, SIZE + PAD],
    [-PAD, SIZE + PAD],
  ];
  const plate = corners.map(([x, y]) => screenOf(R, [x, y, 0]));
  const out = [
    <polygon key="side" points={pts(plate.map(([x, y]) => [x, y + 8]))} className="pl-side" />,
    <polygon key="plate" points={pts(plate)} className="pl-plate" />,
  ];
  lots.forEach((lot, k) => {
    const p = parcel(lot.col, lot.row, 0.02);
    const c = [
      [p.x0, p.y0],
      [p.x1, p.y0],
      [p.x1, p.y1],
      [p.x0, p.y1],
    ].map(([x, y]) => screenOf(R, [x, y, 0.2]));
    out.push(<polygon key={`pad${k}`} points={pts(c)} className="pl-pad" />);
  });
  ROADS.forEach((g, k) => {
    const a = screenOf(R, [g, -PAD, 0]);
    const b = screenOf(R, [g, SIZE + PAD, 0]);
    out.push(<line key={`rx${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="pl-road" />);
    out.push(<line key={`rxl${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="pl-road-line" />);
    const c = screenOf(R, [-PAD, g, 0]);
    const d = screenOf(R, [SIZE + PAD, g, 0]);
    out.push(<line key={`ry${k}`} x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} className="pl-road" />);
    out.push(<line key={`ryl${k}`} x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} className="pl-road-line" />);
  });
  return out;
}

// Bóng đổ mềm dưới mỗi công trình
function shadowOf(lot, R, k) {
  const p = parcel(lot.col, lot.row, 0.08);
  const c = [
    [p.x0, p.y0],
    [p.x1, p.y0],
    [p.x1, p.y1],
    [p.x0, p.y1],
  ].map(([x, y]) => screenOf(R, [x, y, 0]));
  return (
    <polygon
      key={`sh${k}`}
      points={pts(c.map(([x, y]) => [x + 10, y + 6]))}
      className="pl-shadow"
      filter="url(#pl-soft)"
    />
  );
}

// Nhãn mã lô phía trên công trình
function lotTag(lot, R, g) {
  const p = parcel(lot.col, lot.row, 0);
  const cx = (p.x0 + p.x1) / 2;
  const cy = (p.y0 + p.y1) / 2;
  const floorsOf = {
    tower: clamp(Math.round(lot.h / FLOOR), 4, 10) * FLOOR + 9,
    house: (lot.h >= 48 ? 3 : 2) * FLOOR + 16,
    shop: clamp(Math.round(lot.h / FLOOR), 2, 4) * FLOOR,
    villa: FLOOR * 1.2 + 6,
  };
  const topZ = (floorsOf[lot.kind] || 20) * g;
  const [tx, ty] = screenOf(R, [cx, cy, topZ + 16]);
  return (
    <g className="pl-tag">
      <rect x={tx - 24} y={ty - 10} width={48} height={20} rx={10} className="pl-tag-box" />
      <circle cx={tx - 14} cy={ty} r={3.2} fill={SIGN[lot.status]} />
      <text x={tx + 6} y={ty} className="pl-label">
        {lot.code}
      </text>
    </g>
  );
}

// Công trình mọc lên lần lượt khi mở trang, mỗi công trình một nhịp khác nhau
const growOf = (t, i) => {
  const x = clamp((t * 2400 - 120 * i) / 800, 0, 1);
  return 1 - Math.pow(1 - x, 3);
};

function useGrowth(animated) {
  const [t, setT] = useState(animated ? 0 : 1);
  useEffect(() => {
    if (!animated) return undefined;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setT(1);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const x = Math.min(1, (now - start) / 2400);
      setT(x);
      if (x < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animated]);
  return t;
}

export default function SitePlan({
  lots = SAMPLE_LOTS,
  crane = CRANE_SLOT,
  animated = false,
  variant = 'day',
  title = 'Mặt bằng dự án',
}) {
  const night = variant === 'dusk';
  const t = useGrowth(animated);
  const [angle, setAngle] = useState(0);
  const drag = useRef({ active: false, x: 0, a: 0 });
  const R = useMemo(() => rotator(angle), [angle]);

  const grow = (i) => (animated ? growOf(t, i) : 1);

  const items = lots.map((lot, i) => {
    const p = parcel(lot.col, lot.row, 0);
    const c = R.pt((p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2);
    const g = grow(i);
    return {
      depth: c[0] + c[1],
      node: (
        <g key={lot.code} className="pl-lot">
          <title>{`Lô ${lot.code}: ${STATUS_LABELS[lot.status]}`}</title>
          {buildingFor(lot, R, g, night)}
          {lotTag(lot, R, g)}
        </g>
      ),
    };
  });

  const cp = parcel(crane.col, crane.row, 0.2);
  const cc = R.pt((cp.x0 + cp.x1) / 2, (cp.y0 + cp.y1) / 2);
  items.push({
    depth: cc[0] + cc[1],
    node: <g key="crane">{craneNodes(crane, R, grow(lots.length))}</g>,
  });

  if (night) {
    LAMP_SPOTS.forEach(([x, y], k) => {
      const d = R.pt(x, y);
      items.push({ depth: d[0] + d[1], node: <g key={`lamp${k}`}>{lampNodes(R, x, y, k)}</g> });
    });
  }
  TREE_SPOTS.forEach(([x, y], k) => {
    const d = R.pt(x, y);
    items.push({ depth: d[0] + d[1], node: <g key={`tree${k}`}>{treeNodes(R, x, y, k)}</g> });
  });
  items.sort((a, b) => a.depth - b.depth);

  const onDown = (e) => {
    drag.current = { active: true, x: e.clientX, a: angle };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    if (!drag.current.active) return;
    setAngle(clamp(drag.current.a + (e.clientX - drag.current.x) * 0.2, -28, 28));
  };
  const onUp = (e) => {
    drag.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowLeft') setAngle((a) => clamp(a - 4, -28, 28));
    if (e.key === 'ArrowRight') setAngle((a) => clamp(a + 4, -28, 28));
  };

  return (
    <svg
      className={`site-plan ${night ? 'plan-dusk' : 'plan-day'}`}
      viewBox="0 30 400 320"
      role="img"
      aria-label={title}
      tabIndex={0}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
    >
      <defs>
        <filter id="pl-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      {groundNodes(R, lots)}
      {lots.map((lot, k) => shadowOf(lot, R, k))}
      {items.map((it) => it.node)}
    </svg>
  );
}