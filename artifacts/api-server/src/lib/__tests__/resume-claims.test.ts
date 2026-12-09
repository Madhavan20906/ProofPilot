import { describe, expect, it } from "vitest";
import {
  createDemoState,
  recalculate,
  evaluateScenario,
  SCENARIOS,
  type DecisionState,
} from "../decision-engine";

/** Reweight like createSensitivity: target gets `weight`, others share the rest pro rata. */
function leaderAtWeight(state: DecisionState, criterionId: string, weight: number): string {
  const others = state.criteria.filter((c) => c.id !== criterionId);
  const otherTotal = others.reduce((s, c) => s + c.weight, 0);
  const reweighted: DecisionState = {
    ...state,
    criteria: state.criteria.map((c) => ({
      ...c,
      weight: c.id === criterionId ? weight : c.weight * ((100 - weight) / otherTotal),
    })),
  };
  return recalculate(reweighted).recommendation.optionName;
}

describe("Deterministic scoring engine", () => {
  it("produces identical output across 10,000 recalculations", () => {
    const state = createDemoState();
    const strip = (s: DecisionState) =>
      JSON.stringify({ ...s, activity: undefined, updatedAt: undefined, lastUpdated: undefined });
    const reference = strip(recalculate(state));
    let identical = 0;
    for (let i = 0; i < 10_000; i++) {
      if (strip(recalculate(state)) === reference) identical++;
    }
    console.log(`[resume-claims] identical recalculations: ${identical}/10000`);
    expect(identical).toBe(10_000);
  });

  it("finds the privacy weight at which the top pick flips", () => {
    const state = createDemoState();
    const base = leaderAtWeight(state, "privacy", 0);
    let flip: number | null = null;
    for (let tenth = 0; tenth <= 1000; tenth++) {
      const w = tenth / 10;
      if (leaderAtWeight(state, "privacy", w) !== base) {
        flip = w;
        break;
      }
    }
    console.log(`[resume-claims] leader at 0% privacy: ${base}; flips at ${flip}% privacy weight`);
    expect(flip).not.toBeNull();
  });

  it("each candidate option ranks first under at least one preset scenario", () => {
    const state = createDemoState();
    const leaders = Object.keys(SCENARIOS).map((id) => evaluateScenario(state, id).leader);
    console.log(`[resume-claims] scenario leaders: ${JSON.stringify(Object.fromEntries(Object.keys(SCENARIOS).map((id, i) => [id, leaders[i]])))}`);
    const optionNames = recalculate(state).options.map((o) => o.name);
    console.log(`[resume-claims] options: ${optionNames.length}`);
    for (const name of optionNames) expect(leaders).toContain(name);
  });
});
