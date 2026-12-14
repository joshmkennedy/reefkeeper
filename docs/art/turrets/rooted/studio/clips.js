import * as T from 'three'

// One pose function drives both the live study and the exported glTF clips.
// Sample only joints which change so the static filigree has no animation cost.
export function clipsFor(root, pose) {
  const nodes = []
  root.traverse((obj) => {
    obj.name ||= 'part_' + nodes.length
    nodes.push(obj)
  })

  function clip(name, duration, active) {
    const times = [],
      count = duration * 30
    const channels = nodes.flatMap((node) =>
      ['position', 'quaternion', 'scale'].map((key) => ({
        node,
        key,
        values: [],
        animated: false,
      })),
    )
    for (let frame = 0; frame <= count; frame++) {
      const time = frame / 30
      times.push(time)
      pose(time / duration, active)
      for (const channel of channels) {
        const { node, key, values } = channel
        const numbers = node[key].toArray()
        if (frame && numbers.some((n, i) => Math.abs(n - values[i]) > 1e-6)) {
          channel.animated = true
        }
        values.push(...numbers)
      }
    }

    const tracks = channels
      .filter((c) => c.animated)
      .map(({ node, key, values }) => {
        const Track = key === 'quaternion' ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack
        return new Track(node.name + '.' + key, times, values)
      })
    return new T.AnimationClip(name, duration, tracks)
  }

  const clips = [clip('Idle', 4, false), clip('Ability', 3, true)]
  pose(0, false)
  return clips
}
