export class SoundManager {
    private audioContext: AudioContext;

    constructor() {
        this.audioContext = new AudioContext();
    }

    public playShootSound(): void {
        const now = this.audioContext.currentTime;

        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        // Laser pew sound
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.15);

        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        osc.start(now);
        osc.stop(now + 0.15);
    }

    public playDamageSound(): void {
        const now = this.audioContext.currentTime;

        // Impact/Crunch sound using noise
        const bufferSize = this.audioContext.sampleRate * 0.2; // 0.2 seconds
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;

        const gain = this.audioContext.createGain();
        noise.connect(gain);
        gain.connect(this.audioContext.destination);

        // Low pass filter to make it thud-like
        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 500;
        noise.disconnect();
        noise.connect(filter);
        filter.connect(gain);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

        noise.start(now);
    }

    public playReloadSound(): void {
        const now = this.audioContext.currentTime;

        // 1. Mag Out (Mechanical Thunk) - 0.0s
        const osc1 = this.audioContext.createOscillator();
        const gain1 = this.audioContext.createGain();
        osc1.connect(gain1);
        gain1.connect(this.audioContext.destination);
        osc1.type = 'square';
        osc1.frequency.setValueAtTime(100, now);
        osc1.frequency.exponentialRampToValueAtTime(40, now + 0.1);
        gain1.gain.setValueAtTime(0.2, now);
        gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc1.start(now);
        osc1.stop(now + 0.1);

        // 2. Mag In (Sharp Click + Thud) - 0.4s
        const t2 = now + 0.4;
        const osc2 = this.audioContext.createOscillator();
        const gain2 = this.audioContext.createGain();
        osc2.connect(gain2);
        gain2.connect(this.audioContext.destination);
        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(800, t2);
        osc2.frequency.exponentialRampToValueAtTime(100, t2 + 0.1);
        gain2.gain.setValueAtTime(0.15, t2);
        gain2.gain.exponentialRampToValueAtTime(0.01, t2 + 0.1);
        osc2.start(t2);
        osc2.stop(t2 + 0.1);

        // Thud component for Mag In
        const osc3 = this.audioContext.createOscillator();
        const gain3 = this.audioContext.createGain();
        osc3.connect(gain3);
        gain3.connect(this.audioContext.destination);
        osc3.type = 'square';
        osc3.frequency.setValueAtTime(150, t2);
        osc3.frequency.exponentialRampToValueAtTime(50, t2 + 0.15);
        gain3.gain.setValueAtTime(0.2, t2);
        gain3.gain.exponentialRampToValueAtTime(0.01, t2 + 0.15);
        osc3.start(t2);
        osc3.stop(t2 + 0.15);

        // 3. Slide Rack (Metallic Slide) - 0.8s
        const t3 = now + 0.8;
        const bufferSize = this.audioContext.sampleRate * 0.2;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1000, t3);
        filter.frequency.linearRampToValueAtTime(2000, t3 + 0.2); // Slide up pitch

        noiseGain.gain.setValueAtTime(0.2, t3);
        noiseGain.gain.linearRampToValueAtTime(0.01, t3 + 0.2);

        noise.start(t3);
    }
    public playExplosionSound(): void {
        const now = this.audioContext.currentTime;

        // 1. Low Frequency Thud (Oscillator)
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(10, now + 0.5);

        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

        osc.start(now);
        osc.stop(now + 0.5);

        // 2. Noise Burst (Explosion Crackle)
        const bufferSize = this.audioContext.sampleRate * 0.5;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, now);
        filter.frequency.linearRampToValueAtTime(100, now + 0.4);

        noiseGain.gain.setValueAtTime(0.5, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

        noise.start(now);
    }
}
