
// Sound Synthesizer for KDS Notifications
// Uses Web Audio API to generate sounds without external assets

export const SOUND_OPTIONS = [
  { id: 'standard-beep', name: 'Standard Beep' },
  { id: 'kitchen-bell', name: 'Kitchen Bell' },
  { id: 'soft-chime', name: 'Soft Chime' },
  { id: 'arcade-8bit', name: 'Arcade 8-bit' },
  { id: 'success-chord', name: 'Success Chord' },
  { id: 'subtle-click', name: 'Subtle Click' },
  { id: 'high-alert', name: 'High Alert' },
  { id: 'digital-drop', name: 'Digital Drop' },
  { id: 'future-notify', name: 'Future Notification' },
  { id: 'retro-whistle', name: 'Retro Whistle' },
];

let audioCtx: AudioContext | null = null;

const getContext = () => {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
        audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
};

const playTone = (freq: number, type: OscillatorType, duration: number, startTime: number = 0) => {
  const ctx = getContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.value = freq;

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime + startTime;
  osc.start(now);
  
  // Envelope
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  
  osc.stop(now + duration);
};

export const playNotificationSound = (soundId: string) => {
  const ctx = getContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(e => console.warn("Audio resume failed", e));
  }

  switch (soundId) {
    case 'standard-beep':
      playTone(880, 'sine', 0.3);
      break;
      
    case 'kitchen-bell':
      playTone(660, 'sine', 0.8);
      playTone(1320, 'triangle', 0.8, 0.05);
      break;

    case 'soft-chime':
      playTone(523.25, 'sine', 0.6); // C5
      playTone(659.25, 'sine', 0.6, 0.1); // E5
      break;

    case 'arcade-8bit':
      playTone(440, 'square', 0.1);
      playTone(880, 'square', 0.1, 0.1);
      break;

    case 'success-chord':
      playTone(440, 'sine', 0.5); // A4
      playTone(554.37, 'sine', 0.5); // C#5
      playTone(659.25, 'sine', 0.5); // E5
      break;

    case 'subtle-click':
      playTone(200, 'triangle', 0.05);
      break;

    case 'high-alert':
      playTone(1200, 'sawtooth', 0.15);
      playTone(1200, 'sawtooth', 0.15, 0.2);
      break;

    case 'digital-drop':
      playTone(880, 'sine', 0.1);
      playTone(440, 'sine', 0.3, 0.1);
      break;

    case 'future-notify':
      playTone(600, 'sine', 0.1);
      playTone(1200, 'sine', 0.4, 0.05);
      break;

    case 'retro-whistle': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(1600, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
      break;
    }

    default:
      playTone(440, 'sine', 0.5);
  }
};
