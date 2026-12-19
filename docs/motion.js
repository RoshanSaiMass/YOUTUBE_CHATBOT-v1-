const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const symbols = "01+*#%@=$<>/{}:;XZM";
const intro = document.querySelector("#intro");
const swarmCanvas = document.querySelector("#swarm");
let introFrame, swarmFrame;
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

function animatePortrait(canvas, fly) {
  portraitObserver?.disconnect();
  let frame;
  function render(animate) {
    cancelAnimationFrame(frame);
    const { ctx, width, height } = prepareCanvas(canvas);
    const columns = portraitRows[0].length;
    const skip = width < 300 ? 2 : 1;
    const cell = Math.min(width / columns, height / (portraitRows.length * 1.92));
    const x0 = (width - columns * cell) / 2;
    const y0 = (height - portraitRows.length * cell * 1.92) / 2;
    const ramp = " .:-=+*oxX#%&@$M";
    const palette = [...ramp].map((_, level) =>
      `hsla(${138 - level * 2.4}, ${53 + level * 2.7}%, ${27 + level * 3.8}%, ${.28 + level * .047})`);
    const points = [];
    portraitRows.forEach((row, j) => {
      if (j % skip !== 0) return;
      [...row].forEach((value, i) => {
        const level = Number.parseInt(value, 16);
        if (!level || i % skip !== 0) return;
        points.push({
          x: x0 + i * cell, y: y0 + j * cell * 1.92,
          dx: (Math.random() - .5) * width * 2.7, dy: (Math.random() - .5) * height * 2.1,
          delay: Math.random() * .24, color: palette[level], char: ramp[level]
        });
      });
    });
    const start = performance.now();
    function draw(now) {
      const progress = animate ? Math.min(1, (now - start) / 1120) : 1;
      ctx.clearRect(0, 0, width, height);
      ctx.font = `600 ${Math.max(3, cell * skip * 1.6)}px monospace`;
      for (const point of points) {
        const drift = Math.max(0, 1 - progress * (1 + point.delay)) ** 3;
        ctx.fillStyle = drift > .09 ? "#9afb81aa" : point.color;
        ctx.fillText(point.char, point.x + point.dx * drift, point.y + point.dy * drift);
      }
      if (progress < 1 && canvas.isConnected) frame = requestAnimationFrame(draw);
    }
    draw(start);
  }
  render(fly && !reducedMotion.matches);
  let first = true;
  portraitObserver = new ResizeObserver(() => {
    if (!first) render(false);
    first = false;
  });
  portraitObserver.observe(canvas);
}

function animateHeading(heading) {
  if (reducedMotion.matches) return;
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  const letters = [];
  for (const node of textNodes) {
    const fragment = document.createDocumentFragment();
    for (const character of node.textContent) {
      if (/\s/.test(character)) {
        fragment.append(character);
        continue;
      }
      const glyph = document.createElement("span");
      glyph.className = "glyph";
      glyph.textContent = character;
      fragment.append(glyph);
      letters.push(glyph);
    }
    node.replaceWith(fragment);
  }
  const animations = letters.map((glyph, i) => glyph.animate([
    { opacity: 0, transform: `translate(${(Math.random() - .5) * 210}px, ${(Math.random() - .5) * 155}px) rotate(${(Math.random() - .5) * 70}deg)`, color: "#aafa8f" },
    { opacity: 1, transform: "none" }
  ], { duration: 680, delay: i * 13, easing: "cubic-bezier(.17,.85,.28,1)", fill: "backwards" }));
  return animations;
}

function scatterTo(target, count = 430) {
  cancelAnimationFrame(swarmFrame);
  const { ctx, width, height } = prepareCanvas(swarmCanvas);
  if (reducedMotion.matches) return;
  const rect = target.getBoundingClientRect();
  const burst = Array.from({ length: count }, () => ({
    x: rect.x + Math.random() * rect.width,
    y: rect.y + Math.random() * Math.min(rect.height, height),
    angle: Math.random() * Math.PI * 2,
    radius: Math.random() * Math.max(width, height) * .8,
    letter: symbols[Math.floor(Math.random() * symbols.length)]
  }));
  const start = performance.now();
  function draw(now) {
    const t = Math.min(1, (now - start) / 770);
    ctx.clearRect(0, 0, width, height);
    if (t >= 1) return;
    ctx.font = "11px monospace";
    ctx.fillStyle = `rgba(159,255,135,${Math.sin(t * Math.PI) * .62})`;
    for (const glyph of burst) {
      const radius = glyph.radius * (1 - t) ** 2;
      const spin = glyph.angle + (1 - t) * 3;
      ctx.fillText(glyph.letter, glyph.x + radius * Math.cos(spin), glyph.y + radius * Math.sin(spin));
    }
    swarmFrame = requestAnimationFrame(draw);
  }
  swarmFrame = requestAnimationFrame(draw);
}

function playIntro(reveal) {
  cancelAnimationFrame(introFrame);
  if (reducedMotion.matches) return reveal();
  intro.hidden = false;
  const { ctx, width, height } = prepareCanvas(document.querySelector("#orbit"));
  const start = performance.now();
  function draw(now) {
    const elapsed = now - start;
    if (elapsed > 1250) {
      intro.hidden = true;
      reveal();
      return;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.font = "13px monospace";
    for (let i = 0; i < 38; i++) {
      const angle = i * 2.4 + elapsed * .006;
      const radius = 6 + (i % 13) * 4;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius * .37;
      ctx.fillStyle = `rgba(170,250,143,${.55 + .42 * Math.sin(angle)})`;
      ctx.fillText(symbols[i % symbols.length], width / 2 + x, height / 2 + y + x * Math.cos(elapsed * .002) * .64);
    }
    ctx.fillStyle = "#aafa8f";
    ctx.fillText("LOADING PORTFOLIO", width / 2, height / 2 + 79);
    introFrame = requestAnimationFrame(draw);
  }
  introFrame = requestAnimationFrame(draw);
}
