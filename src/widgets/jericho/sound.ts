export const sections = 7
export const roundMs = 6000
export const wallMs = 600

export function percentile(samples: number[], fraction: number) {
  const sorted = [...samples].sort((a, b) => a - b)
  return sorted[Math.floor((sorted.length - 1) * fraction)] ?? -100
}
export function voiceRate(level: number, background: number, voice: number) {
  if (level < background + 4 || level < voice - 9) return 0
  return level < voice - 3 ? 0.5 : 1
}
export function wallCount(energy: number) {
  return Math.min(sections, Math.floor(energy / wallMs))
}

export type Microphone = { read: () => number; close: () => void }
export async function openMicrophone(signal: AbortSignal): Promise<Microphone> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
  const context = new AudioContext()
  let stream: MediaStream | undefined
  let closed = false
  function close() {
    if (closed) return
    closed = true
    signal.removeEventListener('abort', close)
    stream?.getTracks().forEach((track) => track.stop())
    void context.close().catch(() => {})
  }
  signal.addEventListener('abort', close, { once: true })
  try {
    // Start audio in the click handler, before the permission prompt can consume activation.
    const resume = context.resume()
    const acquire = navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((value) => {
        if (closed) {
          value.getTracks().forEach((track) => track.stop())
          throw new Error('cancelled')
        }
        stream = value
        return value
      })
    const [, input] = await Promise.all([resume, acquire])
    if (closed) throw new Error('cancelled')
    const source = context.createMediaStreamSource(input)
    const analyser = context.createAnalyser()
    analyser.fftSize = 1024
    source.connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    return {
      close,
      read() {
        if (!input.active || context.state !== 'running')
          throw new Error('disconnected')
        analyser.getFloatTimeDomainData(samples)
        let sum = 0
        for (const sample of samples) sum += sample * sample
        return (
          20 * Math.log10(Math.max(0.00001, Math.sqrt(sum / samples.length)))
        )
      },
    }
  } catch (error) {
    close()
    throw error
  }
}
