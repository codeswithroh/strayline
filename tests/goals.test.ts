import assert from "node:assert/strict";
import { test } from "node:test";
import { amounts, goalFor, STEP } from "../lib/goals.ts";

const goals = Array.from({ length: 300 }, (_, i) => goalFor({ id: `animal-${i}`, species: i % 2 ? "cat" : "dog" }));

test("goals always start partly funded and unfinished", () => {
  for (const { raised, target } of goals) {
    assert.ok(raised >= STEP && raised < target);
    assert.equal(raised % STEP, 0);
  }
});

test("a listing asks for what it says it lacks", () => {
  assert.equal(goalFor({ id: "a", species: "cat", need: "deworming" }).name, "Deworming");
});

test("every goal can be finished and never overpaid", () => {
  for (const goal of goals) {
    const left = goal.target - goal.raised;
    const options = amounts(goal);
    assert.ok(options.includes(left));
    assert.ok(options.every((amount) => amount > 0 && amount <= left));
  }
});
