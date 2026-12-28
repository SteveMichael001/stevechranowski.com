/**
 * Draws rolling numbers onto counter.webp, a flat picture with three blank wheels.
 * The camera and pose are the ones blender/blank.py rendered the picture with.
 */
export const WHEELS = 3;
const FACES = 10;
const STEP = (Math.PI * 2) / FACES;
const PITCH = 0.75;
const DIGIT_HEIGHT = 0.5;
const INK = "#ece6d8";

// All pixel sizes are for a picture 2400 wide and 1600 high.
const WIDTH = 2400;
const HEIGHT = 1600;
const TANGENT = Math.tan(Math.PI / 15);
const FOCAL = HEIGHT / 2 / TANGENT;
const CAMERA = { x: 0.245, y: -0.04, z: 3.16 / TANGENT / 2 + 1 };
const TILT = 0.13;
const TURN = -0.22;
const WINDOW = [
  [424, 552],
  [1539, 534],
  [1547, 1138],
  [451, 1124],
];
const KNOB = { left: 1800, right: 2060, top: 640, bottom: 960 };

// One wheel's digits, unrolled into a tall strip.
const CELL = 400;
const STRIP_WIDTH = 360;
const UNIT = STEP / CELL;
const REACH = 0.95;
const SLICES = 130;

const STIFFNESS = 26;
const DAMPING = 8.6;
const MAX_SPEED = 26;

const wrap = (value: number) => ((value % FACES) + FACES) % FACES;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Where a point on a wheel lands in the picture. The angle is 0 at the front and grows upward. */
const project = (x: number, angle: number) => {
  const y = Math.cos(TILT) * Math.sin(angle) - Math.sin(TILT) * Math.cos(angle);
  const depth = Math.sin(TILT) * Math.sin(angle) + Math.cos(TILT) * Math.cos(angle);
  const across = Math.cos(TURN) * x + Math.sin(TURN) * depth;
  const scale = FOCAL / (CAMERA.z - (Math.cos(TURN) * depth - Math.sin(TURN) * x));
  return { x: WIDTH / 2 + (across - CAMERA.x) * scale, y: HEIGHT / 2 - (y - CAMERA.y) * scale };
};

const createStrip = (family: string) => {
  const strip = document.createElement("canvas");
  strip.width = STRIP_WIDTH;
  strip.height = CELL * FACES;
  const context = strip.getContext("2d");
  context.fillStyle = INK;
  context.textAlign = "center";
  context.font = `500 300px ${family}`;
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = context.measureText("0");
  const scale = DIGIT_HEIGHT / UNIT / (up + down);
  for (let value = 0; value < FACES; value++) {
    context.setTransform(scale, 0, 0, scale, STRIP_WIDTH / 2, CELL * (value + 0.5) + (scale * (up - down)) / 2);
    context.fillText(String(value), 0, 0);
  }
  return strip;
};

export interface TickerDigits {
  roll: () => void;
  dispose: () => void;
}

export const createTickerDigits = (
  canvas: HTMLCanvasElement,
  digits: number[],
  { family, still }: { family: string; still: boolean },
): TickerDigits => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw the counter.");
  const strip = createStrip(family);
  const wheels = digits.map((digit) => ({ position: digit, target: digit, velocity: 0 }));
  let frame = 0;
  let last = 0;

  const drawWheel = (position: number, column: number, size: number) => {
    const middle = (column - (WHEELS - 1) / 2) * PITCH;
    const half = (STRIP_WIDTH / 2) * UNIT;
    const height = ((2 * REACH) / SLICES / STEP) * CELL;
    for (let slice = 0; slice < SLICES; slice++) {
      const angle = REACH - (2 * REACH * slice) / SLICES;
      const left = project(middle - half, angle);
      const right = project(middle + half, angle);
      const below = project(middle - half, angle - (2 * REACH) / SLICES);
      const row = wrap(position - angle / STEP + 0.5) * CELL;
      // Slices overlap a little, so no gaps show between them.
      const tall = Math.min(height * 1.25, CELL * FACES - row);
      context.setTransform(
        ((right.x - left.x) / STRIP_WIDTH) * size,
        ((right.y - left.y) / STRIP_WIDTH) * size,
        ((below.x - left.x) / height) * size,
        ((below.y - left.y) / height) * size,
        left.x * size,
        left.y * size,
      );
      context.drawImage(strip, 0, row, STRIP_WIDTH, tall, 0, 0, STRIP_WIDTH, tall);
    }
  };

  /** The digits above and below fall into the shadow of the case. */
  const shade = (size: number) => {
    const edge = 0.8;
    const top = project(0, edge).y * size;
    const bottom = project(0, -edge).y * size;
    const front = project(0, 0).y * size;
    const gradient = context.createLinearGradient(0, top, 0, bottom);
    for (let stop = 0; stop <= 20; stop++) {
      const y = top + ((bottom - top) * stop) / 20;
      const away = (Math.abs(y - front) / ((bottom - top) / 2)) * edge;
      const light = 0.95 * (1 - 0.68 * clamp01((away - 0.3) / 0.12)) * clamp01((edge - away) / 0.2);
      gradient.addColorStop(stop / 20, `rgba(0, 0, 0, ${light.toFixed(3)})`);
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = "destination-in";
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = "source-over";
  };

  const draw = () => {
    const size = canvas.width / WIDTH;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.beginPath();
    for (const [x, y] of WINDOW) context.lineTo(x * size, y * size);
    context.clip();
    wheels.forEach((wheel, column) => drawWheel(wheel.position, column, size));
    shade(size);
    context.restore();
  };

  const step = (dt: number) => {
    let moving = false;
    for (const wheel of wheels) {
      const pull = (wheel.target - wheel.position) * STIFFNESS - wheel.velocity * DAMPING;
      wheel.velocity = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, wheel.velocity + pull * dt));
      wheel.position += wheel.velocity * dt;
      if (Math.abs(wheel.target - wheel.position) < 0.0008 && Math.abs(wheel.velocity) < 0.01) {
        wheel.position = wheel.target;
        wheel.velocity = 0;
      } else moving = true;
    }
    return moving;
  };

  const tick = (now: number) => {
    let remaining = Math.min(0.05, (now - last) / 1000);
    last = now;
    let moving = true;
    while (remaining > 0) {
      const dt = Math.min(remaining, 1 / 120);
      moving = step(dt);
      remaining -= dt;
    }
    draw();
    // Nothing is drawn again until something moves.
    frame = moving ? requestAnimationFrame(tick) : 0;
  };

  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const onClick = (event: MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    const y = ((event.clientY - box.top) / box.height) * HEIGHT;
    const onKnob = x > KNOB.left && x < KNOB.right && y > KNOB.top && y < KNOB.bottom;
    const [topLeft, topRight, , bottomLeft] = WINDOW;
    const inWindow = y > topRight[1] && y < bottomLeft[1];
    const column = Math.floor(((x - topLeft[0]) / (topRight[0] - topLeft[0])) * WHEELS);
    // The knob turns every wheel, and a wheel turns only itself.
    const turned = onKnob ? wheels : wheels.filter((_, index) => inWindow && index === column);
    // A full turn, so it always lands back on the real count.
    for (const wheel of turned) wheel.target += FACES;
    if (turned.length) wake();
  };

  const resize = () => {
    // Twice the size on every screen, because the slices look jagged at actual size.
    const width = canvas.clientWidth * 2;
    if (!width) return;
    canvas.width = width;
    canvas.height = Math.round((width * HEIGHT) / WIDTH);
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  if (!still) canvas.addEventListener("click", onClick);
  resize();

  return {
    roll: () => {
      wheels.forEach((wheel, column) => {
        wheel.position = wheel.target - FACES * (column + 1);
        wheel.velocity = 0;
      });
      wake();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("click", onClick);
    },
  };
};
