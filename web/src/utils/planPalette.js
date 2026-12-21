// Mỗi trạng thái có màu mặt trên, mặt trái, mặt phải, màu mái, viền và chữ
export const PLAN_COLORS = {
  available: { top: '#D7E8D3', left: '#B3CDAE', right: '#9CBB96', roofL: '#5F8A6E', roofR: '#7FA58C', stroke: '#3C7257', text: '#1F4636' },
  reserved: { top: '#F4E7BF', left: '#E0CB8E', right: '#CDB673', roofL: '#9C7A2A', roofR: '#B99A4E', stroke: '#8C6D1F', text: '#5C4611' },
  deposit: { top: '#F3D5C2', left: '#E2B39A', right: '#D29A7E', roofL: '#9B5434', roofR: '#B8785A', stroke: '#9B4B2A', text: '#6B3018' },
  sold: { top: '#D5DBE0', left: '#B4BEC7', right: '#9AA6B1', roofL: '#5F6B75', roofR: '#7C8893', stroke: '#56626C', text: '#2F3A43' },
};

export const PLAN_GROUND = {
  fill: '#DCE3D8',
  stroke: '#B5C2B1',
  road: '#9FB09B',
  construction: '#E8E1CC',
  constructionStroke: '#B9AC8A',
};

// Sân vườn trên mái biệt thự
export const PLAN_GARDEN = { top: '#CFE3C2', left: '#9DBB8E', right: '#B4CFA5', stroke: '#5E7F55' };

// Cụm máy, sân thượng, khối phụ trợ
export const PLAN_MECH = { top: '#F1EEE4', left: '#D8D3C4', right: '#C6C0AE', stroke: '#8C8674' };

export const PLAN_CRANE = '#C9A13B';