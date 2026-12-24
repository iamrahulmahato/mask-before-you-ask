import type { Detector } from '../src/models/detectors/Detector';

export function valuesFound(detector: Detector, text: string): string[] {
  return detector.detect(text).map((m) => m.value);
}
