// can.js - the watering can, drawn from shapes. Used for the cursor can and the HUD icon.
import { FONT, PAL } from './config.js';

// Spout tip in the can's own coordinates (the body is centred on 0,0).
export const TIP = { x: -54, y: -26 };

// Draws a can with its body centre at (cx, cy), uniform scale s, rotated by tilt radians.
// level is 0..1: how full the tank is (shown through a little window of water).
export function drawCan(ctx, cx, cy, s, tilt, level) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#25505c';
  // spout
  ctx.fillStyle = '#5c9fb0';
  ctx.beginPath();
  ctx.moveTo(-22, 8);
  ctx.lineTo(-50, -20);
  ctx.lineTo(-56, -14);
  ctx.lineTo(-22, 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // rose (the sprinkler head)
  ctx.fillStyle = '#7dbccb';
  ctx.beginPath();
  ctx.ellipse(-54, -26, 6, 11, -0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // handle
  ctx.strokeStyle = '#25505c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(22, -14);
  ctx.bezierCurveTo(52, -26, 52, 18, 22, 12);
  ctx.stroke();
  ctx.strokeStyle = '#7dbccb';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  // body
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#25505c';
  const g = ctx.createLinearGradient(-24, 0, 24, 0);
  g.addColorStop(0, '#7dbccb');
  g.addColorStop(1, '#4b8fa1');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-24, -20, 48, 42, 8);
  ctx.fill();
  ctx.stroke();
  // water window
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-16, -12, 32, 28, 5);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(-16, -12, 32, 28);
  const lv = Math.max(0, Math.min(1, level));
  ctx.fillStyle = PAL.water;
  ctx.fillRect(-16, 16 - 28 * lv, 32, 28 * lv);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(-16, 16 - 28 * lv, 32, 2);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(-16, -12, 32, 28, 5);
  ctx.strokeStyle = '#25505c';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // shine
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(-21, -16, 3, 20);
  ctx.restore();
}

// The can that follows the cursor: its rose sits on the cursor point, with the water level beside it.
export function drawCursorCan(ctx, state) {
  const { x, y } = state.mouse;
  const pouring = state.pour > 0;
  const tilt = pouring ? -0.55 : -0.08;
  const s = 0.92;
  const c = Math.cos(tilt);
  const sn = Math.sin(tilt);
  const tx = (TIP.x * c - TIP.y * sn) * s;
  const ty = (TIP.x * sn + TIP.y * c) * s;
  drawCan(ctx, x - tx, y - ty, s, tilt, state.can.water / state.can.max);
  // level readout near the cursor
  const label = `${state.can.water}/${state.can.max}`;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  const w = ctx.measureText(label).width + 26;
  ctx.fillStyle = PAL.cream;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 12, w, 22, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.water;
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 17);
  ctx.quadraticCurveTo(x + 27, y + 24, x + 22, y + 28);
  ctx.quadraticCurveTo(x + 17, y + 24, x + 22, y + 17);
  ctx.fill();
  ctx.fillStyle = state.can.water === 0 ? PAL.tomato : PAL.ink;
  ctx.fillText(label, x + 31, y + 28);
}

// where droplets leave the rose: right at the cursor point
export function spoutPoint(state) {
  return { x: state.mouse.x, y: state.mouse.y };
}
