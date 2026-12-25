(function (root) {
  "use strict";

  var SIZE = 256;
  var MAX_DATA_URL_CHARS = 60000;
  var MAX_RULE_CHARS = 70000;
  var PRESET_RE = /^[a-z]{2,24}$/;
  var PHOTO_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;
  var STYLES = [
    { id: "honey", label: "Honey Cyborg" },
    { id: "neon", label: "Neon Cyber" },
    { id: "obsidian", label: "Obsidian Gold" }
  ];

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function isPresetAvatar(value) {
    return typeof value === "string" && PRESET_RE.test(value);
  }

  function isCompactPhotoAvatar(value) {
    return typeof value === "string"
      && value.length >= 32
      && value.length <= MAX_DATA_URL_CHARS
      && PHOTO_RE.test(value);
  }

  function isStoredPhotoAvatar(value) {
    return typeof value === "string"
      && value.length >= 32
      && value.length <= MAX_RULE_CHARS
      && PHOTO_RE.test(value);
  }

  function isValidAvatar(value) {
    return isPresetAvatar(value) || isStoredPhotoAvatar(value);
  }

  function sanitizeStyle(value) {
    var id = String(value || "honey");
    return STYLES.some(function (style) { return style.id === id; }) ? id : "honey";
  }

  function computeCoverCrop(srcW, srcH, zoom, offsetY) {
    var width = Math.max(1, Number(srcW) || 1);
    var height = Math.max(1, Number(srcH) || 1);
    var scale = clamp(Number(zoom) || 1, 1, 3);
    var vertical = clamp(Number(offsetY), 0, 1);
    if (!Number.isFinite(vertical)) vertical = 0.35;
    var crop = Math.min(width, height) / scale;
    var maxX = Math.max(0, width - crop);
    var maxY = Math.max(0, height - crop);
    return {
      sx: maxX / 2,
      sy: maxY * vertical,
      size: crop
    };
  }

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function contrastChannel(value, amount) {
    return clamp((value - 128) * amount + 128, 0, 255);
  }

  function applyCyborgGrade(image, styleId) {
    var data = image.data;
    var style = sanitizeStyle(styleId);
    var i;
    for (i = 0; i < data.length; i += 4) {
      var r = data[i];
      var g = data[i + 1];
      var b = data[i + 2];
      var gray = r * 0.3 + g * 0.5 + b * 0.2;
      if (style === "honey") {
        r = contrastChannel(mix(r, gray, 0.18) * 1.12 + 22, 1.18);
        g = contrastChannel(mix(g, gray, 0.12) * 1.02 + 10, 1.12);
        b = contrastChannel(mix(b, gray, 0.28) * 0.72, 1.16);
      } else if (style === "neon") {
        r = contrastChannel(mix(gray, r, 0.35) * 0.82, 1.22);
        g = contrastChannel(mix(gray, g, 0.55) * 1.05 + 8, 1.18);
        b = contrastChannel(mix(gray, b, 0.7) * 1.18 + 16, 1.2);
      } else {
        r = contrastChannel(mix(gray, r, 0.28) * 0.78 + 8, 1.34);
        g = contrastChannel(mix(gray, g, 0.22) * 0.7, 1.3);
        b = contrastChannel(mix(gray, b, 0.18) * 0.62, 1.28);
      }
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
    return image;
  }

  function setPixel(data, width, height, x, y, rgba) {
    var px = Math.round(x);
    var py = Math.round(y);
    if (px < 0 || py < 0 || px >= width || py >= height) return;
    var i = (py * width + px) * 4;
    var alpha = rgba[3];
    data[i] = mix(data[i], rgba[0], alpha);
    data[i + 1] = mix(data[i + 1], rgba[1], alpha);
    data[i + 2] = mix(data[i + 2], rgba[2], alpha);
  }

  function overlayHoneycomb(image, color, alpha) {
    var width = image.width;
    var height = image.height;
    var data = image.data;
    var size = 14;
    var h = size * Math.sqrt(3);
    var y;
    var x;
    for (y = -h; y < height + h; y += h) {
      for (x = -size; x < width + size; x += size * 1.5) {
        var cx = x + ((Math.round(y / h) % 2) ? size * 0.75 : 0);
        var cy = y;
        var a;
        for (a = 0; a < 6; a += 1) {
          var angle = (Math.PI / 3) * a;
          var next = (Math.PI / 3) * (a + 1);
          var x1 = cx + Math.cos(angle) * size * 0.58;
          var y1 = cy + Math.sin(angle) * size * 0.58;
          var x2 = cx + Math.cos(next) * size * 0.58;
          var y2 = cy + Math.sin(next) * size * 0.58;
          var steps = 8;
          var s;
          for (s = 0; s <= steps; s += 1) {
            var t = s / steps;
            setPixel(data, width, height, mix(x1, x2, t), mix(y1, y2, t), [color[0], color[1], color[2], alpha]);
          }
        }
      }
    }
    return image;
  }

  function paletteFor(styleId) {
    var style = sanitizeStyle(styleId);
    if (style === "neon") {
      return {
        glow: [80, 240, 255],
        metal: [190, 230, 240],
        ring: [90, 230, 255],
        hex: [120, 230, 255]
      };
    }
    if (style === "obsidian") {
      return {
        glow: [255, 196, 72],
        metal: [255, 214, 120],
        ring: [232, 176, 48],
        hex: [212, 160, 23]
      };
    }
    return {
      glow: [255, 196, 64],
      metal: [255, 214, 110],
      ring: [232, 168, 36],
      hex: [224, 168, 37]
    };
  }

  function drawHud(ctx, styleId) {
    var palette = paletteFor(styleId);
    var glow = "rgba(" + palette.glow.join(",") + ",";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow + "0.28)";
    ctx.beginPath();
    ctx.ellipse(128, 102, 82, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = glow + "0.95)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(108, 100, 24, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(108, 100, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(108, 84);
    ctx.lineTo(108, 116);
    ctx.moveTo(88, 100);
    ctx.lineTo(128, 100);
    ctx.stroke();
    ctx.strokeStyle = glow + "0.45)";
    ctx.lineWidth = 1;
    var scan;
    for (scan = 86; scan <= 118; scan += 4) {
      ctx.beginPath();
      ctx.moveTo(52, scan);
      ctx.lineTo(204, scan);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCircuits(ctx, styleId) {
    var palette = paletteFor(styleId);
    ctx.save();
    ctx.strokeStyle = "rgba(" + palette.metal.join(",") + ",0.96)";
    ctx.lineWidth = 2.2;
    ctx.shadowColor = "rgba(" + palette.glow.join(",") + ",0.8)";
    ctx.shadowBlur = 6;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(46, 78);
    ctx.quadraticCurveTo(38, 118, 58, 156);
    ctx.lineTo(74, 168);
    ctx.moveTo(52, 96);
    ctx.lineTo(70, 108);
    ctx.lineTo(66, 128);
    ctx.moveTo(210, 78);
    ctx.quadraticCurveTo(220, 118, 198, 158);
    ctx.lineTo(182, 170);
    ctx.moveTo(204, 98);
    ctx.lineTo(186, 112);
    ctx.stroke();
    ctx.fillStyle = "rgba(" + palette.glow.join(",") + ",0.95)";
    [[46, 78], [74, 168], [70, 108], [210, 78], [182, 170], [186, 112]].forEach(function (pt) {
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawRing(ctx, styleId) {
    var palette = paletteFor(styleId);
    ctx.save();
    ctx.shadowColor = "rgba(" + palette.ring.join(",") + ",0.95)";
    ctx.shadowBlur = 16;
    ctx.strokeStyle = "rgba(" + palette.ring.join(",") + ",0.98)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(128, 128, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function applyObsidianRim(ctx) {
    var gradient = ctx.createRadialGradient(128, 110, 40, 128, 128, 140);
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(0.72, "rgba(0,0,0,0.18)");
    gradient.addColorStop(1, "rgba(232,176,48,0.38)");
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.restore();
  }

  function renderCyborgCanvas(canvas, image, options) {
    var opts = options || {};
    var style = sanitizeStyle(opts.style);
    var crop = computeCoverCrop(image.naturalWidth || image.width, image.naturalHeight || image.height, opts.zoom, opts.offsetY);
    canvas.width = SIZE;
    canvas.height = SIZE;
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(image, crop.sx, crop.sy, crop.size, crop.size, 0, 0, SIZE, SIZE);
    var pixels = ctx.getImageData(0, 0, SIZE, SIZE);
    applyCyborgGrade(pixels, style);
    overlayHoneycomb(pixels, paletteFor(style).hex, style === "obsidian" ? 0.22 : 0.18);
    ctx.putImageData(pixels, 0, 0);
    if (style === "obsidian") applyObsidianRim(ctx);
    drawHud(ctx, style);
    drawCircuits(ctx, style);
    drawRing(ctx, style);
    return canvas;
  }

  function exportCompactDataUrl(canvas) {
    var attempts = [
      { type: "image/webp", quality: 0.82 },
      { type: "image/webp", quality: 0.7 },
      { type: "image/webp", quality: 0.58 },
      { type: "image/webp", quality: 0.46 },
      { type: "image/jpeg", quality: 0.82 },
      { type: "image/jpeg", quality: 0.68 },
      { type: "image/jpeg", quality: 0.54 },
      { type: "image/jpeg", quality: 0.4 },
      { type: "image/jpeg", quality: 0.3 }
    ];
    var i;
    for (i = 0; i < attempts.length; i += 1) {
      var url = canvas.toDataURL(attempts[i].type, attempts[i].quality);
      if (isCompactPhotoAvatar(url)) return url;
    }
    var fallback = canvas.toDataURL("image/jpeg", 0.24);
    return isCompactPhotoAvatar(fallback) ? fallback : "";
  }

  function loadImageFromFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type || "")) {
        reject(new Error("Choose an image file."));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Could not read that photo.")); };
      reader.onload = function () {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(new Error("Could not load that photo.")); };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  root.CyborgAvatar = {
    SIZE: SIZE,
    MAX_DATA_URL_CHARS: MAX_DATA_URL_CHARS,
    MAX_RULE_CHARS: MAX_RULE_CHARS,
    STYLES: STYLES,
    isPresetAvatar: isPresetAvatar,
    isCompactPhotoAvatar: isCompactPhotoAvatar,
    isStoredPhotoAvatar: isStoredPhotoAvatar,
    isValidAvatar: isValidAvatar,
    sanitizeStyle: sanitizeStyle,
    computeCoverCrop: computeCoverCrop,
    applyCyborgGrade: applyCyborgGrade,
    overlayHoneycomb: overlayHoneycomb,
    paletteFor: paletteFor,
    renderCyborgCanvas: renderCyborgCanvas,
    exportCompactDataUrl: exportCompactDataUrl,
    loadImageFromFile: loadImageFromFile
  };
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
