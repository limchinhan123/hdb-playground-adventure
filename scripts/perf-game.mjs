import { chromium } from 'playwright';

const headed = process.env.PERF_HEADED === '1';
const browser = await chromium.launch({ headless: !headed });
const page = await browser.newPage({ viewport: { width: 1536, height: 864 } });

await page.goto('http://127.0.0.1:5182', { waitUntil: 'networkidle' });
await page.waitForTimeout(1400);

const renderer = await page.evaluate(() => {
  const canvas = document.querySelector('canvas');
  const gl = canvas?.getContext('webgl2') ?? canvas?.getContext('webgl');
  if (!gl) return { renderer: 'unavailable', vendor: 'unavailable' };
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  return {
    renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    vendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
  };
});

async function sample(label, durationMs = 2400) {
  return page.evaluate(async ({ label, durationMs }) => {
    const frames = [];
    const started = performance.now();
    await new Promise((resolve) => {
      const tick = (time) => {
        frames.push(time);
        if (time - started >= durationMs) {
          resolve();
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const deltas = frames.slice(1).map((time, index) => time - frames[index]).sort((a, b) => a - b);
    const elapsedMs = frames.at(-1) - frames[0];
    return {
      label,
      frames: frames.length,
      fps: Number((((frames.length - 1) / elapsedMs) * 1000).toFixed(1)),
      meanFrameMs: Number((elapsedMs / (frames.length - 1)).toFixed(2)),
      p95FrameMs: Number(deltas[Math.floor(deltas.length * 0.95)].toFixed(2)),
      maxFrameMs: Number(deltas.at(-1).toFixed(2)),
    };
  }, { label, durationMs });
}

const idle = await sample('idle');
await page.keyboard.down('ArrowLeft');
await page.keyboard.down('ArrowRight');
const runTransition = await sample('runTransition', 900);
await page.waitForTimeout(250);
const running = await sample('running');
await page.keyboard.up('ArrowLeft');
await page.keyboard.up('ArrowRight');

console.log(JSON.stringify({ headed, renderer, idle, runTransition, running }, null, 2));
await browser.close();
