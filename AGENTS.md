Read CLAUDE.md for TK Life project rules and context. Reply in Thai.
For a team task run `node team.mjs "งานที่ต้องการ"` once. Inside a team run,
follow the assigned phase and never launch another agent or team command.
See docs/team.md. Keep private task history out of git.

Permanent performance rules (owner, 18 Dec 2026): see "Permanent performance
rules" in CLAUDE.md and follow them on every change. In short: edit only this
repo (never other sites, the database, RLS, edge functions or Supabase
settings); load only what is needed; share in-flight requests; cache by the
TTL table (counts 3-5 min, public sign-in counts 15-30 min, profile 10 min);
never re-run boot() to refresh one thing; no polling while the tab is hidden;
no duplicate timers; jitter + backoff, no retry storms; never change the look,
logic, rights or sign-in; measure before and after; performance changes go on
a separate branch and wait for the owner's approval before any push. Answer
the performance checklist before finishing every task.
