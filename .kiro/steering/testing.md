# Steering: testing

- A bug fix lands with the test that would have caught it.
- Prefer a property over an example when the invariant is general. Generated cases find the edge
  the author did not imagine.
- Benchmark problems must have an answer derived independently of the code: by hand, by exhaustive
  enumeration, or by a closed form.
- Never weaken an assertion to get green. If a test fails because the expectation was wrong, fix
  the expectation and say why in a comment.
- When the model is right and the intuition is wrong, record the surprise in the test as a comment
  so the next reader does not "fix" correct behaviour.
- Test the real boundary. Governance rules are asserted against the server operations, not the
  interface.
- Keep the suite fast enough to run on every change. Expensive sweeps are opt-in via an env var.
