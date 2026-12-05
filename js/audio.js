/* 퐁퐁 눈싸움 — 오디오: 외부 파일 없이 WebAudio로 효과음/배경음악 합성 */
(function () {
  'use strict';
  const SB = window.SB;
  let unlocked = false, ac = null, master, sfxG, musG, noiseBuf, timer = null, step = 0, muted = false;

  function ensure() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      try { ac = new C(); } catch (e) { return false; }
      master = ac.createGain(); master.gain.value = 0.75; master.connect(ac.destination);
      sfxG = ac.createGain(); sfxG.gain.value = 0.9; sfxG.connect(master);
      musG = ac.createGain(); musG.gain.value = 0.2; musG.connect(master);
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }

  function tone(freq, t0, dur, type, vol, slideTo, dest) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || sfxG);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }

  function noise(t0, dur, vol, f0, f1) {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate >> 1, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.setValueAtTime(f0, t0);
    f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(sfxG);
    s.start(t0); s.stop(t0 + dur + 0.03);
  }

  const now = () => ac.currentTime + 0.005;
  const arp = (notes, gap, type, vol) => notes.forEach((n, i) => tone(n, now() + i * gap, 0.22, type || 'triangle', vol || 0.35));

  const SFX = {
    click() { tone(880, now(), 0.07, 'triangle', 0.25); tone(1320, now() + 0.04, 0.07, 'triangle', 0.18); },
    throw() { const t = now(); noise(t, 0.13, 0.5, 2200, 500); tone(520, t, 0.1, 'sine', 0.18, 260); },
    hit() { const t = now(); tone(340, t, 0.16, 'sine', 0.55, 80); noise(t, 0.12, 0.45, 3000, 700); },
    splat() { noise(now(), 0.09, 0.3, 1800, 500); },
    wall() { const t = now(); tone(262, t, 0.09, 'triangle', 0.35); tone(392, t + 0.07, 0.11, 'triangle', 0.35); },
    wallhit() { noise(now(), 0.1, 0.35, 1200, 400); tone(180, now(), 0.08, 'sine', 0.2); },
    pickup() { arp([660, 880, 1175], 0.06, 'triangle', 0.3); },
    shield() { tone(1200, now(), 0.2, 'sine', 0.3, 300); },
    ko() { const t = now(); tone(500, t, 0.35, 'sine', 0.45, 120); noise(t, 0.2, 0.4, 2500, 600); },
    count() { tone(660, now(), 0.12, 'triangle', 0.35); },
    go() { arp([784, 1047], 0.08, 'triangle', 0.4); },
    win() { arp([523, 659, 784, 1047, 1319], 0.11, 'triangle', 0.4); },
    lose() { arp([392, 349, 311, 262], 0.16, 'sine', 0.35); },
    levelup() { arp([523, 659, 784, 1047, 784, 1047, 1319], 0.09, 'square', 0.18); },
    round() { arp([659, 784], 0.1, 'triangle', 0.35); },
  };

  /* 간단한 오르골풍 BGM (펜타토닉 랜덤 워크, 고정 패턴) */
  const MEL = [523, 587, 659, 784, 880, 1047];
  const BASS = [131, 98, 110, 87];
  const PATTERN = [0, 2, 4, 2, 3, 2, 1, -1, 0, 2, 3, 5, 4, 3, 2, -1, 1, 3, 4, 3, 2, 1, 0, -1, 2, 3, 4, 2, 3, 1, 0, -1];
  function tick() {
    if (!ac || muted) return;
    const t = ac.currentTime + 0.03;
    const m = PATTERN[step % PATTERN.length];
    if (m >= 0) tone(MEL[m], t, 0.38, 'triangle', 0.5, null, musG);
    if (step % 8 === 0) tone(BASS[(step >> 3) % 4], t, 0.9, 'sine', 0.55, null, musG);
    if (step % 4 === 2) tone(MEL[(m + 2 + 6) % 6] / 2, t, 0.2, 'sine', 0.18, null, musG);
    step++;
  }

  SB.audio = {
    unlock() { unlocked = true; ensure(); if (!timer && ac) timer = setInterval(tick, 290); },
    play(name) {
      if (!unlocked || muted || !SFX[name]) return;
      if (!ensure()) return;
      try { SFX[name](); } catch (e) { /* 무시 */ }
    },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.75; },
    isMuted() { return muted; },
    suspend() { if (ac && ac.state === 'running') ac.suspend(); },
    resume() { if (ac && !muted) ac.resume(); },
  };
})();
