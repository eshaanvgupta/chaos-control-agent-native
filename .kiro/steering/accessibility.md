# Steering: accessibility

- Never communicate a status through colour alone. Pair every colour with text or a shape.
- Maintain contrast against the near-black surface. Dim text is for secondary labels, never for a
  value a user must read.
- Every interactive control is keyboard reachable with a visible focus ring.
- Charts carry a `role="img"` and a text alternative that states the series and its end values.
  A node selectable by mouse in the network graph is also reachable by keyboard.
- Respect `prefers-reduced-motion`: animation becomes effectively instant, never merely slower.
- Form controls have real labels. Status messages use `role="status"`; errors use `role="alert"`.
- Support `prefers-contrast: more` where a surface relies on a subtle border.
