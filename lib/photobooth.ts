import { formatDeviceDate } from "@/lib/device-date";

const PHOTO_STRIP_WIDTH = 1200;
const PHOTO_STRIP_HEIGHT = 3600;
const HEART_DESIGN_WIDTH = 600;
const HEART_DESIGN_HEIGHT = 1800;
const HEART_ROWS: readonly (readonly (readonly [number, number])[])[] = [
  [[3, 5], [10, 12]],
  [[2, 6], [9, 13]],
  [[1, 7], [8, 14]],
  [[0, 15]],
  [[0, 15]],
  [[1, 14]],
  [[2, 13]],
  [[3, 12]],
  [[4, 11]],
  [[5, 10]],
  [[6, 9]],
  [[7, 8]],
  [[7, 8]],
];
type HeartSlot = {
  x: number;
  y: number;
  width: number;
  height: number;
  objectPosition: { x: number; y: number };
};

const HEART_NY_SLOT: HeartSlot = {
  x: 55, y: 565, width: 490, height: 460, objectPosition: { x: 0.5, y: 0.5 },
};
const HEART_MOOD_SLOTS: Record<3 | 4, readonly HeartSlot[]> = {
  3: [
    { x: 55, y: 80, width: 490, height: 420, objectPosition: { x: 0.5, y: 0.5 } },
    { x: 55, y: 555, width: 490, height: 420, objectPosition: { x: 0.5, y: 0.5 } },
    { x: 55, y: 1030, width: 490, height: 420, objectPosition: { x: 0.5, y: 0.5 } },
  ],
  4: [
    { x: 55, y: 70, width: 490, height: 330, objectPosition: { x: 0.5, y: 0.5 } },
    { x: 55, y: 430, width: 490, height: 330, objectPosition: { x: 0.5, y: 0.5 } },
    { x: 55, y: 790, width: 490, height: 330, objectPosition: { x: 0.5, y: 0.5 } },
    { x: 55, y: 1150, width: 490, height: 330, objectPosition: { x: 0.5, y: 0.5 } },
  ],
};
const HEART_PIXEL_INSET = 14;

export type FilterId =
  | "original"
  | "vintage"
  | "retro"
  | "mono"
  | "warm"
  | "cool"
  | "cream"
  | "grain"
  | "dreamy"
  | "analog";

export type FilterSettings = {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  grain: number;
};

export type FrameId =
  | "classic"
  | "vintage"
  | "burgundy"
  | "y2k"
  | "film"
  | "ubsi"
  | "ticket"
  | "heart-ny"
  | "heart-mood";

export type PhotoFrame = {
  id: FrameId;
  name: string;
  description: string;
  kind: "classic" | "cream" | "burgundy" | "y2k" | "film" | "ubsi" | "ticket" | "heart-ny" | "heart-mood";
  category?: string;
  photoCounts?: readonly (1 | 2 | 3 | 4)[];
};

export const FILTERS: { id: FilterId; name: string; note: string }[] = [
  { id: "original", name: "Original", note: "True to life" },
  { id: "vintage", name: "Vintage", note: "Aged & golden" },
  { id: "retro", name: "Retro", note: "Soft nostalgia" },
  { id: "mono", name: "B&W", note: "Silver screen" },
  { id: "warm", name: "Warm", note: "Sun-kissed" },
  { id: "cool", name: "Cool", note: "Blue hour" },
  { id: "cream", name: "Soft Cream", note: "Gentle glow" },
  { id: "grain", name: "Film Grain", note: "Analog texture" },
  { id: "dreamy", name: "Dreamy", note: "Hazy light" },
  { id: "analog", name: "Analog", note: "Instant film" },
];

export const FRAMES: PhotoFrame[] = [
  { id: "classic", name: "Classic White", description: "Clean, timeless border", kind: "classic" },
  { id: "vintage", name: "Vintage Cream", description: "Warm paper & old film", kind: "cream" },
  { id: "burgundy", name: "Burgundy Minimalist", description: "A little bit dressed up", kind: "burgundy" },
  { id: "y2k", name: "Y2K Blue", description: "A bright blue daydream", kind: "y2k" },
  { id: "film", name: "Film Strip", description: "Straight from the darkroom", kind: "film" },
  { id: "ubsi", name: "Cekrekin Signature", description: "Make moment everywhere", kind: "ubsi" },
  { id: "ticket", name: "Boarding Pass", description: "A ticket to your own moment", kind: "ticket" },
  { id: "heart-ny", name: "Cekrekin — I ♥ NY", description: "One pixel-heart portrait", kind: "heart-ny", category: "Retro / Editorial", photoCounts: [1] },
  { id: "heart-mood", name: "Cekrekin — In the Mood for Love", description: "Three or four pixel-heart portraits", kind: "heart-mood", category: "Retro / Editorial", photoCounts: [3, 4] },
];

export const DEFAULT_SETTINGS: FilterSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  temperature: 0,
  grain: 0,
};

type FilterEffectType = "sepia" | "grayscale" | "hue" | "brightness" | "contrast" | "saturation";
type FilterEffect = { type: FilterEffectType; value?: number };

const FILTER_PRESETS: Record<FilterId, FilterEffect[]> = {
  original: [],
  vintage: [{ type: "sepia", value: 0.28 }, { type: "saturation", value: 0.82 }],
  retro: [{ type: "sepia", value: 0.18 }, { type: "saturation", value: 1.25 }, { type: "contrast", value: 0.92 }],
  mono: [{ type: "grayscale" }],
  warm: [{ type: "sepia", value: 0.14 }, { type: "saturation", value: 1.18 }],
  cool: [{ type: "hue", value: 10 }, { type: "saturation", value: 0.85 }],
  cream: [{ type: "sepia", value: 0.12 }, { type: "brightness", value: 1.05 }, { type: "saturation", value: 0.82 }],
  grain: [{ type: "contrast", value: 1.08 }, { type: "saturation", value: 0.88 }],
  dreamy: [{ type: "brightness", value: 1.08 }, { type: "contrast", value: 0.88 }, { type: "saturation", value: 0.92 }],
  analog: [{ type: "sepia", value: 0.16 }, { type: "contrast", value: 1.12 }, { type: "saturation", value: 0.88 }],
};

export function getFilterCss(filter: FilterId, settings: FilterSettings): string {
  const preset = FILTER_PRESETS[filter];
  return [
    ...preset.map(({ type, value = 1 }) => {
      if (type === "grayscale") return "grayscale(100%)";
      if (type === "hue") return `hue-rotate(${value}deg)`;
      if (type === "sepia") return `sepia(${value * 100}%)`;
      if (type === "brightness") return `brightness(${value * 100}%)`;
      if (type === "contrast") return `contrast(${value * 100}%)`;
      return `saturate(${value * 100}%)`;
    }),
    `brightness(${settings.brightness}%)`,
    `contrast(${settings.contrast}%)`,
    `saturate(${settings.saturation}%)`,
  ].filter(Boolean).join(" ");
}

function applyPixelFilters(
  pixels: ImageData,
  filter: FilterId,
  settings: FilterSettings,
): void {
  const preset = FILTER_PRESETS[filter];
  const data = pixels.data;

  for (let index = 0; index < data.length; index += 4) {
    let red = data[index];
    let green = data[index + 1];
    let blue = data[index + 2];

    for (const effect of preset) {
      const amount = effect.value ?? 1;
      if (effect.type === "grayscale") {
        const gray = red * 0.213 + green * 0.715 + blue * 0.072;
        red = gray;
        green = gray;
        blue = gray;
      } else if (effect.type === "sepia") {
        const sepiaRed = red * 0.393 + green * 0.769 + blue * 0.189;
        const sepiaGreen = red * 0.349 + green * 0.686 + blue * 0.168;
        const sepiaBlue = red * 0.272 + green * 0.534 + blue * 0.131;
        red += (sepiaRed - red) * amount;
        green += (sepiaGreen - green) * amount;
        blue += (sepiaBlue - blue) * amount;
      } else if (effect.type === "hue") {
        const radians = (amount * Math.PI) / 180;
        [red, green, blue] = rotateHue(red, green, blue, Math.cos(radians), Math.sin(radians));
      } else if (effect.type === "brightness") {
        red *= amount;
        green *= amount;
        blue *= amount;
      } else if (effect.type === "contrast") {
        [red, green, blue] = adjustContrast(red, green, blue, amount);
      } else {
        [red, green, blue] = adjustSaturation(red, green, blue, amount);
      }
    }

    red *= settings.brightness / 100;
    green *= settings.brightness / 100;
    blue *= settings.brightness / 100;
    [red, green, blue] = adjustContrast(red, green, blue, settings.contrast / 100);
    [red, green, blue] = adjustSaturation(
      red,
      green,
      blue,
      settings.saturation / 100,
    );

    data[index] = red;
    data[index + 1] = green;
    data[index + 2] = blue;
  }
}

function adjustSaturation(red: number, green: number, blue: number, amount: number): [number, number, number] {
  const luminance = red * 0.213 + green * 0.715 + blue * 0.072;
  return [
    luminance + (red - luminance) * amount,
    luminance + (green - luminance) * amount,
    luminance + (blue - luminance) * amount,
  ];
}

function adjustContrast(red: number, green: number, blue: number, amount: number): [number, number, number] {
  return [
    (red - 128) * amount + 128,
    (green - 128) * amount + 128,
    (blue - 128) * amount + 128,
  ];
}

function rotateHue(
  red: number,
  green: number,
  blue: number,
  cosine: number,
  sine: number,
): [number, number, number] {
  return [
    red * (0.213 + cosine * 0.787 - sine * 0.213) +
      green * (0.715 - cosine * 0.715 - sine * 0.715) +
      blue * (0.072 - cosine * 0.072 + sine * 0.928),
    red * (0.213 - cosine * 0.213 + sine * 0.143) +
      green * (0.715 + cosine * 0.285 + sine * 0.140) +
      blue * (0.072 - cosine * 0.072 - sine * 0.283),
    red * (0.213 - cosine * 0.213 - sine * 0.787) +
      green * (0.715 - cosine * 0.715 + sine * 0.715) +
      blue * (0.072 + cosine * 0.928 + sine * 0.072),
  ];
}

export function getTemperatureColor(temperature: number): string | null {
  if (temperature > 0) return `rgba(255, 139, 55, ${Math.min(temperature / 160, 0.28)})`;
  if (temperature < 0) return `rgba(66, 153, 225, ${Math.min(Math.abs(temperature) / 180, 0.24)})`;
  return null;
}

export function getPhotoSlotAspectRatio(frame: PhotoFrame, count: number): number {
  if (frame.kind === "heart-ny") {
    return (HEART_NY_SLOT.width - HEART_PIXEL_INSET * 2) / (HEART_NY_SLOT.height - HEART_PIXEL_INSET * 2);
  }
  if (frame.kind === "heart-mood") {
    const slots = HEART_MOOD_SLOTS[count === 4 ? 4 : 3];
    return (slots[0].width - HEART_PIXEL_INSET * 2) / (slots[0].height - HEART_PIXEL_INSET * 2);
  }
  const { width, height } = getPhotoSlotLayout(frame, count);
  return width / height;
}

export function getPhotoboothCanvasDimensions(): { width: number; height: number } {
  return { width: PHOTO_STRIP_WIDTH, height: PHOTO_STRIP_HEIGHT };
}

export function drawPhotobooth(
  canvas: HTMLCanvasElement,
  images: HTMLImageElement[],
  frame: PhotoFrame,
  filter: FilterId,
  settings: FilterSettings,
): void {
  const { width, height } = getPhotoboothCanvasDimensions();
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  canvas.width = width;
  canvas.height = height;

  if (frame.kind === "heart-ny" || frame.kind === "heart-mood") {
    if (frame.kind === "heart-ny") drawHeartNyFrame(ctx, images, filter, settings);
    else drawHeartMoodFrame(ctx, images, filter, settings);
    return;
  }

  const backgrounds: Record<PhotoFrame["kind"], string> = {
    classic: "#fffdf9",
    cream: "#f2eadc",
    burgundy: "#f7f0e8",
    y2k: "#eaf2ff",
    film: "#202020",
    ubsi: "#f7f0e8",
    ticket: "#fffdf9",
    "heart-ny": "#fff",
    "heart-mood": "#fff",
  };
  ctx.fillStyle = backgrounds[frame.kind];
  ctx.fillRect(0, 0, width, height);

  const isTicket = frame.kind === "ticket";
  const isEvent = frame.kind === "ubsi" || frame.kind === "burgundy";
  const isFilm = frame.kind === "film";
  const slot = getPhotoSlotLayout(frame, images.length);
  const radius = isTicket ? 26 : 20;
  const borderColor = frame.kind === "classic" ? "#79192b"
    : frame.kind === "cream" ? "#80654c"
      : frame.kind === "y2k" ? "#3d67c8"
        : frame.kind === "film" ? "#f7f0e8" : "#7f1024";
  const borderWidth = isTicket ? 9 : 8;

  if (isTicket) drawTicketHeader(ctx, width, height);
  if (frame.kind === "ubsi" || frame.kind === "burgundy") {
    drawEventSide(ctx, width);
  }
  if (frame.kind === "y2k") drawY2KDecor(ctx, height);
  if (frame.kind === "film") drawFilmSprockets(ctx, height);
  if (frame.kind === "cream") drawCreamDecor(ctx, width, height);
  if (frame.kind === "classic") drawClassicHeader(ctx, width);

  images.forEach((image, index) => {
    const x = slot.x;
    const y = slot.y + index * (slot.height + slot.gap);
    const photoWidth = slot.width;
    const photoHeight = slot.height;
    ctx.save();
    roundedPath(ctx, x, y, photoWidth, photoHeight, radius);
    ctx.clip();
    ctx.fillStyle = frame.kind === "film" ? "#353535" : "#e6e2df";
    ctx.fillRect(x, y, photoWidth, photoHeight);
    drawProcessedPhoto(ctx, image, x, y, photoWidth, photoHeight, filter, settings);
    ctx.restore();
    ctx.save();
    roundedPath(ctx, x, y, photoWidth, photoHeight, radius);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.stroke();
    ctx.restore();
    if (isTicket) {
      ctx.save();
      ctx.translate(50, y + photoHeight / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#201c1a";
      ctx.font = "700 27px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("CEKREKIN MAKE MOMENT EVERYWHERE", 0, 0, photoHeight);
      ctx.restore();
    }
  });

  if (isTicket) drawTicketFooter(ctx, width, height);
  else if (isEvent) drawEventFooter(ctx, width, height);
  else if (isFilm) drawFilmFooter(ctx, width, height);
  else drawStandardFooter(ctx, width, height, frame);
}

function drawHeartNyFrame(
  ctx: CanvasRenderingContext2D,
  images: HTMLImageElement[],
  filter: FilterId,
  settings: FilterSettings,
): void {
  beginHeartFrame(ctx);
  drawHeartSlot(ctx, HEART_NY_SLOT, images[0], filter, settings);
  ctx.fillStyle = "#111";
  ctx.textAlign = "center";
  ctx.font = "700 48px Arial, sans-serif";
  ctx.fillText("Cekrekin", 300, 91);
  ctx.fillRect(280, 200, 40, 220);
  ctx.textAlign = "left";
  ctx.font = "800 190px Arial, sans-serif";
  ctx.fillText("I", 78, 1410);
  ctx.fillText("NY", 320, 1410);
  drawPixelHeart(ctx, 205, 1240, 94, 84, "#111");
  for (let index = 0; index < 3; index += 1) {
    drawPixelHeart(ctx, 181 + index * 91, 1605, 52, 46, "#111");
  }
  ctx.restore();
}

function drawHeartMoodFrame(
  ctx: CanvasRenderingContext2D,
  images: HTMLImageElement[],
  filter: FilterId,
  settings: FilterSettings,
): void {
  beginHeartFrame(ctx);
  const slots = HEART_MOOD_SLOTS[images.length === 4 ? 4 : 3];
  slots.forEach((slot, index) => drawHeartSlot(ctx, slot, images[index], filter, settings));

  ctx.fillStyle = "#111";
  ctx.textAlign = "left";
  ctx.font = "700 32px Arial, sans-serif";
  ctx.fillText("Cekrekin", 60, 1640);
  ctx.fillRect(285, 1585, 2, 72);
  ctx.fillStyle = "#222";
  ctx.font = "italic 26px Arial, sans-serif";
  ctx.fillText("in the mood", 330, 1615);
  ctx.fillText("for love", 330, 1650);
  ctx.restore();
}

function beginHeartFrame(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.scale(PHOTO_STRIP_WIDTH / HEART_DESIGN_WIDTH, PHOTO_STRIP_HEIGHT / HEART_DESIGN_HEIGHT);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, HEART_DESIGN_WIDTH, HEART_DESIGN_HEIGHT);
}

function drawHeartSlot(
  ctx: CanvasRenderingContext2D,
  slot: HeartSlot,
  image: HTMLImageElement | undefined,
  filter: FilterId,
  settings: FilterSettings,
): void {
  tracePixelHeart(ctx, slot.x, slot.y, slot.width, slot.height);
  ctx.fillStyle = "#111";
  ctx.fill();

  const inner = {
    x: slot.x + HEART_PIXEL_INSET,
    y: slot.y + HEART_PIXEL_INSET,
    width: slot.width - HEART_PIXEL_INSET * 2,
    height: slot.height - HEART_PIXEL_INSET * 2,
  };
  tracePixelHeart(ctx, inner.x, inner.y, inner.width, inner.height);
  ctx.fillStyle = "#fff";
  ctx.fill();
  if (image) {
    ctx.save();
    tracePixelHeart(ctx, inner.x, inner.y, inner.width, inner.height);
    ctx.clip();
    drawProcessedPhoto(ctx, image, inner.x, inner.y, inner.width, inner.height, filter, settings, slot.objectPosition);
    ctx.restore();
  }
}

function drawProcessedPhoto(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  filter: FilterId,
  settings: FilterSettings,
  objectPosition: { x: number; y: number } = { x: 0.5, y: 0.5 },
): void {
  drawCoverImage(ctx, image, x, y, width, height, filter, settings, objectPosition);
  const temperature = getTemperatureColor(settings.temperature);
  if (temperature) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = temperature;
    ctx.fillRect(x, y, width, height);
    ctx.globalCompositeOperation = "source-over";
  }
  if (settings.grain > 0 || filter === "grain" || filter === "analog") {
    drawGrain(ctx, x, y, width, height, Math.max(settings.grain, filter === "grain" ? 22 : filter === "analog" ? 14 : 0));
  }
}

function tracePixelHeart(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
  const cellWidth = width / 16;
  const cellHeight = height / HEART_ROWS.length;
  ctx.beginPath();
  HEART_ROWS.forEach((segments, row) => {
    segments.forEach(([start, end]) => {
      ctx.rect(
        x + start * cellWidth,
        y + row * cellHeight,
        (end - start + 1) * cellWidth,
        cellHeight,
      );
    });
  });
}

function drawPixelHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): void {
  tracePixelHeart(ctx, x, y, width, height);
  ctx.fillStyle = color;
  ctx.fill();
}

function getPhotoSlotLayout(frame: PhotoFrame, count: number): { x: number; y: number; width: number; height: number; gap: number } {
  const width = PHOTO_STRIP_WIDTH;
  const height = PHOTO_STRIP_HEIGHT;
  const isTicket = frame.kind === "ticket";
  const isFilm = frame.kind === "film";
  const left = isTicket ? 112 : isFilm ? 120 : 100;
  const right = isTicket ? 74 : isFilm ? 120 : 100;
  const top = isTicket ? 420 : 180;
  const bottom = 480;
  const gap = 60;
  return {
    x: left,
    y: top,
    width: width - left - right,
    height: (height - top - bottom - Math.max(0, count - 1) * gap) / Math.max(count, 1),
    gap,
  };
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  filter: FilterId,
  settings: FilterSettings,
  objectPosition: { x: number; y: number },
): void {
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const filteredCanvas = document.createElement("canvas");
  filteredCanvas.width = Math.max(1, Math.round(width));
  filteredCanvas.height = Math.max(1, Math.round(height));
  const filteredContext = filteredCanvas.getContext("2d", { willReadFrequently: true });
  if (!filteredContext) throw new Error("Canvas tidak dapat memproses filter foto.");
  filteredContext.drawImage(
    image,
    (filteredCanvas.width - drawWidth) * objectPosition.x,
    (filteredCanvas.height - drawHeight) * objectPosition.y,
    drawWidth,
    drawHeight,
  );
  const imageData = filteredContext.getImageData(0, 0, filteredCanvas.width, filteredCanvas.height);
  applyPixelFilters(imageData, filter, settings);
  filteredContext.putImageData(imageData, 0, 0);
  ctx.drawImage(filteredCanvas, x, y, width, height);
}

function drawGrain(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, intensity: number): void {
  const tile = document.createElement("canvas");
  tile.width = 96;
  tile.height = 96;
  const noiseCtx = tile.getContext("2d");
  if (!noiseCtx) return;
  const pixels = noiseCtx.createImageData(tile.width, tile.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const shade = Math.random() > 0.5 ? 255 : 0;
    pixels.data[i] = shade;
    pixels.data[i + 1] = shade;
    pixels.data[i + 2] = shade;
    pixels.data[i + 3] = Math.round(intensity * (0.25 + Math.random() * 0.45));
  }
  noiseCtx.putImageData(pixels, 0, 0);
  ctx.save();
  ctx.globalAlpha = Math.min(intensity / 85, 0.34);
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = ctx.createPattern(tile, "repeat") || "#fff";
  ctx.fillRect(x, y, width, height);
  ctx.restore();
}

function roundedPath(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawEventSide(ctx: CanvasRenderingContext2D, width: number): void {
  ctx.fillStyle = "#15191e";
  ctx.textAlign = "center";
  ctx.font = "800 48px Arial, sans-serif";
  ctx.fillText("CEKREKIN", width / 2, 96);
  ctx.fillStyle = "#8b1227";
  ctx.fillRect(width / 2 - 60, 115, 120, 6);
  ctx.fillStyle = "#17191c";
  ctx.font = "700 22px Arial, sans-serif";
  ctx.fillText("MAKE MOMENT EVERYWHERE", width / 2, 158);
  ctx.fillStyle = "#8b1227";
  ctx.fillRect(35, 185, 12, 72);
  ctx.fillRect(width - 47, 185, 12, 72);
}

function drawEventFooter(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = "#8b1227";
  ctx.fillRect(0, height - 390, width, 390);
  ctx.fillStyle = "#fff9f0";
  ctx.textAlign = "center";
  ctx.font = "700 32px Arial, sans-serif";
  ctx.fillText("CEKREKIN MAKE MOMENT EVERYWHERE", width / 2, height - 260, width - 120);
  ctx.font = "600 24px Arial, sans-serif";
  ctx.fillText(formatDate(), width / 2, height - 175);
  ctx.textAlign = "center";
  ctx.font = "700 19px Arial, sans-serif";
  ctx.fillText("CEKREKIN PHOTOBOOTH BY HILMY", width / 2, height - 80);
}

function drawTicketHeader(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = "#79192b";
  ctx.fillRect(0, 0, width, 76);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "left";
  ctx.font = "700 32px Arial, sans-serif";
  ctx.fillText("DETIK AIR", 235, 51);
  drawPlaneIcon(ctx, 420, 42, 22, "#fff");
  ctx.textAlign = "right";
  ctx.font = "800 34px Arial, sans-serif";
  ctx.fillText("USA  →  CN", width - 76, 51);
  ctx.fillStyle = "#fbf8f2";
  ctx.fillRect(0, 76, width, 300);
  ctx.fillStyle = "#161616";
  ctx.textAlign = "left";
  ctx.font = "800 70px Arial, sans-serif";
  ctx.fillText("CEKREKIN", 100, 205);
  ctx.fillStyle = "#79192b";
  ctx.font = "700 58px Arial, sans-serif";
  drawPlaneIcon(ctx, 526, 196, 24, "#79192b");
  ctx.fillText("USA  →  CN", 548, 205);
  ctx.fillStyle = "#292929";
  ctx.font = "600 24px Arial, sans-serif";
  ctx.fillText("NAME      —", 100, 290);
  ctx.fillText("FLIGHT      GF 6815", 340, 290);
  ctx.fillText("GATE     15", 625, 290);
  ctx.fillText("SEAT     18A", 795, 290);
  ctx.fillStyle = "#79192b";
  ctx.fillText("DEPARTURE  TODAY", 990, 290);
  drawBarcode(ctx, 100, 315, 220, 32);
  ctx.strokeStyle = "#888";
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(76, 390);
  ctx.lineTo(76, height - 170);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTicketFooter(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = "#79192b";
  ctx.fillRect(0, height - 420, width, 420);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "left";
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText("DESTINATION", 100, height - 300);
  ctx.font = "800 30px Arial, sans-serif";
  ctx.fillText("CHINA", 100, height - 245);
  ctx.textAlign = "center";
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText("DATE", width / 2, height - 300);
  ctx.font = "800 30px Arial, sans-serif";
  ctx.fillText(formatDate(), width / 2, height - 245);
  ctx.textAlign = "right";
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText("PHOTOBOOTH", width - 86, height - 300);
  ctx.font = "800 30px Arial, sans-serif";
  ctx.fillText("CEKREKIN", width - 86, height - 245);
}

function drawClassicHeader(ctx: CanvasRenderingContext2D, width: number): void {
  ctx.fillStyle = "#76172a";
  ctx.textAlign = "center";
  ctx.font = "800 43px Arial, sans-serif";
  ctx.fillText("CEKREKIN PHOTOBOOTH BY HILMY", width / 2, 66);
}

function drawCreamDecor(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.strokeStyle = "rgba(104,77,51,.18)";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, width - 56, height - 56);
  ctx.fillStyle = "#80654c";
  ctx.textAlign = "center";
  ctx.font = "italic 31px Georgia, serif";
  ctx.fillText("a day to remember", width / 2, 75);
}

function drawY2KDecor(ctx: CanvasRenderingContext2D, height: number): void {
  ctx.fillStyle = "#315bb2";
  ctx.textAlign = "center";
  ctx.font = "900 48px Arial, sans-serif";
  ctx.fillText("CEKREKIN  ·  GOOD TIMES  ·", 600, 70);
  ctx.fillStyle = "#ff83b7";
  ctx.beginPath();
  ctx.arc(1080, 130, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(115, height - 80, 40, 0, Math.PI * 2);
  ctx.fill();
}

function drawFilmSprockets(ctx: CanvasRenderingContext2D, height: number): void {
  ctx.fillStyle = "#f7f0e8";
  for (let y = 55; y < height - 50; y += 84) {
    roundedPath(ctx, 35, y, 56, 42, 8);
    ctx.fill();
    roundedPath(ctx, 1109, y, 56, 42, 8);
    ctx.fill();
  }
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "700 38px Arial, sans-serif";
  ctx.fillText("CEKREKIN  ·  35 MM", 600, 70);
}

function drawFilmFooter(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = "#f7f0e8";
  ctx.textAlign = "center";
  ctx.font = "700 27px Arial, sans-serif";
  ctx.fillText(`CEKREKIN PHOTOBOOTH BY HILMY  ·  ${formatDate()}`, width / 2, height - 110);
}

function drawStandardFooter(ctx: CanvasRenderingContext2D, width: number, height: number, frame: PhotoFrame): void {
  ctx.fillStyle = frame.kind === "y2k" ? "#315bb2" : frame.kind === "cream" ? "#80654c" : "#79192b";
  ctx.textAlign = "center";
  ctx.font = "700 26px Arial, sans-serif";
  ctx.fillText(`CEKREKIN PHOTOBOOTH BY HILMY  ·  ${formatDate()}`, width / 2, height - 110);
}

function drawBarcode(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
  ctx.fillStyle = "#171717";
  let cursor = x;
  while (cursor < x + width) {
    const bar = 2 + Math.floor(Math.random() * 5);
    ctx.fillRect(cursor, y, bar, height);
    cursor += bar + 3;
  }
}

function drawPlaneIcon(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-size / 2, -size / 10);
  ctx.lineTo(-size / 9, -size / 10);
  ctx.lineTo(size / 10, -size / 2);
  ctx.lineTo(size / 4, -size / 2);
  ctx.lineTo(size / 5, -size / 10);
  ctx.lineTo(size / 2, 0);
  ctx.lineTo(size / 5, size / 10);
  ctx.lineTo(size / 4, size / 2);
  ctx.lineTo(size / 10, size / 2);
  ctx.lineTo(-size / 9, size / 10);
  ctx.lineTo(-size / 2, size / 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function formatDate(): string {
  return formatDeviceDate(new Date(), "long");
}
