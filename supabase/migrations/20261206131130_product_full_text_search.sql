create extension if not exists pg_trgm with schema extensions;

alter table public.products
  add column if not exists search_vector tsvector;

create or replace function public.update_product_search_vector()
returns trigger
language plpgsql
set search_path = pg_catalog, public, extensions, pg_temp
as $$
begin
  new.search_vector :=
    setweight(
      to_tsvector('simple'::regconfig, coalesce(new.name, '')),
      'A'
    ) ||
    setweight(
      to_tsvector('simple'::regconfig, coalesce(new.tagline, '')),
      'B'
    ) ||
    setweight(
      to_tsvector(
        'simple'::regconfig,
        coalesce(array_to_string(new.topic_names, ' '), '')
      ),
      'B'
    ) ||
    setweight(
      to_tsvector('simple'::regconfig, coalesce(new.description, '')),
      'C'
    );
  return new;
end;
$$;

drop trigger if exists products_search_vector_insert on public.products;
create trigger products_search_vector_insert
before insert on public.products
for each row
execute function public.update_product_search_vector();

drop trigger if exists products_search_vector_update on public.products;
create trigger products_search_vector_update
before update of name, tagline, description, topic_names on public.products
for each row
execute function public.update_product_search_vector();

alter table public.products disable trigger products_set_updated_at;

update public.products
set search_vector =
  setweight(
    to_tsvector('simple'::regconfig, coalesce(name, '')),
    'A'
  ) ||
  setweight(
    to_tsvector('simple'::regconfig, coalesce(tagline, '')),
    'B'
  ) ||
  setweight(
    to_tsvector(
      'simple'::regconfig,
      coalesce(array_to_string(topic_names, ' '), '')
    ),
    'B'
  ) ||
  setweight(
    to_tsvector('simple'::regconfig, coalesce(description, '')),
    'C'
  )
where search_vector is null;

alter table public.products enable trigger products_set_updated_at;
alter table public.products alter column search_vector set not null;

create index if not exists products_search_vector_idx
  on public.products using gin (search_vector);

create index if not exists products_name_trgm_idx
  on public.products using gin (name extensions.gin_trgm_ops);

create or replace function public.search_products(
  p_query text,
  p_selected_date date,
  p_limit integer default 8
)
returns table (
  id bigint,
  name text,
  tagline text,
  description text,
  website_url text,
  product_hunt_url text,
  votes_count integer,
  daily_rank integer,
  launch_date date,
  topic_names text[]
)
language sql
stable
security invoker
set search_path = pg_catalog, public, extensions, pg_temp
as $$
  with input as (
    select
      btrim(p_query) as query_text,
      websearch_to_tsquery('simple'::regconfig, btrim(p_query)) as query_terms
  ),
  matches as (
    select
      products.id,
      products.name,
      products.tagline,
      products.description,
      products.website_url,
      products.product_hunt_url,
      products.votes_count,
      products.daily_rank,
      products.launch_date,
      products.topic_names,
      products.search_vector,
      input.query_terms,
      input.query_text,
      similarity(products.name, input.query_text) as name_similarity
    from public.products
    cross join input
    where length(input.query_text) between 2 and 100
      and (
        products.search_vector @@ input.query_terms
        or products.name % input.query_text
      )
  )
  select
    matches.id,
    matches.name,
    matches.tagline,
    matches.description,
    matches.website_url,
    matches.product_hunt_url,
    matches.votes_count,
    matches.daily_rank,
    matches.launch_date,
    matches.topic_names
  from matches
  order by
    (lower(matches.name) = lower(matches.query_text)) desc,
    (matches.launch_date = p_selected_date) desc,
    ts_rank_cd(matches.search_vector, matches.query_terms) desc,
    matches.name_similarity desc,
    matches.launch_date desc,
    matches.votes_count desc,
    matches.daily_rank asc
  limit least(greatest(coalesce(p_limit, 8), 1), 8);
$$;

revoke all on function public.search_products(text, date, integer) from public;
grant execute on function public.search_products(text, date, integer) to anon, authenticated;