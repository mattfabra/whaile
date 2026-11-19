export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Rotate an eye anchored on the unit sphere, then project to the face. */
export function projectEye(x0: number, tx: number, ty: number) {
  tx = clamp(tx, -0.92, 0.92);
  ty = clamp(ty, -0.92, 0.92);
  const yaw = Math.asin(clamp(tx, -0.92, 0.92));
  const pitch = Math.asin(clamp(ty, -0.92, 0.92));
  const z0 = Math.sqrt(1 - x0 * x0);
  const x1 = x0 * Math.cos(yaw) + z0 * Math.sin(yaw);
  const z1 = z0 * Math.cos(yaw) - x0 * Math.sin(yaw);
  const y2 = z1 * Math.sin(pitch);
  const z2 = z1 * Math.cos(pitch);
  const near = clamp(z2, 0, 1);
  const k = 0.45 + 0.55 * near;
  return { x: x1, y: y2, sx: k * (0.7 + 0.3 * near), sy: k, tilt: tx * ty * 14 };
}

export function springStep(position: number, velocity: number, target: number, dt: number) {
  const step = clamp(dt, 0, 1 / 30);
  const v = velocity + ((target - position) * 100 - velocity * 20) * step;
  return { position: position + v * step, velocity: v };
}