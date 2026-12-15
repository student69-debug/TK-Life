-- TK Life tile "วิชาการ" kept its number after the bell was opened in TK-Academic (owner, 15 Dec 2026):
-- TK-Academic never sets acad_notices.read_at; it stores the newest notice seen in private.acad_bell.marks ->> 'at'
-- (and 'cleared'). hub_my_counts now counts only academic notices newer than that mark (read only, TK-Academic's table untouched).
do $$ declare f text; g text; begin
  f := pg_get_functiondef('public.hub_my_counts()'::regprocedure);
  g := replace(f, $a$(select count(*) from public.acad_notices a where a.user_id = me and a.read_at is null and a.at > since)$a$,
    $a$(select count(*) from public.acad_notices a where a.user_id = me and a.read_at is null and a.at > since
      and a.at > coalesce((select greatest(case when b.marks ->> 'at' ~ '^\d{4}-\d\d-\d\dT' then (b.marks ->> 'at')::timestamptz end,
                                           case when b.marks ->> 'cleared' ~ '^\d{4}-\d\d-\d\dT' then (b.marks ->> 'cleared')::timestamptz end)
                           from private.acad_bell b where b.user_id = me), '-infinity'::timestamptz))$a$);
  if g = f then raise exception 'hub_my_counts patch did not apply'; end if;
  execute g;
end $$;
