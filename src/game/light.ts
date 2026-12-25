/** Lighting that makes flat cartoon art look rounded. */
type Canvas = HTMLCanvasElement;

/** Average each value with its neighbours along rows, writing the result turned on its side. */
function blurTurned(from: Float32Array, to: Float32Array, width: number, height: number, radius: number): void {
  const span = radius * 2 + 1;
  for (let y = 0; y < height; y++) {
    let sum = 0;
    for (let x = -radius; x < width; x++) {
      if (x + radius < width) sum += from[y * width + x + radius];
      if (x - radius - 1 >= 0) sum -= from[y * width + x - radius - 1];
      if (x >= 0) to[x * height + y] = sum / span;
    }
  }
}

/**
 * Light a drawing from the top left as if its outline had been inflated like a balloon.
 * `depth` is how far in from the edge it curves, in pixels; `gloss` is the strength of the shine.
 */
export function inflate(image: Canvas, depth: number, strength: number, gloss: number): void {
  const { width, height } = image;
  const c = image.getContext('2d')!;
  const pixels = c.getImageData(0, 0, width, height);
  const { data } = pixels;
  let surface = new Float32Array(width * height);
  let turned = new Float32Array(width * height);
  for (let i = 0; i < surface.length; i++) surface[i] = data[i * 4 + 3] / 255;
  for (let pass = 0; pass < 2; pass++) {
    blurTurned(surface, turned, width, height, depth);
    blurTurned(turned, surface, height, width, depth);
  }
  const [lx, ly, lz] = [-0.48, -0.64, 0.6];
  // Halfway between the light and the viewer, where the shine appears.
  const [hx, hy, hz] = [lx / 1.789, ly / 1.789, (lz + 1) / 1.789];
  const steep = depth * strength;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (!data[i * 4 + 3]) continue;
      const nx = -(surface[x < width - 1 ? i + 1 : i] - surface[x ? i - 1 : i]) * steep;
      const ny = -(surface[y < height - 1 ? i + width : i] - surface[y ? i - width : i]) * steep;
      const size = Math.hypot(nx, ny, 1);
      const light = Math.max(0, (nx * lx + ny * ly + lz) / size) / lz;
      const shine = Math.max(0, (nx * hx + ny * hy + hz) / size) ** 40 * gloss * 255;
      for (let k = 0; k < 3; k++) data[i * 4 + k] = data[i * 4 + k] * (0.35 + 0.65 * light) + shine;
    }
  }
  c.putImageData(pixels, 0, 0);
}

/** Copy a drawing onto a larger canvas with a soft shadow below it. */
export function withShadow(image: Canvas, padding: number): Canvas {
  const out = document.createElement('canvas');
  out.width = image.width + padding * 2;
  out.height = image.height + padding * 2;
  const c = out.getContext('2d')!;
  c.shadowColor = 'rgba(20, 0, 40, 0.45)';
  c.shadowBlur = padding * 0.45;
  c.shadowOffsetX = padding * 0.25;
  c.shadowOffsetY = padding * 0.45;
  c.drawImage(image, padding, padding);
  return out;
}

/** Quick version for things redrawn every frame: one light over everything drawn so far. */
export function shadeRound(c: CanvasRenderingContext2D, size: number, strength: number): void {
  c.save();
  // Stay inside what has been drawn: colour burns darker at the edge, and lightens only a little in the middle.
  c.globalCompositeOperation = 'source-atop';
  const light = c.createRadialGradient(size * 0.38, size * 0.3, 0, size * 0.44, size * 0.42, size * 0.48);
  light.addColorStop(0, `rgba(255, 255, 255, ${0.2 * strength})`);
  light.addColorStop(0.4, 'rgba(255, 255, 255, 0)');
  light.addColorStop(0.5, 'rgba(40, 0, 60, 0)');
  light.addColorStop(1, `rgba(40, 0, 60, ${0.62 * strength})`);
  c.fillStyle = light;
  c.fillRect(0, 0, size, size);
  c.restore();
}
