// Vị trí lô trên mặt bằng 3 x 3. Ô (col 2, row 0) dành cho cần cẩu nên không có lô.
const LOT_POSITIONS = [
  { col: 0, row: 0 }, { col: 1, row: 0 },
  { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 2, row: 1 },
  { col: 0, row: 2 }, { col: 1, row: 2 }, { col: 2, row: 2 },
];

// Loại hình bất động sản -> kiểu công trình trên mặt bằng
const PLAN_KIND = {
  chung_cu: 'tower',
  nha_pho: 'house',
  nha_pho_kinh_doanh: 'shop',
  biet_thu: 'villa',
};

// Nhãn lô: hàng A, B, C và cột 1, 2, 3
function lotLabel(col, row) {
  return `${String.fromCharCode(65 + row)}${col + 1}`;
}

function isValidLot(col, row) {
  return LOT_POSITIONS.some((p) => p.col === col && p.row === row);
}

// Chiều cao cột (px) theo giá tính bằng tỷ đồng
function heightFromPrice(price) {
  const billions = price / 1e9;
  return Math.round(Math.min(84, Math.max(20, 20 + billions * 3)));
}

function toPlanLot(property) {
  return {
    code: lotLabel(property.lot.col, property.lot.row),
    propertyId: String(property._id),
    status: property.status,
    kind: PLAN_KIND[property.type] || 'house',
    ridge: property.ridge || 'x',
    col: property.lot.col,
    row: property.lot.row,
    h: heightFromPrice(property.price),
  };
}

module.exports = { LOT_POSITIONS, lotLabel, isValidLot, toPlanLot };