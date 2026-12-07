import type { LoadPriority } from "../../infrastructure/device-protocol/protocol.mjs";

export type NumericRange = Readonly<{ minimum: number; maximum: number }>;
export type LightProxyBand = Readonly<{ maximumProxy: number; irradianceWm2: number }>;
export type PhysicalHostPolicy = Readonly<{
  maximumReceiptAgeMs: number;
  lightProxyRange: NumericRange;
  lightProxyBands: readonly LightProxyBand[];
  temperatureCRange: NumericRange;
  hydroSetpointFractionRange: NumericRange;
  maximumRequestedFlowM3s: number;
  nonCriticalDemandFractionByPriority: Readonly<Record<LoadPriority, number>>;
}>;

function validRange(range: NumericRange): boolean {
  return Number.isFinite(range.minimum) && Number.isFinite(range.maximum)
    && range.minimum < range.maximum;
}

export function isValidPhysicalHostPolicy(policy: PhysicalHostPolicy): boolean {
  return Number.isFinite(policy.maximumReceiptAgeMs) && policy.maximumReceiptAgeMs > 0
    && validRange(policy.lightProxyRange)
    && validRange(policy.temperatureCRange)
    && validRange(policy.hydroSetpointFractionRange)
    && Number.isFinite(policy.maximumRequestedFlowM3s) && policy.maximumRequestedFlowM3s > 0
    && policy.lightProxyBands.length > 0
    && policy.lightProxyBands.every((band, index) => {
      const previous = policy.lightProxyBands[index - 1];
      return Number.isFinite(band.maximumProxy)
        && band.maximumProxy >= policy.lightProxyRange.minimum
        && band.maximumProxy <= policy.lightProxyRange.maximum
        && Number.isFinite(band.irradianceWm2) && band.irradianceWm2 >= 0
        && (index === 0 || (previous !== undefined && band.maximumProxy > previous.maximumProxy));
    })
    && policy.lightProxyBands.at(-1)?.maximumProxy === policy.lightProxyRange.maximum
    && [policy.nonCriticalDemandFractionByPriority.critical,
      policy.nonCriticalDemandFractionByPriority.balanced,
      policy.nonCriticalDemandFractionByPriority.comfort]
      .every((fraction) => Number.isFinite(fraction) && fraction >= 0 && fraction <= 1);
}
