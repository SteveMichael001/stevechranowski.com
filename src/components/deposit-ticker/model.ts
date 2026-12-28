import { BufferAttribute, BufferGeometry, NoColorSpace, Texture, TextureLoader } from "three";
import counterUrl from "./model/counter.bin?url";
import drumNormal from "./model/drum-normal.webp";
import drumSurface from "./model/drum-surface.webp";
import housingNormal from "./model/housing-normal.webp";
import housingSurface from "./model/housing-surface.webp";
import shadow from "./model/shadow.webp";

/** Positions are stored as whole numbers in this many steps per unit. */
const STEPS_PER_UNIT = 12000;

type Range = [offset: number, length: number];
type Part = { position: Range; normal: Range; uv?: Range; index: Range };

/** Reads the packed Blender model. blender/pack.py writes this format. */
const loadGeometry = async () => {
  const response = await fetch(counterUrl);
  if (!response.ok) throw new Error(`Counter model: ${response.status}`);
  const buffer = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const headerLength = new Uint32Array(buffer, 0, 1)[0];
  const header: Record<string, Part> = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength)));
  const start = 4 + headerLength;

  return Object.fromEntries(
    Object.entries(header).map(([name, part]) => {
      const geometry = new BufferGeometry();
      const positions = Float32Array.from(
        new Int16Array(buffer, start + part.position[0], part.position[1]),
        (value) => value / STEPS_PER_UNIT,
      );
      geometry.setAttribute("position", new BufferAttribute(positions, 3));
      const normals = Float32Array.from(new Int8Array(buffer, start + part.normal[0], part.normal[1]), (n) => n / 127);
      geometry.setAttribute("normal", new BufferAttribute(normals, 3));
      if (part.uv) {
        geometry.setAttribute("uv", new BufferAttribute(new Uint16Array(buffer, start + part.uv[0], part.uv[1]), 2, true));
      }
      geometry.setIndex(new BufferAttribute(new Uint16Array(buffer, start + part.index[0], part.index[1]), 1));
      return [name, geometry];
    }),
  );
};

const loadTexture = async (url: string) => {
  const texture = await new TextureLoader().loadAsync(url);
  texture.colorSpace = NoColorSpace;
  // The model keeps Blender's glTF layout, where v runs down.
  texture.flipY = false;
  texture.anisotropy = 4;
  return texture;
};

export interface CounterModel {
  geometry: Record<string, BufferGeometry>;
  textures: Record<"drumNormal" | "drumSurface" | "housingNormal" | "housingSurface" | "shadow", Texture>;
}

export const loadModel = async (): Promise<CounterModel> => {
  const [geometry, ...maps] = await Promise.all([
    loadGeometry(),
    ...[drumNormal, drumSurface, housingNormal, housingSurface, shadow].map(loadTexture),
  ]);
  return {
    geometry,
    textures: {
      drumNormal: maps[0],
      drumSurface: maps[1],
      housingNormal: maps[2],
      housingSurface: maps[3],
      shadow: maps[4],
    },
  };
};
