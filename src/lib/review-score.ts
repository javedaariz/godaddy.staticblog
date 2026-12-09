// Review scoring. A score is only published when the evidence supports every criterion.
import { criteriaFor, total } from '../data/scoring.ts';

export type EvidenceLevel = 'hands-on' | 'partial' | 'research' | 'pending';

export interface ScoreResult {
  /** Weighted score out of 10, one decimal place. null when it cannot be published. */
  overall: number | null;
  /** Why there is no overall score, for display. */
  reason: string | null;
  rows: { key: string; label: string; weight: number; score: number | null }[];
}

export function reviewScore(category: string, scores: Record<string, number>, level: EvidenceLevel): ScoreResult {
  const criteria = criteriaFor(category);
  const rows = criteria.map((c) => ({ key: c.key, label: c.label, weight: c.weight, score: Number.isFinite(scores[c.key]) ? scores[c.key] : null }));
  if (level !== 'hands-on') {
    return { overall: null, reason: 'No overall score: this review is not based on completed hands-on testing.', rows };
  }
  const missing = rows.filter((r) => r.score === null || r.score < 0 || r.score > 10);
  if (missing.length) {
    return { overall: null, reason: `No overall score: ${missing.map((m) => m.label.toLowerCase()).join(', ')} not scored yet.`, rows };
  }
  const sum = rows.reduce((s, r) => s + (r.score as number) * r.weight, 0) / total(criteria);
  return { overall: Math.round(sum * 10) / 10, reason: null, rows };
}

export const evidenceLabels: Record<EvidenceLevel, string> = {
  'hands-on': 'Hands-on tested',
  partial: 'Partially tested',
  research: 'Research-based, not hands-on tested',
  pending: 'Pending verification',
};
