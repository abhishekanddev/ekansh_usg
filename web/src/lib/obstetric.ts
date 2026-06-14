/**
 * Obstetric ultrasound calculations.
 *
 * ⚠️ CLINICAL DISCLAIMER: These use published regression formulas (Hadlock 1984,
 * 1985) and are provided as a reporting aid only. Results MUST be reviewed and
 * confirmed by the reporting radiologist before being relied upon clinically.
 * Validate against your reference charts before production use.
 *
 * Biometry inputs are in millimetres (mm); formulas convert to cm internally.
 * GA is returned in days; helpers format to "Xw Yd".
 */

const PREGNANCY_DAYS = 280; // 40 weeks

/** GA from last menstrual period (Naegele). */
export function gaFromLmpDays(lmpIso: string, onIso?: string): number | null {
  const lmp = new Date(lmpIso);
  if (isNaN(lmp.getTime())) return null;
  const on = onIso ? new Date(onIso) : new Date();
  const days = Math.round((on.getTime() - lmp.getTime()) / 86_400_000);
  return days >= 0 ? days : null;
}

/** EDD from LMP = LMP + 280 days. */
export function eddFromLmp(lmpIso: string): string | null {
  const lmp = new Date(lmpIso);
  if (isNaN(lmp.getTime())) return null;
  return toIso(addDays(lmp, PREGNANCY_DAYS));
}

/** EDD implied by a GA (in days) measured on a given scan date. */
export function eddFromGa(gaDays: number, onIso?: string): string {
  const on = onIso ? new Date(onIso) : new Date();
  return toIso(addDays(on, PREGNANCY_DAYS - gaDays));
}

// ── Hadlock GA regressions (parameter in cm → GA in weeks) ──────────────────

function weeksToDays(w: number): number {
  return Math.round(w * 7);
}

export function gaFromBpdDays(bpdMm: number): number | null {
  if (!bpdMm) return null;
  const b = bpdMm / 10;
  return weeksToDays(9.54 + 1.482 * b + 0.1676 * b * b);
}

export function gaFromFlDays(flMm: number): number | null {
  if (!flMm) return null;
  const f = flMm / 10;
  return weeksToDays(10.35 + 2.46 * f + 0.17 * f * f);
}

export function gaFromHcDays(hcMm: number): number | null {
  if (!hcMm) return null;
  const h = hcMm / 10;
  return weeksToDays(8.96 + 0.54 * h + 0.0003 * h * h * h);
}

export function gaFromAcDays(acMm: number): number | null {
  if (!acMm) return null;
  const a = acMm / 10;
  return weeksToDays(8.14 + 0.753 * a + 0.0036 * a * a);
}

/** Average GA across available biometry parameters. */
export function gaFromBiometryDays(b: {
  bpd?: number; hc?: number; ac?: number; fl?: number;
}): number | null {
  const vals = [
    b.bpd ? gaFromBpdDays(b.bpd) : null,
    b.hc ? gaFromHcDays(b.hc) : null,
    b.ac ? gaFromAcDays(b.ac) : null,
    b.fl ? gaFromFlDays(b.fl) : null,
  ].filter((v): v is number => v != null);
  if (!vals.length) return null;
  return Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
}

/**
 * Estimated Fetal Weight — Hadlock 4-parameter formula (BPD, HC, AC, FL).
 * All inputs in mm (converted to cm). Returns grams, or null if incomplete.
 * log10(EFW) = 1.3596 - 0.00386*AC*FL + 0.0064*HC + 0.00061*BPD*AC
 *              + 0.0424*AC + 0.174*FL
 */
export function efwHadlockGrams(b: {
  bpd?: number; hc?: number; ac?: number; fl?: number;
}): number | null {
  if (!b.bpd || !b.hc || !b.ac || !b.fl) return null;
  const bpd = b.bpd / 10, hc = b.hc / 10, ac = b.ac / 10, fl = b.fl / 10;
  const log10 =
    1.3596 - 0.00386 * ac * fl + 0.0064 * hc + 0.00061 * bpd * ac +
    0.0424 * ac + 0.174 * fl;
  return Math.round(Math.pow(10, log10));
}

// ── Formatting / helpers ────────────────────────────────────────────────────

export function formatGa(days: number | null | undefined): string {
  if (days == null) return "—";
  const w = Math.floor(days / 7);
  const d = days % 7;
  return `${w}w ${d}d`;
}

/** Discrepancy (in days) between LMP dating and biometry dating. */
export function gaDiscrepancyDays(lmpDays: number | null, bioDays: number | null): number | null {
  if (lmpDays == null || bioDays == null) return null;
  return Math.abs(lmpDays - bioDays);
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}
function toIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
