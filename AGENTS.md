Read CLAUDE.md for TK Life project rules and context. Reply in Thai.
For a team task run `node team.mjs "งานที่ต้องการ"` once. Inside a team run,
follow the assigned phase and never launch another agent or team command.
See docs/team.md. Keep private task history out of git.

Permanent development & performance rules (owner, 18 Dec 2026): read
docs/PERFORMANCE_RULES.md before any work and follow it on every change (summary
in CLAUDE.md). In short: edit only this repo (never other sites, the database,
RLS, edge functions or Supabase settings); load only what is needed; share
in-flight requests; cache by the TTL table, per account, cleared on sign-out,
never deciding rights; never re-run boot() to refresh one thing; nothing while
the tab is hidden; jitter + backoff, no retry storms, never retry a write; never
change the look, logic, rights or sign-in; measure before and after and report
real results only; separate branch, no push / merge / deploy without the
owner's approval. Answer the checklist (docs/PERFORMANCE_RULES.md §12, §15)
before finishing every task.
