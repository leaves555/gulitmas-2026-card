(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const toast = document.getElementById("toast");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const giftsEl = document.getElementById("gifts");
  const statsEl = document.getElementById("stats");
  const btnStart = document.getElementById("btn-start");
  const btnSound = document.getElementById("btn-sound");

  const GROUND = H - 60;
  const GRAVITY = 0.62;
  const JUMP_V = -12.5;
  const STAR_GOAL = 10;

  let soundOn = true;
  let running = false;
  let best = Number(localStorage.getItem("sleighdash-best") || 0);
  let score = 0;
  let gifts = 0;
  let speed = 5;
  let frame = 0;
  let starLit = false;
  let player;
  let obstacles = [];
  let pickups = [];
  const stars = Array.from({ length: 50 }, () => ({
    x: Math.random() * W, y: Math.random() * (GROUND - 80), r: Math.random() * 1.6 + 0.4,
  }));

  bestEl.textContent = best;

  let audioCtx = null;
  function beep(freq = 523.25, dur = 0.12) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function reset() {
    player = { x: 110, y: GROUND - 34, w: 44, h: 34, vy: 0, jumps: 0 };
    obstacles = [];
    pickups = [];
    score = 0;
    gifts = 0;
    speed = 5;
    frame = 0;
    starLit = false;
    syncHUD();
  }

  function syncHUD() {
    scoreEl.textContent = Math.floor(score);
    bestEl.textContent = best;
    giftsEl.textContent = gifts;
    statsEl.textContent = starLit ? "North Star: lit!" : `North Star: ${gifts}/${STAR_GOAL} gifts`;
  }

  function jump() {
    if (!running) return;
    if (player.jumps < 2) {
      player.vy = player.jumps === 0 ? JUMP_V : JUMP_V * 0.85;
      player.jumps += 1;
      beep(player.jumps === 1 ? 520 : 660, 0.1);
    }
  }

  function spawn() {
    const gap = 70 + Math.random() * 60;
    const last = obstacles[obstacles.length - 1];
    if (last && W - last.x < 260 + gap) return;
    const h = 34 + Math.random() * 30;
    obstacles.push({ x: W + 20, y: GROUND - h, w: 28, h });
    if (Math.random() < 0.7) {
      pickups.push({ x: W + 20 + 150 + Math.random() * 60, y: GROUND - 90 - Math.random() * 70, r: 12, taken: false });
    }
  }

  function hit(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function gameOver() {
    running = false;
    if (score > best) {
      best = Math.floor(score);
      localStorage.setItem("sleighdash-best", String(best));
    }
    syncHUD();
    btnStart.textContent = "Play Again";
    toast.textContent = `Crashed into a chimney! Score ${Math.floor(score)}, gifts ${gifts}.`;
    beep(180, 0.35);
  }

  function update() {
    frame += 1;
    score += speed * 0.05;
    speed = 5 + Math.min(6, score / 120);

    player.vy += GRAVITY;
    player.y += player.vy;
    if (player.y >= GROUND - player.h) {
      player.y = GROUND - player.h;
      player.vy = 0;
      player.jumps = 0;
    }

    if (frame % 20 === 0) spawn();

    obstacles.forEach((o) => (o.x -= speed));
    pickups.forEach((p) => (p.x -= speed));
    obstacles = obstacles.filter((o) => o.x + o.w > -10);
    pickups = pickups.filter((p) => p.x + p.r > -10 && !p.taken);

    for (const o of obstacles) {
      if (hit({ x: player.x + 4, y: player.y + 4, w: player.w - 8, h: player.h - 6 }, o)) {
        gameOver();
        return;
      }
    }
    for (const p of pickups) {
      const box = { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 };
      if (hit(player, box)) {
        p.taken = true;
        gifts += 1;
        score += 10;
        beep(880, 0.09);
        if (gifts === STAR_GOAL && !starLit) {
          starLit = true;
          toast.textContent = "10 gifts! The North Star is lit!";
          [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.18), i * 90));
        }
      }
    }
    syncHUD();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#f3f6ff";
    stars.forEach((s) => {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin((frame + s.x) / 30);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (starLit) {
      ctx.fillStyle = "#ffd166";
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 24;
      ctx.font = "34px sans-serif";
      ctx.fillText("★", W - 80, 56);
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = "#e7ecff";
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = "#b8c2f0";
    ctx.fillRect(0, GROUND, W, 5);

    ctx.fillStyle = "#b8703a";
    obstacles.forEach((o) => {
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = "#f3f6ff";
      ctx.fillRect(o.x - 3, o.y, o.w + 6, 7);
      ctx.fillStyle = "#b8703a";
    });

    pickups.forEach((p) => {
      ctx.fillStyle = "#ff5a00";
      ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(p.x - 2, p.y - p.r, 4, p.r * 2);
      ctx.fillRect(p.x - p.r, p.y - 2, p.r * 2, 4);
    });

    ctx.fillStyle = "#e5383b";
    ctx.fillRect(player.x, player.y + 10, player.w, player.h - 10);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(player.x - 6, player.y + player.h - 4, player.w + 12, 4);
    ctx.fillStyle = "#b8703a";
    ctx.fillRect(player.x + player.w - 6, player.y, 14, 12);
    ctx.fillStyle = "#f3f6ff";
    ctx.fillRect(player.x + player.w + 2, player.y + 3, 3, 3);
  }

  function loop() {
    if (running) update();
    draw();
    requestAnimationFrame(loop);
  }

  function start() {
    reset();
    running = true;
    btnStart.textContent = "Restart";
    toast.textContent = "Go go go! Space or Up Arrow to jump (double-jump allowed).";
    canvas.focus();
  }

  btnStart.addEventListener("click", start);
  btnSound.addEventListener("click", () => {
    soundOn = !soundOn;
    btnSound.textContent = soundOn ? "Sound: On" : "Sound: Off";
  });
  canvas.addEventListener("pointerdown", () => (running ? jump() : start()));
  window.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLButtonElement) return;
    if (e.code === "Space" || e.code === "ArrowUp") {
      e.preventDefault();
      if (running) jump();
      else start();
    }
  });

  reset();
  loop();
})();
