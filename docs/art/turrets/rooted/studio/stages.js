export function modelFile(name, stage) {
  const suffix = stage === 2 ? '' : '-stage-' + stage
  return name.toLowerCase().replaceAll(' ', '-') + suffix + '.glb'
}
