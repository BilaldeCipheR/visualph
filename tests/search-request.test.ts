import assert from "node:assert/strict";
import test from "node:test";

import { parseProductSearchRequest } from "../lib/search-request.ts";

test("search request trims valid queries and accepts real calendar dates", () => {
  assert.deepEqual(parseProductSearchRequest("  maker tools  ", "2026-12-06"), {
    ok: true,
    query: "maker tools",
    selectedDate: "2026-12-06"
  });
});

test("search request rejects short or oversized queries", () => {
  assert.equal(parseProductSearchRequest("x", "2026-12-06").ok, false);
  assert.equal(parseProductSearchRequest("x".repeat(101), "2026-12-06").ok, false);
});

test("search request rejects missing and invalid dates", () => {
  assert.equal(parseProductSearchRequest("tools", null).ok, false);
  assert.equal(parseProductSearchRequest("tools", "2026-02-30").ok, false);
  assert.equal(parseProductSearchRequest("tools", "2026-12-6").ok, false);
});
