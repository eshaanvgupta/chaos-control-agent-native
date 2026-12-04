# Kiro agent hooks

Hooks in this project are declared in the `hooks` block of each agent config under
`.kiro/agents/`, which is where Kiro CLI 3.8.1 reads them from. There is no separate hook file
format in this version, so this directory documents what is wired and how that was established.

## Which events this Kiro version actually accepts

The installed CLI reports version `kiro-cli 3.8.1`. `kiro-cli agent validate` silently ignores an
unknown top-level key, so a passing exit code alone proves nothing. The event names below were
therefore established by a control experiment: a config whose `hooks` block used an invented event
name was **rejected**, while the same config with a real event name passed.

```
# control: an invented TOP-LEVEL key is ignored, so validate alone is not proof
"totallyNotARealKey": {...}        -> exit 0   (silently ignored)

# control: an invented EVENT inside a real "hooks" block is rejected
"hooks": { "notAnEvent": [...] }   -> exit 1
   Error: data did not match any variant of untagged enum Repr

# therefore the "hooks" key is schema-validated, and these are the accepted events:
agentSpawn         -> valid
userPromptSubmit   -> valid
preToolUse         -> valid
postToolUse        -> valid
stop               -> valid
sessionStart       -> INVALID in 3.8.1
preCompact         -> INVALID in 3.8.1
```

## What is wired

`verification-review` agent:

| Event | Command | Why |
| --- | --- | --- |
| `agentSpawn` | `pnpm vitest run tests/benchmarks.test.ts --reporter=basic` | The reviewer starts from a known-good numerical baseline, so it reviews the state the benchmarks actually describe. |
| `stop` | `pnpm typecheck` | A session cannot end leaving the strict TypeScript build broken. |

`numerical-review` agent has no hooks and no tools on purpose: it is a pure reasoner used for
independent arithmetic, and running project commands could leak the implementation into an answer
that is only useful while it stays independent.

## Verifying this yourself

```
kiro-cli --version
kiro-cli agent validate --path .kiro/agents/verification-review.json
kiro-cli agent validate --path .kiro/agents/numerical-review.json
kiro-cli agent list
```
