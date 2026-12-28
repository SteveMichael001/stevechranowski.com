import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  Vector2,
  VSMShadowMap,
  WebGLRenderer,
} from "three";
import { loadModel } from "./model";

const FACES = 10;
const STEP = (Math.PI * 2) / FACES;

/** Sizes of the Blender model, in drum radii. */
const PITCH = 0.75;
const MODEL_WHEELS = 3;
const WINDOW_HALF_HEIGHT = 0.6;
const HOUSING_WIDTH = 3.21;
const HOUSING_HEIGHT = 2.16;
const KNOB_LENGTH = 0.49;
const KNOB_DEPTH = 0.36;
const PAGE_DEPTH = -0.8;

const PAINT_COLOR = "#121211";
const STEEL_COLOR = "#bdbbb7";
const DIGIT_COLOR = "#4b4946";
const LIT_COLOR = "#ece8e0";
const SHADOW_COLOR = "#1c1610";

const STIFFNESS = 70;
const DAMPING = 13;
/** Faces per second, so long rolls run steadily and then brake. */
const MAX_SPEED = 13;
const MAX_LEAN = 0.14;
/** Turned a little at rest, so the depth shows before anyone touches it. */
const REST_LEAN = new Vector2(-0.22, 0.13);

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

/** A cream studio with softboxes. Dark metal only looks like metal when it has something bright to reflect. */
const studio = () => {
  const scene = new Scene();
  const add = (geometry: BufferGeometry, color: string, strength: number, position: [number, number, number]) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  add(new BoxGeometry(24, 24, 24), "#f1ede6", 0.34, [0, 0, 0]);
  add(new PlaneGeometry(5, 5), "#fffbf5", 15, [-4.6, 6, 5.4]);
  add(new PlaneGeometry(1.6, 8), "#fffbf5", 9, [8, 1, 4.6]);
  add(new PlaneGeometry(9, 1.6), "#fffbf5", 5, [0, -7, 3.4]);
  return scene;
};

const disposeAll = (scene: Scene) =>
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    object.material.dispose();
  });

/** Black paint where the baked wear map is dark, bare steel where it is bright. */
const wornPaint = (material: MeshStandardMaterial) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.steel = { value: new Color(STEEL_COLOR) };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform vec3 steel;\nvoid main() {")
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, steel, metalnessFactor);",
      );
  };
};

/** Darkens the drums toward the top and bottom of the window, where the housing blocks the light. */
const recessed = (material: MeshStandardMaterial, toCounter: { value: Matrix4 }) => {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.toCounter = toCounter;
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "uniform mat4 toCounter;\nvarying float windowY;\nvoid main() {")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nwindowY = (toCounter * modelMatrix * vec4(position, 1.0)).y;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying float windowY;\nvoid main() {")
      .replace(
        "#include <opaque_fragment>",
        `outgoingLight *= (1.0 - 0.8 * smoothstep(0.24, ${WINDOW_HALF_HEIGHT.toFixed(2)}, windowY))
          * (1.0 - 0.65 * smoothstep(0.3, 0.64, -windowY));
        #include <opaque_fragment>`,
      );
  };
};

/** Makes the three-wheel housing longer or shorter by moving its two ends apart. */
const stretch = (geometry: BufferGeometry, extra: number) => {
  const position = geometry.getAttribute("position");
  for (let i = 0; extra && i < position.count; i++) {
    position.setX(i, position.getX(i) + (Math.sign(position.getX(i)) * extra) / 2);
  }
  return geometry;
};

const smoothstep = (x: number) => x * x * (3 - 2 * x);

export const createTickerScene = async (
  canvas: HTMLCanvasElement,
  digits: number[],
  { still }: { still: boolean },
): Promise<TickerScene> => {
  const { geometry, textures } = await loadModel();

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = studio();
  const environment = pmrem.fromScene(room, 0.02);
  scene.environment = environment.texture;
  disposeAll(room);
  pmrem.dispose();

  const camera = new PerspectiveCamera(24, 1, 0.1, 40);

  const key = new DirectionalLight("#fffbf5", 2.6);
  key.position.set(-3.6, 4.6, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.blurSamples = 14;
  key.shadow.bias = -0.0008;
  scene.add(key);

  const counter = new Group();
  scene.add(counter);
  const toCounter = { value: new Matrix4() };

  const extra = (digits.length - MODEL_WHEELS) * PITCH;
  const housingWidth = HOUSING_WIDTH + extra;
  Object.assign(key.shadow.camera, {
    left: -housingWidth / 2 - 0.6,
    right: housingWidth / 2 + 0.8,
    top: 1.8,
    bottom: -1.8,
    near: 1,
    far: 14,
  });

  const housingMaterial = new MeshStandardMaterial({
    color: PAINT_COLOR,
    metalness: 1,
    roughness: 1,
    aoMap: textures.housingSurface,
    metalnessMap: textures.housingSurface,
    roughnessMap: textures.housingSurface,
    normalMap: textures.housingNormal,
    normalScale: new Vector2(1.35, 1.35),
  });
  wornPaint(housingMaterial);
  const drumMaterial = new MeshStandardMaterial({
    color: PAINT_COLOR,
    metalness: 1,
    roughness: 1,
    metalnessMap: textures.drumSurface,
    roughnessMap: textures.drumSurface,
    normalMap: textures.drumNormal,
  });
  wornPaint(drumMaterial);
  recessed(drumMaterial, toCounter);
  const steelMaterial = new MeshStandardMaterial({ color: STEEL_COLOR, metalness: 1, roughness: 0.3 });

  const solid = (shape: BufferGeometry, material: MeshStandardMaterial) => {
    const mesh = new Mesh(shape, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  counter.add(solid(stretch(geometry.housing, extra), housingMaterial));
  counter.add(solid(stretch(geometry.screws, extra), steelMaterial));
  // The knob turns with the last wheel, so it needs its own axis.
  const knob = new Group();
  knob.position.z = KNOB_DEPTH;
  knob.add(solid(geometry.knob.translate(extra / 2, 0, -KNOB_DEPTH), steelMaterial));
  counter.add(knob);

  // Closes the housing behind the drums, so the page never shows through the gaps.
  const liner = new Mesh(
    new BoxGeometry(digits.length * PITCH + 0.2, 2, 1.2).translate(0, 0, 0.3),
    new MeshBasicMaterial({ color: "#070605", side: BackSide }),
  );
  counter.add(liner);

  const wheels: Wheel[] = digits.map((digit, column) => {
    const group = new Group();
    group.position.x = (column - (digits.length - 1) / 2) * PITCH;
    group.add(solid(geometry.drum, drumMaterial));
    const materials = Array.from({ length: FACES }, (_, value) => {
      const material = new MeshStandardMaterial({ color: DIGIT_COLOR, roughness: 0.6 });
      recessed(material, toCounter);
      const mesh = new Mesh(geometry[`digit${value}`], material);
      mesh.receiveShadow = true;
      group.add(mesh);
      return material;
    });
    counter.add(group);
    return { group, digits: materials, position: digit, velocity: 0, target: digit };
  });

  // The shadow on the page was rendered in Blender, so it costs nothing to draw.
  const page = new Mesh(
    new PlaneGeometry((8 * housingWidth) / HOUSING_WIDTH, 6),
    new MeshBasicMaterial({
      color: SHADOW_COLOR,
      alphaMap: textures.shadow,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  textures.shadow.flipY = true;
  textures.shadow.needsUpdate = true;
  page.position.z = PAGE_DEPTH;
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
    knob.rotation.x = -wheels[wheels.length - 1].position * STEP;
  };

  const lean = REST_LEAN.clone();
  const leanTarget = REST_LEAN.clone();
  let frame = 0;
  let last = 0;

  const draw = () => {
    pose();
    counter.rotation.set(lean.y, lean.x, 0);
    counter.updateMatrixWorld();
    toCounter.value.copy(counter.matrixWorld).invert();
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
    const objectWidth = housingWidth + KNOB_LENGTH;
    const distance = Math.max((HOUSING_HEIGHT + 1) / tangent, (objectWidth + 0.45) / tangent / camera.aspect) / 2;
    camera.position.set(KNOB_LENGTH / 2, -0.04, distance + 1);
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
    const hit = raycaster.intersectObject(counter)[0]?.object;
    // The knob turns every wheel, and a wheel turns only itself.
    const turned = hit?.parent === knob ? wheels : wheels.filter(({ group }) => hit?.parent === group);
    // A full turn, so it always lands back on the real count.
    for (const wheel of turned) wheel.target += FACES;
    if (turned.length) wake();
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
      disposeAll(scene);
      for (const texture of Object.values(textures)) texture.dispose();
      environment.dispose();
      key.dispose();
      renderer.dispose();
    },
  };
};
