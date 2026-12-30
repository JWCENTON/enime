export const qualityCaps = { LOW: 1, MEDIUM: 1.25, HIGH: 1.5, ULTRA: 2 } as const;
export type QualityProfile = keyof typeof qualityCaps;
export function selectQuality(gpu: string, cores: number, memory: number): QualityProfile {
  if (/swiftshader|llvmpipe|software/i.test(gpu) || cores <= 2 || memory <= 2) return 'LOW';
  if (/intel|integrated|mali|adreno/i.test(gpu) || cores < 8 || memory < 8) return 'MEDIUM';
  return 'HIGH';
}
export function technicalQuality(value: string | null): QualityProfile | undefined {
  return value && Object.hasOwn(qualityCaps, value) ? (value as QualityProfile) : undefined;
}
