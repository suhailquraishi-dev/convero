/**
 * Convero image benchmark harness. Reproducible: paste into the DevTools console of any page
 * (or run through a browser automation tool) and it returns JSON. Nothing is uploaded or stored.
 *
 * Test images are generated from a seeded pseudo-random generator, so every run draws the same pixels:
 *  - "photo": smooth gradients, soft blobs and fine grain, standing in for a photograph;
 *  - "graphic": flat shapes, hard edges and text, like a logo or diagram;
 *  - "screenshot": a light UI layout with many lines of small text.
 * Encoding uses the browser's canvas encoder (canvas.toBlob), the same path Convero's image engine uses
 * (src/lib/engines/image-core.ts). The target-size search copies that file's binary search on quality.
 */
(async () => {
  const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  function draw(kind, w, h) {
    const c = canvas(w, h);
    const x = c.getContext("2d");
    const r = seeded(kind === "photo" ? 7 : kind === "graphic" ? 11 : 13);
    if (kind === "photo") {
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#5b7fa6"); g.addColorStop(0.5, "#d9b38c"); g.addColorStop(1, "#3d5a3a");
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        const rg = x.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, (0.05 + r() * 0.25) * w);
        rg.addColorStop(0, `hsla(${r() * 360},50%,${30 + r() * 40}%,0.55)`); rg.addColorStop(1, "hsla(0,0%,50%,0)");
        x.fillStyle = rg; x.fillRect(0, 0, w, h);
      }
      const img = x.getImageData(0, 0, w, h);
      for (let i = 0; i < img.data.length; i += 4) {
        const n = (r() - 0.5) * 28;
        img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
      }
      x.putImageData(img, 0, 0);
    } else if (kind === "graphic") {
      x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h);
      const palette = ["#1f3a93", "#e74c3c", "#f1c40f", "#27ae60", "#111111"];
      for (let i = 0; i < 40; i++) {
        x.fillStyle = palette[Math.floor(r() * palette.length)];
        if (r() < 0.5) x.fillRect(r() * w, r() * h, r() * w * 0.3, r() * h * 0.3);
        else { x.beginPath(); x.arc(r() * w, r() * h, r() * w * 0.12, 0, Math.PI * 2); x.fill(); }
      }
      x.fillStyle = "#111"; x.font = `bold ${Math.round(h / 10)}px sans-serif`; x.fillText("Convero 2026", w * 0.08, h * 0.9);
    } else {
      x.fillStyle = "#f6f7f9"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#ffffff"; x.fillRect(w * 0.2, h * 0.08, w * 0.75, h * 0.88);
      x.fillStyle = "#1d2433"; x.fillRect(0, 0, w, h * 0.06); x.fillRect(0, 0, w * 0.18, h);
      x.font = `${Math.max(11, Math.round(h / 60))}px sans-serif`;
      const words = "convert compress resize merge split rotate extract image pdf audio data archive browser local file".split(" ");
      for (let y = h * 0.13; y < h * 0.93; y += h / 40) {
        let line = ""; while (line.length < 90) line += words[Math.floor(r() * words.length)] + " ";
        x.fillStyle = r() < 0.1 ? "#2563eb" : "#333a46"; x.fillText(line, w * 0.23, y);
      }
    }
    return c;
  }

  const encode = (c, type, q) => new Promise((res) => c.toBlob(res, type, q));

  /** Peak signal-to-noise ratio of a decoded encoding against the original pixels, in dB. */
  async function psnr(orig, blob) {
    const bmp = await createImageBitmap(blob);
    const c = canvas(orig.width, orig.height);
    const x = c.getContext("2d"); x.drawImage(bmp, 0, 0);
    const a = orig.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    const b = x.getImageData(0, 0, c.width, c.height).data;
    let se = 0, n = 0;
    for (let i = 0; i < a.length; i += 4) for (let k = 0; k < 3; k++) { const d = a[i + k] - b[i + k]; se += d * d; n++; }
    const mse = se / n;
    return mse === 0 ? Infinity : +(10 * Math.log10((255 * 255) / mse)).toFixed(2);
  }

  async function timed(fn) { const t = performance.now(); const v = await fn(); return [v, +(performance.now() - t).toFixed(1)]; }

  const env = { userAgent: navigator.userAgent, hardwareConcurrency: navigator.hardwareConcurrency, date: new Date().toISOString() };

  // Study 1: the same image as PNG, JPG and WebP.
  const study1 = [];
  for (const kind of ["photo", "graphic", "screenshot"]) {
    const c = draw(kind, 1920, 1080);
    for (const [fmt, type, q] of [["PNG", "image/png", undefined], ["JPG q90", "image/jpeg", 0.9], ["JPG q75", "image/jpeg", 0.75], ["WebP q90", "image/webp", 0.9], ["WebP q75", "image/webp", 0.75]]) {
      const [blob, ms] = await timed(() => encode(c, type, q));
      study1.push({ image: kind, size: "1920x1080", format: fmt, bytes: blob.size, kb: +(blob.size / 1024).toFixed(1), encodeMs: ms, psnr: await psnr(c, blob) });
    }
  }

  // Study 2: quality setting against size and PSNR, photo image.
  const study2 = [];
  const photo = draw("photo", 1920, 1080);
  for (const type of ["image/jpeg", "image/webp"]) for (const q of [0.1, 0.3, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]) {
    const blob = await encode(photo, type, q);
    study2.push({ format: type === "image/jpeg" ? "JPG" : "WebP", quality: Math.round(q * 100), kb: +(blob.size / 1024).toFixed(1), psnr: await psnr(photo, blob) });
  }

  // Study 3: Convero's target-size search (8-step binary search on quality, from quality 90).
  async function toTarget(c, type, kb) {
    const limit = kb * 1024;
    let blob = await encode(c, type, 0.9);
    let q = 0.9;
    if (blob.size > limit) {
      let lo = 0.02, hi = 0.9, best = null, bestQ = null;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        const cand = await encode(c, type, mid);
        if (cand.size <= limit) { best = cand; bestQ = mid; lo = mid; } else hi = mid;
      }
      blob = best ?? (await encode(c, type, 0.02)); q = best ? bestQ : 0.02;
    }
    return { blob, q };
  }
  const study3 = [];
  for (const [w, h] of [[1920, 1080], [4000, 3000]]) {
    const c = draw("photo", w, h);
    for (const kb of [20, 50, 100, 200, 500]) {
      const [{ blob, q }, ms] = await timed(() => toTarget(c, "image/jpeg", kb));
      study3.push({ size: `${w}x${h}`, targetKB: kb, resultKB: +(blob.size / 1024).toFixed(1), reached: blob.size <= kb * 1024, quality: Math.round(q * 100), psnr: await psnr(c, blob), ms });
    }
  }
  return JSON.stringify({ env, study1, study2, study3 });
})();
