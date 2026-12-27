import { FACE_LINE, FACE_NOSE } from "./face.ts";
import { SIZE } from "./grid.ts";

const WIDTH = 1080;
const HEIGHT = 1350;
const SHEET = 760;
const FRAME = 30;

type Card = { drawing: HTMLCanvasElement; species: string; need: string; font: string };

function wrap(context: CanvasRenderingContext2D, text: string, limit: number) {
  return text.split(" ").reduce<string[]>((lines, word) => {
    const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && context.measureText(longer).width <= limit) return [...lines.slice(0, -1), longer];
    return [...lines, word];
  }, []);
}

function drawMark(context: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.lineWidth = 7.5;
  context.lineCap = context.lineJoin = "round";
  context.strokeStyle = context.fillStyle = "#18342f";
  context.stroke(new Path2D(FACE_LINE));
  for (const eye of [49, 74]) {
    context.beginPath();
    context.arc(eye, 52, 4.7, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = "#fffdf6";
  context.fill(new Path2D(FACE_NOSE));
  context.restore();
}

export async function shareCard({ drawing, species, need, font }: Card): Promise<Blob> {
  await document.fonts.ready;
  const canvas = Object.assign(document.createElement("canvas"), { width: WIDTH, height: HEIGHT });
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ff5b3a";
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.save();
  context.translate(WIDTH / 2, 90 + (SHEET + FRAME * 2) / 2);
  context.rotate(-0.045);
  context.fillStyle = "#18342f33";
  context.fillRect(-SHEET / 2 - FRAME + 16, -SHEET / 2 - FRAME + 22, SHEET + FRAME * 2, SHEET + FRAME * 2);
  context.fillStyle = "#fffdf6";
  context.fillRect(-SHEET / 2 - FRAME, -SHEET / 2 - FRAME, SHEET + FRAME * 2, SHEET + FRAME * 2);
  context.drawImage(drawing, 0, 0, SIZE, SIZE, -SHEET / 2, -SHEET / 2, SHEET, SHEET);
  context.restore();

  context.fillStyle = "#2a0c04";
  context.font = `78px ${font}`;
  wrap(context, `My drawing found a ${species} waiting for ${need}.`, WIDTH - 150).forEach((text, i) => context.fillText(text, 75, 1060 + i * 86));

  drawMark(context, 70, 1230, 0.9);
  context.font = `44px ${font}`;
  context.fillStyle = "#18342f";
  context.fillText("Strayline", 205, 1306);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The card could not be drawn"))), "image/png"));
}
