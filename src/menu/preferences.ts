// Preserve settings across reef changes when the browser allows tab storage.
type Setting = 'drift' | 'sound' | 'markers'

export function enabled(setting: Setting) {
  try {
    return sessionStorage.getItem('reefkeeper.' + setting) !== 'off'
  } catch {
    return true
  }
}

export function remember(setting: Setting, value: boolean) {
  try {
    sessionStorage.setItem('reefkeeper.' + setting, value ? 'on' : 'off')
  } catch {
    // With storage blocked the setting still applies to the current scene.
  }
}
