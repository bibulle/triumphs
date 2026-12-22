import type { RecordProgress, ObjectiveProgress } from './data';

export interface ProgressSummary {
  /** Reached steps for a tiered triumph, otherwise the sum of the objectives */
  current: number;
  total: number;
  /** Fill ratio (0–1) of each bar segment: one per step, or a single one without steps */
  segments: number[];
  /** Points towards the next step (e.g. 63/75), only for tiered triumphs */
  next?: { current: number; total: number };
}

function clamp(ratio: number): number {
  return Math.max(0, Math.min(1, ratio));
}

function stepRatio(step: ObjectiveProgress, previousTarget: number): number {
  if (step.current >= step.completionValue) return 1;
  // Steps are cumulative (25, 50, 75…): each segment only covers its own range
  const from = previousTarget < step.completionValue ? previousTarget : 0;
  return clamp((step.current - from) / (step.completionValue - from));
}

/** What the table cells and mobile cards show; null when the record has nothing to measure. */
export function summarizeProgress(record: RecordProgress | undefined): ProgressSummary | null {
  const objectives = record?.objectives ?? [];
  const total = objectives.reduce((s, o) => s + o.completionValue, 0);
  if (total > 0) {
    const current = objectives.reduce((s, o) => s + o.current, 0);
    return { current, total, segments: [clamp(current / total)] };
  }

  const steps = record?.intervalObjectives ?? [];
  if (steps.length === 0) return null;
  const next = steps.find(s => s.current < s.completionValue);
  return {
    current: steps.filter(s => s.current >= s.completionValue).length,
    total: steps.length,
    segments: steps.map((s, i) => stepRatio(s, i > 0 ? steps[i - 1].completionValue : 0)),
    ...(next ? { next: { current: next.current, total: next.completionValue } } : {}),
  };
}
