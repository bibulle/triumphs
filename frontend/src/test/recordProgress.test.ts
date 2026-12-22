import { describe, it, expect } from 'vitest';
import { summarizeProgress } from '../recordProgress';

const steps = (points: number) => ({
  completed: false,
  objectives: [],
  intervalObjectives: [25, 50, 75, 100].map(completionValue => ({
    current: Math.min(points, completionValue), completionValue,
  })),
});

describe('summarizeProgress', () => {
  it('returns null when there is nothing to measure', () => {
    expect(summarizeProgress(undefined)).toBeNull();
    expect(summarizeProgress({ completed: false, objectives: [] })).toBeNull();
  });

  it('sums plain objectives in a single segment', () => {
    expect(summarizeProgress({
      completed: false,
      objectives: [{ current: 1, completionValue: 1 }, { current: 2, completionValue: 11 }],
    })).toEqual({ current: 3, total: 12, segments: [0.25] });
  });

  it('counts reached steps and fills the next one from the previous target', () => {
    expect(summarizeProgress(steps(63))).toEqual({
      current: 2, total: 4, segments: [1, 1, 0.52, 0], next: { current: 63, total: 75 },
    });
    expect(summarizeProgress(steps(9))).toEqual({
      current: 0, total: 4, segments: [0.36, 0, 0, 0], next: { current: 9, total: 25 },
    });
  });

  it('has no next step once all are reached', () => {
    expect(summarizeProgress(steps(100))).toEqual({ current: 4, total: 4, segments: [1, 1, 1, 1] });
  });

  it('gives objectives priority over steps', () => {
    expect(summarizeProgress({ ...steps(63), objectives: [{ current: 1, completionValue: 2 }] }))
      .toEqual({ current: 1, total: 2, segments: [0.5] });
  });
});
