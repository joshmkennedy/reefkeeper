// With focus outside the list, enter at the first or last control.
export function nextControl<T>(controls: readonly T[], index: number, step: 1 | -1) {
  if (!controls.length) {
    return undefined
  }
  if (index < 0) {
    return step === 1 ? controls[0] : controls.at(-1)
  }
  return controls[(index + step + controls.length) % controls.length]
}

// The Tide button changes action when armed. If an upgrade disables itself,
// keep focus on a safe control so a second keypress cannot sell the turret.
export function inspectorControl<T extends { disabled: boolean; dataset: { action?: string } }>(
  buttons: readonly T[],
  previous: string,
) {
  const tide = previous === 'aim-tide' || previous === 'cancel-tide'
  return buttons.find(({ dataset: { action }, disabled }) =>
    !disabled && (action === previous || (tide && (action === 'aim-tide' || action === 'cancel-tide'))),
  ) ?? buttons.find(button => button.dataset.action === 'cancel' && !button.disabled)
}
