const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const symbols = "01+*#%@=$<>/{}:;XZM";
const transitionCanvas = document.querySelector("#page-transition");
const collapseTime = 660;
const blackoutTime = 110;
const orbitTime = 400;
const assemblyTime = 940;
let transitionFrame;
let pendingPage;
let portraitObserver;

function prepareCanvas(canvas, minimumDensity = 1) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const density = Math.min(Math.max(devicePixelRatio || 1, minimumDensity), 2);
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
    const { ctx, width, height } = prepareCanvas(canvas, 2);
    const columns = portraitRows[0].length;
    const cell = Math.min(width * .98 / columns, height * .96 / (portraitRows.length * 1.92));
    const rowHeight = cell * 1.92;
    const x0 = (width - columns * cell) / 2;
    const y0 = (height - portraitRows.length * rowHeight) / 2;
    const ramp = " .:-+=*xXoO%#&@M";
    const pixels = Array.from(ramp, (_, level) =>
      `hsla(${145 - level * 2.55}, ${48 + level * 2}%, ${7 + level * 4.55}%, ${.70 + level * .019})`);
    const glyphs = Array.from(ramp, (_, level) =>
      `hsla(${153 - level * 2.9}, 72%, ${29 + level * 4.15}%, .55)`);
    ctx.font = `600 ${cell * 1.58}px monospace`;

    for (let row = 0; row < portraitRows.length; row++) {
      for (let col = 0; col < columns; col++) {
        const level = Number.parseInt(portraitRows[row][col], 16);
        if (level === 0) continue;
        const x = x0 + col * cell;
        const y = y0 + row * rowHeight;
        ctx.fillStyle = pixels[level];
        ctx.fillRect(x, y, cell * .94, rowHeight * .89);
        if (level >= 4) {
          ctx.fillStyle = glyphs[level];
          ctx.fillText(ramp[level], x + cell / 2, y + rowHeight / 2);
        }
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
        collapseDelay: (1 - distance) * 190 + Math.random() * 105,
        assemblyDelay: distance * 210 + Math.random() * 95,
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

function commitPage() {
  const render = pendingPage;
  pendingPage = null;
  return render?.();
}

function stopPageTransition() {
  cancelAnimationFrame(transitionFrame);
  transitionCanvas.hidden = true;
  commitPage();
}

function smoothStep(progress) {
  return progress * progress * (3 - 2 * progress);
}

function revealTiles(ctx, tiles, size, fraction) {
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  for (const tile of tiles) {
    const reveal = fraction(tile);
    if (!reveal) continue;
    const side = (size + 1) * reveal;
    ctx.rect(tile.x - side / 2, tile.y - side / 2, side, side);
  }
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
}

const particleColors = ["#49cd68", "#aafa8f", "#ddffd7"];
function drawParticle(ctx, tile, x, y, opacity) {
  ctx.globalAlpha = opacity;
  ctx.fillStyle = particleColors[tile.tone];
  if (tile.glyph) ctx.fillText(tile.glyph, x, y);
  else ctx.fillRect(x, y, tile.tone === 2 ? 2.7 : 1.6, 1.8);
}

function playPageTransition(render, { collapse = true } = {}) {
  if (pendingPage && !reducedMotion.matches) {
    pendingPage = render;
    return;
  }

  stopPageTransition();
  if (reducedMotion.matches) {
    render();
    return;
  }

  pendingPage = render;
  transitionCanvas.hidden = false;
  const { ctx, width, height } = prepareCanvas(transitionCanvas);
  const { tiles, size } = makeTiles(width, height);
  const exitTime = collapse ? collapseTime : 0;
  const arrivalTime = exitTime + blackoutTime + orbitTime;
  const start = performance.now();
  let swapped = false;
  let letters = [];

  function draw(now) {
    const time = Math.max(0, now - start);
    if (time >= arrivalTime + assemblyTime) {
      stopPageTransition();
      return;
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);
    ctx.font = "10px monospace";

    if (time < exitTime) {
      // Shrinking windows keep the outgoing page visible until each tile breaks away.
      revealTiles(ctx, tiles, size, tile => 1 - smoothStep(clampProgress((time - tile.collapseDelay) / 175)));
      for (const tile of tiles) {
        const progress = clampProgress((time - tile.collapseDelay - 42) / 315);
        if (progress === 0 || progress === 1) continue;
        const travel = smoothStep(progress);
        const [orbitX, orbitY] = orbitPosition(tile, time, width, height);
        const pull = 1 - .82 * travel;
        const targetX = width / 2 + (orbitX - width / 2) * pull;
        const targetY = height / 2 + (orbitY - height / 2) * pull;
        drawParticle(ctx, tile, tile.x + (targetX - tile.x) * travel,
                     tile.y + (targetY - tile.y) * travel, Math.sin(progress * Math.PI) * .94);
      }
    } else {
      // Swap sections during the blackout, when the old board has fully collapsed.
      if (!swapped) {
        letters = headingLetters(commitPage(), width, height);
        swapped = true;
      }

      const orbitElapsed = time - exitTime - blackoutTime;
      if (orbitElapsed >= 0) {
        const flight = time - arrivalTime;
        if (flight > 0) {
          revealTiles(ctx, tiles, size, tile => smoothStep(clampProgress((flight - tile.assemblyDelay - 285) / 235)));
        }

        const ignition = clampProgress(orbitElapsed / 210);
        const expansion = .16 + .84 * smoothStep(clampProgress(orbitElapsed / orbitTime));
        for (const tile of tiles) {
          const progress = clampProgress((flight - tile.assemblyDelay) / 545);
          if (progress === 1) continue;
          const travel = smoothStep(progress);
          const [orbitX, orbitY] = orbitPosition(tile, time, width, height);
          const x = width / 2 + (orbitX - width / 2) * expansion;
          const y = height / 2 + (orbitY - height / 2) * expansion;
          drawParticle(ctx, tile, x + (tile.x - x) * travel, y + (tile.y - y) * travel,
                       ignition * (.48 + tile.ring * .45) * (1 - progress ** 3));
        }

        for (const letter of letters) {
          const progress = clampProgress((flight - letter.delay * .78) / 615);
          if (progress === 1 || progress === 0) continue;
          const travel = smoothStep(progress);
          const [x, y] = orbitPosition(letter, time, width, height);
          ctx.globalAlpha = Math.sin(progress * Math.PI) * .98;
          ctx.fillStyle = "#d0ffc5";
          ctx.font = `700 ${letter.fontSize * (.3 + progress * .7)}px monospace`;
          ctx.fillText(letter.glyph, x + (letter.x - x) * travel, y + (letter.y - y) * travel);
        }
      }
    }

    transitionFrame = requestAnimationFrame(draw);
  }

  draw(start);
}

window.addEventListener("resize", stopPageTransition);
reducedMotion.addEventListener("change", stopPageTransition);
