import {
  Color,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Shape,
  ShapePath,
  Vector2,
  VSMShadowMap,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CAP_HEIGHT, DIGIT_PATHS } from "./digits";

const FACES = 10;
const STEP = (Math.PI * 2) / FACES;
/** Distance from the axle to the middle of a face. */
const APOTHEM = 1;
const FACE_HEIGHT = 2 * APOTHEM * Math.tan(STEP / 2);
const WHEEL_WIDTH = 0.66;
const WHEEL_GAP = 0.05;
const BEVEL = 0.018;
const DIGIT_HEIGHT = 0.46;
const DIGIT_DEPTH = 0.034;

const WHEEL_COLOR = "#161513";
const DIGIT_COLOR = "#0f0e0d";
const LIT_COLOR = "#f0ece4";
const AXLE_COLOR = "#8d877d";

const STIFFNESS = 70;
const DAMPING = 13;
/** Faces per second, so long rolls run steadily and then brake. */
const MAX_SPEED = 13;
const MAX_LEAN = 0.16;
/** Turned a little at rest, so the depth shows before anyone touches it. */
const REST_LEAN = new Vector2(-0.2, 0.09);

interface Wheel {
  group: Group;
  digits: MeshStandardMaterial[];
  position: number;
  velocity: number;
  target: number;
}

export interface TickerScene {
  /** Rolls every wheel up to its digit. */
  roll: () => void;
  dispose: () => void;
}

const digitGeometry = (path: string) => {
  const outline = new ShapePath();
  for (const [, command, args] of path.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (args.match(/-?\d+/g) ?? []).map(Number);
    const end = outline.currentPath?.currentPoint;
    if (command === "M") outline.moveTo(n[0], n[1]);
    if (command === "H") outline.lineTo(n[0], end.y);
    if (command === "V") outline.lineTo(end.x, n[0]);
    for (let i = 0; command === "L" && i < n.length; i += 2) outline.lineTo(n[i], n[i + 1]);
    for (let i = 0; command === "Q" && i < n.length; i += 4) {
      outline.quadraticCurveTo(n[i], n[i + 1], n[i + 2], n[i + 3]);
    }
  }

  const scale = DIGIT_HEIGHT / CAP_HEIGHT;
  const geometry = new ExtrudeGeometry(outline.toShapes(), {
    depth: DIGIT_DEPTH / scale,
    curveSegments: 10,
    bevelThickness: 9,
    bevelSize: 7,
    bevelOffset: -7,
    bevelSegments: 2,
  });
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  geometry.translate(-(min.x + max.x) / 2, -CAP_HEIGHT / 2, 0);
  return geometry.scale(scale, scale, scale);
};

/** A ten-sided prism lying on its side, with one face pointing at the reader. */
const wheelGeometry = () => {
  const radius = (APOTHEM - BEVEL) / Math.cos(STEP / 2);
  const points = Array.from({ length: FACES }, (_, i) => {
    const angle = (i + 0.5) * STEP;
    return new Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);
  });
  // Cut each corner a little, so the long edges catch light too.
  const cut = 0.03;
  const corners = points.flatMap((point, i) => [
    point.clone().lerp(points[(i + FACES - 1) % FACES], cut),
    point.clone().lerp(points[(i + 1) % FACES], cut),
  ]);
  return new ExtrudeGeometry(new Shape(corners), {
    depth: WHEEL_WIDTH - 2 * BEVEL,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 3,
  })
    .translate(0, 0, -(WHEEL_WIDTH - 2 * BEVEL) / 2)
    .rotateY(Math.PI / 2);
};

/** Fine random grain, so the faces look cast and not like flat plastic. */
const grainTexture = () => {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) data.fill(150 + Math.random() * 105, i, i + 4);
  const texture = new DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1.6, 1.6);
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
};

/** The counter's shadow on the page: tight where it is close, wide and faint further out. */
const shadowMaterial = (width: number) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { halfWidth: { value: width / 2 } },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float halfWidth;
      varying vec2 p;
      float box(vec2 q, vec2 size, float softness) {
        vec2 d = abs(q) - size;
        float distance = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
        float edge = clamp(0.5 - distance / (2.0 * softness), 0.0, 1.0);
        return edge * edge * (3.0 - 2.0 * edge);
      }
      void main() {
        float near = box(p - vec2(0.1, -0.16), vec2(halfWidth - 0.1, 0.84), 0.3);
        float far = box(p - vec2(0.24, -0.34), vec2(halfWidth - 0.3, 0.6), 0.75);
        gl_FragColor = vec4(0.13, 0.1, 0.07, near * 0.34 + far * 0.42);
      }`,
  });

const smoothstep = (x: number) => x * x * (3 - 2 * x);

export const createTickerScene = (
  canvas: HTMLCanvasElement,
  digits: number[],
  { still }: { still: boolean },
): TickerScene => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.03);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.6;
  room.dispose();
  pmrem.dispose();

  const camera = new PerspectiveCamera(24, 1, 0.1, 30);

  const key = new DirectionalLight("#fff9f0", 3);
  key.position.set(-3.4, 4.4, 4.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  key.shadow.blurSamples = 12;
  key.shadow.bias = -0.0006;
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 1.8, bottom: -1.8, near: 1, far: 14 });
  scene.add(key);
  // Skims the lower faces, so the next number up is just visible.
  const rim = new DirectionalLight("#fff9f0", 2.4);
  rim.position.set(3.5, -4, 2.2);
  scene.add(rim);

  const counter = new Group();
  scene.add(counter);

  const wheelShape = wheelGeometry();
  const digitShapes = DIGIT_PATHS.map(digitGeometry);
  const grain = grainTexture();
  const wheelMaterial = new MeshStandardMaterial({
    color: WHEEL_COLOR,
    roughness: 0.62,
    roughnessMap: grain,
    bumpMap: grain,
    bumpScale: 0.35,
  });
  const pitch = WHEEL_WIDTH + WHEEL_GAP;
  const totalWidth = digits.length * pitch - WHEEL_GAP;

  const wheels: Wheel[] = digits.map((digit, column) => {
    const group = new Group();
    group.position.x = column * pitch - (totalWidth - WHEEL_WIDTH) / 2;
    const body = new Mesh(wheelShape, wheelMaterial);
    body.castShadow = body.receiveShadow = true;
    group.add(body);

    const materials = digitShapes.map((shape, value) => {
      const material = new MeshStandardMaterial({ color: DIGIT_COLOR, roughness: 0.3 });
      const mesh = new Mesh(shape, material);
      mesh.position.z = APOTHEM;
      const face = new Group();
      face.rotation.x = value * STEP;
      face.add(mesh);
      group.add(face);
      return material;
    });
    counter.add(group);
    return { group, digits: materials, position: digit, velocity: 0, target: digit };
  });

  const axleShape = new CylinderGeometry(0.1, 0.1, totalWidth + 0.5, 48).rotateZ(Math.PI / 2);
  const axleMaterial = new MeshStandardMaterial({ color: AXLE_COLOR, roughness: 0.28, metalness: 1 });
  const axle = new Mesh(axleShape, axleMaterial);
  axle.castShadow = axle.receiveShadow = true;
  counter.add(axle);

  const pageShape = new PlaneGeometry(12, 8);
  const pageMaterial = shadowMaterial(totalWidth);
  const page = new Mesh(pageShape, pageMaterial);
  page.position.z = -0.9;
  scene.add(page);

  const dark = new Color(DIGIT_COLOR);
  const lit = new Color(LIT_COLOR);
  const pose = () => {
    for (const wheel of wheels) {
      wheel.group.rotation.x = -wheel.position * STEP;
      wheel.digits.forEach((material, value) => {
        const turn = (((wheel.position - value) % FACES) + FACES) % FACES;
        const distance = Math.min(turn, FACES - turn);
        material.color.lerpColors(dark, lit, smoothstep(Math.max(0, 1 - distance * 1.5)));
      });
    }
  };

  const lean = REST_LEAN.clone();
  const leanTarget = REST_LEAN.clone();
  let frame = 0;
  let last = 0;

  const draw = () => {
    pose();
    counter.rotation.set(lean.y, lean.x, 0);
    renderer.render(scene, camera);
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
    lean.lerp(leanTarget, 1 - Math.exp(-7 * dt));
    return moving || lean.distanceTo(leanTarget) > 0.0005;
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

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Fit the counter, with room for its shadow, whatever shape the canvas is.
    const tangent = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(2.7 / 2 / tangent, (totalWidth + 0.8) / 2 / tangent / camera.aspect);
    camera.position.set(0, 0.1, distance + APOTHEM);
    camera.lookAt(0, -0.06, 0);
    camera.updateProjectionMatrix();
    draw();
  };

  const raycaster = new Raycaster();
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    const clamp = (value: number) => Math.max(-1, Math.min(1, value));
    leanTarget.set(
      REST_LEAN.x + clamp((event.clientX - box.left - box.width / 2) / window.innerWidth / 0.5) * MAX_LEAN * 1.6,
      REST_LEAN.y + clamp((event.clientY - box.top - box.height / 2) / window.innerHeight / 0.5) * MAX_LEAN,
    );
    wake();
  };
  const onClick = (event: MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    const point = new Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    raycaster.setFromCamera(point, camera);
    const wheel = wheels.find(({ group }) => raycaster.intersectObject(group).length > 0);
    if (!wheel) return;
    // A full turn, so it always lands back on the real count.
    wheel.target += FACES;
    wake();
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  if (!still) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("click", onClick);
  }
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
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("click", onClick);
      for (const shape of [wheelShape, axleShape, pageShape, ...digitShapes]) shape.dispose();
      for (const material of [wheelMaterial, axleMaterial, pageMaterial, ...wheels.flatMap((w) => w.digits)]) {
        material.dispose();
      }
      grain.dispose();
      environment.dispose();
      key.dispose();
      renderer.dispose();
    },
  };
};
