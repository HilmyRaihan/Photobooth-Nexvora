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
  | "ticket";

export type PhotoFrame = {
  id: FrameId;
  name: string;
  description: string;
  kind: "classic" | "cream" | "burgundy" | "y2k" | "film" | "ubsi" | "ticket";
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
  { id: "ubsi", name: "UBSI Underground", description: "The Nexvora event frame", kind: "ubsi" },
  { id: "ticket", name: "Boarding Pass", description: "A ticket to your own moment", kind: "ticket" },
];

export const DEFAULT_SETTINGS: FilterSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  temperature: 0,
  grain: 0,
};

const FILTER_PRESETS: Record<FilterId, string> = {
  original: "",
  vintage: "sepia(28%) saturate(82%)",
  retro: "sepia(18%) saturate(125%) contrast(92%)",
  mono: "grayscale(100%)",
  warm: "sepia(14%) saturate(118%)",
  cool: "hue-rotate(10deg) saturate(85%)",
  cream: "sepia(12%) brightness(105%) saturate(82%)",
  grain: "contrast(108%) saturate(88%)",
  dreamy: "brightness(108%) contrast(88%) saturate(92%)",
  analog: "sepia(16%) contrast(112%) saturate(88%)",
};

export function getFilterCss(filter: FilterId, settings: FilterSettings): string {
  const preset = FILTER_PRESETS[filter];
  return [
    preset,
    `brightness(${settings.brightness}%)`,
    `contrast(${settings.contrast}%)`,
    `saturate(${settings.saturation}%)`,
  ].filter(Boolean).join(" ");
}

export function getTemperatureColor(temperature: number): string | null {
  if (temperature > 0) return `rgba(255, 139, 55, ${Math.min(temperature / 160, 0.28)})`;
  if (temperature < 0) return `rgba(66, 153, 225, ${Math.min(Math.abs(temperature) / 180, 0.24)})`;
  return null;
}

export function drawPhotobooth(
  canvas: HTMLCanvasElement,
  images: HTMLImageElement[],
  frame: PhotoFrame,
  filter: FilterId,
  settings: FilterSettings,
): void {
  const width = 1200;
  const height = 1800;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  canvas.width = width;
  canvas.height = height;

  const backgrounds: Record<PhotoFrame["kind"], string> = {
    classic: "#fffdf9",
    cream: "#f2eadc",
    burgundy: "#f7f0e8",
    y2k: "#eaf2ff",
    film: "#202020",
    ubsi: "#f7f0e8",
    ticket: "#fffdf9",
  };
  ctx.fillStyle = backgrounds[frame.kind];
  ctx.fillRect(0, 0, width, height);

  const isTicket = frame.kind === "ticket";
  const isEvent = frame.kind === "ubsi" || frame.kind === "burgundy";
  const isFilm = frame.kind === "film";
  const left = isTicket ? 112 : isEvent ? 244 : isFilm ? 140 : 92;
  const right = isTicket ? 74 : 92;
  const top = isTicket ? 410 : 110;
  const bottom = isTicket ? 170 : 180;
  const gap = isTicket ? 18 : 20;
  const slotWidth = width - left - right;
  const slotHeight = (height - top - bottom - Math.max(0, images.length - 1) * gap) / Math.max(images.length, 1);
  const radius = isTicket ? 26 : 20;
  const borderColor = frame.kind === "classic" ? "#79192b"
    : frame.kind === "cream" ? "#80654c"
      : frame.kind === "y2k" ? "#3d67c8"
        : frame.kind === "film" ? "#f7f0e8" : "#7f1024";
  const borderWidth = isTicket ? 9 : 8;

  if (isTicket) drawTicketHeader(ctx, width);
  if (frame.kind === "ubsi" || frame.kind === "burgundy") {
    drawEventSide(ctx, true);
  }
  if (frame.kind === "y2k") drawY2KDecor(ctx);
  if (frame.kind === "film") drawFilmSprockets(ctx);
  if (frame.kind === "cream") drawCreamDecor(ctx, width);
  if (frame.kind === "classic") drawClassicHeader(ctx, width);

  images.forEach((image, index) => {
    const x = left;
    const y = top + index * (slotHeight + gap);
    ctx.save();
    roundedPath(ctx, x, y, slotWidth, slotHeight, radius);
    ctx.clip();
    ctx.fillStyle = frame.kind === "film" ? "#353535" : "#e6e2df";
    ctx.fillRect(x, y, slotWidth, slotHeight);
    drawCoverImage(ctx, image, x, y, slotWidth, slotHeight, filter, settings);
    const temperature = getTemperatureColor(settings.temperature);
    if (temperature) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = temperature;
      ctx.fillRect(x, y, slotWidth, slotHeight);
      ctx.globalCompositeOperation = "source-over";
    }
    if (settings.grain > 0 || filter === "grain" || filter === "analog") {
      drawGrain(ctx, x, y, slotWidth, slotHeight, Math.max(settings.grain, filter === "grain" ? 22 : filter === "analog" ? 14 : 0));
    }
    ctx.restore();
    ctx.save();
    roundedPath(ctx, x, y, slotWidth, slotHeight, radius);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.stroke();
    ctx.restore();
    if (isTicket) {
      ctx.save();
      ctx.translate(50, y + slotHeight / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#201c1a";
      ctx.font = "700 27px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("• UBSI Underground •", 0, 0);
      ctx.restore();
    }
  });

  if (isTicket) drawTicketFooter(ctx, width, height);
  else if (isEvent) drawEventFooter(ctx, width, height);
  else if (isFilm) drawFilmFooter(ctx, width, height);
  else drawStandardFooter(ctx, width, height, frame);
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
): void {
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  ctx.save();
  ctx.filter = getFilterCss(filter, settings) || "none";
  ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
  ctx.restore();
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

function drawEventSide(ctx: CanvasRenderingContext2D, vertical: boolean): void {
  ctx.fillStyle = "#15191e";
  ctx.textAlign = "center";
  ctx.font = "800 54px Arial, sans-serif";
  ctx.fillText("NEX", 124, 315);
  ctx.fillText("VORA", 124, 375);
  ctx.fillStyle = "#8b1227";
  ctx.fillRect(62, 407, 124, 8);
  ctx.save();
  ctx.translate(123, 925);
  if (vertical) ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#17191c";
  ctx.font = "700 45px Arial, sans-serif";
  ctx.fillText("UBSI Underground", 0, 0);
  ctx.restore();
  ctx.fillStyle = "#8b1227";
  ctx.fillRect(58, 1535, 14, 170);
  ctx.fillStyle = "#17233b";
  ctx.fillRect(86, 1535, 14, 170);
}

function drawEventFooter(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = "#8b1227";
  ctx.fillRect(0, height - 110, width, 110);
  ctx.fillStyle = "#fff9f0";
  ctx.textAlign = "left";
  ctx.font = "700 27px Arial, sans-serif";
  ctx.fillText("NEXVORA  /  UBSI UNDERGROUND", 54, height - 60);
  ctx.textAlign = "right";
  ctx.font = "600 24px Arial, sans-serif";
  ctx.fillText(formatDate(), width - 54, height - 60);
  ctx.textAlign = "center";
  ctx.font = "700 19px Arial, sans-serif";
  ctx.fillText("PHOTOBOOTH NEXVORA", width / 2, height - 25);
}

function drawTicketHeader(ctx: CanvasRenderingContext2D, width: number): void {
  ctx.fillStyle = "#79192b";
  ctx.fillRect(0, 0, width, 76);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "left";
  ctx.font = "700 32px Arial, sans-serif";
  ctx.fillText("DETIK AIR  ✈", 235, 51);
  ctx.textAlign = "right";
  ctx.font = "800 34px Arial, sans-serif";
  ctx.fillText("USA  →  CN", width - 76, 51);
  ctx.fillStyle = "#fbf8f2";
  ctx.fillRect(0, 76, width, 300);
  ctx.fillStyle = "#161616";
  ctx.textAlign = "left";
  ctx.font = "800 70px Arial, sans-serif";
  ctx.fillText("NEXVORA", 100, 205);
  ctx.fillStyle = "#79192b";
  ctx.font = "700 58px Arial, sans-serif";
  ctx.fillText("✈  USA  →  CN", 548, 205);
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
  ctx.lineTo(76, 1630);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTicketFooter(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = "#79192b";
  ctx.fillRect(0, height - 126, width, 126);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "left";
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText("DESTINATION", 100, height - 76);
  ctx.font = "800 30px Arial, sans-serif";
  ctx.fillText("CHINA", 100, height - 36);
  ctx.textAlign = "center";
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText("DATE", width / 2, height - 76);
  ctx.font = "800 30px Arial, sans-serif";
  ctx.fillText(formatDate(), width / 2, height - 36);
  ctx.textAlign = "right";
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText("PHOTOBOOTH", width - 86, height - 76);
  ctx.font = "800 30px Arial, sans-serif";
  ctx.fillText("NEXVORA", width - 86, height - 36);
}

function drawClassicHeader(ctx: CanvasRenderingContext2D, width: number): void {
  ctx.fillStyle = "#76172a";
  ctx.textAlign = "center";
  ctx.font = "800 43px Arial, sans-serif";
  ctx.fillText("NEXVORA", width / 2, 66);
}

function drawCreamDecor(ctx: CanvasRenderingContext2D, width: number): void {
  ctx.strokeStyle = "rgba(104,77,51,.18)";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, width - 56, 1740);
  ctx.fillStyle = "#80654c";
  ctx.textAlign = "center";
  ctx.font = "italic 31px Georgia, serif";
  ctx.fillText("a day to remember", width / 2, 75);
}

function drawY2KDecor(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#315bb2";
  ctx.textAlign = "center";
  ctx.font = "900 48px Arial, sans-serif";
  ctx.fillText("NEXVORA ✳ GOOD TIMES ✳", 600, 70);
  ctx.fillStyle = "#ff83b7";
  ctx.beginPath();
  ctx.arc(1080, 130, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(115, 1640, 40, 0, Math.PI * 2);
  ctx.fill();
}

function drawFilmSprockets(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#f7f0e8";
  for (let y = 55; y < 1750; y += 84) {
    roundedPath(ctx, 35, y, 56, 42, 8);
    ctx.fill();
    roundedPath(ctx, 1109, y, 56, 42, 8);
    ctx.fill();
  }
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "700 38px Arial, sans-serif";
  ctx.fillText("NEXVORA  ·  35 MM", 600, 70);
}

function drawFilmFooter(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = "#f7f0e8";
  ctx.textAlign = "center";
  ctx.font = "700 27px Arial, sans-serif";
  ctx.fillText(`PHOTOBOOTH NEXVORA  ·  ${formatDate()}`, width / 2, height - 62);
}

function drawStandardFooter(ctx: CanvasRenderingContext2D, width: number, height: number, frame: PhotoFrame): void {
  ctx.fillStyle = frame.kind === "y2k" ? "#315bb2" : frame.kind === "cream" ? "#80654c" : "#79192b";
  ctx.textAlign = "center";
  ctx.font = "700 26px Arial, sans-serif";
  ctx.fillText(`PHOTOBOOTH NEXVORA  ·  ${formatDate()}`, width / 2, height - 55);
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

function formatDate(): string {
  return new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }).toUpperCase();
}
