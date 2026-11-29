/** SVG path for a five-pointed star centred on (cx, cy). */
export function starPath(cx: number, cy: number, outer: number, inner = outer * 0.48): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    points.push(
      `${(cx + radius * Math.cos(angle)).toFixed(2)} ${(cy + radius * Math.sin(angle)).toFixed(2)}`,
    );
  }
  return `M${points.join('L')}Z`;
}

/** Four-pointed sparkle, used for twinkles and glints. */
export function sparklePath(cx: number, cy: number, size: number): string {
  const s = size;
  const w = size * 0.22;
  return `M${cx} ${cy - s}Q${cx + w} ${cy - w} ${cx + s} ${cy}Q${cx + w} ${cy + w} ${cx} ${cy + s}Q${cx - w} ${cy + w} ${cx - s} ${cy}Q${cx - w} ${cy - w} ${cx} ${cy - s}Z`;
}
