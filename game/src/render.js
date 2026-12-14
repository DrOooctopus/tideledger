// Tideledger rendering: the whole harbour is drawn with canvas
// shapes, gradients and particles. No image files, no network.

export const W = 1280;
export const H = 720;
export const WATER_Y = 302;
export const PIER_END = 318;
export const ANGLER = { x: 252, y: 292 };

function lerp(a, b, t) { return a + (b - a) * t; }

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawFish(ctx, x, y, size, sp, dir, flop, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir || 1, 1);
  ctx.rotate(Math.sin(flop || 0) * 0.14);
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  const len = size;
  const tall = sp.pattern === 'eel' ? len * 0.16 : sp.pattern === 'long' ? len * 0.26 : len * 0.42;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  const wag = Math.sin((flop || 0) * 2.2) * len * 0.08;
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.68, -tall * 0.75 + wag);
  ctx.lineTo(-len * 0.6, wag * 0.4);
  ctx.lineTo(-len * 0.68, tall * 0.75 + wag);
  ctx.closePath();
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -tall / 2, 0, tall / 2);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.bezierCurveTo(-len * 0.2, -tall * 0.62, len * 0.28, -tall * 0.58, len * 0.5, -tall * 0.08);
  ctx.bezierCurveTo(len * 0.56, tall * 0.12, len * 0.3, tall * 0.55, -len * 0.1, tall * 0.52);
  ctx.bezierCurveTo(-len * 0.34, tall * 0.45, -len * 0.48, tall * 0.2, -len * 0.48, 0);
  ctx.fill();
  // dorsal fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -tall * 0.42);
  ctx.quadraticCurveTo(len * 0.08, -tall * 0.95, len * 0.24, -tall * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -tall * 0.3, -len * 0.12, -tall * 0.42);
  ctx.fill();
  // pectoral fin
  ctx.save();
  ctx.translate(len * 0.14, tall * 0.16);
  ctx.rotate(0.5 + Math.sin((flop || 0) * 2.2) * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, len * 0.09, len * 0.07, len * 0.14, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawPattern(ctx, sp, len, tall, flop);
  // gill and eye
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.4, len * 0.02);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, tall * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10222e';
  ctx.beginPath();
  ctx.arc(len * 0.38, -tall * 0.14, Math.max(2, len * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(len * 0.395, -tall * 0.18, Math.max(0.8, len * 0.016), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPattern(ctx, sp, len, tall, flop) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.5, tall * 0.55, 0, 0, Math.PI * 2);
  ctx.clip();
  if (sp.pattern === 'bars' || sp.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(30,50,60,0.28)';
    const n = sp.pattern === 'bars' ? 4 : 1;
    for (let i = 0; i < n; i++) {
      const bx = -len * 0.3 + i * len * 0.17;
      ctx.beginPath();
      ctx.ellipse(bx, 0, len * 0.035, tall * 0.6, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'ember') {
    ctx.fillStyle = sp.pattern === 'ember' ? 'rgba(255,190,90,0.85)' : 'rgba(255,255,255,0.4)';
    const pts = [[-0.3, -0.1], [-0.12, 0.14], [0.02, -0.2], [0.14, 0.08], [-0.2, 0.26], [0.24, -0.24]];
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px * len, py * tall, len * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'koi') {
    ctx.fillStyle = '#e07840';
    const blobs = [[-0.26, -0.12, 0.16], [0.05, 0.14, 0.2], [0.3, -0.2, 0.12]];
    for (const [px, py, pr] of blobs) {
      ctx.beginPath();
      ctx.ellipse(px * len, py * tall, pr * len, pr * tall * 0.8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'plates') {
    ctx.fillStyle = 'rgba(240,248,255,0.55)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.36 + i * len * 0.14, -tall * 0.08, len * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'moon') {
    ctx.fillStyle = '#f0d878';
    ctx.beginPath();
    ctx.arc(-len * 0.08, 0, tall * 0.27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sp.body;
    ctx.beginPath();
    ctx.arc(-len * 0.015, -tall * 0.1, tall * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp.pattern === 'crown') {
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = Math.max(2, len * 0.03);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.34 + i * len * 0.16, tall * 0.3);
      ctx.quadraticCurveTo(-len * 0.26 + i * len * 0.16, -tall * 0.35, -len * 0.18 + i * len * 0.16, tall * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
  if (sp.pattern === 'whiskers') {
    ctx.strokeStyle = 'rgba(230,238,245,0.85)';
    ctx.lineWidth = Math.max(1.4, len * 0.018);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, tall * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.66, tall * 0.3 * s, len * 0.78, tall * 0.18 * s + Math.sin(flop || 0) * 3);
      ctx.stroke();
    }
  }
  if (sp.pattern === 'crown') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    const cx = len * 0.3, cy = -tall * 0.55;
    ctx.moveTo(cx - len * 0.09, cy);
    ctx.lineTo(cx - len * 0.09, cy - tall * 0.3);
    ctx.lineTo(cx - len * 0.03, cy - tall * 0.12);
    ctx.lineTo(cx, cy - tall * 0.38);
    ctx.lineTo(cx + len * 0.04, cy - tall * 0.12);
    ctx.lineTo(cx + len * 0.09, cy - tall * 0.3);
    ctx.lineTo(cx + len * 0.09, cy);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSky(ctx, state, t) {
  const phase = state.phase;
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, phase.sky[0]);
  grad.addColorStop(0.62, phase.sky[1]);
  grad.addColorStop(1, phase.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);
  const night = phase.id === 'night';
  // sun or moon travels with the clock
  const dayFrac = ((state.hour - 5 + 24) % 24) / 15;
  const sunX = lerp(150, 1130, Math.min(1, Math.max(0, dayFrac)));
  const sunY = 210 - Math.sin(Math.min(1, Math.max(0, dayFrac)) * Math.PI) * 130;
  if (night) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const star of state.decor.stars) {
      const tw = 0.5 + 0.5 * Math.sin(t * 1.7 + star.p);
      ctx.globalAlpha = 0.35 + tw * 0.6;
      ctx.fillRect(star.x, star.y, star.s, star.s);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4ecd2';
    ctx.beginPath(); ctx.arc(1050, 84, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = phase.sky[0];
    ctx.beginPath(); ctx.arc(1066, 72, 30, 0, Math.PI * 2); ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255,240,200,0.95)');
    glow.addColorStop(0.25, 'rgba(255,205,130,0.55)');
    glow.addColorStop(1, 'rgba(255,205,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  }
  // clouds
  ctx.fillStyle = night ? 'rgba(40,55,95,0.75)' : 'rgba(255,255,255,0.82)';
  for (const cloud of state.decor.clouds) {
    const cx = ((cloud.x + t * cloud.speed) % (W + 260)) - 130;
    ctx.beginPath();
    ctx.ellipse(cx, cloud.y, 62 * cloud.s, 17 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * cloud.s, cloud.y + 5, 44 * cloud.s, 13 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 44 * cloud.s, cloud.y + 6, 40 * cloud.s, 12 * cloud.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // far hills and the harbour lighthouse
  ctx.fillStyle = night ? '#16233f' : 'rgba(70,105,135,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (const pt of state.decor.hills) ctx.lineTo(pt.x, pt.y);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  drawLighthouse(ctx, 1168, WATER_Y, t, night);
  // birds
  ctx.strokeStyle = night ? 'rgba(200,215,240,0.5)' : 'rgba(40,70,95,0.75)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 263 + t * 22) % (W + 120)) - 60;
    const by = 66 + (i % 3) * 26 + Math.sin(t * 2 + i) * 4;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawLighthouse(ctx, x, baseY, t, night) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = '#3c4c5c';
  ctx.beginPath();
  ctx.ellipse(0, 4, 58, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c8543e';
    const wTop = 17 - i * 1.6, wBot = 19 - i * 1.6;
    const yTop = -34 - i * 27, yBot = -7 - i * 27;
    ctx.beginPath();
    ctx.moveTo(-wBot, yBot); ctx.lineTo(wBot, yBot); ctx.lineTo(wTop, yTop); ctx.lineTo(-wTop, yTop);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2c3846';
  ctx.fillRect(-14, -160, 28, 20);
  ctx.beginPath();
  ctx.moveTo(-18, -160); ctx.lineTo(0, -180); ctx.lineTo(18, -160);
  ctx.closePath(); ctx.fill();
  const lamp = night || true;
  if (lamp) {
    const sweep = Math.sin(t * 0.55) * 0.5;
    const grad = ctx.createLinearGradient(0, -150, -330, -150 + sweep * 160);
    grad.addColorStop(0, 'rgba(255,236,170,0.5)');
    grad.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -150);
    ctx.lineTo(-340, -196 + sweep * 170);
    ctx.lineTo(-340, -104 + sweep * 170);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(0, -150, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawWater(ctx, state, t) {
  const phase = state.phase;
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, phase.water[0]);
  grad.addColorStop(1, phase.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // light rays under the surface
  ctx.save();
  ctx.globalAlpha = phase.id === 'night' ? 0.05 : 0.13;
  ctx.fillStyle = '#fff2cf';
  for (let i = 0; i < 6; i++) {
    const rx = 380 + i * 150 + Math.sin(t * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y);
    ctx.lineTo(rx + 46, WATER_Y);
    ctx.lineTo(rx + 130, H);
    ctx.lineTo(rx + 30, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // sandy bed, rocks and weed
  ctx.fillStyle = phase.id === 'night' ? '#14303e' : '#2a5a63';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (const pt of state.decor.bed) ctx.lineTo(pt.x, pt.y);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  for (const rock of state.decor.rocks) {
    ctx.fillStyle = 'rgba(90,115,125,0.85)';
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y, rock.r, rock.r * 0.55, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,215,220,0.35)';
    ctx.beginPath();
    ctx.ellipse(rock.x - rock.r * 0.3, rock.y - rock.r * 0.32, rock.r * 0.4, rock.r * 0.18, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (const weed of state.decor.weeds) {
    ctx.strokeStyle = weed.colour;
    ctx.lineWidth = weed.w;
    ctx.beginPath();
    ctx.moveTo(weed.x, H - 6);
    const sway = Math.sin(t * 1.1 + weed.p) * 16;
    ctx.quadraticCurveTo(weed.x + sway * 0.4, H - weed.h * 0.55, weed.x + sway, H - weed.h);
    ctx.stroke();
  }
  if (state.spot.id === 'reeds') drawReeds(ctx, state, t);
  // rising bubbles
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.4;
  for (const bubble of state.decor.bubbles) {
    const by = H - ((bubble.y + t * bubble.speed) % (H - WATER_Y - 30));
    ctx.beginPath();
    ctx.arc(bubble.x + Math.sin(t * 2 + bubble.p) * 5, by, bubble.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // surface sparkle
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const sx = ((i * 173 + t * 34) % (W + 80)) - 40;
    const sy = WATER_Y + 4 + (i % 4) * 7;
    const len = 14 + (i % 5) * 7;
    ctx.globalAlpha = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.9));
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + len, sy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(0, WATER_Y - 1, W, 2);
}

function drawReeds(ctx, state, t) {
  ctx.lineCap = 'round';
  for (const reed of state.decor.reeds) {
    const sway = Math.sin(t * 0.9 + reed.p) * 7;
    ctx.strokeStyle = '#3f7a4a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(reed.x, WATER_Y + 46);
    ctx.quadraticCurveTo(reed.x + sway * 0.3, WATER_Y - reed.h * 0.5, reed.x + sway, WATER_Y - reed.h);
    ctx.stroke();
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.ellipse(reed.x + sway, WATER_Y - reed.h - 12, 5, 17, sway * 0.01, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPier(ctx, state, t) {
  // posts into the water
  ctx.fillStyle = '#4a3826';
  for (const px of [36, 128, 220, 302]) ctx.fillRect(px, WATER_Y - 6, 17, 150);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (const px of [36, 128, 220, 302]) ctx.fillRect(px, WATER_Y + 2, 17, 5);
  // deck planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6a44' : '#7a5c3a';
    ctx.fillRect(i * 37 - 4, 282, 35, 15);
  }
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(0, 297, PIER_END + 12, 7);
  // lantern posts with warm glow
  for (const lx of [58, 306]) {
    ctx.fillStyle = '#3a2c1e';
    ctx.fillRect(lx, 196, 6, 88);
    const glow = ctx.createRadialGradient(lx + 3, 188, 4, lx + 3, 188, 62);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 60, 126, 126, 126);
    ctx.fillStyle = '#2c3846';
    rounded(ctx, lx - 8, 174, 22, 28, 4); ctx.fill();
    ctx.fillStyle = '#ffd98c';
    rounded(ctx, lx - 4, 178, 14, 20, 3); ctx.fill();
  }
  // crate, bucket and the day's catch basket
  ctx.fillStyle = '#9a7648';
  ctx.fillRect(96, 246, 52, 36);
  ctx.strokeStyle = '#6e5433';
  ctx.lineWidth = 3;
  ctx.strokeRect(96, 246, 52, 36);
  ctx.beginPath(); ctx.moveTo(96, 264); ctx.lineTo(148, 264); ctx.stroke();
  ctx.fillStyle = '#b0483e';
  ctx.beginPath();
  ctx.moveTo(166, 252); ctx.lineTo(198, 252); ctx.lineTo(193, 284); ctx.lineTo(171, 284);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fd4e8';
  ctx.beginPath(); ctx.ellipse(182, 252, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
  if (state.caughtToday > 0) {
    ctx.fillStyle = '#c8a25e';
    ctx.beginPath();
    ctx.moveTo(24, 258); ctx.lineTo(76, 258); ctx.lineTo(68, 284); ctx.lineTo(32, 284);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6a34';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(28 + i * 3, 264 + i * 5); ctx.lineTo(72 - i * 3, 264 + i * 5); ctx.stroke();
    }
    const peek = state.lastCatchSpecies;
    if (peek) drawFish(ctx, 50, 252, 44, peek, 1, t * 6, 1);
  }
}

function rodTip(state) {
  const bend = state.rodBend || 0;
  const lean = state.lean || 0;
  const baseAngle = -0.72 + lean * 0.16 + (state.mode === 'charging' ? state.power * 0.35 : 0);
  const len = 235;
  const tipX = ANGLER.x + 14 + Math.cos(baseAngle) * len - bend * 46;
  const tipY = ANGLER.y - 78 + Math.sin(baseAngle) * len + bend * 58;
  return { x: tipX, y: tipY, angle: baseAngle, len };
}

function drawAngler(ctx, state, t) {
  const { x, y } = ANGLER;
  const bob = Math.sin(t * 1.6) * 1.6;
  const lean = state.lean || 0;
  ctx.save();
  ctx.translate(x, y + bob * 0.3);
  ctx.rotate(lean * 0.05);
  // legs and boots
  ctx.fillStyle = '#33506b';
  ctx.fillRect(-13, -52, 11, 48);
  ctx.fillRect(3, -52, 11, 48);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(-15, -6, 16, 7);
  ctx.fillRect(2, -6, 16, 7);
  // coat
  const coat = ctx.createLinearGradient(0, -118, 0, -44);
  coat.addColorStop(0, '#e0a83c');
  coat.addColorStop(1, '#c47f24');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-19, -44);
  ctx.quadraticCurveTo(-23, -96, -12, -116);
  ctx.lineTo(15, -116);
  ctx.quadraticCurveTo(24, -92, 20, -44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a8681c';
  ctx.fillRect(-2, -116, 4, 72);
  // scarf
  ctx.fillStyle = '#b0483e';
  rounded(ctx, -13, -122, 28, 11, 5); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-11, -112);
  ctx.quadraticCurveTo(-20 + Math.sin(t * 2.4) * 3, -92, -14, -76);
  ctx.lineTo(-4, -80);
  ctx.quadraticCurveTo(-6, -98, -2, -112);
  ctx.closePath(); ctx.fill();
  // head and hat
  ctx.fillStyle = '#f0c49a';
  ctx.beginPath(); ctx.arc(2, -134, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#274b63';
  ctx.beginPath(); ctx.ellipse(2, -146, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -146, 14, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#17303f';
  ctx.beginPath(); ctx.arc(10, -133, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,30,0.7)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(9, -126, 5, 0.15, 1.5); ctx.stroke();
  ctx.restore();
  // arms to the rod grip, then the rod itself
  const tip = rodTip(state);
  const gripX = x + 14, gripY = y - 78 + bob * 0.3;
  ctx.strokeStyle = '#c47f24';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 8, y - 104 + bob * 0.3);
  ctx.quadraticCurveTo(x + 24, y - 92, gripX + 16, gripY + 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 4, y - 100 + bob * 0.3);
  ctx.quadraticCurveTo(x + 18, y - 82, gripX + 2, gripY + 2);
  ctx.stroke();
  ctx.fillStyle = '#f0c49a';
  ctx.beginPath(); ctx.arc(gripX + 15, gripY + 7, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX + 1, gripY + 1, 6, 0, Math.PI * 2); ctx.fill();
  // rod blank with a bend curve toward the tip
  const bend = state.rodBend || 0;
  const midX = lerp(gripX, tip.x, 0.55);
  const midY = lerp(gripY, tip.y, 0.55) - 14 + bend * 26;
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 14, gripY + 12);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a4a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#2c3846';
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 14, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d4dc';
  ctx.beginPath(); ctx.arc(gripX + 4, gripY + 14, 4, 0, Math.PI * 2); ctx.fill();
  return tip;
}

function drawLineAndBobber(ctx, state, tip, t) {
  const target = state.lineTarget;
  if (!target) return;
  const tension = state.tension || 0;
  const sag = state.mode === 'fight' ? 6 - tension * 5 : 42;
  ctx.strokeStyle = tension > 0.78 && state.mode === 'fight' ? 'rgba(255,120,110,0.95)' : 'rgba(240,248,255,0.85)';
  ctx.lineWidth = tension > 0.78 ? 2.2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
  if (state.mode === 'waiting' || state.mode === 'casting' || state.mode === 'bite') {
    const dip = state.bobberDip || 0;
    const bx = target.x, by = target.y + dip + Math.sin(t * 2.6) * 2;
    ctx.fillStyle = '#e84c3e';
    ctx.beginPath(); ctx.arc(bx, by, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6f2e8';
    ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#2c3846';
    ctx.fillRect(bx - 1.4, by - 20, 2.8, 13);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(bx, by - 21, 3.4, 0, Math.PI * 2); ctx.fill();
    // lure below the bobber
    ctx.strokeStyle = 'rgba(240,248,255,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bx, by + 7); ctx.lineTo(bx + Math.sin(t * 1.8) * 6, by + 52); ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.ellipse(bx + Math.sin(t * 1.8) * 6, by + 56, 4, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.mode === 'bite') {
    const bx = target.x, by = target.y - 52 + Math.sin(t * 10) * 4;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a08';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', bx, by + 1);
  }
}

function drawRipples(ctx, state) {
  for (const ripple of state.ripples) {
    ctx.strokeStyle = `rgba(230,248,255,${Math.max(0, ripple.alpha)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.r, ripple.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawAimAndPower(ctx, state, t) {
  if (state.mode !== 'aim' && state.mode !== 'charging') return;
  const ax = state.aimX;
  const pulse = 1 + Math.sin(t * 4) * 0.12;
  ctx.strokeStyle = 'rgba(255,217,77,0.95)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.ellipse(ax, WATER_Y + 8, 44 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,217,77,0.9)';
  ctx.beginPath(); ctx.arc(ax, WATER_Y + 8, 4, 0, Math.PI * 2); ctx.fill();
  // depth shadow under the aim point hints where the lure will sit
  ctx.fillStyle = 'rgba(255,217,77,0.14)';
  ctx.fillRect(ax - 2, WATER_Y + 10, 4, 120);
  if (state.mode === 'charging') {
    const bx = ANGLER.x + 66, by = ANGLER.y - 168;
    ctx.fillStyle = 'rgba(10,26,38,0.72)';
    rounded(ctx, bx - 8, by - 30, 196, 52, 12); ctx.fill();
    ctx.fillStyle = '#dceef8';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CAST POWER', bx + 2, by - 12);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    rounded(ctx, bx + 2, by - 4, 176, 13, 6); ctx.fill();
    const grad = ctx.createLinearGradient(bx, 0, bx + 180, 0);
    grad.addColorStop(0, '#5ad48a');
    grad.addColorStop(0.65, '#ffd94d');
    grad.addColorStop(1, '#ff7a5c');
    ctx.fillStyle = grad;
    if (state.power > 0.01) { rounded(ctx, bx + 2, by - 4, 176 * state.power, 13, 6); ctx.fill(); }
    // sweet spot marker
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx + 2 + 176 * state.sweetSpot - 1.5, by - 8, 3, 21);
  }
}

function drawCatchCard(ctx, state, t) {
  if (state.mode !== 'caught' || !state.caught) return;
  const c = state.caught;
  const pop = Math.min(1, state.modeTime * 3.2);
  const scale = 0.7 + 0.3 * (1 - Math.pow(1 - pop, 3));
  ctx.save();
  ctx.translate(640, 330);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(8,24,38,0.88)';
  rounded(ctx, -250, -168, 500, 336, 24); ctx.fill();
  ctx.strokeStyle = c.rarityColour;
  ctx.lineWidth = 3;
  rounded(ctx, -250, -168, 500, 336, 24); ctx.stroke();
  ctx.fillStyle = c.rarityColour;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(c.rarityName.toUpperCase() + (c.isNew ? '  ·  NEW IN THE LEDGER' : ''), 0, -128);
  drawFish(ctx, 0, -38, 270, c.sp, 1, t * 7, 1);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(c.sp.name, 0, 58);
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillStyle = '#bfe0f2';
  ctx.fillText(`${c.kg.toFixed(2)} kg   ·   ${c.cm} cm   ·   +${c.value} coins   ·   +${c.xp} XP`, 0, 94);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#8fb8cc';
  ctx.fillText('Press Space or click to cast again', 0, 132);
  ctx.restore();
}

export function drawScene(ctx, state, t) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, state, t);
  drawWater(ctx, state, t);
  // ambient fish drift under the surface
  for (const fish of state.ambient) {
    drawFish(ctx, fish.x, fish.y, fish.size, fish.sp, fish.dir, t * fish.wiggle + fish.p, fish.alpha);
  }
  drawRipples(ctx, state);
  drawPier(ctx, state, t);
  const tip = drawAngler(ctx, state, t);
  drawAimAndPower(ctx, state, t);
  drawLineAndBobber(ctx, state, tip, t);
  // the hooked fish, thrashing on the line
  if ((state.mode === 'fight' || state.mode === 'hooked') && state.hooked) {
    const h = state.hooked;
    drawFish(ctx, h.x, h.y, h.size, h.sp, h.dir, t * 11, 1);
    if (h.y < WATER_Y + 26) {
      ctx.strokeStyle = 'rgba(235,250,255,0.8)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(h.x, WATER_Y + 6, 30 + i * 22 + Math.sin(t * 9 + i) * 5, 8 + i * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  drawParticles(ctx, state);
  drawCatchCard(ctx, state, t);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,246,220,${state.flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
}
