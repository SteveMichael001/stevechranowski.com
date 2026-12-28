import * as THREE from "three";
import { drawBillboard, drawCreases, drawPosters, layOut, loadType } from "./art";
import { Sheet } from "./sheet";

const FIELD = 26;

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
`;

/** Where the glue wins and a scrap stays on the wall. Mostly along the edges. */
const SCRAP = /* glsl */ `
  uniform sampler2D grain;
  uniform float seed;
  uniform vec4 photos[PHOTOS];
  bool onPhoto(vec2 p) {
    for (int i = 0; i < PHOTOS; i++) if (all(lessThan(abs(p - photos[i].xy), photos[i].zw))) return true;
    return false;
  }
  float scrap(vec2 p) {
    vec2 e = min(p, 1.0 - p);
    float edge = 1.0 - smoothstep(0.0, 0.13, min(e.x, e.y));
    vec4 g = texture2D(grain, p * 0.5 + fract(seed * vec2(0.37, 0.61)));
    return g.r + edge * 0.2 - 0.79 + (g.g - 0.5) * 0.012;
  }
`;

/** Draws the slow noise once, so phones don't work it out on every frame. */
const bakeNoise = (renderer: THREE.WebGLRenderer) => {
  const target = new THREE.WebGLRenderTarget(1024, 1024, {
    type: THREE.HalfFloatType,
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.MirroredRepeatWrapping,
    depthBuffer: false,
  });
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      // Red: torn edges. Green: paper fiber. Blue: plaster. Alpha: stains.
      fragmentShader: `varying vec2 at; ${NOISE}
        void main() {
          vec2 p = at * 1024.0;
          gl_FragColor = vec4(
            fbm(at * 10.0),
            noise(at * 230.0),
            fbm(p * 0.02) * 0.7 + fbm(p * 0.13) * 0.24 + noise(p * 0.7) * 0.05,
            fbm(at * 6.0 + 3.0)
          );
        }`,
    }),
  );
  renderer.setRenderTarget(target);
  renderer.render(new THREE.Scene().add(quad), new THREE.Camera());
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();
  return target;
};

type Shader = Parameters<THREE.Material["onBeforeCompile"]>[0];

const paperMaterial = (map: THREE.Texture, bumpMap: THREE.Texture, grain: THREE.Texture, seed: number, kind: "sheet" | "scrap", photos: THREE.Vector4[]) => {
  const material = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 3.6,
    roughness: 0.88,
    side: kind === "sheet" ? THREE.DoubleSide : THREE.FrontSide,
  });
  material.defines = { ...material.defines, PHOTOS: photos.length };
  material.shadowSide = THREE.DoubleSide;
  material.customProgramCacheKey = () => kind;
  material.onBeforeCompile = (shader: Shader) => {
    shader.uniforms.seed = { value: seed };
    shader.uniforms.photos = { value: photos };
    shader.uniforms.grain = { value: grain };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 local; attribute float loose; varying vec2 vLocal; varying float vLoose; varying vec2 vBoard;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = local; vLoose = loose; vBoard = position.xy;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vLocal; varying float vLoose; varying vec2 vBoard;\n${SCRAP}`)
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float s = scrap(vLocal);
        vec3 pulp = vec3(0.9, 0.87, 0.8) * (0.86 + 0.2 * texture2D(grain, vLocal * 0.8).g);
        ${
          kind === "sheet"
            ? `if (vLoose > 0.01) {
                if (s > 0.0) discard;
                diffuseColor.rgb = mix(diffuseColor.rgb, pulp, smoothstep(-0.03, -0.012, s));
              }
              if (!gl_FrontFacing) {
                float paste = texture2D(grain, vLocal * vec2(0.4, 0.9) + seed * 0.3).a;
                diffuseColor.rgb = mix(vec3(0.7, 0.67, 0.61), vec3(0.5, 0.475, 0.42), smoothstep(0.42, 0.62, paste)) - (1.0 - diffuseColor.rgb) * 0.05;
              }`
            : `if (s < 0.0 || onPhoto(vBoard)) discard;
              diffuseColor.rgb = mix(pulp, diffuseColor.rgb, smoothstep(0.012, 0.04, s));`
        }`,
      );
  };
  return material;
};

const wallMaterial = (grain: THREE.Texture) => {
  const material = new THREE.MeshStandardMaterial({ color: "#24221f", roughness: 0.95 });
  material.onBeforeCompile = (shader: Shader) => {
    shader.uniforms.grain = { value: grain };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vWall;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWall = position.xy / 1024.0;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vWall; uniform sampler2D grain;")
      .replace("#include <map_fragment>", "diffuseColor.rgb *= 0.5 + texture2D(grain, vWall).a;")
      .replace(
        "#include <normal_fragment_maps>",
        `float h0 = texture2D(grain, vWall).b;
         normal = normalize(normal + 6.0 * vec3(
           h0 - texture2D(grain, vWall + vec2(0.0012, 0.0)).b,
           h0 - texture2D(grain, vWall + vec2(0.0, 0.0012)).b, 0.0));`,
      );
  };
  return material;
};

const seeded = (seed: number) => {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

interface Spot {
  x: number;
  y: number;
  z: number;
}

interface Hooks {
  headline: string;
  calm: boolean;
  onReady: () => void;
  onOpen: (href: string) => void;
  /** How many sheets are still up. */
  onCount: (left: number, total: number) => void;
}

export interface Wall {
  tearNext: () => void;
  pasteUp: () => void;
  dispose: () => void;
}

export const createWall = async (box: HTMLElement, hooks: Hooks): Promise<Wall> => {
  const [posters] = await Promise.all([drawPosters(), loadType()]);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;user-select:none";
  box.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD, 1, 50, 9000);
  const sky = new THREE.HemisphereLight("#fffaf2", "#8d8880", 1.35);
  const lamp = new THREE.SpotLight("#fffaf0", 3.3, 0, 0.7, 1, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.radius = 5;
  scene.add(sky, lamp, lamp.target);

  const noise = bakeNoise(renderer);
  const creases = new THREE.CanvasTexture(drawCreases());
  creases.wrapS = creases.wrapT = THREE.RepeatWrapping;

  let size = { w: 0, h: 0 };
  let board = new THREE.Group();
  let sheets: { sheet: Sheet; mesh: THREE.Mesh; delay: number }[] = [];
  let targets: THREE.Mesh[] = [];
  let pasteStart = -1;
  let frame = 0;
  let awakeUntil = 0;
  let visible = true;
  let disposed = false;
  let lean = { x: 0, y: 0 };
  let leanTo = { x: 0, y: 0 };
  let auto: { sheet: Sheet; from: Spot; to: Spot; start: number; time: number }[] = [];
  let reported = -1;

  const texture = (source: HTMLCanvasElement) => {
    const map = new THREE.CanvasTexture(source);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };
  const posterMaps = posters.map(({ canvas: art }) => texture(art));

  const clear = () => {
    scene.remove(board);
    board.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const { map } = object.material as THREE.MeshStandardMaterial;
      if (map && !posterMaps.includes(map as THREE.CanvasTexture)) map.dispose();
      (object.material as THREE.Material).dispose();
    });
    board = new THREE.Group();
    sheets = [];
    targets = [];
    auto = [];
  };

  const build = () => {
    const { clientWidth: w, clientHeight: h } = box;
    size = { w, h };
    clear();
    const ratio = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    const narrow = w < 700;
    const side = narrow ? 16 : 32;
    const top = narrow ? 70 : 76;
    const bottom = narrow ? 128 : 92;
    const bw = w - side * 2;
    const bh = h - top - bottom;
    const cy = (bottom - top) / 2;
    const [cols, rows] = narrow ? [2, 3] : w < 1000 ? [3, 2] : [4, 2];

    const reach = Math.max(w, h);
    lamp.position.set(-w * 0.42, h * 0.62 + cy, reach * 0.72);
    lamp.target.position.set(w * 0.04, cy, 0);
    lamp.angle = 0.95;
    lamp.shadow.camera.near = 50;
    lamp.shadow.camera.far = reach * 3;
    lamp.shadow.bias = -0.0004;
    lamp.shadow.normalBias = 2;

    const wall = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, h * 1.6), wallMaterial(noise.texture));
    wall.receiveShadow = true;
    board.add(wall);

    const places = layOut(posters, bw, bh);
    const photos: THREE.Vector4[] = [];
    posters.forEach((poster, i) => {
      const place = places.get(poster.name);
      if (!place) return;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(place.w, place.h),
        new THREE.MeshStandardMaterial({ map: posterMaps[i], bumpMap: creases, bumpScale: 3, roughness: 0.9 }),
      );
      mesh.position.set(place.x - bw / 2, cy + bh / 2 - place.y, 0.3 + i * 0.045);
      mesh.rotation.z = poster.turn;
      if (poster.photo) photos.push(new THREE.Vector4(mesh.position.x, mesh.position.y, place.w / 2 - 2, place.h / 2 - 2));
      mesh.receiveShadow = true;
      mesh.userData.href = poster.href;
      targets.push(mesh);
      board.add(mesh);
    });

    const scale = Math.min(ratio, 4096 / Math.max(bw, bh));
    const print = drawBillboard(hooks.headline, bw, bh, scale, narrow);
    const map = texture(print);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const sw = bw / cols;
        const sh = bh / rows;
        const sheet = new Sheet(
          (c + 0.5) * sw - bw / 2 + (seeded(i + 1) - 0.5) * 3,
          cy + bh / 2 - (r + 0.5) * sh + (seeded(i + 20) - 0.5) * 4,
          sw + 2,
          sh + 2,
          (seeded(i + 40) - 0.5) * 0.007,
          { u0: c / cols, u1: (c + 1) / cols, v0: 1 - (r + 1) / rows, v1: 1 - r / rows },
        );
        const tone = 0.965 + seeded(i + 60) * 0.035;
        const make = (geometry: THREE.BufferGeometry, kind: "sheet" | "scrap") => {
          const material = paperMaterial(map, creases, noise.texture, i + 1, kind, photos);
          material.color.setScalar(tone);
          const mesh = new THREE.Mesh(geometry, material);
          mesh.receiveShadow = true;
          mesh.frustumCulled = false;
          board.add(mesh);
          return mesh;
        };
        const scrapGeometry = sheet.geometry.clone();
        scrapGeometry.translate(0, 0, -0.15);
        make(scrapGeometry, "scrap").userData.scrapOf = i;
        const mesh = make(sheet.geometry, "sheet");
        mesh.castShadow = true;
        sheets.push({ sheet, mesh, delay: c * 0.13 + r * 0.3 + seeded(i + 80) * 0.08 });
      }
    }
    scene.add(board);
  };

  const scrapsOf = (i: number) => board.children.find((child) => child.userData.scrapOf === i)!;

  const report = () => {
    const left = sheets.filter(({ sheet }) => !sheet.isOff && !sheet.gone).length;
    if (left !== reported) hooks.onCount((reported = left), sheets.length);
  };

  const invite = () => {
    const cols = size.w < 700 ? 2 : size.w < 1000 ? 3 : 4;
    const { sheet } = sheets[cols - 1];
    sheet.loosenCorner(Math.min(sheet.w, sheet.h) * (size.w < 700 ? 0.34 : 0.62));
  };

  const wake = (ms = 6000) => {
    awakeUntil = Math.max(awakeUntil, performance.now() + ms);
    if (!frame && visible && !disposed) frame = requestAnimationFrame(tick);
  };

  let last = 0;
  let owed = 0;
  const tick = (now: number) => {
    frame = 0;
    if (disposed) return;
    owed = Math.min(owed + Math.min(now - last, 60), 60);
    last = now;

    if (pasteStart >= 0) {
      const t = (now - pasteStart) / 1000;
      let busy = false;
      sheets.forEach(({ sheet, mesh, delay }, i) => {
        const at = (t - delay) / 0.85;
        if (at < 1) busy = true;
        mesh.visible = at > 0;
        if (at > 0) sheet.paste(Math.min(1, at));
        scrapsOf(i).visible = at >= 1;
      });
      if (!busy) {
        pasteStart = -1;
        sheets.forEach(({ sheet }) => sheet.reset());
        invite();
        report();
      }
    } else {
      auto = auto.filter(({ sheet, from, to, start, time }) => {
        const t = (now - start) / time;
        if (t >= 1) {
          sheet.letGo();
          return false;
        }
        const e = t * t * (3 - 2 * t);
        const lift = Math.sin(e * Math.PI) * 160;
        sheet.pull(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e, from.z + (to.z - from.z) * e + lift);
        return true;
      });
      // The paper moves at the same speed on every screen, whatever its refresh rate.
      while (owed >= 1000 / 60 - 1) {
        owed -= 1000 / 60;
        for (const { sheet } of sheets) sheet.advance(-size.h / 2 - 80);
      }
      for (const { sheet, mesh } of sheets) mesh.visible = !sheet.gone;
      report();
    }

    lean = { x: lean.x + (leanTo.x - lean.x) * 0.06, y: lean.y + (leanTo.y - lean.y) * 0.06 };
    const away = size.h / 2 / Math.tan((FIELD * Math.PI) / 360);
    camera.position.set(lean.x * away * 0.05, lean.y * away * 0.035, away);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);

    const falling = sheets.some(({ sheet }) => sheet.isHeld || (sheet.isOff && !sheet.gone));
    if (visible && (pasteStart >= 0 || falling || auto.length || now < awakeUntil)) frame = requestAnimationFrame(tick);
  };

  const pasteUp = () => {
    auto = [];
    held = null;
    if (hooks.calm) {
      sheets.forEach(({ sheet }) => sheet.reset());
      invite();
      report();
    } else {
      sheets.forEach(({ sheet, mesh }, i) => {
        sheet.reset();
        mesh.visible = false;
        scrapsOf(i).visible = false;
      });
      pasteStart = performance.now() + 150;
    }
    wake();
  };

  const tear = (sheet: Sheet) => {
    if (sheet.isOff || sheet.gone || auto.some((pull) => pull.sheet === sheet)) return;
    if (hooks.calm) {
      sheet.gone = true;
    } else {
      const from = sheet.grab(sheet.x + sheet.w / 2, sheet.y + sheet.h / 2);
      auto.push({
        sheet,
        from: { ...from, z: 30 },
        to: { x: from.x - sheet.w * 0.5, y: from.y - sheet.h * 1.45, z: 150 },
        start: performance.now(),
        time: 620,
      });
    }
    wake();
  };

  const ray = new THREE.Raycaster();
  const flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const point = new THREE.Vector3();
  const aim = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = 1 - ((event.clientY - rect.top) / rect.height) * 2;
    ray.setFromCamera(new THREE.Vector2(x, y), camera);
    ray.ray.intersectPlane(flat, point);
    return { x: point.x, y: point.y, nx: x, ny: y };
  };
  /** What the pointer is on: a sheet first, then a poster under it. */
  const find = (x: number, y: number) => {
    const sheet = sheets.find((item) => item.sheet.covers(x, y) && !item.sheet.isOff)?.sheet;
    if (sheet) return { sheet };
    return { href: topPoster()?.userData.href as string | undefined };
  };
  const topPoster = () =>
    ray.intersectObjects(targets, false).reduce<THREE.Object3D | null>(
      (top, { object }) => (!top || object.position.z > top.position.z ? object : top),
      null,
    );

  let held: { sheet: Sheet; x: number; y: number; at: Spot } | null = null;
  let press: { id: number; x: number; y: number; href?: string } | null = null;
  let moved = false;
  let trail: { x: number; y: number; t: number }[] = [];

  /** The rest of the sheet follows the swipe, so one good swipe takes it all the way off. */
  const rip = () => {
    if (!held) return;
    const { sheet, at } = held;
    held = null;
    if (sheet.isOff) return sheet.letGo();
    const [first, end] = [trail[0], trail[trail.length - 1]];
    const dx = end.x - first.x;
    const dy = end.y - first.y;
    const length = Math.hypot(dx, dy) || 1;
    const far = Math.max(sheet.w, sheet.h) * 1.5;
    auto.push({
      sheet,
      from: at,
      to: { x: at.x + (dx / length) * far, y: at.y + (dy / length) * far - sheet.h * 0.35, z: 190 },
      start: performance.now(),
      time: 460,
    });
  };

  const take = (sheet: Sheet, x: number, y: number) => {
    auto = auto.filter((pull) => pull.sheet !== sheet);
    held = { sheet, x, y, at: { ...sheet.grab(x, y), z: 30 } };
    held.x = x;
    held.y = y;
  };

  const onDown = (event: PointerEvent) => {
    if (event.button !== 0 || pasteStart >= 0 || press) return;
    const { x, y } = aim(event);
    moved = false;
    trail = [{ x, y, t: event.timeStamp }];
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, href: find(x, y).href };
    wake();
  };
  const onMove = (event: PointerEvent) => {
    const { x, y, nx, ny } = aim(event);
    if (event.pointerType === "mouse") leanTo = { x: nx, y: ny };
    const { sheet, href } = find(x, y);
    if (!press) canvas.style.cursor = sheet ? "grab" : href ? "pointer" : "default";
    if (press?.id === event.pointerId) {
      if (!moved && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5) {
        moved = true;
        canvas.setPointerCapture(event.pointerId);
      }
      if (moved && !hooks.calm) {
        canvas.style.cursor = "grabbing";
        trail = [...trail.filter(({ t }) => event.timeStamp - t < 120), { x, y, t: event.timeStamp }];
        // A swipe that runs on into the next sheet takes that one too.
        const next = sheet && sheet !== held?.sheet && !auto.some((pull) => pull.sheet === sheet);
        if (next && (!held || held.sheet.isMostlyOff)) {
          rip();
          take(sheet, x, y);
        }
        if (held) {
          const dx = x - held.x;
          const dy = y - held.y;
          const { at } = held;
          held.x = x;
          held.y = y;
          held.at = { x: at.x + dx, y: at.y + dy, z: Math.min(210, at.z + Math.hypot(dx, dy) * 0.45) };
          held.sheet.pull(held.at.x, held.at.y, held.at.z);
        }
      } else if (moved && sheet) {
        tear(sheet);
      }
    }
    wake();
  };
  const onUp = (event: PointerEvent) => {
    if (press?.id !== event.pointerId) return;
    if (event.type === "pointercancel") {
      // The page started to scroll, so this wasn't a swipe on the paper.
      held?.sheet.letGo();
      held = null;
    } else if (moved) {
      const [first, end] = [trail[0], trail[trail.length - 1]];
      const speed = Math.hypot(end.x - first.x, end.y - first.y) / Math.max(16, event.timeStamp - first.t);
      if (speed > 0.25 || held?.sheet.isMostlyOff) rip();
      else held?.sheet.letGo();
      held = null;
    } else {
      const { x, y } = aim(event);
      const { sheet } = find(x, y);
      if (sheet) tear(sheet);
      else if (press.href) hooks.onOpen(press.href);
    }
    press = null;
    wake();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);

  build();
  const resize = new ResizeObserver(() => {
    if (box.clientWidth === size.w && Math.abs(box.clientHeight - size.h) < 2) return;
    build();
    pasteStart = -1;
    held = null;
    invite();
    report();
    wake();
  });
  resize.observe(box);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  seen.observe(box);

  renderer.compile(scene, camera);
  pasteUp();
  hooks.onReady();

  return {
    tearNext: () => {
      const next = sheets.find(({ sheet }) => !sheet.isOff && !sheet.gone && !auto.some((pull) => pull.sheet === sheet));
      if (next && pasteStart < 0) tear(next.sheet);
    },
    pasteUp,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      clear();
      posterMaps.forEach((map) => map.dispose());
      creases.dispose();
      noise.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
};
