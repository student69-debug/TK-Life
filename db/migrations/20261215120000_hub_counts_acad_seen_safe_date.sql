-- TK Life team review (15 Dec 2026): a mark like "2026-13-99T…" passed the regex, then the cast failed and hub_my_counts errored whole.
-- pg_input_is_valid (PG16+) checks the full value; a bad mark is simply ignored.
do $$ declare f text; g text; begin
  f := pg_get_functiondef('public.hub_my_counts()'::regprocedure);
  g := replace(f, $a$case when b.marks ->> 'at' ~ '^\d{4}-\d\d-\d\dT' then$a$, $a$case when pg_input_is_valid(b.marks ->> 'at', 'timestamptz') then$a$);
  g := replace(g, $a$case when b.marks ->> 'cleared' ~ '^\d{4}-\d\d-\d\dT' then$a$, $a$case when pg_input_is_valid(b.marks ->> 'cleared', 'timestamptz') then$a$);
  if g = f or position('~ ''^\d{4}' in g) > 0 then raise exception 'hub_my_counts patch did not apply'; end if;
  execute g;
end $$;
