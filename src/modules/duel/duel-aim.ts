/**
 * Kamonchilar dueli: mo'ljal (crosshair) trayektoriyasi va nishon zonalari.
 * BU FAYL IKKI JOYDA BIR XIL: backend `src/modules/duel/duel-aim.ts` va frontend
 * `src/features/games/duel/duelAim.ts`. O'zgartirsangiz ikkalasini ham o'zgartiring.
 *
 * Nishon koordinatalari: markaz (0, 0), har yo'nalishda -50..50.
 * Trayektoriya — "nafas oluvchi spiral": crosshair markaz atrofida aylanadi, markazdan masofasi esa
 * 46 * |cos(w·t)| — ya'ni davriy ravishda markazdan o'tadi. Darajaga qarab tezlik (speed) oshadi va
 * zonalar kichrayadi, shuning uchun "to'g'ri payt" oynasi qisqaradi (A1 boshga ~0.23 s, C2 ~0.07 s).
 * Parametrlar (seed, speed) server tomonidan beriladi, ikkala tomon bir xil nuqtani hisoblaydi.
 */

export const AIM_MS = 4000;

export interface AimZones {
  head: number; // markaz doirasining radiusi (bosh, -2)
  body: number; // tana doirasining radiusi (-1)
}

export interface AimParams {
  seed: number;
  speed: number;
}

export type AimZone = 'head' | 'body' | 'miss';

/** Daraja bo'yicha: A1 eng sekin va katta zonalar, C2 eng tez va kichik. */
export const AIM_LEVELS: Record<string, { speed: number; zones: AimZones }> = {
  a1: { speed: 1.0, zones: { head: 10, body: 24 } },
  a2: { speed: 1.15, zones: { head: 9, body: 22 } },
  b1: { speed: 1.3, zones: { head: 8, body: 20 } },
  b2: { speed: 1.5, zones: { head: 7, body: 18 } },
  c1: { speed: 1.7, zones: { head: 6.5, body: 17 } },
  c2: { speed: 1.9, zones: { head: 6, body: 16 } },
};

/** Crosshair nuqtasi mo'ljallash boshlanganidan `ms` millisekund o'tgach. */
export function crosshairAt(params: AimParams, ms: number) {
  const t = (Math.max(0, ms) / 1000) * params.speed;
  const pulse = Math.PI * (0.55 + (params.seed % 5) * 0.05);
  const spin = 2 * Math.PI * (0.35 + (params.seed % 7) * 0.04) * (params.seed % 2 ? 1 : -1);
  const radius = 46 * Math.abs(Math.cos(pulse * t));
  const angle = spin * t + ((params.seed % 360) * Math.PI) / 180;
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}

/** Nuqta qaysi zonaga tushdi: markazdan masofa bo'yicha. */
export function zoneOf(point: { x: number; y: number }, zones: AimZones): AimZone {
  const distance = Math.hypot(point.x, point.y);
  if (distance <= zones.head) return 'head';
  if (distance <= zones.body) return 'body';
  return 'miss';
}

export const ZONE_DAMAGE: Record<AimZone, number> = { head: 2, body: 1, miss: 0 };
