import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261206131130_product_full_text_search.sql",
    import.meta.url
  ),
  "utf8"
);

test("product search migration indexes weighted text and fuzzy product names", () => {
  assert.match(migration, /search_vector tsvector/i);
  assert.match(migration, /array_to_string\(new\.topic_names/i);
  assert.match(migration, /products_search_vector_update[\s\S]*before update of/i);
  assert.match(migration, /products_search_vector_idx[\s\S]*using gin/i);
  assert.match(migration, /products_name_trgm_idx[\s\S]*gin_trgm_ops/i);
  assert.match(migration, /products\.name % input\.query_text/i);
});

test("search RPC is bounded, read-only, and executes with caller privileges", () => {
  assert.match(migration, /security invoker/i);
  assert.doesNotMatch(migration, /security definer/i);
  assert.match(migration, /limit least\(greatest\(coalesce\(p_limit, 8\), 1\), 8\)/i);
  assert.match(migration, /revoke all on function public\.search_products/i);
  assert.match(migration, /grant execute on function public\.search_products[\s\S]*to anon, authenticated/i);
});
