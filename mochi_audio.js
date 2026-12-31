// SHEEP MOCHI! 2027 — 16-bit SFC Chiptune & Festival Taiko Web Audio Engine
// Self-contained procedural audio synthesizer (no external audio files).
(function (root) {
  'use strict';

  const MochiAudio = (() => {
    let ctx = null;
    let masterGain = null;
    let compressor = null;
    let noiseBuffer = null;
    let enabled = true;

    // BGM sequencer state
    let bgmPlaying = false;
    let bgmAccum = 0;
    let bgmStep = 0;

    // Musical constants — Bright Japanese New Year Yo-scale / D Major Pentatonic
    // Frequencies in Hz
    const NOTE = {
      D2: 73.42,  E2: 82.41,  Fs2: 92.50, A2: 110.00, B2: 123.47,
      D3: 146.83, E3: 164.81, Fs3: 185.00, G3: 196.00, A3: 220.00, B3: 246.94,
      D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
      D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77,
      D6: 1174.66, E6: 1318.51, Fs6: 1479.98, A6: 1760.00, B6: 1975.53,
      D7: 2349.32
    };

    // Rising pentatonic ladder for combo chimes (D4 -> D6)
    const COMBO_SCALE = [
      NOTE.D4, NOTE.E4, NOTE.Fs4, NOTE.A4, NOTE.B4,
      NOTE.D5, NOTE.E5, NOTE.Fs5, NOTE.A5, NOTE.B5,
      NOTE.D6, NOTE.E6, NOTE.Fs6, NOTE.A6
    ];

    // 64-step (4-bar, 16th-note) festive Japanese New Year melody (0 = rest)
    const BGM_LEAD = [
      // Bar 1: Bright Oshogatsu call
      NOTE.A4, 0, NOTE.B4, 0, NOTE.D5, 0, NOTE.B4, NOTE.A4,
      NOTE.Fs4, 0, NOTE.A4, 0, NOTE.D5, 0, 0, 0,
      // Bar 2: Joyful climbing answer
      NOTE.E5, 0, NOTE.Fs5, 0, NOTE.E5, 0, NOTE.D5, NOTE.B4,
      NOTE.A4, 0, NOTE.B4, NOTE.A4, NOTE.Fs4, 0, 0, 0,
      // Bar 3: High festival dance phrase
      NOTE.D5, 0, NOTE.E5, 0, NOTE.Fs5, 0, NOTE.A5, 0,
      NOTE.Fs5, 0, NOTE.E5, NOTE.D5, NOTE.B4, 0, NOTE.D5, 0,
      // Bar 4: Climax & turnaround
      NOTE.E5, 0, NOTE.Fs5, NOTE.E5, NOTE.D5, 0, NOTE.B4, NOTE.A4,
      NOTE.B4, 0, NOTE.A4, 0, NOTE.D5, 0, 0, 0
    ];

    // Harmony / Fever sparkle counter-melody (64 steps)
    const BGM_FEVER_COUNTER = [
      0, 0, NOTE.Fs5, 0, NOTE.A5, 0, 0, 0,
      0, 0, NOTE.D5, 0, NOTE.Fs5, 0, NOTE.A5, 0,
      0, 0, NOTE.A5, 0, 0, 0, NOTE.Fs5, 0,
      NOTE.E5, 0, 0, 0, NOTE.D5, 0, NOTE.A5, 0,
      0, 0, NOTE.B5, 0, NOTE.A5, 0, NOTE.D6, 0,
      NOTE.A5, 0, 0, 0, NOTE.Fs5, 0, NOTE.A5, 0,
      NOTE.B5, 0, NOTE.A5, 0, NOTE.Fs5, 0, NOTE.E5, 0,
      NOTE.Fs5, 0, NOTE.A5, 0, NOTE.D6, 0, 0, 0
    ];

    // Shamisen rhythmic plucks (16-step bar pattern repeated with root shifts)
    const SHAMISEN_PATTERN = [
      1, 0, 0, 1, 0, 0, 1, 0,
      1, 0, 1, 0, 0, 1, 0, 1
    ];

    // Bass root progression per 8-step half-bar (8 entries for 64 steps)
    const BASS_ROOTS = [
      NOTE.D3, NOTE.A2, NOTE.B2, NOTE.Fs2,
      NOTE.D3, NOTE.B2, NOTE.E3, NOTE.A2
    ];

    // Taiko festival pattern (16 steps): 'D' = O-daiko boom, 'K' = rim/kane, 'H' = hyoshigi
    const TAIKO_PATTERN = [
      'D', 0, 'K', 0, 'D', 0, 'K', 'K',
      'D', 0, 'K', 0, 'D', 'K', 'H', 0
    ];

    function getAudioCtor() {
      if (typeof window !== 'undefined') {
        return window.AudioContext || window.webkitAudioContext || null;
      }
      if (typeof globalThis !== 'undefined') {
        return globalThis.AudioContext || globalThis.webkitAudioContext || null;
      }
      return null;
    }

    function createNoiseBuffer(audioCtx) {
      try {
        const length = Math.floor(audioCtx.sampleRate * 0.5);
        const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        return buffer;
      } catch {
        return null;
      }
    }

    function ensureContext() {
      if (!enabled) return null;
      if (!ctx) {
        const Ctor = getAudioCtor();
        if (!Ctor) return null;
        try {
          ctx = new Ctor();
          masterGain = ctx.createGain();
          masterGain.gain.value = 0.72;

          if (typeof ctx.createDynamicsCompressor === 'function') {
            compressor = ctx.createDynamicsCompressor();
            compressor.threshold.value = -14;
            compressor.knee.value = 18;
            compressor.ratio.value = 4;
            compressor.attack.value = 0.003;
            compressor.release.value = 0.12;
            masterGain.connect(compressor);
            compressor.connect(ctx.destination);
          } else {
            masterGain.connect(ctx.destination);
          }

          noiseBuffer = createNoiseBuffer(ctx);
        } catch {
          ctx = null;
          masterGain = null;
          compressor = null;
          return null;
        }
      }
      try {
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          const p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch {}
      return ctx;
    }

    // --- Low-level synth helpers ---

    function playTone(ac, opts) {
      const {
        type = 'square',
        freq = 440,
        endFreq = null,
        startTime = ac.currentTime,
        duration = 0.1,
        gain = 0.15,
        attack = 0.004,
        detune = 0,
        filterFreq = 0,
        filterType = 'lowpass'
      } = opts;

      try {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(20, freq), startTime);
        if (detune) {
          osc.detune.setValueAtTime(detune, startTime);
        }
        if (endFreq !== null && endFreq > 0) {
          osc.frequency.exponentialRampToValueAtTime(
            Math.max(20, endFreq),
            startTime + Math.max(0.01, duration)
          );
        }

        const safeGain = Math.max(0.0001, gain);
        g.gain.setValueAtTime(0.0001, startTime);
        g.gain.linearRampToValueAtTime(safeGain, startTime + Math.max(0.001, attack));
        g.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(attack + 0.01, duration));

        if (filterFreq > 0 && typeof ac.createBiquadFilter === 'function') {
          const flt = ac.createBiquadFilter();
          flt.type = filterType;
          flt.frequency.setValueAtTime(filterFreq, startTime);
          osc.connect(flt);
          flt.connect(g);
        } else {
          osc.connect(g);
        }

        g.connect(masterGain);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.02);
      } catch {}
    }

    function playNoise(ac, opts) {
      if (!noiseBuffer) return;
      const {
        startTime = ac.currentTime,
        duration = 0.06,
        gain = 0.12,
        filterType = 'bandpass',
        filterFreq = 1200,
        endFilterFreq = null,
        q = 1.5
      } = opts;

      try {
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer;

        const flt = ac.createBiquadFilter();
        flt.type = filterType;
        flt.frequency.setValueAtTime(Math.max(40, filterFreq), startTime);
        if (endFilterFreq !== null && endFilterFreq > 0) {
          flt.frequency.exponentialRampToValueAtTime(
            Math.max(40, endFilterFreq),
            startTime + Math.max(0.01, duration)
          );
        }
        flt.Q.value = q;

        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, startTime);
        g.gain.linearRampToValueAtTime(Math.max(0.0001, gain), startTime + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.015, duration));

        src.connect(flt);
        flt.connect(g);
        g.connect(masterGain);
        src.start(startTime);
        src.stop(startTime + duration + 0.02);
      } catch {}
    }

    // --- Public API ---

    function init() {
      return ensureContext() !== null;
    }

    function setEnabled(flag) {
      enabled = Boolean(flag);
      if (masterGain && ctx) {
        try {
          masterGain.gain.setValueAtTime(enabled ? 0.72 : 0.0001, ctx.currentTime);
        } catch {}
      }
      if (!enabled) {
        bgmPlaying = false;
      }
    }

    function isEnabled() {
      return enabled;
    }

    /**
     * Super satisfying, juicy mochi-pounding SFX:
     * - Warm low taiko/wooden mallet thump (pitch-drop triangle + sine body)
     * - Squishy mochi slap (bandpass noise + quick rubbery pitch pop)
     * - Subtle rising pentatonic chime that climbs with combo and sparkles
     *   brighter when isAlt (alternating Y/B) or isFever is true
     */
    function playPound(combo = 0, isFever = false, isAlt = false) {
      const ac = ensureContext();
      if (!ac) return;

      const now = ac.currentTime;
      const safeCombo = Math.max(0, Number(combo) || 0);

      // 1. Warm low taiko / wooden kine mallet thump
      const thumpStart = isFever ? 175 : 155;
      const thumpEnd = isFever ? 52 : 46;
      playTone(ac, {
        type: 'triangle',
        freq: thumpStart,
        endFreq: thumpEnd,
        startTime: now,
        duration: 0.14,
        gain: isFever ? 0.42 : 0.36,
        attack: 0.002
      });
      playTone(ac, {
        type: 'sine',
        freq: thumpStart * 0.75,
        endFreq: 38,
        startTime: now,
        duration: 0.16,
        gain: 0.30,
        attack: 0.002
      });

      // 2. Squishy mochi slap ("ペッタン！")
      // Filtered soft slap noise + quick rubbery upward-then-downward pop
      playNoise(ac, {
        startTime: now,
        duration: 0.055,
        gain: isAlt ? 0.18 : 0.14,
        filterType: 'bandpass',
        filterFreq: isAlt ? 1500 : 1150,
        endFilterFreq: 420,
        q: 1.8
      });
      playTone(ac, {
        type: 'sine',
        freq: 210,
        endFreq: 480,
        startTime: now + 0.004,
        duration: 0.045,
        gain: 0.13,
        attack: 0.002
      });

      // 3. Subtle rising pentatonic chime climbing with combo
      const chimeFreq = safeCombo < COMBO_SCALE.length
        ? COMBO_SCALE[safeCombo]
        : COMBO_SCALE[Math.min(COMBO_SCALE.length - 1, (safeCombo % 5) + 9)];

      playTone(ac, {
        type: isFever ? 'square' : 'triangle',
        freq: chimeFreq,
        startTime: now + 0.008,
        duration: isFever ? 0.14 : 0.11,
        gain: isFever ? 0.11 : (isAlt ? 0.10 : 0.075),
        attack: 0.003,
        filterFreq: isFever ? 3800 : 2600
      });

      // Extra sparkle harmonic when alternating Y/B or in FEVER!
      if (isAlt || isFever) {
        const sparkleFreq = chimeFreq * (isFever ? 2.0 : 1.5);
        playTone(ac, {
          type: 'square',
          freq: sparkleFreq,
          startTime: now + 0.022,
          duration: isFever ? 0.13 : 0.09,
          gain: isFever ? 0.085 : 0.06,
          attack: 0.002,
          filterFreq: 5200
        });
      }
      if (isAlt && isFever) {
        // Double festival glitter when alternating during FEVER
        playTone(ac, {
          type: 'sine',
          freq: chimeFreq * 2.5,
          startTime: now + 0.04,
          duration: 0.12,
          gain: 0.07,
          attack: 0.002
        });
      }
    }

    /**
     * Crisp water-splash / hand-flip bonus chime (ピキーン！)
     */
    function playKone() {
      const ac = ensureContext();
      if (!ac) return;

      const now = ac.currentTime;

      // Crisp water splash ("ピチャッ")
      playNoise(ac, {
        startTime: now,
        duration: 0.075,
        gain: 0.15,
        filterType: 'highpass',
        filterFreq: 2200,
        endFilterFreq: 4800,
        q: 1.2
      });
      playTone(ac, {
        type: 'sine',
        freq: 420,
        endFreq: 980,
        startTime: now,
        duration: 0.045,
        gain: 0.11,
        attack: 0.002
      });

      // Crystal 16-bit "ピキーン！" two-note chime + shimmer
      playTone(ac, {
        type: 'square',
        freq: NOTE.A5,
        startTime: now + 0.02,
        duration: 0.09,
        gain: 0.12,
        attack: 0.002,
        filterFreq: 4600
      });
      playTone(ac, {
        type: 'square',
        freq: NOTE.E6,
        startTime: now + 0.075,
        duration: 0.24,
        gain: 0.13,
        attack: 0.002,
        filterFreq: 5600
      });
      playTone(ac, {
        type: 'triangle',
        freq: NOTE.A6,
        startTime: now + 0.085,
        duration: 0.26,
        gain: 0.11,
        attack: 0.003
      });
    }

    /**
     * Festive 4-note ascending Japanese New Year fanfare
     */
    function playFever() {
      const ac = ensureContext();
      if (!ac) return;

      const now = ac.currentTime;
      const notes = [NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.D6];
      const step = 0.085;

      // Taiko punch at launch
      playTone(ac, {
        type: 'triangle',
        freq: 165,
        endFreq: 44,
        startTime: now,
        duration: 0.22,
        gain: 0.36,
        attack: 0.002
      });

      notes.forEach((freq, i) => {
        const t = now + i * step;
        const isLast = i === notes.length - 1;
        const dur = isLast ? 0.38 : 0.11;

        playTone(ac, {
          type: 'square',
          freq,
          startTime: t,
          duration: dur,
          gain: isLast ? 0.16 : 0.13,
          attack: 0.003,
          filterFreq: 4200
        });
        // Warm fifth / octave backing
        playTone(ac, {
          type: 'triangle',
          freq: freq * 0.5,
          startTime: t,
          duration: dur + 0.04,
          gain: isLast ? 0.18 : 0.12,
          attack: 0.003
        });

        if (isLast) {
          // Festive high sparkle on peak note
          playTone(ac, {
            type: 'sine',
            freq: NOTE.Fs6,
            startTime: t + 0.03,
            duration: 0.34,
            gain: 0.10,
            attack: 0.004
          });
          playTone(ac, {
            type: 'sine',
            freq: NOTE.A6,
            startTime: t + 0.06,
            duration: 0.34,
            gain: 0.09,
            attack: 0.004
          });
        }
      });
    }

    /**
     * Upbeat 3-note start jingle
     */
    function playStart() {
      const ac = ensureContext();
      if (!ac) return;

      const now = ac.currentTime;
      const notes = [NOTE.D5, NOTE.A5, NOTE.D6];
      const times = [0, 0.11, 0.22];
      const durs = [0.10, 0.10, 0.28];

      // Hyoshigi wooden clack accent
      playNoise(ac, {
        startTime: now,
        duration: 0.03,
        gain: 0.14,
        filterType: 'bandpass',
        filterFreq: 2600,
        q: 4.0
      });

      notes.forEach((freq, i) => {
        const t = now + times[i];
        playTone(ac, {
          type: 'square',
          freq,
          startTime: t,
          duration: durs[i],
          gain: i === 2 ? 0.16 : 0.13,
          attack: 0.002,
          filterFreq: 3800
        });
        playTone(ac, {
          type: 'triangle',
          freq: freq * 0.5,
          startTime: t,
          duration: durs[i] + 0.03,
          gain: 0.14,
          attack: 0.002
        });
      });
    }

    /**
     * Countdown tick for last 5 seconds (hyoshigi woodblock + alert chime)
     */
    function playTick(urgent = false) {
      const ac = ensureContext();
      if (!ac) return;

      const now = ac.currentTime;

      // Crisp wooden hyoshigi click
      playNoise(ac, {
        startTime: now,
        duration: 0.025,
        gain: urgent ? 0.16 : 0.11,
        filterType: 'bandpass',
        filterFreq: urgent ? 3200 : 2400,
        q: 5.0
      });

      playTone(ac, {
        type: urgent ? 'square' : 'triangle',
        freq: urgent ? NOTE.A5 : NOTE.E5,
        endFreq: urgent ? NOTE.E5 : NOTE.D5,
        startTime: now,
        duration: urgent ? 0.075 : 0.06,
        gain: urgent ? 0.14 : 0.10,
        attack: 0.002,
        filterFreq: 3600
      });

      if (urgent) {
        // Urgent high double-pip
        playTone(ac, {
          type: 'square',
          freq: NOTE.D6,
          startTime: now + 0.065,
          duration: 0.07,
          gain: 0.11,
          attack: 0.002,
          filterFreq: 4400
        });
      }
    }

    /**
     * Triumphant New Year fanfare (extra sparkly arpeggio for S/SS/SSS ranks!)
     */
    function playResult(rank = 'A') {
      const ac = ensureContext();
      if (!ac) return;

      const now = ac.currentTime;
      const r = String(rank || '').trim().toUpperCase();
      const isSSS = r === 'SSS' || r === '超大吉';
      const isSS = isSSS || r === 'SS';
      const isS = isSS || r === 'S' || r === '大吉';

      // Triumphant base Japanese New Year fanfare phrase
      const fanfare = [
        { f: NOTE.D5,  t: 0.00, d: 0.11 },
        { f: NOTE.E5,  t: 0.10, d: 0.11 },
        { f: NOTE.Fs5, t: 0.20, d: 0.11 },
        { f: NOTE.A5,  t: 0.30, d: 0.16 },
        { f: NOTE.B5,  t: 0.46, d: 0.14 },
        { f: NOTE.D6,  t: 0.60, d: 0.48 }
      ];

      // O-daiko boom on downbeat and climax
      playTone(ac, {
        type: 'triangle',
        freq: 150,
        endFreq: 42,
        startTime: now,
        duration: 0.22,
        gain: 0.34,
        attack: 0.002
      });
      playTone(ac, {
        type: 'triangle',
        freq: 170,
        endFreq: 45,
        startTime: now + 0.60,
        duration: 0.32,
        gain: 0.38,
        attack: 0.002
      });

      fanfare.forEach((n, idx) => {
        const isFinal = idx === fanfare.length - 1;
        playTone(ac, {
          type: 'square',
          freq: n.f,
          startTime: now + n.t,
          duration: n.d,
          gain: isFinal ? 0.16 : 0.13,
          attack: 0.003,
          filterFreq: 4200
        });
        playTone(ac, {
          type: 'triangle',
          freq: n.f * 0.5,
          startTime: now + n.t,
          duration: n.d + 0.05,
          gain: isFinal ? 0.17 : 0.12,
          attack: 0.003
        });
      });

      // Climax major triad chord backing
      [NOTE.Fs5, NOTE.A5].forEach((freq) => {
        playTone(ac, {
          type: 'triangle',
          freq,
          startTime: now + 0.60,
          duration: 0.46,
          gain: 0.11,
          attack: 0.005
        });
      });

      // Extra sparkly ascending pentatonic arpeggio for S / SS / SSS ranks!
      if (isS) {
        const arp = isSSS
          ? [NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.B5, NOTE.D6, NOTE.E6, NOTE.Fs6, NOTE.A6, NOTE.B6, NOTE.D7]
          : isSS
            ? [NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.D6, NOTE.E6, NOTE.Fs6, NOTE.A6, NOTE.D7]
            : [NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.D6, NOTE.Fs6, NOTE.A6];

        const arpStart = now + 0.70;
        const arpStep = isSSS ? 0.048 : 0.055;

        arp.forEach((freq, i) => {
          const t = arpStart + i * arpStep;
          const isPeak = i === arp.length - 1;
          playTone(ac, {
            type: 'square',
            freq,
            startTime: t,
            duration: isPeak ? 0.42 : 0.12,
            gain: isPeak ? 0.13 : 0.085,
            attack: 0.002,
            filterFreq: 6400
          });
          playTone(ac, {
            type: 'sine',
            freq: freq * 1.003, // subtle shimmer detune
            startTime: t + 0.008,
            duration: isPeak ? 0.45 : 0.14,
            gain: isPeak ? 0.10 : 0.06,
            attack: 0.002
          });
        });
      }
    }

    // --- BGM Step Renderer ---

    function playBgmStep(ac, stepIndex, isFever, urgent) {
      const now = ac.currentTime;
      const s64 = stepIndex % 64;
      const s16 = stepIndex % 16;
      const barHalf = Math.floor(s64 / 8);

      // 1. Lead 16-bit chiptune melody
      const leadFreq = BGM_LEAD[s64];
      if (leadFreq) {
        playTone(ac, {
          type: 'square',
          freq: leadFreq,
          startTime: now,
          duration: isFever ? 0.115 : 0.105,
          gain: isFever ? 0.082 : 0.068,
          attack: 0.003,
          filterFreq: isFever ? 3400 : 2500
        });
        // Subtle 16-bit SFC stereo-feel detuned shadow voice during FEVER
        if (isFever) {
          playTone(ac, {
            type: 'triangle',
            freq: leadFreq * 2,
            startTime: now,
            duration: 0.085,
            gain: 0.042,
            attack: 0.003,
            detune: 6
          });
        }
      }

      // 2. Fever high sparkle counter-melody
      if (isFever) {
        const counterFreq = BGM_FEVER_COUNTER[s64];
        if (counterFreq) {
          playTone(ac, {
            type: 'square',
            freq: counterFreq,
            startTime: now,
            duration: 0.09,
            gain: 0.048,
            attack: 0.002,
            filterFreq: 4600
          });
        }
      }

      // 3. Shamisen rhythmic pluck (snappy bandpass sawtooth)
      if (SHAMISEN_PATTERN[s16]) {
        const rootFreq = BASS_ROOTS[barHalf] * 2;
        const pluckFreq = (s16 % 4 === 0) ? rootFreq : rootFreq * 1.5; // root / fifth
        playTone(ac, {
          type: 'sawtooth',
          freq: pluckFreq,
          startTime: now,
          duration: 0.065,
          gain: isFever ? 0.055 : 0.045,
          attack: 0.001,
          filterFreq: 1900,
          filterType: 'bandpass'
        });
      }

      // 4. Warm SFC triangle bass on every 4th step (quarter note) + octave bounce on offbeat
      const bassFreq = BASS_ROOTS[barHalf];
      if (s16 % 4 === 0) {
        playTone(ac, {
          type: 'triangle',
          freq: bassFreq,
          startTime: now,
          duration: 0.14,
          gain: 0.125,
          attack: 0.003
        });
      } else if (s16 % 4 === 2 && (isFever || urgent)) {
        playTone(ac, {
          type: 'triangle',
          freq: bassFreq * 1.5,
          startTime: now,
          duration: 0.09,
          gain: 0.085,
          attack: 0.002
        });
      }

      // 5. Festival Taiko & Matsuri percussion
      const hit = TAIKO_PATTERN[s16];
      if (hit === 'D') {
        // O-daiko boom
        playTone(ac, {
          type: 'triangle',
          freq: 130,
          endFreq: 46,
          startTime: now,
          duration: 0.11,
          gain: isFever ? 0.17 : 0.14,
          attack: 0.002
        });
      } else if (hit === 'K') {
        // Crisp shime-daiko / kane accent
        playNoise(ac, {
          startTime: now,
          duration: 0.028,
          gain: urgent ? 0.075 : 0.055,
          filterType: 'bandpass',
          filterFreq: 3100,
          q: 3.5
        });
      } else if (hit === 'H') {
        // Hyoshigi wooden clack turnaround
        playNoise(ac, {
          startTime: now,
          duration: 0.032,
          gain: 0.075,
          filterType: 'bandpass',
          filterFreq: 2500,
          q: 5.5
        });
      }
    }

    /**
     * Frame-driven BGM step sequencer.
     * Speeds up slightly during FEVER or the final 5 seconds (urgent).
     */
    function updateBgm(dt, isPlaying = false, isFever = false, urgent = false) {
      if (!isPlaying || !enabled) {
        if (!isPlaying && bgmPlaying) {
          bgmPlaying = false;
          bgmAccum = 0;
          bgmStep = 0;
        }
        return;
      }

      const ac = ensureContext();
      if (!ac) return;

      const delta = Number(dt);
      if (!Number.isFinite(delta) || delta <= 0) return;

      // Clamp large frame-skip dt to avoid bursts of stacked notes
      const clampedDt = Math.min(delta, 0.1);

      if (!bgmPlaying) {
        bgmPlaying = true;
        bgmAccum = 0;
        bgmStep = 0;
        // Fire step 0 immediately for snappy start
        playBgmStep(ac, bgmStep++, Boolean(isFever), Boolean(urgent));
        return;
      }

      // Base 144 BPM -> speeds up on FEVER (158 BPM) and urgent (166 BPM), 176 BPM if both
      let bpm = 144;
      if (isFever && urgent) {
        bpm = 176;
      } else if (urgent) {
        bpm = 166;
      } else if (isFever) {
        bpm = 158;
      }

      const stepDuration = 60 / bpm / 4; // 16th note duration in seconds
      bgmAccum += clampedDt;

      // At most 2 steps per frame to stay safe under lag spikes
      let stepsThisFrame = 0;
      while (bgmAccum >= stepDuration && stepsThisFrame < 2) {
        bgmAccum -= stepDuration;
        playBgmStep(ac, bgmStep++, Boolean(isFever), Boolean(urgent));
        stepsThisFrame++;
      }
    }

    return {
      init,
      setEnabled,
      isEnabled,
      playPound,
      playKone,
      playFever,
      playStart,
      playTick,
      playResult,
      updateBgm
    };
  })();

  if (typeof window !== 'undefined') {
    window.MochiAudio = MochiAudio;
  }
  if (root && typeof root === 'object') {
    root.MochiAudio = MochiAudio;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MochiAudio;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
