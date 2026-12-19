const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const symbols = "01+*#%@=$<>/{}:;XZM";
const transitionCanvas = document.querySelector("#page-transition");
const blackoutTime = 135;
const orbitTime = 600;
const assemblyTime = 1140;
let transitionFrame;
let portraitObserver;

function prepareCanvas(canvas) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.ceil(width * density);
  canvas.height = Math.ceil(height * density);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  return { ctx, width, height };
}

function showPortrait(canvas) {
  portraitObserver?.disconnect();
  if (!canvas) return;

  function render() {
    const { ctx, width, height } = prepareCanvas(canvas);
    const columns = portraitRows[0].length;
    const cell = Math.min(width * .95 / columns, height * .94 / (portraitRows.length * 1.92));
    const skip = cell < 1.65 ? 2 : 1;
    const x0 = (width - columns * cell) / 2;
    const y0 = (height - portraitRows.length * cell * 1.92) / 2;
    const ramp = " .:-=+*oxX#%&@$M";
    const palette = Array.from(ramp, (_, level) =>
      `hsla(${145 - level * 2.7}, ${56 + level * 2.4}%, ${29 + level * 3.6}%, ${.35 + level * .042})`);
    ctx.font = `600 ${Math.max(3, cell * skip * 1.62)}px monospace`;
    for (let row = 0; row < portraitRows.length; row += skip) {
      for (let col = 0; col < columns; col += skip) {
        const level = Number.parseInt(portraitRows[row][col], 16);
        if (level === 0) continue;
        ctx.fillStyle = palette[level];
        ctx.fillText(ramp[level], x0 + col * cell, y0 + row * cell * 1.92);
      }
    }
  }

  render();
  portraitObserver = new ResizeObserver(render);
  portraitObserver.observe(canvas);
}

const clampProgress = (value) => Math.max(0, Math.min(1, value));

function orbitSeed() {
  const ringIndex = Math.floor(Math.random() * 4);
  return {
    angle: Math.random() * 2 * Math.PI,
    ring: .23 + ringIndex * .235 + (Math.random() - .5) * .07,
    tilt: (ringIndex - 1.5) * .73 + (Math.random() - .5) * .09,
    speed: 2.9 - ringIndex * .32 + Math.random() * .58
  };
}

function makeTiles(width, height) {
  const size = Math.max(14, Math.ceil(Math.sqrt(width * height / 2150)));
  const radius = Math.hypot(width / 2, height / 2);
  const tiles = [];
  for (let top = 0; top < height; top += size) {
    for (let left = 0; left < width; left += size) {
      const x = left + size / 2;
      const y = top + size / 2;
      const distance = Math.hypot(x - width / 2, y - height / 2) / radius;
      tiles.push({
        ...orbitSeed(), x, y,
        delay: distance * 270 + Math.random() * 135,
        glyph: Math.random() < .31 ? symbols[Math.floor(Math.random() * symbols.length)] : "",
        tone: Math.floor(Math.random() * 3)
      });
    }
  }
  return { tiles, size };
}

function headingLetters(heading, width, height) {
  if (!heading) return [];
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const fontSize = Number.parseFloat(getComputedStyle(heading).fontSize);
  const letters = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    for (let i = 0; i < node.length; i++) {
      const glyph = node.data[i];
      if (/\s/.test(glyph)) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const bounds = range.getBoundingClientRect();
      const x = bounds.x + bounds.width / 2;
      const y = bounds.y + bounds.height / 2;
      if (x < 0 || y < 0 || x > width || y > height) continue;
      letters.push({ ...orbitSeed(), x, y, glyph, fontSize, delay: 50 + Math.min(200, letters.length * 13) });
    }
  }
  return letters;
}

function orbitPosition(particle, time, width, height) {
  const seconds = time / 1000;
  const angle = particle.angle + particle.speed * seconds;
  const spin = particle.tilt + seconds * .7;
  const radius = Math.min(width, height) * .40 * particle.ring;
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius * .28;
  return [
    width / 2 + x * Math.cos(spin) - y * Math.sin(spin),
    height / 2 + x * Math.sin(spin) + y * Math.cos(spin)
  ];
}

function stopPageTransition() {
  cancelAnimationFrame(transitionFrame);
  transitionCanvas.hidden = true;
}

function playPageTransition(heading) {
  stopPageTransition();
  if (reducedMotion.matches) return;
  transitionCanvas.hidden = false;
  const { ctx, width, height } = prepareCanvas(transitionCanvas);
  const { tiles, size } = makeTiles(width, height);
  const letters = headingLetters(heading, width, height);
  const colors = ["#49cd68", "#aafa8f", "#ddffd7"];
  const start = performance.now();

  function draw(now) {
    const time = Math.max(0, now - start);
    const flight = time - blackoutTime - orbitTime;
    if (flight >= assemblyTime) {
      stopPageTransition();
      return;
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);

    if (time >= blackoutTime) {
      if (flight > 0) {
        // The growing transparent squares reveal the actual page beneath the canvas.
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        for (const tile of tiles) {
          const reveal = clampProgress((flight - tile.delay - 390) / 270);
          if (!reveal) continue;
          const side = (size + 1) * reveal;
          ctx.rect(tile.x - side / 2, tile.y - side / 2, side, side);
        }
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }

      const ignition = clampProgress((time - blackoutTime) / 190);
      ctx.font = "10px monospace";
      for (const tile of tiles) {
        const progress = clampProgress((flight - tile.delay) / 640);
        if (progress === 1) continue;
        const travel = progress * progress * (3 - 2 * progress);
        const [originX, originY] = orbitPosition(tile, time, width, height);
        const x = originX + (tile.x - originX) * travel;
        const y = originY + (tile.y - originY) * travel;
        ctx.globalAlpha = ignition * (.45 + tile.ring * .45) * (1 - progress ** 3);
        ctx.fillStyle = colors[tile.tone];
        if (tile.glyph) ctx.fillText(tile.glyph, x, y);
        else ctx.fillRect(x, y, tile.tone === 2 ? 2.7 : 1.6, 1.8);
      }

      if (flight > 0) {
        for (const letter of letters) {
          const progress = clampProgress((flight - letter.delay) / 705);
          if (progress === 1 || progress === 0) continue;
          const travel = progress * progress * (3 - 2 * progress);
          const [originX, originY] = orbitPosition(letter, time, width, height);
          ctx.globalAlpha = Math.sin(progress * Math.PI) * .98;
          ctx.fillStyle = "#d0ffc5";
          ctx.font = `700 ${letter.fontSize * (.3 + progress * .7)}px monospace`;
          ctx.fillText(letter.glyph, originX + (letter.x - originX) * travel, originY + (letter.y - originY) * travel);
        }
      }
    }
    transitionFrame = requestAnimationFrame(draw);
  }

  draw(start);
}

window.addEventListener("resize", stopPageTransition);
reducedMotion.addEventListener("change", stopPageTransition);
