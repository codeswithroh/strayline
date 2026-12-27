import assert from "node:assert/strict";
import { test } from "node:test";
import { amounts, exampleGoal, STEP } from "../lib/goals.ts";

const goals = Array.from({ length: 300 }, (_, i) => exampleGoal({ id: `animal-${i}` }));

test("example goals always start partly funded and unfinished", () => {
  for (const { raised, target } of goals) {
    assert.ok(raised >= STEP && raised < target);
    assert.equal(raised % STEP, 0);
  }
});

test("every goal can be finished and never overpaid", () => {
  for (const goal of goals) {
    const left = goal.target - goal.raised;
    const options = amounts(goal);
    assert.ok(options.includes(left));
    assert.ok(options.every((amount) => amount > 0 && amount <= left));
  }
});
