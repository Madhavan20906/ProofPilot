// Run: pnpm --dir ../api-server exec tsx --test ../proofpilot/src/lib/__tests__/approval-boundary.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

const mem = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
};
(globalThis as any).window = globalThis;

const store = await import("../store");
const { DEMO_ID } = await import("../demo");

const proposal = { title: "Agent-found benchmark", source: "Agent research", claim: "Option X is faster." };

test("agent evidence changes nothing until a human approves it", () => {
  const before = store.getDecisionStore(DEMO_ID);
  const action = store.proposeEvidenceStore(DEMO_ID, proposal);
  const pending = store.getDecisionStore(DEMO_ID);
  assert.equal(pending.evidence.length, before.evidence.length);
  assert.deepEqual(pending.recommendation, before.recommendation);
  assert.equal(pending.pendingActions[0].id, action.id);

  const approved = store.resolveActionStore(DEMO_ID, action.id, "approved");
  assert.equal(approved.evidence.length, before.evidence.length + 1);
  assert.equal(approved.evidence[0].status, "Approved");
});

test("rejected agent evidence is never added", () => {
  const before = store.getDecisionStore(DEMO_ID);
  const action = store.proposeEvidenceStore(DEMO_ID, proposal);
  const rejected = store.resolveActionStore(DEMO_ID, action.id, "rejected");
  assert.equal(rejected.evidence.length, before.evidence.length);
});
