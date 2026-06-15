/** Default clock speed (%) applied to machines when no overclock is requested. */
export const DEFAULT_CLOCK_PERCENT = 100;

/**
 * Scales a base rate (per minute) by a clock percentage.
 * e.g. effectiveRate(20, 150) -> 30
 */
export function effectiveRate(baseRate: number, clockPercent: number): number {
  return baseRate * (clockPercent / 100);
}

/**
 * Power consumption scales super-linearly with clock speed:
 * power = basePower * (clock/100) ^ exponent
 * `exponent` should come from `logistics.overclockPowerExponent` (~1.321928).
 */
export function powerForClock(basePowerMW: number, clockPercent: number, exponent: number): number {
  return basePowerMW * Math.pow(clockPercent / 100, exponent);
}
