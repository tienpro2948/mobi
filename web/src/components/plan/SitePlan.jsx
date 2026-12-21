import { useEffect, useRef, useState } from 'react';
import { STATUS_LABELS } from '../../utils/constants';
import {
  PLAN_COLORS,
  PLAN_CRANE,
  PLAN_GARDEN,
  PLAN_GROUND,
  PLAN_MECH,
} from '../../utils/planPalette';

// ===== Lưới và phép chiếu isometric =====
const TILE_X = 32;
const TILE_Y = 16;
const ORIGIN_X = 180;
const ORIGIN_Y = 130;

const CELL = 1.5;             // bước từ lô này sang lô kế bên
const LOT = 1.3;              // cạnh một lô
const PAD = 0.4;              // lề quanh khu đất
const SIZE = 2 * CELL + LOT;  // cạnh khu lưới 3 x 3
const CX = SIZE / 2;          // tâm xoay
const CY = SIZE / 2;
const ROADS = [LOT + (CELL - LOT) / 2, CELL + LOT + (CELL - LOT) / 2];
const TREES = [
  [-0.2, 0.65], [-0.2, 2.2], [4.5, 0.9], [4.5, 3.3], [3.6, -0.2], [0.6, 4.5],
];

// Ô thi công có cần cẩu
export const CRANE_SLOT = { col: 2, row: 0 };

// Dữ liệu mẫu. Khi nối API, truyền danh sách lô thật vào prop lots.
export const SAMPLE_LOTS = [
  { code: 'A1', status: 'available', kind: 'house', ridge: 'x', col: 0, row: 0, h: 34 },
  { code: 'A2', status: 'reserved', kind: 'tower', col: 1, row: 0, h: 70 },
  { code: 'B1', status: 'available', kind: 'shop', col: 0, row: 1, h: 26 },
  { code: 'B2', status: 'deposit', kind: 'tower', col: 1, row: 1, h: 58 },
  { code: 'B3', status: 'available', kind: 'house', ridge: 'y', col: 2, row: 1, h: 38 },
  { code: 'C1', status: 'sold', kind: 'villa', col: 0, row: 2, h: 44 },
  { code: 'C2', status: 'available', kind: 'house', ridge: 'x', col: 1, row: 2, h: 30 },
  { code: 'C3', status: 'reserved', kind: 'villa', col: 2, row: 2, h: 36 },
];

// Hoạt ảnh
const GROW_DELAY = 0.3;
const GROW_STEP = 0.1;
const GROW_TIME = 1.2;
const SWAY_DEG = 10;
const SWAY_PERIOD = 14;
const MAX_TURN = 30;

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Tiến độ mọc lên của từng khối, đi chậm dần khi gần xong
function growAt(t, index) {
  const x = clamp((t - GROW_DELAY - index * GROW_STEP) / GROW_TIME, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

// Hàm chiếu và hàm độ sâu của khu đất đã xoay một góc
function makeView(angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const rot = (gx, gy) => {
    const dx = gx - CX;
    const dy = gy - CY;
    return [CX + dx * c - dy * s, CY + dx * s + dy * c];
  };
  return {
    P: (gx, gy, z) => {
      const [rx, ry] = rot(gx, gy);
      return [ORIGIN_X + (rx - ry) * TILE_X, ORIGIN_Y + (rx + ry) * TILE_Y - z];
    },
    depth: (gx, gy) => {
      const [rx, ry] = rot(gx, gy);
      return rx + ry;
    },
  };
}

function toPoints(points) {
  return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

function parcel(col, row, inset = 0) {
  return {
    x0: col * CELL + inset,
    y0: row * CELL + inset,
    x1: col * CELL + LOT - inset,
    y1: row * CELL + LOT - inset,
  };
}

// Điểm trên mặt đứng. Mặt 'right' nằm ở x1, mặt 'left' nằm ở y1
function facePoint(box, face, u, v, P) {
  if (face === 'right') {
    return P(box.x1, box.y0 + u * (box.y1 - box.y0), box.z0 + v * (box.z1 - box.z0));
  }
  return P(box.x0 + u * (box.x1 - box.x0), box.y1, box.z0 + v * (box.z1 - box.z0));
}

function faceQuad(box, face, u0, u1, v0, v1, P) {
  return [
    facePoint(box, face, u0, v0, P),
    facePoint(box, face, u1, v0, P),
    facePoint(box, face, u1, v1, P),
    facePoint(box, face, u0, v1, P),
  ];
}

function topQuad(box, P) {
  return [
    P(box.x0, box.y0, box.z1),
    P(box.x1, box.y0, box.z1),
    P(box.x1, box.y1, box.z1),
    P(box.x0, box.y1, box.z1),
  ];
}

// Cửa sổ hoặc dải biển hiệu trên một mặt đứng
function facadeItems(box, spec, P, key) {
  const { face, cols = 1, rows = 1, vFrom = 0.28, vTo = 0.72, seed = 0, band } = spec;

  if (band) {
    const [v0, v1, fill] = band;
    return [
      <polygon
        key={`${key}-band`}
        points={toPoints(faceQuad(box, face, 0.06, 0.94, v0, v1, P))}
        fill={fill}
      />,
    ];
  }

  const items = [];
  const rowH = (vTo - vFrom) / rows;
  for (let i = 0; i < cols; i += 1) {
    for (let j = 0; j < rows; j += 1) {
      const u0 = (i + 0.22) / cols;
      const u1 = (i + 0.78) / cols;
      const v0 = vFrom + j * rowH + rowH * 0.2;
      const v1 = vFrom + (j + 1) * rowH - rowH * 0.2;
      const lit = (i * 5 + j * 3 + seed) % 4 === 0;
      items.push(
        <polygon
          key={`${key}-${i}-${j}`}
          points={toPoints(faceQuad(box, face, u0, u1, v0, v1, P))}
          className={lit ? 'win win-lit' : 'win'}
          style={lit ? { animationDelay: `${((i * 2 + j * 3 + seed) % 6) * 0.9}s` } : undefined}
        />
      );
    }
  }
  return items;
}

// Một khối hộp có cửa sổ
function Block({ box, colors, P, windows = [], top = true, keyBase }) {
  const edge = { stroke: colors.stroke, strokeWidth: 0.8, strokeLinejoin: 'round' };
  return (
    <g>
      <polygon points={toPoints(faceQuad(box, 'right', 0, 1, 0, 1, P))} fill={colors.right} {...edge} />
      <polygon points={toPoints(faceQuad(box, 'left', 0, 1, 0, 1, P))} fill={colors.left} {...edge} />
      {top && <polygon points={toPoints(topQuad(box, P))} fill={colors.top} {...edge} />}
      {windows.flatMap((spec, i) => facadeItems(box, spec, P, `${keyBase}-${i}`))}
    </g>
  );
}

// Tháp căn hộ: thân dưới, tầng thu nhỏ, cụm máy trên mái
function Tower({ lot, g, P, colors, seed }) {
  const h = lot.h * g;
  const rows = Math.max(3, Math.round(lot.h / 18));
  const base = { ...parcel(lot.col, lot.row, 0.12), z0: 0, z1: h };
  const upper = { ...parcel(lot.col, lot.row, 0.3), z0: h, z1: h * 1.3 };
  const mech = { ...parcel(lot.col, lot.row, 0.44), z0: h * 1.3, z1: h * 1.3 + 7 * g };
  return (
    <>
      <Block
        box={base}
        colors={colors}
        P={P}
        keyBase={`${lot.code}-base`}
        windows={[
          { face: 'right', cols: 3, rows, seed },
          { face: 'left', cols: 3, rows, seed: seed + 2 },
        ]}
      />
      <Block
        box={upper}
        colors={colors}
        P={P}
        keyBase={`${lot.code}-upper`}
        windows={[
          { face: 'right', cols: 2, rows: 2, seed: seed + 1 },
          { face: 'left', cols: 2, rows: 2, seed: seed + 3 },
        ]}
      />
      <Block box={mech} colors={PLAN_MECH} P={P} keyBase={`${lot.code}-mech`} />
    </>
  );
}

// Nhà phố mái dốc: đầu hồi đổi hướng theo lot.ridge
function House({ lot, g, P, colors, seed }) {
  const box = { ...parcel(lot.col, lot.row, 0.2), z0: 0, z1: lot.h * g };
  const { x0, y0, x1, y1, z1: zt } = box;
  const zr = zt + 18 * g;
  const xm = (x0 + x1) / 2;
  const ym = (y0 + y1) / 2;
  const edge = { stroke: colors.stroke, strokeWidth: 0.8, strokeLinejoin: 'round' };

  const walls = (
    <Block
      box={box}
      colors={colors}
      P={P}
      top={false}
      keyBase={`${lot.code}-wall`}
      windows={[
        { face: 'right', cols: 2, rows: 2, seed },
        { face: 'left', cols: 2, rows: 2, seed: seed + 1 },
      ]}
    />
  );

  if (lot.ridge === 'x') {
    return (
      <>
        {walls}
        <polygon
          points={toPoints([P(x0, ym, zr), P(x1, ym, zr), P(x1, y1, zt), P(x0, y1, zt)])}
          fill={colors.roofL}
          {...edge}
        />
        <polygon
          points={toPoints([P(x1, y0, zt), P(x1, y1, zt), P(x1, ym, zr)])}
          fill={colors.right}
          {...edge}
        />
      </>
    );
  }

  return (
    <>
      {walls}
      <polygon
        points={toPoints([P(xm, y0, zr), P(xm, y1, zr), P(x1, y1, zt), P(x1, y0, zt)])}
        fill={colors.roofR}
        {...edge}
      />
      <polygon
        points={toPoints([P(x0, y1, zt), P(x1, y1, zt), P(xm, y1, zr)])}
        fill={colors.left}
        {...edge}
      />
    </>
  );
}

// Biệt thự: sân vườn trên mái và khung pergola
function Villa({ lot, g, P, colors, seed }) {
  const box = { ...parcel(lot.col, lot.row, 0.12), z0: 0, z1: lot.h * g };
  const slab = { ...parcel(lot.col, lot.row, 0.04), z0: box.z1, z1: box.z1 + 5 * g };
  const pergola = { ...parcel(lot.col, lot.row, 0.42), z0: slab.z1, z1: slab.z1 + 8 * g };
  return (
    <>
      <Block
        box={box}
        colors={colors}
        P={P}
        keyBase={`${lot.code}-body`}
        windows={[
          { face: 'right', cols: 2, rows: 1, vFrom: 0.2, vTo: 0.8, seed },
          { face: 'left', cols: 3, rows: 1, vFrom: 0.2, vTo: 0.8, seed: seed + 1 },
        ]}
      />
      <Block box={slab} colors={PLAN_GARDEN} P={P} keyBase={`${lot.code}-garden`} />
      <Block box={pergola} colors={PLAN_MECH} P={P} keyBase={`${lot.code}-pergola`} />
    </>
  );
}

// Nhà phố kinh doanh: mặt tiền kính và dải biển hiệu
function Shop({ lot, g, P, colors, seed }) {
  const box = { ...parcel(lot.col, lot.row, 0.06), z0: 0, z1: lot.h * g };
  return (
    <Block
      box={box}
      colors={colors}
      P={P}
      keyBase={`${lot.code}-shop`}
      windows={[
        { face: 'right', cols: 3, rows: 1, vFrom: 0.14, vTo: 0.6, seed },
        { face: 'left', cols: 3, rows: 1, vFrom: 0.14, vTo: 0.6, seed: seed + 2 },
        { face: 'right', band: [0.7, 0.84, colors.stroke] },
        { face: 'left', band: [0.7, 0.84, colors.stroke] },
      ]}
    />
  );
}

function topHeight(lot, g) {
  const h = lot.h * g;
  if (lot.kind === 'tower') return h * 1.3 + 7 * g;
  if (lot.kind === 'house') return h + 18 * g;
  if (lot.kind === 'villa') return h + 13 * g;
  return h;
}

// Nền một lô đất
function Pad({ P, col, row, fill, stroke, dashed = false }) {
  const { x0, y0, x1, y1 } = parcel(col, row, 0);
  return (
    <polygon
      points={toPoints([P(x0, y0, 0), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0)])}
      fill={fill}
      stroke={stroke}
      strokeWidth="0.7"
      strokeDasharray={dashed ? '2.5 2' : undefined}
    />
  );
}

function Tree({ P, gx, gy }) {
  const [bx, by] = P(gx, gy, 0);
  const [cx, cy] = P(gx, gy, 18);
  return (
    <g>
      <line x1={bx} y1={by} x2={cx} y2={cy + 4} stroke="#7D6B52" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx={cx} cy={cy} rx="7" ry="6" fill="#A8C596" stroke="#5E7F55" strokeWidth="0.7" />
    </g>
  );
}

// Cần cẩu xoay quanh cột, cần và móc treo
function Crane({ col, row, g, t, P }) {
  const { x0, y0, x1, y1 } = parcel(col, row, 0.2);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const mast = 112 * g;
  const phi = t * 0.22;
  const tipX = cx + Math.cos(phi);
  const tipY = cy + Math.sin(phi);
  const tailX = cx - 0.35 * Math.cos(phi);
  const tailY = cy - 0.35 * Math.sin(phi);
  const [baseX, baseY] = P(cx, cy, 0);
  const [topX, topY] = P(cx, cy, mast);
  const [jibX, jibY] = P(tipX, tipY, mast - 6 * g);
  const [tailPX, tailPY] = P(tailX, tailY, mast - 3 * g);
  const [hookX, hookY] = P(tipX, tipY, mast - 46 * g);

  return (
    <g>
      <Block
        box={{ ...parcel(col, row, 0.3), z0: 0, z1: 10 * g }}
        colors={PLAN_MECH}
        P={P}
        keyBase="crane-base"
      />
      <line x1={baseX} y1={baseY} x2={topX} y2={topY} stroke={PLAN_CRANE} strokeWidth="2.6" strokeLinecap="round" />
      <line x1={topX} y1={topY} x2={jibX} y2={jibY} stroke={PLAN_CRANE} strokeWidth="1.6" strokeLinecap="round" />
      <line x1={topX} y1={topY} x2={tailPX} y2={tailPY} stroke={PLAN_CRANE} strokeWidth="1.6" strokeLinecap="round" />
      <line x1={jibX} y1={jibY} x2={hookX} y2={hookY} stroke="#5B5140" strokeWidth="0.8" strokeDasharray="2 2" />
      <circle cx={hookX} cy={hookY} r="2.2" fill="#5B5140" />
    </g>
  );
}

// Một lô gồm công trình và nhãn mã lô phía trên
function LotGroup({ lot, index, g, view }) {
  const colors = PLAN_COLORS[lot.status];
  const seed = index * 3 + 1;
  const { P } = view;
  const c = parcel(lot.col, lot.row, 0);
  const [tagX, tagY] = P((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, topHeight(lot, g) + 22);

  let body;
  if (lot.kind === 'tower') {
    body = <Tower lot={lot} g={g} P={P} colors={colors} seed={seed} />;
  } else if (lot.kind === 'house') {
    body = <House lot={lot} g={g} P={P} colors={colors} seed={seed} />;
  } else if (lot.kind === 'villa') {
    body = <Villa lot={lot} g={g} P={P} colors={colors} seed={seed} />;
  } else {
    body = <Shop lot={lot} g={g} P={P} colors={colors} seed={seed} />;
  }

  return (
    <g className="plan-lot" opacity={g}>
      <title>{`Lô ${lot.code}: ${STATUS_LABELS[lot.status]}`}</title>
      {body}
      <g className="plan-tag">
        <rect
          x={tagX - 14}
          y={tagY - 8}
          width="28"
          height="16"
          rx="4"
          fill="#FBFCF9"
          stroke={colors.stroke}
          strokeWidth="0.8"
        />
        <text x={tagX} y={tagY} className="plan-label" fill={colors.text}>
          {lot.code}
        </text>
      </g>
    </g>
  );
}

export default function SitePlan({
  lots = SAMPLE_LOTS,
  crane = CRANE_SLOT,
  animated = false,
  title = 'Mặt bằng dự án',
}) {
  const [pose, setPose] = useState({ angle: 0, t: 0 });
  const angleRef = useRef(0);
  const dragRef = useRef({ active: false, startX: 0, startAngle: 0 });
  const moving = animated && !prefersReducedMotion();

  // Lắc nhẹ quanh góc nghỉ khi không ai kéo
  useEffect(() => {
    if (!moving) return undefined;
    const start = performance.now();
    let frameId;
    const loop = (now) => {
      const t = (now - start) / 1000;
      if (!dragRef.current.active) {
        const target = Math.sin((t / SWAY_PERIOD) * Math.PI * 2) * SWAY_DEG;
        angleRef.current += (target - angleRef.current) * 0.04;
      }
      setPose({ angle: angleRef.current, t });
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [moving]);

  const setAngle = (next) => {
    angleRef.current = next;
    setPose((p) => ({ ...p, angle: next }));
  };

  const onPointerDown = (e) => {
    dragRef.current = { active: true, startX: e.clientX, startAngle: angleRef.current };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.active) return;
    const delta = (e.clientX - dragRef.current.startX) * 0.25;
    setAngle(clamp(dragRef.current.startAngle + delta, -MAX_TURN, MAX_TURN));
  };

  const onPointerUp = (e) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') setAngle(clamp(angleRef.current - 5, -MAX_TURN, MAX_TURN));
    if (e.key === 'ArrowRight') setAngle(clamp(angleRef.current + 5, -MAX_TURN, MAX_TURN));
  };

  const view = makeView(pose.angle);

  const items = lots.map((lot, index) => {
    const g = moving ? growAt(pose.t, index) : 1;
    const c = parcel(lot.col, lot.row, 0);
    return {
      depth: view.depth((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2),
      node: <LotGroup key={lot.code} lot={lot} index={index} g={g} view={view} />,
    };
  });

  const cc = parcel(crane.col, crane.row, 0.2);
  items.push({
    depth: view.depth((cc.x0 + cc.x1) / 2, (cc.y0 + cc.y1) / 2),
    node: (
      <Crane
        key="crane"
        col={crane.col}
        row={crane.row}
        g={moving ? growAt(pose.t, lots.length) : 1}
        t={moving ? pose.t : 0}
        P={view.P}
      />
    ),
  });

  TREES.forEach(([gx, gy], i) => {
    items.push({
      depth: view.depth(gx, gy),
      node: <Tree key={`tree-${i}`} P={view.P} gx={gx} gy={gy} />,
    });
  });

  // Vẽ từ xa đến gần để khối gần che khối xa
  items.sort((a, b) => a.depth - b.depth);

  const plate = [
    view.P(-PAD, -PAD, 0),
    view.P(SIZE + PAD, -PAD, 0),
    view.P(SIZE + PAD, SIZE + PAD, 0),
    view.P(-PAD, SIZE + PAD, 0),
  ];
  const shadow = plate.map(([x, y]) => [x, y + 8]);
  const roads = [
    ...ROADS.map((gx) => [view.P(gx, -PAD, 0), view.P(gx, SIZE + PAD, 0)]),
    ...ROADS.map((gy) => [view.P(-PAD, gy, 0), view.P(SIZE + PAD, gy, 0)]),
  ];

  return (
    <svg
      className="site-plan"
      viewBox="0 20 360 275"
      role="img"
      aria-label={title}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    >
      <polygon points={toPoints(shadow)} className="plan-shadow" />
      <polygon points={toPoints(plate)} fill={PLAN_GROUND.fill} stroke={PLAN_GROUND.stroke} strokeWidth="1" />
      {roads.map(([a, b], i) => (
        <line
          key={`road-${i}`}
          x1={a[0]}
          y1={a[1]}
          x2={b[0]}
          y2={b[1]}
          stroke={PLAN_GROUND.road}
          strokeWidth="1"
          strokeDasharray="3 4"
        />
      ))}
      {lots.map((lot) => (
        <Pad
          key={`pad-${lot.code}`}
          P={view.P}
          col={lot.col}
          row={lot.row}
          fill={PLAN_COLORS[lot.status].top}
          stroke={PLAN_COLORS[lot.status].stroke}
        />
      ))}
      <Pad
        P={view.P}
        col={crane.col}
        row={crane.row}
        fill={PLAN_GROUND.construction}
        stroke={PLAN_GROUND.constructionStroke}
        dashed
      />
      {items.map((item) => item.node)}
    </svg>
  );
}