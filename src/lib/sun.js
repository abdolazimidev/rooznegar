const d2r = Math.PI / 180;
export function sunPos(now) {
  const y = now.getUTCFullYear();
  const N = Math.floor((Date.UTC(y, now.getUTCMonth(), now.getUTCDate()) - Date.UTC(y, 0, 0)) / 864e5);
  const utcH = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
  const B = (2 * Math.PI * (N - 81)) / 365;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const decl = -23.44 * Math.cos((2 * Math.PI * (N + 10)) / 365) * d2r;
  let lon = (12 - utcH - eot / 60) * 15;
  lon = ((lon + 540) % 360) - 180;
  return { decl, lon };
}
export function nightPath(sun) {
  let t = Math.tan(sun.decl); if (Math.abs(t) < 0.001) t = t < 0 ? -0.001 : 0.001;
  const pts = [];
  for (let lo = -180; lo <= 180; lo += 3) {
    const la = Math.atan(-Math.cos((lo - sun.lon) * d2r) / t) / d2r;
    pts.push(`${((lo + 180) * 2).toFixed(1)} ${Math.max(0, Math.min(284, (84 - la) * 2)).toFixed(1)}`);
  }
  return sun.decl > 0 ? `M${pts.join(' L')} L720 284 L0 284 Z` : `M${pts.join(' L')} L720 0 L0 0 Z`;
}
export const sunElevation = (lat, lon, sun) =>
  Math.asin(Math.sin(lat * d2r) * Math.sin(sun.decl) + Math.cos(lat * d2r) * Math.cos(sun.decl) * Math.cos((lon - sun.lon) * d2r)) / d2r;
