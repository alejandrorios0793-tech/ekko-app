// Composiciones multicámara: dónde va cada cámara en el lienzo (medidas sobre 1920×1080)
export const LAYOUT_KINDS = {
  side: { name: 'Lado a lado', slots: 2 },
  pip: { name: 'Imagen en imagen', slots: 2 },
  three: { name: 'Una grande y dos', slots: 3 },
  grid: { name: 'Cuatro', slots: 4 },
};
export function layoutRects(kind) {
  const W = 1920, H = 1080, m = 70, g = 32;
  const r = (x, y, w) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round((w * 9) / 16) });
  switch (kind) {
    case 'pip': {
      const small = 600;
      return [r(0, 0, W), r(W - m - small, H - m - (small * 9) / 16, small)];
    }
    case 'three': {
      // grande a la izquierda; dos pequeñas apiladas que suman su misma altura
      const bw = (W - 2 * m - g + (g * 8) / 9) / 1.5, bh = (bw * 9) / 16;
      const sh = (bh - g) / 2, sw = (sh * 16) / 9, top = (H - bh) / 2, x2 = m + bw + g;
      return [r(m, top, bw), r(x2, top, sw), r(x2, top + sh + g, sw)];
    }
    case 'grid': {
      const h = (H - 2 * m - g) / 2, w = (h * 16) / 9, x0 = (W - 2 * w - g) / 2;
      return [r(x0, m, w), r(x0 + w + g, m, w), r(x0, m + h + g, w), r(x0 + w + g, m + h + g, w)];
    }
    default: { // side
      const w = (W - 2 * m - g) / 2, y = (H - (w * 9) / 16) / 2;
      return [r(m, y, w), r(m + w + g, y, w)];
    }
  }
}
