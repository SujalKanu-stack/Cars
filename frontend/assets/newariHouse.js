/**
 * SPEED RUSH 3D — Traditional Nepali Newari Architecture Kit (Bhaktapur & Patan)
 *
 * Includes:
 *  - ONE shared 1024x1024 PBR texture atlas (sRGB Color + Sobel Normal + Roughness)
 *  - ONE single MeshStandardMaterial for all houses, pagodas & patis
 *  - 5 modular Newari house variants (2 to 4 floors, narrow fronts, varied roofs & props)
 *  - 2 detailed heritage landmarks: Tiered Pagoda Temple & Open Pati Rest House
 *  - 3 LOD levels per asset (LOD0 < 3,000 tris, LOD1 mid, LOD2 ultra-light far)
 *  - InstancedMesh 3-LOD runtime updater for 60 FPS laptop & mobile performance!
 */
(function (global) {
  'use strict';

  const ATLAS_SIZE = 1024;
  const REGIONS = {
    brick:    [0,   0,   512, 256],
    roof:     [512, 0,   1024, 256],
    sanjhya:  [0,   256, 512, 512],
    window:   [512, 256, 1024, 512],
    door:     [0,   512, 340, 768],
    wood:     [340, 512, 680, 768],
    stone:    [680, 512, 1024, 768],
    valance:  [0,   768, 256, 896],
    sign:     [256, 768, 640, 896],
    corn:     [640, 768, 832, 896],
    pots:     [832, 768, 1024, 896],
    interior: [0,   896, 512, 1024],
    flags:    [512, 896, 1024, 1024]
  };

  let cachedAtlas = null;
  let cachedKit = null;

  function regionUV(name, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const [x0, y0, x1, y1] = REGIONS[name];
    const pad = 2.5 / ATLAS_SIZE;
    const ru0 = x0 / ATLAS_SIZE + pad;
    const ru1 = x1 / ATLAS_SIZE - pad;
    const rvTop = 1 - y0 / ATLAS_SIZE - pad;
    const rvBot = 1 - y1 / ATLAS_SIZE + pad;
    return [
      ru0 + (ru1 - ru0) * u0,
      rvBot + (rvTop - rvBot) * v0,
      ru0 + (ru1 - ru0) * u1,
      rvBot + (rvTop - rvBot) * v1
    ];
  }

  function getSharedAtlas() {
    if (cachedAtlas) return cachedAtlas;

    const cCol = document.createElement('canvas');
    const cHgt = document.createElement('canvas');
    const cRgh = document.createElement('canvas');
    cCol.width = cHgt.width = cRgh.width = ATLAS_SIZE;
    cCol.height = cHgt.height = cRgh.height = ATLAS_SIZE;

    const ctx = cCol.getContext('2d');
    const htx = cHgt.getContext('2d');
    const rtx = cRgh.getContext('2d');

    const hFill = (x, y, w, h, v) => {
      const g = Math.max(0, Math.min(255, Math.round(v)));
      htx.fillStyle = `rgb(${g},${g},${g})`;
      htx.fillRect(x, y, w, h);
    };
    const rFill = (x, y, w, h, v) => {
      const g = Math.max(0, Math.min(255, Math.round(v * 255)));
      rtx.fillStyle = `rgb(${g},${g},${g})`;
      rtx.fillRect(x, y, w, h);
    };

    ctx.fillStyle = '#3b2416'; ctx.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);
    hFill(0, 0, ATLAS_SIZE, ATLAS_SIZE, 128);
    rFill(0, 0, ATLAS_SIZE, ATLAS_SIZE, 0.85);

    let seed = 1337;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    // Q0: Red-Orange Exposed Dachi Appa Brick Wall
    {
      const [x0, y0, x1, y1] = REGIONS.brick;
      ctx.fillStyle = '#5e2c1d'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      hFill(x0, y0, x1 - x0, y1 - y0, 48);
      rFill(x0, y0, x1 - x0, y1 - y0, 0.9);
      const brickPalette = ['#b84b2e', '#c65a37', '#a63f25', '#d16a41', '#9c3a22', '#c15230', '#b2472c'];
      const rowH = 16;
      for (let y = y0; y < y1; y += rowH) {
        const offset = (Math.floor((y - y0) / rowH) % 2) * 24;
        for (let x = x0 - 24; x < x1; x += 48) {
          const bx = Math.max(x0, x + offset + 1);
          const bx2 = Math.min(x1, x + offset + 47);
          if (bx2 <= bx) continue;
          const bw = bx2 - bx;
          ctx.fillStyle = brickPalette[Math.floor(rand() * brickPalette.length)];
          ctx.fillRect(bx, y + 1, bw, rowH - 2);
          ctx.fillStyle = `rgba(255,205,160,${(0.05 + rand() * 0.08).toFixed(3)})`;
          ctx.fillRect(bx, y + 1, bw, 3);
          ctx.fillStyle = `rgba(40,12,6,${(0.08 + rand() * 0.14).toFixed(3)})`;
          ctx.fillRect(bx, y + rowH - 4, bw, 3);
          hFill(bx, y + 1, bw, rowH - 2, 165 + Math.floor(rand() * 48));
          rFill(bx, y + 1, bw, rowH - 2, 0.78 + rand() * 0.12);
        }
      }
      const dust = ctx.createLinearGradient(0, y1 - 36, 0, y1);
      dust.addColorStop(0, 'rgba(30,18,12,0)');
      dust.addColorStop(1, 'rgba(30,18,12,0.28)');
      ctx.fillStyle = dust; ctx.fillRect(x0, y1 - 36, x1 - x0, 36);
    }

    // Q1: Clay-Tile (Jhingati) Sloped Roof
    {
      const [x0, y0, x1, y1] = REGIONS.roof;
      ctx.fillStyle = '#381e12'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      hFill(x0, y0, x1 - x0, y1 - y0, 42);
      rFill(x0, y0, x1 - x0, y1 - y0, 0.86);
      const tilePalette = ['#8c462b', '#7a3c24', '#9a5032', '#6e3823', '#a35737', '#5c3221'];
      const rowH = 16, colW = 14;
      for (let y = y0; y < y1; y += rowH) {
        const off = ((y / rowH) % 2) * (colW / 2);
        for (let x = x0 - colW; x < x1; x += colW) {
          const tx = Math.max(x0, x + off);
          const tw = Math.min(x1, x + off + colW - 1) - tx;
          if (tw <= 1) continue;
          ctx.fillStyle = rand() < 0.08 ? '#4c5234' : tilePalette[Math.floor(rand() * tilePalette.length)];
          ctx.fillRect(tx, y + 1, tw, rowH - 2);
          ctx.fillStyle = 'rgba(255,210,165,0.16)';
          ctx.fillRect(tx + Math.floor(tw * 0.25), y + 1, Math.max(2, Math.floor(tw * 0.45)), rowH - 4);
          ctx.fillStyle = 'rgba(18,8,4,0.45)';
          ctx.fillRect(tx, y + rowH - 3, tw, 3);
          hFill(tx + 1, y + 1, Math.max(1, tw - 2), rowH - 4, 195 + Math.floor(rand() * 40));
          hFill(tx, y + rowH - 2, tw, 2, 30);
          rFill(tx, y + 1, tw, rowH - 2, 0.74 + rand() * 0.16);
        }
      }
    }

    const drawLattice = (x, y, w, h, darkBg = '#120a07', barCol = '#472a18') => {
      ctx.fillStyle = darkBg; ctx.fillRect(x, y, w, h);
      hFill(x, y, w, h, 24);
      const g = ctx.createRadialGradient(x + w / 2, y + h * 0.65, 2, x + w / 2, y + h * 0.55, w * 0.55);
      g.addColorStop(0, 'rgba(245,168,78,0.22)');
      g.addColorStop(1, 'rgba(18,10,7,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);

      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      htx.save(); htx.beginPath(); htx.rect(x, y, w, h); htx.clip();
      ctx.strokeStyle = barCol; ctx.lineWidth = 3.2;
      htx.strokeStyle = 'rgb(205,205,205)'; htx.lineWidth = 3;
      for (let d = -h; d < w + h; d += 13) {
        ctx.beginPath(); ctx.moveTo(x + d, y); ctx.lineTo(x + d + h, y + h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + d + h, y); ctx.lineTo(x + d, y + h); ctx.stroke();
        htx.beginPath(); htx.moveTo(x + d, y); htx.lineTo(x + d + h, y + h); htx.stroke();
        htx.beginPath(); htx.moveTo(x + d + h, y); htx.lineTo(x + d, y + h); htx.stroke();
      }
      htx.restore(); ctx.restore();
    };

    const drawCarvedBorder = (x, y, w, h, thick = 16) => {
      ctx.fillStyle = '#331d11'; ctx.fillRect(x, y, w, h);
      hFill(x, y, w, h, 185); rFill(x, y, w, h, 0.6);
      ctx.strokeStyle = '#5c3822'; ctx.lineWidth = 3; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
      ctx.strokeStyle = '#1f1008'; ctx.lineWidth = 2; ctx.strokeRect(x + thick - 3, y + thick - 3, w - thick * 2 + 6, h - thick * 2 + 6);
      for (let px = x + 6; px < x + w - 6; px += 12) {
        ctx.fillStyle = '#6c4228'; ctx.fillRect(px, y + 5, 6, 4); ctx.fillRect(px, y + h - 9, 6, 4);
        hFill(px, y + 5, 6, 4, 240); hFill(px, y + h - 9, 6, 4, 240);
      }
    };

    const drawTorana = (cx, botY, rx, ry) => {
      ctx.save();
      ctx.fillStyle = '#3a2112'; ctx.beginPath(); ctx.ellipse(cx, botY, rx, ry, 0, Math.PI, 0, false); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#734729'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(cx, botY, rx - 4, ry - 4, 0, Math.PI, 0, false); ctx.stroke();
      ctx.fillStyle = '#925d35'; ctx.beginPath(); ctx.arc(cx, botY - ry * 0.45, Math.max(8, ry * 0.24), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      htx.save();
      htx.fillStyle = 'rgb(215,215,215)'; htx.beginPath(); htx.ellipse(cx, botY, rx, ry, 0, Math.PI, 0, false); htx.closePath(); htx.fill();
      htx.fillStyle = 'rgb(250,250,250)'; htx.beginPath(); htx.arc(cx, botY - ry * 0.45, Math.max(8, ry * 0.24), 0, Math.PI * 2); htx.fill();
      htx.restore();
    };

    // Q2: Grand 3-Bay Projecting Latticed Sanjhya Window
    {
      const [x0, y0, x1, y1] = REGIONS.sanjhya;
      const w = x1 - x0, h = y1 - y0;
      ctx.fillStyle = '#2d1a0f'; ctx.fillRect(x0, y0, w, h);
      rFill(x0, y0, w, h, 0.58); hFill(x0, y0, w, h, 175);
      drawCarvedBorder(x0, y0, w, h, 18);
      ctx.fillStyle = '#4f2f1b'; ctx.fillRect(x0 + 8, y0 + 28, w - 16, 16); ctx.fillRect(x0 + 8, y1 - 36, w - 16, 18);
      drawTorana(x0 + w / 2, y0 + 60, 82, 42);
      const bayTop = y0 + 66, bayH = h - 108;
      drawLattice(x0 + 34, bayTop, 128, bayH, '#160b06', '#56351f');
      drawLattice(x1 - 162, bayTop, 128, bayH, '#160b06', '#56351f');
      const mx = x0 + 184, mw = 144;
      ctx.fillStyle = '#0d0705'; ctx.fillRect(mx, bayTop + 20, mw, bayH - 20);
      ctx.beginPath(); ctx.ellipse(mx + mw / 2, bayTop + 28, mw / 2, 26, 0, Math.PI, 0, false); ctx.fill();
      hFill(mx, bayTop + 16, mw, bayH - 16, 16);
      [x0 + 162, x0 + 328].forEach((colX) => {
        ctx.fillStyle = '#452816'; ctx.fillRect(colX, bayTop - 6, 22, bayH + 12); hFill(colX, bayTop - 6, 22, bayH + 12, 232);
      });
      for (let fx = x0 + 48; fx < x1 - 48; fx += 20) {
        ctx.fillStyle = rand() > 0.35 ? '#f59e0b' : '#ea580c';
        ctx.beginPath(); ctx.arc(fx, y1 - 36, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#15803d'; ctx.fillRect(fx - 8, y1 - 34, 16, 6);
      }
    }

    // Q3: Single Carved Tikhi Jhya Window + Torana Crest
    {
      const [x0, y0, x1, y1] = REGIONS.window;
      const w = x1 - x0, h = y1 - y0;
      ctx.fillStyle = '#301a0e'; ctx.fillRect(x0, y0, w, h); hFill(x0, y0, w, h, 145);
      ctx.fillStyle = '#9e4026'; ctx.fillRect(x0, y0, w, 86);
      for (let by = y0; by < y0 + 86; by += 16) {
        ctx.fillStyle = ((by / 16) % 2 === 0) ? '#b84b2e' : '#a84327'; ctx.fillRect(x0, by + 1, w, 13);
        ctx.fillStyle = 'rgba(40,12,6,0.28)'; ctx.fillRect(x0, by + 14, w, 2);
      }
      hFill(x0, y0, w, 86, 120);
      drawTorana(x0 + w / 2, y0 + 86, 168, 76);
      drawCarvedBorder(x0 + 24, y0 + 78, w - 48, h - 86, 30);
      drawLattice(x0 + 78, y0 + 124, w - 156, h - 170, '#120905', '#5a3620');
    }

    // Q4: Carved Double Main Door + Ornate Torana
    {
      const [x0, y0, x1, y1] = REGIONS.door;
      const w = x1 - x0, h = y1 - y0;
      ctx.fillStyle = '#2d190e'; ctx.fillRect(x0, y0, w, h);
      drawTorana(x0 + w / 2, y0 + 78, 138, 66);
      drawCarvedBorder(x0 + 18, y0 + 72, w - 36, h - 76, 26);
      const dx = x0 + 50, dy = y0 + 98, dw = w - 100, dh = h - 108;
      ctx.fillStyle = '#2a180d'; ctx.fillRect(dx, dy, dw, dh); rFill(dx, dy, dw, dh, 0.56); hFill(dx, dy, dw, dh, 130);
      ctx.fillStyle = '#120905'; ctx.fillRect(dx + dw / 2 - 2, dy, 4, dh);
      for (let side = 0; side < 2; side++) {
        const px = dx + side * (dw / 2) + 12, pw = dw / 2 - 24;
        [dy + 16, dy + 82].forEach((py) => {
          ctx.strokeStyle = '#5c3720'; ctx.lineWidth = 3; ctx.strokeRect(px, py, pw, 48);
          hFill(px + 2, py + 2, pw - 4, 44, 178);
        });
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(dx + dw / 2 + (side === 0 ? -18 : 18), dy + dh * 0.55, 8, 0, Math.PI * 2); ctx.stroke();
        rFill(dx + dw / 2 + (side === 0 ? -28 : 8), dy + dh * 0.5, 20, 20, 0.3);
      }
    }

    // Q5: Dark Carved Sal Wood Planks / Pillars / Struts
    {
      const [x0, y0, x1, y1] = REGIONS.wood;
      ctx.fillStyle = '#382114'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      rFill(x0, y0, x1 - x0, y1 - y0, 0.62); hFill(x0, y0, x1 - x0, y1 - y0, 150);
      for (let x = x0; x < x1; x += 6) {
        const shade = Math.floor((rand() - 0.5) * 26);
        ctx.fillStyle = `rgb(${56 + shade},${34 + Math.floor(shade * 0.6)},${20 + Math.floor(shade * 0.4)})`;
        ctx.fillRect(x, y0, 5, y1 - y0); hFill(x, y0, 5, y1 - y0, 145 + shade * 1.4);
      }
      [y0 + 52, y0 + 128, y0 + 204].forEach((by) => {
        ctx.fillStyle = '#5a3620'; ctx.fillRect(x0, by, x1 - x0, 14); hFill(x0, by, x1 - x0, 14, 220);
        for (let bx = x0 + 6; bx < x1; bx += 18) {
          ctx.fillStyle = '#26140b'; ctx.fillRect(bx, by + 3, 8, 8); hFill(bx, by + 3, 8, 8, 60);
        }
      });
    }

    // Q6: Weathered Stone Plinth & Steps
    {
      const [x0, y0, x1, y1] = REGIONS.stone;
      ctx.fillStyle = '#52524c'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); hFill(x0, y0, x1 - x0, y1 - y0, 55); rFill(x0, y0, x1 - x0, y1 - y0, 0.84);
      const stoneShades = ['#8b8980', '#7e7b72', '#949188', '#757369', '#838178'];
      for (let y = y0; y < y1; y += 32) {
        const off = ((y / 32) % 2) * 32;
        for (let x = x0 - 32; x < x1; x += 64) {
          const sx = Math.max(x0, x + off + 1), sw = Math.min(x1, x + off + 63) - sx;
          if (sw <= 1) continue;
          ctx.fillStyle = stoneShades[Math.floor(rand() * stoneShades.length)]; ctx.fillRect(sx, y + 1, sw, 30);
          hFill(sx, y + 1, sw, 30, 175 + Math.floor(rand() * 35));
        }
      }
    }

    // Q7: Red Scalloped Festival Eave Valance Trim
    {
      const [x0, y0, x1, y1] = REGIONS.valance;
      ctx.fillStyle = '#991b1b'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); rFill(x0, y0, x1 - x0, y1 - y0, 0.88);
      for (let vx = x0; vx < x1; vx += 24) {
        ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(vx + 12, y1 - 22, 12, 0, Math.PI, false); ctx.fill();
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(vx + 10, y1 - 12, 4, 10);
        hFill(vx + 2, y0 + 8, 20, y1 - y0 - 20, 180);
      }
      ctx.fillStyle = '#eab308'; ctx.fillRect(x0, y0 + 12, x1 - x0, 10);
    }

    // Q8: Small Nepali Shop Signboard
    {
      const [x0, y0, x1, y1] = REGIONS.sign;
      const w = x1 - x0, h = y1 - y0;
      ctx.fillStyle = '#24140b'; ctx.fillRect(x0, y0, w, h);
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 8; ctx.strokeRect(x0 + 6, y0 + 6, w - 12, h - 12);
      ctx.fillStyle = '#fbbf24'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 40px sans-serif'; ctx.fillText('नेवारी कला', x0 + w / 2, y0 + h * 0.4);
      ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 22px sans-serif'; ctx.fillText('NEWARI CRAFT & TEA', x0 + w / 2, y0 + h * 0.76);
      hFill(x0, y0, w, h, 165); rFill(x0, y0, w, h, 0.55);
    }

    // Q9: Golden Hanging Corn Cobs (Makai)
    {
      const [x0, y0, x1, y1] = REGIONS.corn;
      ctx.fillStyle = '#d97706'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      for (let y = y0; y < y1; y += 10) {
        for (let x = x0; x < x1; x += 12) {
          ctx.fillStyle = rand() > 0.3 ? '#facc15' : '#f59e0b';
          ctx.beginPath(); ctx.ellipse(x + 6, y + 5, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
          hFill(x + 1, y + 1, 10, 8, 220);
        }
      }
      rFill(x0, y0, x1 - x0, y1 - y0, 0.62);
    }

    // Q10: Terracotta Clay / Brass Jars & Marigold
    {
      const [x0, y0, x1, y1] = REGIONS.pots;
      const midY = (y0 + y1) / 2;
      const tg = ctx.createLinearGradient(x0, y0, x1, y0);
      tg.addColorStop(0, '#9a4326'); tg.addColorStop(0.5, '#d4823d'); tg.addColorStop(1, '#7c321a');
      ctx.fillStyle = tg; ctx.fillRect(x0, y0, x1 - x0, midY - y0);
      rFill(x0, y0, x1 - x0, midY - y0, 0.38);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, midY, x1 - x0, y1 - midY); ctx.clip();
      ctx.fillStyle = '#14532d'; ctx.fillRect(x0, midY, x1 - x0, y1 - midY);
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = rand() > 0.45 ? '#f59e0b' : '#ea580c';
        ctx.beginPath(); ctx.arc(x0 + rand() * (x1 - x0), midY + rand() * (y1 - midY), 7 + rand() * 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Q11: Warm Shaded Interior Shopfront Depth
    {
      const [x0, y0, x1, y1] = REGIONS.interior;
      const ig = ctx.createLinearGradient(x0, y0, x0, y1);
      ig.addColorStop(0, '#140c08'); ig.addColorStop(0.6, '#23140b'); ig.addColorStop(1, '#120a06');
      ctx.fillStyle = ig; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      const glow = ctx.createRadialGradient(x0 + 256, y0 + 52, 8, x0 + 256, y0 + 62, 130);
      glow.addColorStop(0, 'rgba(255,188,82,0.55)'); glow.addColorStop(1, 'rgba(20,12,8,0)');
      ctx.fillStyle = glow; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      rFill(x0, y0, x1 - x0, y1 - y0, 0.92);
    }

    // Q12: 5-Color Nepali Prayer Flags (Lungta)
    {
      const [x0, y0, x1, y1] = REGIONS.flags;
      const fCols = ['#1d4ed8', '#f8fafc', '#dc2626', '#15803d', '#facc15'];
      const fw = (x1 - x0) / 10;
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = fCols[i % 5]; ctx.fillRect(x0 + i * fw + 3, y0 + 8, fw - 6, y1 - y0 - 18);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(x0 + i * fw + 10, y0 + 26, fw - 20, 6); ctx.fillRect(x0 + i * fw + 10, y0 + 42, fw - 20, 6);
      }
      rFill(x0, y0, x1 - x0, y1 - y0, 0.9);
    }

    // Sobel Normal Map
    const src = htx.getImageData(0, 0, ATLAS_SIZE, ATLAS_SIZE).data;
    const nCan = document.createElement('canvas'); nCan.width = nCan.height = ATLAS_SIZE;
    const ntx = nCan.getContext('2d'); const dst = ntx.createImageData(ATLAS_SIZE, ATLAS_SIZE);
    const strength = 2.6;
    const sampleH = (px, py) => src[((Math.max(0, Math.min(ATLAS_SIZE - 1, py)) * ATLAS_SIZE) + Math.max(0, Math.min(ATLAS_SIZE - 1, px))) * 4] / 255;
    for (let y = 0; y < ATLAS_SIZE; y++) {
      for (let x = 0; x < ATLAS_SIZE; x++) {
        const tl = sampleH(x - 1, y - 1), t = sampleH(x, y - 1), tr = sampleH(x + 1, y - 1);
        const l = sampleH(x - 1, y), r = sampleH(x + 1, y);
        const bl = sampleH(x - 1, y + 1), b = sampleH(x, y + 1), br = sampleH(x + 1, y + 1);
        const dx = ((tr + 2 * r + br) - (tl + 2 * l + bl)) * strength;
        const dy = ((bl + 2 * b + br) - (tl + 2 * t + tr)) * strength;
        const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const idx = (y * ATLAS_SIZE + x) * 4;
        dst.data[idx] = Math.round(((-dx * inv) * 0.5 + 0.5) * 255);
        dst.data[idx + 1] = Math.round(((dy * inv) * 0.5 + 0.5) * 255);
        dst.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
        dst.data[idx + 3] = 255;
      }
    }
    ntx.putImageData(dst, 0, 0);

    const colorMap = new THREE.CanvasTexture(cCol);
    if (typeof THREE.sRGBEncoding !== 'undefined') colorMap.encoding = THREE.sRGBEncoding;
    colorMap.anisotropy = 4;
    const normalMap = new THREE.CanvasTexture(nCan);
    const roughnessMap = new THREE.CanvasTexture(cRgh);

    const material = new THREE.MeshStandardMaterial({
      map: colorMap,
      normalMap,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap,
      roughness: 1.0,
      metalness: 0.06
    });
    material.userData.shared = true;
    cachedAtlas = { colorMap, normalMap, roughnessMap, material };
    return cachedAtlas;
  }

  class AtlasMeshBuilder {
    constructor() { this.pos = []; this.norm = []; this.uv = []; }

    pushGeo(geo, region, matrix = null, uSub = [0, 0, 1, 1], faceRegions = null) {
      // Always clone so reusing a source geometry (e.g. gable triangles) never double-transforms!
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      if (matrix) g.applyMatrix4(matrix);
      g.computeVertexNormals();
      const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv.array;
      for (let i = 0; i < p.length / 3; i++) {
        this.pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
        this.norm.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
        const regName = (faceRegions && faceRegions[Math.floor(i / 6)]) || region;
        const [ru0, rv0, ru1, rv1] = regionUV(regName, uSub[0], uSub[1], uSub[2], uSub[3]);
        this.uv.push(ru0 + uv[i * 2] * (ru1 - ru0), rv0 + uv[i * 2 + 1] * (rv1 - rv0));
      }
      g.dispose();
    }

    addBox(x, y, z, w, h, d, region, rotX = 0, rotY = 0, rotZ = 0, faceRegions = null) {
      const geo = new THREE.BoxGeometry(w, h, d);
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ)),
        new THREE.Vector3(1, 1, 1)
      );
      this.pushGeo(geo, region, m, [0, 0, 1, 1], faceRegions);
      geo.dispose();
    }

    addCyl(x, y, z, rTop, rBot, h, segs, region, uSub = [0, 0, 1, 1], rotX = 0, rotZ = 0) {
      const geo = new THREE.CylinderGeometry(rTop, rBot, h, segs);
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, 0, rotZ)),
        new THREE.Vector3(1, 1, 1)
      );
      this.pushGeo(geo, region, m, uSub);
      geo.dispose();
    }

    addSphere(x, y, z, r, wSeg, hSeg, sy, region, uSub) {
      const geo = new THREE.SphereGeometry(r, wSeg, hSeg);
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion(),
        new THREE.Vector3(1, sy, 1)
      );
      this.pushGeo(geo, region, m, uSub);
      geo.dispose();
    }

    build() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      geo.userData.shared = true;
      return geo;
    }
  }

  function addSlopedGableRoof(b, yBase, width, depth, pitchH, overhangF, overhangS) {
    const rw = width + overhangS * 2;
    const slopeLen = Math.hypot(depth / 2 + overhangF, pitchH);
    const angle = Math.atan2(pitchH, depth / 2 + overhangF);
    const midY = yBase + pitchH * 0.5;
    const offZ = (depth / 2 + overhangF) * 0.5;
    b.addBox(0, midY, offZ, rw, 0.22, slopeLen, 'roof', angle, 0, 0);
    b.addBox(0, midY, -offZ, rw, 0.22, slopeLen, 'roof', -angle, 0, 0);
    b.addBox(0, yBase + pitchH + 0.08, 0, rw + 0.16, 0.28, 0.36, 'wood');
    const shape = new THREE.Shape();
    shape.moveTo(-depth / 2, 0); shape.lineTo(depth / 2, 0); shape.lineTo(0, pitchH - 0.1); shape.closePath();
    const gGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false });
    gGeo.rotateY(Math.PI / 2);
    // Normalize ExtrudeGeometry UVs into [0..1] so bricks match wall scale instead of stretching outside atlas region
    const guv = gGeo.attributes.uv;
    for (let k = 0; k < guv.count; k++) {
      guv.setXY(k, Math.max(0, Math.min(1, (guv.getX(k) + depth / 2) / depth)), Math.max(0, Math.min(1, guv.getY(k) / pitchH)));
    }
    [-width / 2, width / 2 - 0.25].forEach((gx) => b.pushGeo(gGeo, 'brick', new THREE.Matrix4().makeTranslation(gx, yBase, 0)));
    gGeo.dispose();
  }

  const HOUSE_VARIANTS = [
    { name: 'Bhaktapur 3F Merchant',   W: 6.8, D: 5.8, floors: 3, hasAwning: true,  hasSign: true,  hasFlags: true,  hasCorn: true,  hasGajur: true,  sanjhyaFloor: 2, floorH: 2.75, roofH: 1.85 },
    { name: 'Patan 2F Tea House',      W: 6.6, D: 5.5, floors: 2, hasAwning: true,  hasSign: true,  hasFlags: false, hasCorn: true,  hasGajur: false, sanjhyaFloor: 1, floorH: 2.9,  roofH: 1.75 },
    { name: 'Grand 4F Townhouse',      W: 6.4, D: 6.0, floors: 4, hasAwning: true,  hasSign: true,  hasFlags: true,  hasCorn: false, hasGajur: true,  sanjhyaFloor: 2, floorH: 2.65, roofH: 1.95 },
    { name: 'Courtyard 2.5F Shop',     W: 6.6, D: 5.6, floors: 3, hasAwning: false, hasSign: true,  hasFlags: true,  hasCorn: true,  hasGajur: false, sanjhyaFloor: 1, floorH: 2.45, roofH: 1.70 },
    { name: 'Corner 3F Residence',     W: 7.0, D: 5.8, floors: 3, hasAwning: true,  hasSign: false, hasFlags: true,  hasCorn: false, hasGajur: true,  sanjhyaFloor: 2, floorH: 2.85, roofH: 1.90 }
  ];

  function buildHouseVariantLODs(spec) {
    const { W, D, floors, hasAwning, hasSign, hasFlags, hasCorn, hasGajur, sanjhyaFloor, floorH, roofH } = spec;
    const plinthH = 0.56;
    const b0 = new AtlasMeshBuilder();
    const b1 = new AtlasMeshBuilder();
    const b2 = new AtlasMeshBuilder();

    // Stone plinth & steps
    b0.addBox(0, plinthH / 2, 0.15, W + 0.5, plinthH, D + 0.7, 'stone');
    b0.addBox(0, 0.10, D / 2 + 0.92, 2.2, 0.20, 0.42, 'stone');
    b0.addBox(0, 0.28, D / 2 + 0.66, 2.2, 0.20, 0.38, 'stone');
    b0.addBox(0, 0.44, D / 2 + 0.42, 2.2, 0.16, 0.34, 'stone');
    b1.addBox(0, plinthH / 2, 0.1, W + 0.4, plinthH, D + 0.5, 'stone');

    // Ground floor shopfront colonnade + carved door
    const gfH = 2.86;
    const gfY = plinthH + gfH / 2;
    b0.addBox(0, gfY, -0.35, W, gfH, D - 0.7, 'brick');
    b0.addBox(0, gfY - 0.02, D / 2 - 0.64, W - 0.9, gfH - 0.12, 0.18, 'interior');
    b0.addBox(0, plinthH + 1.32, D / 2 - 0.48, 1.85, 2.48, 0.22, 'brick', 0, 0, 0, ['wood', 'wood', 'wood', 'wood', 'door', 'wood']);
    b1.addBox(0, gfY, 0, W, gfH, D - 0.3, 'brick');
    b1.addBox(0, gfY - 0.04, D / 2 - 0.1, W - 0.4, gfH - 0.2, 0.16, 'interior');

    const beamY = plinthH + gfH;
    [-W * 0.43, -W * 0.16, W * 0.16, W * 0.43].forEach((px) => {
      b0.addBox(px, plinthH + 1.36, D / 2 + 0.16, 0.28, 2.72, 0.28, 'wood');
      b0.addBox(px, beamY - 0.20, D / 2 + 0.16, 0.42, 0.22, 0.38, 'wood');
    });
    b0.addBox(0, beamY - 0.04, D / 2 + 0.12, W + 0.2, 0.30, 0.56, 'wood');
    b1.addBox(0, beamY - 0.04, D / 2 + 0.12, W + 0.2, 0.28, 0.48, 'wood');

    if (hasSign) {
      b0.addBox(0, beamY - 0.24, hasAwning ? D / 2 + 1.46 : D / 2 + 0.44, 2.5, 0.64, 0.08, 'sign', 0, 0, 0, ['wood', 'wood', 'wood', 'wood', 'sign', 'wood']);
    }
    if (hasAwning) {
      const awW = W + 0.7;
      b0.addBox(0, beamY + 0.34, D / 2 + 0.68, awW, 0.16, 1.55, 'roof', 0.38, 0, 0);
      b0.addBox(0, beamY + 0.06, D / 2 + 1.38, awW, 0.22, 0.04, 'valance');
      [-W * 0.41, -W * 0.20, 0, W * 0.20, W * 0.41].forEach((sx) => {
        b0.addBox(sx, beamY - 0.22, D / 2 + 0.62, 0.14, 0.88, 0.14, 'wood', -0.78, 0, 0);
      });
      b1.addBox(0, beamY + 0.34, D / 2 + 0.65, W + 0.6, 0.16, 1.45, 'roof', 0.38, 0, 0);
    }

    // Details on ground floor plinth & porch overhang
    if (hasCorn && hasAwning) {
      [-W * 0.44, W * 0.44].forEach((cx) => {
        b0.addCyl(cx, beamY - 0.35, D / 2 + 0.92, 0.12, 0.10, 0.62, 6, 'corn');
        b0.addCyl(cx - Math.sign(cx) * 0.22, beamY - 0.32, D / 2 + 0.96, 0.10, 0.09, 0.52, 6, 'corn');
      });
    }
    if (hasFlags && hasAwning) {
      if (hasSign) {
        b0.addBox(-W * 0.34, beamY - 0.18, D / 2 + 1.30, 1.75, 0.30, 0.03, 'flags', 0.08, 0, 0);
        b0.addBox(W * 0.34, beamY - 0.18, D / 2 + 1.30, 1.75, 0.30, 0.03, 'flags', 0.08, 0, 0);
      } else {
        b0.addBox(0, beamY - 0.18, D / 2 + 1.30, W * 0.78, 0.32, 0.03, 'flags', 0.08, 0, 0);
      }
    }
    // Marigold flower pots & brass/clay water jars (gagri)
    [-W * 0.36, W * 0.36].forEach((px) => {
      b0.addCyl(px, plinthH + 0.22, D / 2 + 0.24, 0.25, 0.17, 0.42, 7, 'pots', [0, 0.5, 1, 1]);
      b0.addSphere(px, plinthH + 0.50, D / 2 + 0.24, 0.28, 6, 4, 0.78, 'pots', [0, 0, 1, 0.5]);
    });
    [-1.45, 1.48].forEach((jx) => {
      b0.addSphere(jx, plinthH + 0.22, D / 2 + 0.22, 0.21, 7, 5, 1.05, 'pots', [0, 0.5, 1, 1]);
      b0.addCyl(jx, plinthH + 0.45, D / 2 + 0.22, 0.11, 0.08, 0.11, 6, 'pots', [0, 0.5, 1, 1]);
    });

    // Upper floors (1..floors-1) with wrap-around cornices, side windows & centerpiece projecting Sanjhya!
    let curY = beamY;
    for (let fl = 1; fl < floors; fl++) {
      const shrink = (fl - 1) * 0.08;
      const fw = W - shrink, fd = D - shrink;
      const fh = fl === floors - 1 ? floorH - 0.18 : floorH;
      const midY = curY + fh / 2;

      b0.addBox(0, midY, 0, fw, fh, fd, 'brick');
      b0.addBox(0, curY + 0.08, 0, fw + 0.24, 0.18, fd + 0.24, 'wood');
      b0.addBox(0, curY + fh - 0.06, 0, fw + 0.24, 0.18, fd + 0.24, 'wood');
      b1.addBox(0, midY, 0, fw, fh, fd, 'brick');

      if (fl === sanjhyaFloor) {
        // Grand projecting 3-bay latticed Sanjhya window
        const sw = Math.min(3.45, fw * 0.56);
        b0.addBox(0, midY + 0.04, fd / 2 + 0.26, sw, Math.min(1.88, fh * 0.72), 0.54, 'wood', 0, 0, 0, ['wood', 'wood', 'wood', 'wood', 'sanjhya', 'wood']);
        b0.addBox(0, midY + Math.min(0.98, fh * 0.38), fd / 2 + 0.38, sw + 0.26, 0.18, 0.64, 'wood');
        b0.addBox(0, midY - Math.min(0.92, fh * 0.34), fd / 2 + 0.34, sw + 0.22, 0.16, 0.58, 'wood');
        b1.addBox(0, midY + 0.04, fd / 2 + 0.22, sw, Math.min(1.88, fh * 0.72), 0.44, 'sanjhya');
        // 2 small flanking lattice windows
        const flank = fw * 0.37;
        [-flank, flank].forEach((wx) => {
          b0.addBox(wx, midY + 0.04, fd / 2 + 0.08, 0.92, 1.14, 0.18, 'wood', 0, 0, 0, ['wood', 'wood', 'wood', 'wood', 'window', 'wood']);
        });
      } else {
        // 3 carved Tikhi Jhya windows with ornate Torana crests
        const spacing = fw * 0.31;
        [-spacing, 0, spacing].forEach((wx) => {
          b0.addBox(wx, midY + 0.02, fd / 2 + 0.14, 1.2, Math.min(1.52, fh * 0.62), 0.22, 'wood', 0, 0, 0, ['wood', 'wood', 'wood', 'wood', 'window', 'wood']);
          b0.addBox(wx, midY - Math.min(0.76, fh * 0.30), fd / 2 + 0.25, 1.32, 0.14, 0.26, 'wood');
          b1.addBox(wx, midY + 0.02, fd / 2 + 0.12, 1.2, Math.min(1.52, fh * 0.62), 0.16, 'window');
        });
      }

      // Side-wall heritage windows for 3/4 street realism
      [-1, 1].forEach((side) => {
        const sx = side * (fw / 2 + 0.08);
        const fOrder = side < 0 ? ['wood', 'window', 'wood', 'wood', 'wood', 'wood'] : ['window', 'wood', 'wood', 'wood', 'wood', 'wood'];
        b0.addBox(sx, midY + 0.02, 0, 0.18, Math.min(1.36, fh * 0.56), 1.14, 'wood', 0, 0, 0, fOrder);
      });

      curY += fh;
    }

    // Steep sloped clay-tile (jhingati) gable roof + wide overhang + struts + red valance + gajur finials!
    const topW = W - Math.max(0, floors - 2) * 0.08;
    const topD = D - Math.max(0, floors - 2) * 0.08;
    addSlopedGableRoof(b0, curY - 0.1, topW, topD, roofH, 1.22, 0.52);
    b0.addBox(0, curY - 0.24, topD / 2 + 1.14, topW + 0.96, 0.26, 0.05, 'valance');
    [-topW * 0.40, -topW * 0.22, -topW * 0.06, topW * 0.06, topW * 0.22, topW * 0.40].forEach((sx) => {
      b0.addBox(sx, curY - 0.44, topD / 2 + 0.54, 0.14, 1.02, 0.14, 'wood', -0.78, 0, 0);
    });
    if (hasGajur) {
      [-1.1, 0, 1.1].forEach((fx, idx) => {
        const fh = idx === 1 ? 0.68 : 0.44;
        b0.addCyl(fx, curY + roofH + fh * 0.42, 0, 0.04, idx === 1 ? 0.22 : 0.15, fh, 6, 'pots', [0, 0.5, 1, 1]);
      });
    }
    addSlopedGableRoof(b1, curY - 0.1, topW, topD, roofH, 1.12, 0.42);

    // LOD2 ultra-light box + clay roof silhouette
    b2.addBox(0, curY / 2, 0, W, curY, D, 'brick');
    b2.addBox(0, curY + roofH * 0.45, 0, W + 0.8, roofH, D + 1.3, 'roof');

    const lod0 = b0.build(), lod1 = b1.build(), lod2 = b2.build();
    return {
      name: spec.name,
      lod0, lod1, lod2,
      tris: {
        lod0: Math.round(lod0.attributes.position.count / 3),
        lod1: Math.round(lod1.attributes.position.count / 3),
        lod2: Math.round(lod2.attributes.position.count / 3)
      }
    };
  }

  /**
   * Landmark #1: Tiered Newari Pagoda Temple (3 sloped jhingati tiers + carved colonnade + struts + golden gajur!)
   */
  function buildPagodaLODs() {
    const b0 = new AtlasMeshBuilder();
    const b1 = new AtlasMeshBuilder();
    const b2 = new AtlasMeshBuilder();

    // 3-stepped Bhaktapur stone plinth
    [[9.6, 0.75], [8.0, 0.68], [6.4, 0.62]].forEach(([w, h], idx) => {
      const y = idx * 0.68 + h / 2;
      b0.addBox(0, y, 0, w, h, w, 'stone');
      if (idx < 2) b1.addBox(0, y, 0, w, h, w, 'stone');
    });
    const baseY = 2.04;
    const tiers = [
      { w: 5.2, h: 3.1, overhang: 1.5, pitch: 1.35 },
      { w: 4.0, h: 2.3, overhang: 1.3, pitch: 1.15 },
      { w: 2.8, h: 1.9, overhang: 1.1, pitch: 1.05 }
    ];
    let curY = baseY;
    tiers.forEach((t, ti) => {
      b0.addBox(0, curY + t.h / 2, 0, t.w, t.h, t.w, 'brick');
      b1.addBox(0, curY + t.h / 2, 0, t.w, t.h, t.w, 'brick');
      if (ti === 0) {
        // Carved sanctum door + flanking wooden pillars on front
        b0.addBox(0, curY + 1.25, t.w / 2 + 0.14, 1.8, 2.35, 0.22, 'wood', 0, 0, 0, ['wood', 'wood', 'wood', 'wood', 'door', 'wood']);
        [-2.35, -1.25, 1.25, 2.35].forEach((px) => b0.addBox(px, curY + 1.4, t.w / 2 + 0.55, 0.26, 2.8, 0.26, 'wood'));
      } else {
        b0.addBox(0, curY + t.h * 0.48, t.w / 2 + 0.12, 1.2, 1.2, 0.18, 'wood', 0, 0, 0, ['wood', 'wood', 'wood', 'wood', 'window', 'wood']);
      }
      // 4-sided sloped jhingati roof pyramid (4-sided cone flattened/wide!)
      const roofW = t.w + t.overhang * 2;
      const g = new THREE.ConeGeometry(roofW * 0.72, t.pitch, 4);
      g.rotateY(Math.PI / 4);
      const m = new THREE.Matrix4().makeTranslation(0, curY + t.h + t.pitch * 0.42, 0);
      b0.pushGeo(g, 'roof', m);
      b1.pushGeo(g, 'roof', m);
      g.dispose();

      // Red festival eave valance + front angled carved struts
      b0.addBox(0, curY + t.h - 0.08, roofW / 2 - 0.06, roofW - 0.1, 0.22, 0.06, 'valance');
      [-t.w * 0.35, 0, t.w * 0.35].forEach((sx) => {
        b0.addBox(sx, curY + t.h - 0.42, t.w / 2 + 0.55, 0.14, 0.95, 0.14, 'wood', -0.78, 0, 0);
      });
      curY += t.h + 0.5;
    });
    // Golden brass Gajur pinnacle spire
    b0.addCyl(0, curY + 1.85, 0, 0.06, 0.42, 2.1, 8, 'corn');
    b0.addSphere(0, curY + 0.92, 0, 0.44, 8, 6, 1.0, 'corn');
    b1.addCyl(0, curY + 1.6, 0, 0.08, 0.42, 2.1, 6, 'corn');

    b2.addBox(0, 3.0, 0, 6.2, 6.0, 6.2, 'brick');
    const c2 = new THREE.ConeGeometry(5.6, 5.2, 4); c2.rotateY(Math.PI / 4);
    b2.pushGeo(c2, 'roof', new THREE.Matrix4().makeTranslation(0, 8.2, 0)); c2.dispose();

    const lod0 = b0.build(), lod1 = b1.build(), lod2 = b2.build();
    return {
      name: 'Newari Pagoda Temple',
      lod0, lod1, lod2,
      tris: {
        lod0: Math.round(lod0.attributes.position.count / 3),
        lod1: Math.round(lod1.attributes.position.count / 3),
        lod2: Math.round(lod2.attributes.position.count / 3)
      }
    };
  }

  /**
   * Landmark #2: Pati (Traditional Open Newari Rest House / Phalcha!)
   */
  function buildPatiLODs() {
    const W = 7.4, D = 3.8;
    const b0 = new AtlasMeshBuilder();
    const b1 = new AtlasMeshBuilder();
    const b2 = new AtlasMeshBuilder();

    // Raised stone plinth + central entrance step
    b0.addBox(0, 0.36, 0, W + 0.4, 0.72, D + 0.4, 'stone');
    b0.addBox(0, 0.16, D / 2 + 0.36, 2.4, 0.32, 0.38, 'stone');
    b1.addBox(0, 0.36, 0, W + 0.3, 0.72, D + 0.3, 'stone');

    // Rear red-orange brick screen wall + built-in resting wooden bench
    b0.addBox(0, 2.1, -D / 2 + 0.24, W, 2.8, 0.42, 'brick');
    b0.addBox(0, 1.15, -D / 2 + 0.72, W - 0.8, 0.18, 0.72, 'wood'); // sitting bench!
    b0.addBox(0, 2.15, -D / 2 + 0.48, 1.35, 1.25, 0.14, 'wood', 0, 0, 0, ['wood', 'wood', 'wood', 'wood', 'window', 'wood']);
    b1.addBox(0, 2.1, -D / 2 + 0.24, W, 2.8, 0.42, 'brick');

    // Open wooden colonnade (4 front + 2 rear corner pillars + carved beam)
    [-3.2, -1.08, 1.08, 3.2].forEach((px) => {
      b0.addBox(px, 2.12, D / 2 - 0.28, 0.26, 2.85, 0.26, 'wood');
      b0.addBox(px, 3.42, D / 2 - 0.28, 0.42, 0.22, 0.38, 'wood');
      b1.addBox(px, 2.12, D / 2 - 0.28, 0.24, 2.85, 0.24, 'wood');
    });
    b0.addBox(0, 3.55, D / 2 - 0.28, W + 0.2, 0.28, 0.44, 'wood');

    // Wide overhanging sloped jhingati gable roof + 4 carved struts + valance + prayer flags + pots!
    addSlopedGableRoof(b0, 3.55, W, D, 1.75, 1.15, 0.65);
    b0.addBox(0, 3.42, D / 2 + 1.06, W + 1.1, 0.24, 0.05, 'valance');
    b0.addBox(0, 3.24, D / 2 + 0.66, 5.4, 0.30, 0.03, 'flags', 0.08, 0, 0);
    [-2.4, -0.8, 0.8, 2.4].forEach((sx) => {
      b0.addBox(sx, 3.26, D / 2 + 0.35, 0.14, 0.96, 0.14, 'wood', -0.78, 0, 0);
    });
    // Marigold pot + clay water jar (gagri) for weary travelers
    b0.addCyl(-2.8, 0.94, D / 2 - 0.08, 0.24, 0.16, 0.42, 7, 'pots', [0, 0.5, 1, 1]);
    b0.addSphere(-2.8, 1.22, D / 2 - 0.08, 0.26, 6, 4, 0.78, 'pots', [0, 0, 1, 0.5]);
    b0.addSphere(2.8, 0.94, D / 2 - 0.08, 0.22, 7, 5, 1.05, 'pots', [0, 0.5, 1, 1]);
    addSlopedGableRoof(b1, 3.55, W, D, 1.75, 1.0, 0.55);

    b2.addBox(0, 1.9, 0, W, 3.6, D, 'brick');
    b2.addBox(0, 4.4, 0, W + 0.9, 1.6, D + 1.2, 'roof');

    const lod0 = b0.build(), lod1 = b1.build(), lod2 = b2.build();
    return {
      name: 'Newari Pati Rest House',
      lod0, lod1, lod2,
      tris: {
        lod0: Math.round(lod0.attributes.position.count / 3),
        lod1: Math.round(lod1.attributes.position.count / 3),
        lod2: Math.round(lod2.attributes.position.count / 3)
      }
    };
  }

  function getArchitectureKit() {
    if (cachedKit) return cachedKit;
    const atlas = getSharedAtlas();
    // Lightweight tinted material clones sharing the EXACT SAME 1024x1024 atlas textures (0 extra VRAM, immune to r128 instanceColor blackouts!)
    const variantTints = [0xffffff, 0xffdfc2, 0xebcfc2, 0xfff0df, 0xe8c7b8];
    const houses = HOUSE_VARIANTS.map((spec, idx) => {
      const h = buildHouseVariantLODs(spec);
      const m = atlas.material.clone();
      m.color.setHex(variantTints[idx % variantTints.length]);
      m.userData.shared = true;
      h.material = m;
      return h;
    });
    const pagoda = buildPagodaLODs();
    pagoda.material = atlas.material;
    const pati = buildPatiLODs();
    pati.material = atlas.material;
    cachedKit = { atlas, houses, pagoda, pati };
    return cachedKit;
  }

  /**
   * Creates an InstancedMesh 3-LOD runtime group from a list of { matrix, color, pos } placements.
   */
  function createInstancedLODBatch(assetDef, placements, material, options = {}) {
    if (!placements.length) return null;
    const count = placements.length;
    const makeInst = (geo, castShadow) => {
      const inst = new THREE.InstancedMesh(geo, material, count);
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      inst.frustumCulled = false;
      inst.castShadow = castShadow;
      inst.receiveShadow = true;
      inst.count = 0;
      return inst;
    };
    const m0 = makeInst(assetDef.lod0, true);
    const m1 = makeInst(assetDef.lod1, false);
    const m2 = makeInst(assetDef.lod2, false);
    const group = new THREE.Group();
    group.add(m0, m1, m2);

    return {
      name: assetDef.name,
      group,
      m0, m1, m2,
      placements,
      d0Sq: (options.d0 || 64) ** 2,
      d1Sq: (options.d1 || 140) ** 2,
      d2Sq: (options.d2 || 270) ** 2,
      update(focusPos) {
        let c0 = 0, c1 = 0, c2 = 0;
        const fx = focusPos.x, fz = focusPos.z;
        for (let i = 0; i < placements.length; i++) {
          const pl = placements[i];
          const dx = pl.pos.x - fx, dz = pl.pos.z - fz;
          const dSq = dx * dx + dz * dz;
          if (dSq < this.d0Sq) {
            m0.setMatrixAt(c0++, pl.matrix);
          } else if (dSq < this.d1Sq) {
            m1.setMatrixAt(c1++, pl.matrix);
          } else if (dSq < this.d2Sq) {
            m2.setMatrixAt(c2++, pl.matrix);
          }
        }
        m0.count = c0; m1.count = c1; m2.count = c2;
        if (c0 > 0) m0.instanceMatrix.needsUpdate = true;
        if (c1 > 0) m1.instanceMatrix.needsUpdate = true;
        if (c2 > 0) m2.instanceMatrix.needsUpdate = true;
      }
    };
  }

  // Backward-compatible prototype helpers
  function buildNewariHouseLODs() {
    const kit = getArchitectureKit();
    const h = kit.houses[0];
    return {
      lod0Geo: h.lod0, lod1Geo: h.lod1, lod2Geo: h.lod2, material: kit.atlas.material,
      stats: { lod0Tris: h.tris.lod0, lod1Tris: h.tris.lod1, lod2Tris: h.tris.lod2, atlasSize: ATLAS_SIZE }
    };
  }

  function createNewariHouseLODObject() {
    const data = buildNewariHouseLODs();
    const lod = new THREE.LOD();
    const m0 = new THREE.Mesh(data.lod0Geo, data.material); m0.castShadow = true; m0.receiveShadow = true;
    const m1 = new THREE.Mesh(data.lod1Geo, data.material); m1.receiveShadow = true;
    const m2 = new THREE.Mesh(data.lod2Geo, data.material);
    lod.addLevel(m0, 0); lod.addLevel(m1, 55); lod.addLevel(m2, 125);
    lod.userData = { kind: 'newari-house-proto', stats: data.stats };
    return lod;
  }

  function getKitStats() {
    const kit = getArchitectureKit();
    return {
      atlasSize: ATLAS_SIZE,
      houses: kit.houses.map((h) => ({ name: h.name, ...h.tris })),
      pagoda: { name: kit.pagoda.name, ...kit.pagoda.tris },
      pati: { name: kit.pati.name, ...kit.pati.tris }
    };
  }

  global.NewariHouse = {
    ATLAS_SIZE,
    getSharedAtlas,
    getArchitectureKit,
    createInstancedLODBatch,
    buildNewariHouseLODs,
    createNewariHouseLODObject,
    getKitStats
  };
})(window);
