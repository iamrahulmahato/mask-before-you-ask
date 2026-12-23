import type { Detector } from '../src/models/detectors/Detector';

/** The values a detector finds in `text`, which keeps test expectations readable. */
export function valuesFound(detector: Detector, text: string): string[] {
  return detector.detect(text).map((m) => m.value);
}
