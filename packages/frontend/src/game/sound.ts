import { ref } from 'vue'
import { closeness } from '@/game/heat'

// Game sounds, generated with Web Audio: no audio files to host or credit.
// Browsers keep audio locked until the player clicks or presses a key:
// unlockAudio() is called on the first such event.

const STORAGE_KEY = 'wg-sound'

const readEnabled = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true
  }
}

// Shared by every component: one mute switch for the whole app
export const soundEnabled = ref(readEnabled())

export const toggleSound = () => {
  soundEnabled.value = !soundEnabled.value
  try {
    localStorage.setItem(STORAGE_KEY, soundEnabled.value ? 'on' : 'off')
  } catch {
    // Storage blocked (private window): the choice lasts until the page closes
  }
}

let audio: AudioContext | null = null

export const unlockAudio = () => {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return
  if (!audio) audio = new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}

const context = (): AudioContext | null =>
  soundEnabled.value && audio && audio.state === 'running' ? audio : null

type Tone = {
  freq: number
  freqEnd?: number
  type?: OscillatorType
  duration?: number
  gain?: number
  delay?: number
}

const tone = ({ freq, freqEnd, type = 'sine', duration = 0.15, gain = 0.2, delay = 0 }: Tone) => {
  const ac = context()
  if (!ac) return
  const start = ac.currentTime + delay
  const oscillator = ac.createOscillator()
  const volume = ac.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(freq, start)
  if (freqEnd) oscillator.frequency.exponentialRampToValueAtTime(freqEnd, start + duration)
  volume.gain.setValueAtTime(0.0001, start)
  volume.gain.exponentialRampToValueAtTime(gain, start + 0.01)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(volume).connect(ac.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.03)
}

const noise = (duration: number, gain: number, freq: number) => {
  const ac = context()
  if (!ac) return
  const length = Math.floor(ac.sampleRate * duration)
  const buffer = ac.createBuffer(1, length, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2
  const source = ac.createBufferSource()
  const filter = ac.createBiquadFilter()
  const volume = ac.createGain()
  source.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = 0.9
  volume.gain.value = gain
  source.connect(filter).connect(volume).connect(ac.destination)
  source.start()
}

export const sounds = {
  // I submit a word
  pop: () => tone({ freq: 620, freqEnd: 240, type: 'triangle', duration: 0.1, gain: 0.28 }),
  // The partner played
  tick: () => tone({ freq: 1500, type: 'square', duration: 0.03, gain: 0.04 }),
  // The partner's card flips
  flip: () => noise(0.12, 0.5, 2200),
  // The heat of a revealed round: the hotter, the higher
  heat: (score: number) => {
    const freq = 220 * 2 ** (closeness(score) * 2)
    tone({ freq, type: 'triangle', duration: 0.4, gain: 0.2 })
    tone({ freq: freq * 1.5, duration: 0.32, gain: 0.07, delay: 0.05 })
  },
  unknown: () => {
    tone({ freq: 330, duration: 0.12, gain: 0.12 })
    tone({ freq: 330, duration: 0.12, gain: 0.12, delay: 0.15 })
  },
  // Same word: a rising chord and a sparkle
  fusion: () => {
    ;[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) =>
      tone({ freq, type: 'triangle', duration: 0.55, gain: 0.16, delay: i * 0.075 }),
    )
    noise(0.5, 0.12, 6000)
  },
  // The last seconds
  clock: (urgent: boolean) =>
    tone({ freq: urgent ? 1100 : 850, type: 'square', duration: 0.03, gain: urgent ? 0.08 : 0.05 }),
  heartbeat: () => {
    tone({ freq: 120, freqEnd: 50, duration: 0.15, gain: 0.6 })
    tone({ freq: 100, freqEnd: 45, duration: 0.15, gain: 0.42, delay: 0.17 })
  },
  loss: () => {
    tone({ freq: 392, duration: 0.3, gain: 0.18 })
    tone({ freq: 294, freqEnd: 262, duration: 0.55, gain: 0.18, delay: 0.22 })
  },
  // A word refused
  buzz: () => tone({ freq: 170, type: 'square', duration: 0.12, gain: 0.07 }),
}
