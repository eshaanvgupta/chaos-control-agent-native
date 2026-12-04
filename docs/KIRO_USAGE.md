# Kiro usage

## Environment actually found

| Check | Result |
| --- | --- |
| Kiro CLI installed | Yes, `C:\Users\<user>\AppData\Local\Kiro-Cli\kiro-cli.exe` |
| Version | `kiro-cli 3.8.1` |
| Authenticated | Yes, `kiro-cli whoami` reports a Google login |
| Non-interactive mode | Yes, `kiro-cli chat --no-interactive` |
| Least-privilege flag | Yes, `--trust-tools=` (no tools) and `--trust-tools=fs_read` |
| Kiro IDE | Not installed on this machine |
| Kiro Crew | Available as `kiro-cli crew`, not used |
| API key in environment | None; the existing authenticated CLI session was used |

No paid subscription was created, no credits were purchased, and no credential was printed into a
log, a document or a commit. The account email is deliberately not reproduced in this repository.

## How Kiro was invoked

Every delegation used documented non-interactive execution with the least privilege the task
needed:

```bash
# pure reasoning, no tools at all, no repository access
kiro-cli chat --no-interactive --trust-tools= --agent numerical-review "<problem statement>"

# read-only review, restricted to the domain trees
kiro-cli chat --no-interactive --trust-tools=fs_read --agent verification-review "<review brief>"
```

`--trust-all-tools` was never used. The `verification-review` agent is additionally denied
`fs_write` and `execute_bash` in its permission rules, so it cannot modify the repository even if
it tried.

## Agents in this repository

`.kiro/agents/numerical-review.json`
: A pure reasoner with `tools: []` and an explicit `fs_read` **deny** rule over `./**`. It is used
  for independent arithmetic. Denying repository access is the point: an answer is only useful as a
  cross-check if it was not derived from the implementation being checked.

`.kiro/agents/verification-review.json`
: Read-only adversarial review, scoped to `lib/`, `server/`, `actions/`, `tests/`, `pages/` and
  `.kiro/`, with `.env*`, `*.pem` and `*.key` explicitly denied. Carries two hooks.

Both validate against the installed CLI:

```
kiro-cli agent validate --path .kiro/agents/numerical-review.json      # exit 0
kiro-cli agent validate --path .kiro/agents/verification-review.json   # exit 0
kiro-cli agent list                                                    # both listed as Workspace
```

## Hooks

Declared in the `hooks` block of the agent config, which is where 3.8.1 reads them. The valid event
names were established experimentally, not assumed - see `.kiro/hooks/README.md` for the control
experiment that distinguishes a schema-checked key from a silently ignored one.

| Agent | Event | Command |
| --- | --- | --- |
| verification-review | `agentSpawn` | `pnpm vitest run tests/benchmarks.test.ts --reporter=basic` |
| verification-review | `stop` | `pnpm typecheck` |

## Specifications and steering

`.kiro/specs/` carries six specifications, each with `requirements.md`, `design.md` and `tasks.md`:
optimization-engine, monte-carlo-engine, apocalypse-engine, financial-risk-engine,
decision-intelligence, browser-runtime. Deferred tasks are listed as deferred with their reason
rather than removed.

`.kiro/steering/` carries ten documents: architecture, mathematical-correctness,
financial-integrity, typescript, security, accessibility, performance, testing, documentation and
dependencies.

## What Kiro actually contributed

See `docs/KIRO_DEVELOPMENT_LOG.md` for the session-by-session record. In summary, Kiro performed
**independent numerical verification** of three benchmark families and an **adversarial security
review** of the plan verification boundary that produced one accepted code change. Codex/Claude
performed the implementation. Nothing in this repository claims a Kiro contribution that did not
happen, and no Kiro session, screenshot or log has been fabricated.
