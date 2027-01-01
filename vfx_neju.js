/**
 * vfx_neju.js — SFC-style 320x224 VTuber Streamer VFX Engine
 * Inspired by "ゲーム実況で使える演出10選 第2弾 (neju_xx式)"
 * All 10 effects + retro Web Audio SEs, zero external dependencies.
 */
(function (global) {
  'use strict';

  // ---- Retro SE Synthesizer (lightweight Web Audio, safe if muted/unavailable) ----
  let _ctx = null;
  function getCtx() {
    if (_ctx) return _ctx;
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) _ctx = new AC();
    } catch (_) {}
    return _ctx;
  }

  function playTone(freq, endFreq, dur, type, vol, delay) {
    const ctx = getCtx();
    if (!ctx || ctx.state === 'suspended') return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  }

  function playNoise(dur, vol, highpass, delay) {
    const ctx = getCtx();
    if (!ctx || ctx.state === 'suspended') return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    let node = src;
    if (highpass) {
      const flt = ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.setValueAtTime(highpass, t0);
      node.connect(flt);
      node = flt;
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    node.connect(g);
    g.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.01);
  }

  const SE = {
    wipe() {
      playTone(520, 980, 0.09, 'triangle', 0.07, 0);
      playTone(880, 1240, 0.07, 'square', 0.04, 0.04);
    },
    crack() {
      playNoise(0.22, 0.14, 1800, 0);
      playTone(1600, 260, 0.16, 'sawtooth', 0.06, 0);
      playNoise(0.14, 0.08, 3200, 0.07);
    },
    banner() {
      playNoise(0.11, 0.07, 1400, 0);
      playTone(320, 760, 0.10, 'triangle', 0.06, 0);
    },
    dash() {
      playNoise(0.12, 0.06, 900, 0);
      playTone(740, 1480, 0.12, 'sawtooth', 0.045, 0);
    },
    film() {
      playNoise(0.04, 0.07, 2200, 0);
      playTone(220, 180, 0.05, 'square', 0.04, 0);
    },
    mosaic() {
      playTone(990, 990, 0.18, 'square', 0.045, 0);
    },
    thought() {
      playTone(440, 520, 0.06, 'sine', 0.04, 0);
      playTone(580, 660, 0.07, 'sine', 0.035, 0.06);
    },
    spotlight() {
      playTone(140, 72, 0.28, 'triangle', 0.10, 0);
      playTone(523, 523, 0.18, 'square', 0.04, 0.02);
    },
    split() {
      playTone(420, 840, 0.08, 'sawtooth', 0.06, 0);
      playTone(640, 1280, 0.10, 'square', 0.05, 0.06);
    },
    sepia() {
      playTone(392, 330, 0.22, 'triangle', 0.05, 0);
      playTone(293, 246, 0.28, 'triangle', 0.045, 0.14);
    },
  };

  // ---- Mini Pixel-Art Sheep VTuber Face for #1 ワイプ登場 ----
  function drawSheepFaceWipe(ctx, cx, cy, r, mood) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = mood === 'panic' ? '#3a1026' : (mood === 'excited' ? '#ffe066' : '#ff9eb8');
    ctx.fill();
    ctx.clip();

    // Radial burst lines for excited/panic
    if (mood === 'excited' || mood === 'panic') {
      ctx.strokeStyle = mood === 'excited' ? 'rgba(255,255,255,0.55)' : 'rgba(255,80,120,0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r * 0.45), cy + Math.sin(a) * (r * 0.45));
        ctx.lineTo(cx + Math.cos(a) * (r * 1.15), cy + Math.sin(a) * (r * 1.15));
        ctx.stroke();
      }
    }

    // Fluffy sheep hood
    ctx.fillStyle = '#fff9f2';
    const puffs = [
      [-11, -9, 7], [-4, -13, 8], [4, -13, 8], [11, -9, 7],
      [-14, -1, 7], [14, -1, 7], [-12, 8, 7], [12, 8, 7],
    ];
    for (const [dx, dy, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cute golden curled horns
    ctx.fillStyle = '#f2b84b';
    ctx.fillRect(cx - 15, cy - 13, 5, 4);
    ctx.fillRect(cx - 17, cy - 10, 3, 4);
    ctx.fillRect(cx + 10, cy - 13, 5, 4);
    ctx.fillRect(cx + 14, cy - 10, 3, 4);

    // Face skin
    ctx.fillStyle = '#ffe3cf';
    ctx.fillRect(cx - 10, cy - 7, 20, 17);
    // Pink bangs
    ctx.fillStyle = '#ff9bb3';
    ctx.fillRect(cx - 10, cy - 9, 20, 5);
    ctx.fillRect(cx - 7, cy - 4, 4, 3);
    ctx.fillRect(cx + 3, cy - 4, 4, 3);

    // Eyes by mood
    ctx.fillStyle = '#241428';
    if (mood === 'excited') {
      // Sparkling ^ ^ eyes
      ctx.fillRect(cx - 7, cy - 1, 5, 2);
      ctx.fillRect(cx - 6, cy - 2, 3, 1);
      ctx.fillRect(cx + 2, cy - 1, 5, 2);
      ctx.fillRect(cx + 3, cy - 2, 3, 1);
      // Star cheek
      ctx.fillStyle = '#ff5e8c';
      ctx.fillRect(cx - 9, cy + 3, 3, 2);
      ctx.fillRect(cx + 6, cy + 3, 3, 2);
      // Big happy mouth
      ctx.fillStyle = '#d93860';
      ctx.fillRect(cx - 3, cy + 4, 6, 4);
    } else if (mood === 'panic') {
      // Wide shocked O O eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 8, cy - 3, 6, 6);
      ctx.fillRect(cx + 2, cy - 3, 6, 6);
      ctx.fillStyle = '#241428';
      ctx.fillRect(cx - 6, cy - 1, 2, 2);
      ctx.fillRect(cx + 4, cy - 1, 2, 2);
      // Sweat drop
      ctx.fillStyle = '#6fe7ff';
      ctx.fillRect(cx + 9, cy - 5, 2, 4);
      // Shocked mouth
      ctx.fillStyle = '#241428';
      ctx.fillRect(cx - 3, cy + 4, 6, 4);
    } else {
      // Cute normal/surprised eyes
      ctx.fillRect(cx - 6, cy - 2, 3, 4);
      ctx.fillRect(cx + 3, cy - 2, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 6, cy - 2, 1, 1);
      ctx.fillRect(cx + 3, cy - 2, 1, 1);
      ctx.fillStyle = '#ff85a8';
      ctx.fillRect(cx - 9, cy + 2, 3, 2);
      ctx.fillRect(cx + 6, cy + 2, 3, 2);
      ctx.fillStyle = '#c94066';
      ctx.fillRect(cx - 2, cy + 4, 4, 2);
    }
    ctx.restore();

    // Crisp double ring border
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1b0918';
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = mood === 'panic' ? '#ff5c7c' : '#ffe270';
    ctx.stroke();
    ctx.restore();
  }

  function createManager(opts) {
    const soundCheck = (opts && typeof opts.isSoundOn === 'function') ? opts.isSoundOn : () => true;
    const W = (opts && opts.width) || 320;
    const H = (opts && opts.height) || 224;

    const state = {
      wipe: null,       // #1 ワイプ登場
      crack: null,      // #2 ひび割れ
      sepia: null,      // #3 セピア回想
      split: null,      // #4 画面分割 (WIN!/LOSE... or VS)
      dash: null,       // #5 残像ダッシュ
      film: null,       // #6 コマ送り
      mosaic: null,     // #7 モザイク
      thought: null,    // #8 心の声
      banner: null,     // #9 帯スライド
      spotlight: null,  // #10 暗転スポット
      t: 0,
    };

    function sfx(name) {
      if (!soundCheck()) return;
      if (SE[name]) SE[name]();
    }

    // #1 ワイプ登場
    function triggerWipe(label, mood, dur, side) {
      state.wipe = {
        label: label || 'えっ!?',
        mood: mood || 'excited',
        t: 0,
        dur: dur || 1.35,
        side: side || 'right',
      };
      sfx('wipe');
    }

    // #2 ひび割れ
    function triggerCrack(cx, cy, dur) {
      const ox = cx != null ? cx : W * 0.5;
      const oy = cy != null ? cy : H * 0.48;
      const branches = [];
      const rays = 9;
      for (let i = 0; i < rays; i++) {
        const baseA = (i / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const pts = [{ x: ox, y: oy }];
        let x = ox, y = oy, a = baseA;
        for (let step = 0; step < 5; step++) {
          const dist = 24 + Math.random() * 32;
          a += (Math.random() - 0.5) * 0.45;
          x += Math.cos(a) * dist;
          y += Math.sin(a) * dist;
          pts.push({ x, y });
          if (step === 1 || step === 2) {
            const ba = a + (Math.random() < 0.5 ? 0.65 : -0.65);
            branches.push([
              { x, y },
              { x: x + Math.cos(ba) * 28, y: y + Math.sin(ba) * 28 },
            ]);
          }
        }
        branches.push(pts);
      }
      state.crack = { ox, oy, branches, t: 0, dur: dur || 1.35 };
      sfx('crack');
    }

    // #3 セピア回想
    function triggerSepia(caption, dur) {
      state.sepia = { caption: caption || '〜数秒前のフラグ〜', t: 0, dur: dur || 2.2 };
      sfx('sepia');
    }

    // #4 画面分割 (WIN! / LOSE... or VS)
    function triggerSplit(leftText, rightText, leftCol, rightCol, dur) {
      state.split = {
        leftText: leftText || 'WIN!',
        rightText: rightText || 'LOSE...',
        leftCol: leftCol || '#c9263c',
        rightCol: rightCol || '#1d3560',
        t: 0,
        dur: dur || 1.5,
      };
      sfx('split');
    }

    // #5 残像ダッシュ
    function triggerDash(text, col, dur) {
      state.dash = { text: text || '神速!!', col: col || '#70e8ff', t: 0, dur: dur || 0.72 };
      sfx('dash');
    }

    // #6 コマ送り (sprocket filmstrip overlay + optional stutter flag)
    function triggerFilm(caption, dur) {
      state.film = { caption: caption || '名シーン!!', t: 0, dur: dur || 0.85, lastClick: -1 };
      sfx('film');
    }

    // #7 モザイク
    function triggerMosaic(x, y, w, h, label, dur) {
      state.mosaic = {
        x: x != null ? x : 112,
        y: y != null ? y : 66,
        w: w != null ? w : 96,
        h: h != null ? h : 74,
        label: label || '検閲中…!?',
        t: 0,
        dur: dur || 0.65,
      };
      sfx('mosaic');
    }

    // #8 心の声
    function triggerThought(text, x, y, dur) {
      state.thought = {
        text: text || '（これヤバくない…？）',
        x: x != null ? x : 160,
        y: y != null ? y : 56,
        t: 0,
        dur: dur || 2.0,
      };
      sfx('thought');
    }

    // #9 帯スライド
    function triggerBanner(tag, text, bgCol, dur) {
      state.banner = {
        tag: tag || '速報',
        text: text || '',
        bgCol: bgCol || '#c9263c',
        t: 0,
        dur: dur || 1.5,
      };
      sfx('banner');
    }

    // #10 暗転スポット
    function triggerSpotlight(cx, cy, radius, caption, dur) {
      state.spotlight = {
        cx: cx != null ? cx : W * 0.5,
        cy: cy != null ? cy : H * 0.5,
        radius: radius || 52,
        caption: caption || '',
        t: 0,
        dur: dur || 1.4,
      };
      sfx('spotlight');
    }

    function clearAll() {
      for (const k of ['wipe', 'crack', 'sepia', 'split', 'dash', 'film', 'mosaic', 'thought', 'banner', 'spotlight']) {
        state[k] = null;
      }
    }

    function update(dt) {
      state.t += dt;
      for (const k of ['wipe', 'crack', 'sepia', 'split', 'dash', 'film', 'mosaic', 'thought', 'banner', 'spotlight']) {
        const fx = state[k];
        if (!fx) continue;
        fx.t += dt;
        if (k === 'film') {
          const step = Math.floor(fx.t * 5);
          if (step > fx.lastClick && fx.t < fx.dur - 0.1) {
            fx.lastClick = step;
            if (step > 0) sfx('film');
          }
        }
        if (fx.t >= fx.dur) state[k] = null;
      }
    }

    function render(ctx) {
      // #3 セピア回想 (drawn first as full-screen tone filter)
      if (state.sepia) {
        const fx = state.sepia;
        const fade = fx.t > fx.dur - 0.35 ? Math.max(0, (fx.dur - fx.t) / 0.35) : Math.min(1, fx.t / 0.2);
        ctx.save();
        ctx.fillStyle = `rgba(112, 74, 32, ${(0.42 * fade).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
        // Film grain specks
        ctx.fillStyle = `rgba(255, 240, 210, ${(0.18 * fade).toFixed(2)})`;
        for (let i = 0; i < 28; i++) {
          const gx = ((i * 73 + Math.floor(state.t * 60) * 19) % W);
          const gy = ((i * 41 + Math.floor(state.t * 48) * 11) % H);
          ctx.fillRect(gx, gy, 2, 1);
        }
        // Subtle vignette border
        ctx.strokeStyle = `rgba(38, 20, 8, ${(0.65 * fade).toFixed(2)})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(0, 0, W, H);
        if (fx.caption) {
          ctx.globalAlpha = fade;
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(28, 16, 8, 0.78)';
          ctx.fillRect(W / 2 - 74, 22, 148, 15);
          ctx.fillStyle = '#f7e2b8';
          ctx.fillText(fx.caption, W / 2, 32);
          ctx.textAlign = 'left';
        }
        ctx.restore();
      }

      // #10 暗転スポット
      if (state.spotlight) {
        const fx = state.spotlight;
        const p = fx.t / fx.dur;
        const alpha = p < 0.12 ? p / 0.12 : (p > 0.78 ? (1 - p) / 0.22 : 1);
        const r = fx.radius + (p < 0.16 ? (1 - p / 0.16) * 44 : 0);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(fx.cx, fx.cy, Math.max(12, r), 0, Math.PI * 2, true);
        ctx.fillStyle = `rgba(6, 3, 12, ${(0.78 * alpha).toFixed(2)})`;
        ctx.fill('evenodd');
        // Crisp spotlight rim
        ctx.beginPath();
        ctx.arc(fx.cx, fx.cy, Math.max(12, r), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 240, 180, ${(0.55 * alpha).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        if (fx.caption) {
          ctx.globalAlpha = alpha;
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#000';
          ctx.strokeText(fx.caption, fx.cx, Math.min(H - 18, fx.cy + r + 14));
          ctx.fillStyle = '#ffe270';
          ctx.fillText(fx.caption, fx.cx, Math.min(H - 18, fx.cy + r + 14));
          ctx.textAlign = 'left';
        }
        ctx.restore();
      }

      // #7 モザイク (pixelated block censor over target rect)
      if (state.mosaic) {
        const fx = state.mosaic;
        const block = 8;
        ctx.save();
        const cols = Math.ceil(fx.w / block);
        const rows = Math.ceil(fx.h / block);
        const tick = Math.floor(state.t * 14);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const v = ((c * 37 + r * 59 + tick * 13) % 5);
            const palette = ['#2a1830', '#4d3054', '#7a5a80', '#d8c4b8', '#f5e8d8'];
            ctx.fillStyle = palette[v];
            ctx.fillRect(fx.x + c * block, fx.y + r * block, block, block);
          }
        }
        ctx.strokeStyle = '#ffe270';
        ctx.lineWidth = 2;
        ctx.strokeRect(fx.x, fx.y, fx.w, fx.h);
        if (fx.label) {
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#120816';
          ctx.fillRect(fx.x + 6, fx.y + fx.h / 2 - 8, fx.w - 12, 16);
          ctx.fillStyle = '#ffe270';
          ctx.fillText(fx.label, fx.x + fx.w / 2, fx.y + fx.h / 2 + 3);
          ctx.textAlign = 'left';
        }
        ctx.restore();
      }

      // #2 ひび割れ (glass shatter lines)
      if (state.crack) {
        const fx = state.crack;
        const alpha = fx.t > fx.dur - 0.35 ? Math.max(0, (fx.dur - fx.t) / 0.35) : 1;
        ctx.save();
        if (fx.t < 0.08) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(0, 0, W, H);
        }
        ctx.globalAlpha = alpha;
        for (const pts of fx.branches) {
          // Dark shadow crack
          ctx.strokeStyle = 'rgba(15, 6, 22, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(pts[0].x + 1, pts[0].y + 1);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x + 1, pts[i].y + 1);
          ctx.stroke();
          // Bright glass edge
          ctx.strokeStyle = '#eef8ff';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();
        }
        // Impact spiderweb ring
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(fx.ox, fx.oy, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // #5 残像ダッシュ (speed text + fading afterimages)
      if (state.dash) {
        const fx = state.dash;
        const p = fx.t / fx.dur;
        const ease = 1 - Math.pow(1 - Math.min(1, p * 1.45), 3);
        const x = -60 + ease * (W + 120);
        const y = 78;
        ctx.save();
        ctx.font = 'bold italic 16px monospace';
        ctx.textAlign = 'center';
        for (let i = 4; i >= 0; i--) {
          const ox = x - i * 16;
          ctx.globalAlpha = (1 - i * 0.19) * (p > 0.78 ? (1 - p) / 0.22 : 1);
          if (i === 0) {
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#140618';
            ctx.strokeText(fx.text, ox, y);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(fx.text, ox, y);
          } else {
            ctx.fillStyle = i % 2 === 0 ? fx.col : '#ff85a8';
            ctx.fillText(fx.text, ox, y);
          }
        }
        // Speed lines
        ctx.globalAlpha = 0.55 * (1 - p);
        ctx.fillStyle = fx.col;
        ctx.fillRect(Math.max(0, x - 110), y - 10, 90, 2);
        ctx.fillRect(Math.max(0, x - 130), y + 4, 110, 2);
        ctx.restore();
        ctx.textAlign = 'left';
      }

      // #4 画面分割 (WIN! / LOSE... diagonal slash banner)
      if (state.split) {
        const fx = state.split;
        const p = fx.t / fx.dur;
        const slide = p < 0.16 ? p / 0.16 : (p > 0.8 ? (1 - p) / 0.2 : 1);
        const bh = 44;
        const by = 66;
        ctx.save();
        ctx.globalAlpha = Math.min(1, slide * 1.1);
        const offL = (1 - slide) * -140;
        const offR = (1 - slide) * 140;

        // Left polygon
        ctx.fillStyle = fx.leftCol;
        ctx.beginPath();
        ctx.moveTo(offL, by);
        ctx.lineTo(W * 0.56 + offL, by);
        ctx.lineTo(W * 0.44 + offL, by + bh);
        ctx.lineTo(offL, by + bh);
        ctx.closePath();
        ctx.fill();

        // Right polygon
        ctx.fillStyle = fx.rightCol;
        ctx.beginPath();
        ctx.moveTo(W * 0.56 + offR, by);
        ctx.lineTo(W + offR, by);
        ctx.lineTo(W + offR, by + bh);
        ctx.lineTo(W * 0.44 + offR, by + bh);
        ctx.closePath();
        ctx.fill();

        // Diagonal white slash divider
        ctx.strokeStyle = '#fff9d6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W * 0.56, by - 2);
        ctx.lineTo(W * 0.44, by + bh + 2);
        ctx.stroke();

        // Texts
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText(fx.leftText, W * 0.24 + offL + 1, by + 27);
        ctx.fillStyle = '#ffe270';
        ctx.fillText(fx.leftText, W * 0.24 + offL, by + 26);

        ctx.fillStyle = '#000';
        ctx.fillText(fx.rightText, W * 0.76 + offR + 1, by + 27);
        ctx.fillStyle = '#d4e8ff';
        ctx.fillText(fx.rightText, W * 0.76 + offR, by + 26);
        ctx.restore();
        ctx.textAlign = 'left';
      }

      // #6 コマ送り (cinema filmstrip sprocket borders)
      if (state.film) {
        const fx = state.film;
        const barH = 18;
        ctx.save();
        ctx.fillStyle = '#0c0810';
        ctx.fillRect(0, 0, W, barH);
        ctx.fillRect(0, H - barH, W, barH);
        // Sprocket holes (stepped at 5fps for retro film feel!)
        const stepShift = (Math.floor(fx.t * 5) * 6) % 18;
        ctx.fillStyle = '#eae0d0';
        for (let x = -18 + stepShift; x < W + 18; x += 18) {
          ctx.fillRect(x, 4, 10, 10);
          ctx.fillRect(x, H - barH + 4, 10, 10);
        }
        // Frame counter & caption
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = '#ffe270';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(12, 8, 16, 0.82)';
        ctx.fillRect(W / 2 - 54, barH + 4, 108, 14);
        ctx.fillStyle = '#ffe270';
        ctx.fillText(`◀ ${fx.caption} ▶`, W / 2, barH + 14);
        ctx.restore();
        ctx.textAlign = 'left';
      }

      // #9 帯スライド (breaking news / horizontal ribbon slide)
      if (state.banner) {
        const fx = state.banner;
        const p = fx.t / fx.dur;
        const slide = p < 0.14 ? p / 0.14 : (p > 0.82 ? (1 - p) / 0.18 : 1);
        const y = 20;
        const h = 18;
        const x = Math.round((1 - slide) * W);
        ctx.save();
        ctx.fillStyle = 'rgba(14, 6, 20, 0.9)';
        ctx.fillRect(x, y, W, h);
        ctx.fillStyle = fx.bgCol;
        ctx.fillRect(x, y, 42, h);
        ctx.fillStyle = '#ffe270';
        ctx.fillRect(x, y, W, 1);
        ctx.fillRect(x, y + h - 1, W, 1);

        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(fx.tag, x + 21, y + 12);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#fff8e8';
        ctx.fillText(fx.text, x + 48, y + 12);
        ctx.restore();
      }

      // #8 心の声 (dot trail + cloud thought bubble)
      if (state.thought) {
        const fx = state.thought;
        const p = fx.t / fx.dur;
        const alpha = p < 0.12 ? p / 0.12 : (p > 0.82 ? (1 - p) / 0.18 : 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 8px monospace';
        const tw = Math.min(200, Math.max(86, fx.text.length * 8 + 18));
        const bx = Math.max(12, Math.min(W - tw - 12, fx.x - tw / 2));
        const by = Math.max(22, fx.y - 12);
        // Leading round dots
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#241428';
        ctx.lineWidth = 1.5;
        for (const [dx, dy, dr] of [[bx + 10, by + 26, 2.2], [bx + 16, by + 21, 3.2]]) {
          ctx.beginPath();
          ctx.arc(dx, dy, dr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Cloud bubble
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.fillRect(bx, by, tw, 18);
        ctx.strokeRect(bx, by, tw, 18);
        ctx.fillStyle = '#2b1b3d';
        ctx.textAlign = 'center';
        ctx.fillText(fx.text, bx + tw / 2, by + 12);
        ctx.restore();
        ctx.textAlign = 'left';
      }

      // #1 ワイプ登場 (pop-in circular VTuber face wipe)
      if (state.wipe) {
        const fx = state.wipe;
        const p = fx.t / fx.dur;
        let sc = 1;
        if (p < 0.14) {
          const u = p / 0.14;
          sc = u * 1.15;
        } else if (p < 0.22) {
          sc = 1.15 - ((p - 0.14) / 0.08) * 0.15;
        } else if (p > 0.82) {
          sc = Math.max(0, (1 - p) / 0.18);
        }
        const cx = fx.side === 'left' ? 36 : W - 36;
        const cy = 62;
        const r = 22 * sc;
        if (r > 2) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(sc, sc);
          drawSheepFaceWipe(ctx, 0, 0, 22, fx.mood);
          if (fx.label) {
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#1b0918';
            ctx.fillRect(-28, 17, 56, 12);
            ctx.strokeStyle = '#ffe270';
            ctx.lineWidth = 1;
            ctx.strokeRect(-28, 17, 56, 12);
            ctx.fillStyle = '#ffe270';
            ctx.fillText(fx.label, 0, 26);
          }
          ctx.restore();
          ctx.textAlign = 'left';
        }
      }
    }

    return {
      triggerWipe,
      triggerCrack,
      triggerSepia,
      triggerSplit,
      triggerDash,
      triggerFilm,
      triggerMosaic,
      triggerThought,
      triggerBanner,
      triggerSpotlight,
      clearAll,
      update,
      render,
      isFilmActive: () => !!state.film,
    };
  }

  global.NejuVFX = { create: createManager };
})(window);
