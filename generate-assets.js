// Draws every image the stores and the phone's launcher need, from the same
// mark, motifs and dyes the app itself uses. Run with: node generate-assets.js
const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

// The drawing data lives in the app's TypeScript, so there is one copy of it.
require.extensions['.ts'] = (module, file) => {
  const options = { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } };
  module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), options).outputText, file);
};
const { DYE } = require('./src/theme/index.ts');
const { MARK, WORDMARK } = require('./src/kilim/mark.ts');
const { CELL_W, CELL_H, MOTIFS, unitMotif } = require('./src/kilim/motifs.ts');
const { palette } = require('./src/kilim/palettes.ts');

function save(canvas, name) {
  fs.writeFileSync(path.join(module.path, name), canvas.toBuffer('image/png'));
  console.log(`${name}  ${canvas.width}x${canvas.height}`);
}

/** Traces an SVG path made of straight lines, which is all the app ever draws, once per copy. */
function trace(ctx, d, copies = 1, step = 0) {
  ctx.beginPath();
  for (let copy = 0; copy < copies; copy++) {
    for (const [, command, x, y] of d.matchAll(/([MLZ])(?:(-?[\d.]+)[ ,](-?[\d.]+))?/g)) {
      if (command === 'M') ctx.moveTo(Number(x) + copy * step, Number(y));
      else if (command === 'L') ctx.lineTo(Number(x) + copy * step, Number(y));
      else ctx.closePath();
    }
  }
}

/** The mark or the wordmark, centred on a point by its bounding box. */
function draw(ctx, art, cx, cy, width, letters = DYE.wool, peaks = DYE.sun) {
  const k = width / art.width;
  ctx.save();
  ctx.translate(cx - width / 2, cy - (art.height * k) / 2);
  ctx.scale(k, k);
  trace(ctx, art.letter ?? art.letters);
  ctx.fillStyle = letters;
  ctx.fill('evenodd');
  trace(ctx, art.peak ?? art.peaks);
  ctx.fillStyle = peaks;
  ctx.fill();
  ctx.restore();
}

function image(size, name, { ground, mark, only }) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  if (ground) {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, size, size);
  }
  draw(ctx, MARK, size / 2, size / 2, size * mark, only, only);
  save(canvas, name);
}

/** One row of a kilim: the same motif, edge to edge. Each dye is a single path, so no seams show. */
function drawBand(ctx, y, width, cells, index) {
  const dyes = palette(index);
  const k = width / (cells * CELL_W);
  ctx.save();
  ctx.translate(0, y);
  ctx.scale(k, k);
  ctx.fillStyle = DYE[dyes.field];
  ctx.fillRect(0, 0, cells * CELL_W, CELL_H);
  for (const shape of MOTIFS[unitMotif(index)]) {
    trace(ctx, shape.d, cells, CELL_W);
    if (shape.stroke) {
      ctx.strokeStyle = DYE[dyes[shape.slot]];
      ctx.lineWidth = shape.stroke;
      ctx.stroke();
    } else {
      ctx.fillStyle = DYE[dyes[shape.slot]];
      ctx.fill();
    }
  }
  ctx.restore();
  return CELL_H * k;
}

function drawGuard(ctx, y, width, height) {
  const teeth = Math.round(width / (height * 1.45)), step = width / teeth;
  ctx.fillStyle = DYE.wool;
  ctx.fillRect(0, y, width, height);
  ctx.fillStyle = DYE.walnut;
  for (let i = 0; i < teeth; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, y + height);
    ctx.lineTo((i + 0.5) * step, y);
    ctx.lineTo((i + 1) * step, y + height);
    ctx.fill();
  }
  return height;
}

function featureGraphic() {
  // Eight cells make each one 128 pixels wide, so no edge falls between two pixels.
  const w = 1024, h = 500, cells = 8, guard = 14;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = DYE.fire;
  ctx.fillRect(0, 0, w, h);

  const band = (w * CELL_H) / (cells * CELL_W);
  let y = h - band * 2 - guard * 2;
  draw(ctx, WORDMARK, w / 2, y / 2, 620);
  y += drawGuard(ctx, y, w, guard);
  y += drawBand(ctx, y, w, cells, 0);
  y += drawGuard(ctx, y, w, guard);
  drawBand(ctx, y, w, cells, 4);
  save(canvas, 'assets/feature-graphic.png');
}

// `mark` is its width as a share of the image; `only` draws it in a single colour.
image(1024, 'assets/icon.png', { ground: DYE.fire, mark: 0.5 });
image(512, 'assets/icon-playstore.png', { ground: DYE.fire, mark: 0.5 });
// Launchers cut Android icons to a circle two thirds across; the mark stays inside it.
image(1024, 'assets/adaptive-icon.png', { mark: 0.36 });
image(1024, 'assets/adaptive-icon-monochrome.png', { mark: 0.36, only: '#FFFFFF' });
// The app's own splash shows the mark 112 points wide. iOS fits this image to the
// screen's width (390 points on most phones); Android always draws it at 200.
image(1024, 'assets/splash-icon.png', { mark: 112 / 390 });
image(1024, 'assets/splash-icon-android.png', { mark: 112 / 200 });
image(96, 'assets/notification-icon.png', { mark: 0.7, only: '#FFFFFF' });
image(48, 'assets/favicon.png', { ground: DYE.fire, mark: 0.6 });
featureGraphic();
