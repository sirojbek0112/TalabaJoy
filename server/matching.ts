import { RoommatePreferences } from './types.ts';

export interface CompatibilityFactor {
  key: 'budget' | 'city' | 'university' | 'cleanliness' | 'sleep' | 'smoking' | 'study';
  score: number;
  maxScore: number;
  matched: boolean;
}

export interface CompatibilityResult {
  score: number;
  factors: CompatibilityFactor[];
}

/**
 * Computes roommate compatibility strictly from real stored preferences.
 * Never returns invented placeholder scores — if preferences are incomplete, returns null.
 */
export function calculateCompatibility(
  a?: RoommatePreferences | null,
  b?: RoommatePreferences | null
): CompatibilityResult | null {
  if (!a || !b) return null;

  const factors: CompatibilityFactor[] = [];

  // 1. Budget overlap (25 pts)
  const overlapStart = Math.max(a.budgetMin, b.budgetMin);
  const overlapEnd = Math.min(a.budgetMax, b.budgetMax);
  let budgetScore = 0;
  if (overlapEnd >= overlapStart) {
    const minSpan = Math.max(1, Math.min(a.budgetMax - a.budgetMin, b.budgetMax - b.budgetMin));
    const ratio = Math.min(1, (overlapEnd - overlapStart + 100000) / (minSpan + 100000));
    budgetScore = Math.round(18 + ratio * 7);
  } else {
    const gap = overlapStart - overlapEnd;
    budgetScore = Math.max(0, Math.round(18 - (gap / 1000000) * 14));
  }
  factors.push({ key: 'budget', score: budgetScore, maxScore: 25, matched: budgetScore >= 18 });

  // 2. Preferred city (20 pts)
  const cityMatched = a.preferredCity === b.preferredCity;
  factors.push({ key: 'city', score: cityMatched ? 20 : 0, maxScore: 20, matched: cityMatched });

  // 3. University (15 pts)
  const uniMatched = Boolean(a.universitySlug && a.universitySlug === b.universitySlug);
  const uniScore = uniMatched ? 15 : cityMatched ? 7 : 0;
  factors.push({ key: 'university', score: uniScore, maxScore: 15, matched: uniMatched });

  // 4. Cleanliness (15 pts)
  const cleanMap = { relaxed: 0, tidy: 1, very_clean: 2 };
  const cleanDiff = Math.abs(cleanMap[a.cleanliness] - cleanMap[b.cleanliness]);
  const cleanScore = cleanDiff === 0 ? 15 : cleanDiff === 1 ? 9 : 2;
  factors.push({ key: 'cleanliness', score: cleanScore, maxScore: 15, matched: cleanDiff === 0 });

  // 5. Sleep schedule (12 pts)
  const sleepMatched = a.sleepSchedule === b.sleepSchedule;
  const sleepFlexible = a.sleepSchedule === 'flexible' || b.sleepSchedule === 'flexible';
  const sleepScore = sleepMatched ? 12 : sleepFlexible ? 8 : 2;
  factors.push({ key: 'sleep', score: sleepScore, maxScore: 12, matched: sleepMatched });

  // 6. Smoking preference (8 pts)
  const smokeMatched = a.smoking === b.smoking;
  const smokeNear =
    (a.smoking === 'non_smoker' && b.smoking === 'outdoor_only') ||
    (a.smoking === 'outdoor_only' && b.smoking === 'non_smoker') ||
    (a.smoking === 'outdoor_only' && b.smoking === 'smoker') ||
    (a.smoking === 'smoker' && b.smoking === 'outdoor_only');
  const smokeScore = smokeMatched ? 8 : smokeNear ? 4 : 0;
  factors.push({ key: 'smoking', score: smokeScore, maxScore: 8, matched: smokeMatched });

  // 7. Study habit (5 pts)
  const studyMatched = a.studyHabit === b.studyHabit;
  const studyScore = studyMatched ? 5 : a.studyHabit === 'balanced' || b.studyHabit === 'balanced' ? 3 : 1;
  factors.push({ key: 'study', score: studyScore, maxScore: 5, matched: studyMatched });

  const total = factors.reduce((sum, f) => sum + f.score, 0);
  return {
    score: Math.min(100, Math.max(0, total)),
    factors,
  };
}
