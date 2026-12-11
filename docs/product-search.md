# Product search

Global suggestions are fetched on demand from `/api/search`; the page no longer
sends the complete product archive to each browser. PostgreSQL ranks weighted
full-text matches across product names, taglines, topics, and descriptions,
with `pg_trgm` matching for product-name typos. The API returns at most eight
suggestions.

The database migration is
`supabase/migrations/20261206131130_product_full_text_search.sql`. Apply it
before deploying the application version that calls the `search_products` RPC.
The function runs with caller privileges and relies on the existing public
read policy for `products`.

The search dialog requests global results after the query is debounced. If the
API is unavailable, it clearly reports the issue and falls back to matching
only the products for the selected day. Queries shorter than two characters
also stay local.
