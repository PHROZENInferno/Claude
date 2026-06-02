// gfx/enemy-gfx.js
(function (global) {
  "use strict";
  const core = global.BCBGfxCore || {};
  const clamp01 = core.clamp01 || ((value) => Math.max(0, Math.min(1, Number(value) || 0)));
  const rgbaSafe = core.rgbaSafe || ((r, g, b, a) => `rgba(${r|0},${g|0},${b|0},${Math.max(0, Math.min(1, Number(a) || 0))})`);
  const getLayoutSizeFromContext = core.getLayoutSizeFromContext || (() => ({ w: 960, h: 600 }));
  const resolveLoadedImage = core.resolveLoadedImage || ((img) => img && img.complete && img.naturalWidth > 0 ? img : null);
  const getCachedCanvas = core.getCachedCanvas || ((w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; });
  const getEventBannerCanvas = core.getEventBannerCanvas;
  const pickFlameProjectileFrame = core.pickFlameProjectileFrame || (() => "flame1");
  const pickNaniteProjectileFrame = core.pickNaniteProjectileFrame || (() => "bens1");
  const getFlameSprite = core.getFlameSprite;
  const getBestPodSprite = core.getBestPodSprite || (() => null);
  const getPlayerPodVisualOffsetY = core.getPlayerPodVisualOffsetY || (() => -10);
  const getPlayerPodFxOffsetY = core.getPlayerPodFxOffsetY || (() => -12);
  const drawSoapShieldBubble = core.drawSoapShieldBubble || (() => undefined);

  const ENEMY_FACING_ANGLE = Object.freeze({
    R: 0,
    U: Math.PI * 0.5,
    L: Math.PI,
    O: -Math.PI * 0.5
  });

  function normalizeEnemyFacingCodes(value) {
    const raw = Array.isArray(value) ? value.join("") : String(value || "U");
    const cleaned = raw.toUpperCase().replace(/[^LROU]/g, "") || "U";
    return Array.from(new Set(cleaned.split("")));
  }

  function pickEnemyMotionFacing(enemy) {
    const vx = Number(enemy?.vx || 0);
    const vy = Number(enemy?.vy || 0);
    const ax = Math.abs(vx);
    const ay = Math.abs(vy);
    if (ax >= Math.max(4, ay * 0.72)) return vx < 0 ? "L" : "R";
    if (ay >= 4) return vy < 0 ? "O" : "U";
    if (enemy?.spawnSide === "left") return "R";
    if (enemy?.spawnSide === "right") return "L";
    return "U";
  }

  function applyEnemyFacingTransform(ctx, enemy) {
    const target = pickEnemyMotionFacing(enemy);
    const codes = normalizeEnemyFacingCodes(enemy?.assetFacingCodes || enemy?.assetFacing || enemy?.assetFacingPrimary || "U");
    if (codes.includes(target)) return;
    const native = codes[0] || "U";
    if ((native === "L" && target === "R") || (native === "R" && target === "L")) {
      ctx.scale(-1, 1);
      return;
    }
    if ((native === "O" && target === "U") || (native === "U" && target === "O")) {
      ctx.scale(1, -1);
      return;
    }
    const nativeAngle = ENEMY_FACING_ANGLE[native] ?? ENEMY_FACING_ANGLE.U;
    const targetAngle = ENEMY_FACING_ANGLE[target] ?? ENEMY_FACING_ANGLE.U;
    ctx.rotate(targetAngle - nativeAngle);
  }

  /**
   * ===========================================================================
   * ENEMIES
   * ===========================================================================
   */
  function drawEnemies(ctx, app) {
    const liteRender = global.BCBSDCPerformanceMode?.isLiteRender?.(app) === true;
    const pickBossSprite = (enemy) => {
      const sprites = enemy?.bossSprites;
      if (!sprites) return enemy?.spriteKey || null;
      const selectFrame = (arr, speed = 7) => {
        if (!Array.isArray(arr) || !arr.length) return null;
        const idx = Math.floor((enemy.age || 0) * speed) % arr.length;
        return arr[idx] || null;
      };
      if (enemy.isDying) return selectFrame(sprites.dead, 5) || selectFrame(sprites.damage, 5) || selectFrame(sprites.idle, 4);
      if ((enemy.hurtTimer || 0) > 0) return selectFrame(sprites.damage, 9) || selectFrame(sprites.idle, 6);
      return selectFrame(sprites.idle, 6) || enemy?.spriteKey || null;
    };
    (app.combat?.enemies || []).forEach((enemy) => {
      // Schaltstelle: Enemy-Grundgröße.
      const r = (enemy.size || 16) * 2;
      const pickEnemySprite = (enemy) => {
        if (enemy?.isBoss) return pickBossSprite(enemy);
        const frames = Array.isArray(enemy?.spriteFrames) ? enemy.spriteFrames.filter(Boolean) : [];
        if (!frames.length) return enemy?.spriteKey;
        const speed = enemy.behavior === "fastFly" ? 11 : enemy.behavior === "screenFly" ? 8 : 6;
        return frames[Math.floor((enemy.age || 0) * speed) % frames.length] || enemy.spriteKey;
      };
      const enemySpriteKey = pickEnemySprite(enemy);
      const sprite = app.assets?.[enemySpriteKey] || app.assets?.[enemy.spriteKey];

      ctx.save();

      if (enemy.behavior === "silkDescend") {
        ctx.globalAlpha = 0.42;
        ctx.strokeStyle = "rgba(230,255,255,0.72)";
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(enemy.anchorX || enemy.x || 0, app.layout?.playRect?.y || 0);
        ctx.lineTo(enemy.x || 0, (enemy.y || 0) - r * 0.22);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.translate(enemy.x || 0, enemy.y || 0);

      if (!liteRender && (enemy.behavior === "screenFly" || enemy.behavior === "fastFly" || enemy.behavior === "glide")) {
        const wing = 0.45 + 0.35 * Math.sin((enemy.age || 0) * (enemy.behavior === "fastFly" ? 22 : 15));
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = enemy.behavior === "glide" ? 0.18 : 0.28;
        ctx.fillStyle = enemy.color || "#9ad0ff";
        ctx.beginPath();
        ctx.ellipse(-r * 0.24, -r * 0.08, r * 0.18, r * (0.16 + wing * 0.08), -0.55, 0, Math.PI * 2);
        ctx.ellipse(r * 0.24, -r * 0.08, r * 0.18, r * (0.16 + wing * 0.08), 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!liteRender && enemy.behavior === "heavyClusterFall") {
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.strokeStyle = enemy.color || "#d8b06a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (!liteRender && enemy.behavior === "glide") {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = "rgba(255,255,255,0.88)";
        for (let i = 0; i < 5; i += 1) {
          const a = i * Math.PI * 0.4 + (enemy.age || 0) * 0.7;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.14, r * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (sprite?.complete && sprite.naturalWidth > 0 && sprite.naturalHeight > 0) {
        /**
         * ------------------------------------------------------------
         * SPRITE COLOR MATCHING / SCENE INTEGRATION
         * ------------------------------------------------------------
         * Ziel:
         * - Sprites optisch an Hintergrund angleichen
         * - weniger „draufgeklebt“
         * 1.9.8:6: Sprite wird vor dem Zeichnen an Kopf-/Maul-Ausrichtung
         * gegen die aktuelle Bewegungsrichtung korrigiert, damit Gegner nicht
         * rückwärts fliegen.
         **/
        ctx.save();
        applyEnemyFacingTransform(ctx, enemy);
        if (CONFIG.SPRITE_FILTER_ENABLED && !liteRender && global.BCBSDCPerformanceMode?.disableSpriteFilter?.(app) !== true) {
          ctx.filter = `
            saturate(${CONFIG.SPRITE_SATURATION || 1.05})
            contrast(${CONFIG.SPRITE_CONTRAST || 1.08})
            brightness(${CONFIG.SPRITE_BRIGHTNESS || 0.98})
          `;
        }
        if (!global.BCBSDCSpriteAtlas?.drawAsset(ctx, app, sprite, enemySpriteKey, -r * 0.5, -r * 0.5, r, r)) {
          ctx.drawImage(sprite, -r * 0.5, -r * 0.5, r, r);
        }
        ctx.restore();
      } else {
        ctx.fillStyle = enemy.color || "#ff4d4d";
        ctx.shadowColor = enemy.color || "#ff4d4d";
        ctx.shadowBlur = liteRender ? 0 : 10;

        ctx.beginPath();
        ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (enemy?.isBoss) {
        const hpMax = Math.max(1, Number(enemy.hpMax || 1));
        const hp = Math.max(0, Math.min(hpMax, Number(enemy.hp || 0)));
        const hpRatio = hp / hpMax;
        const barW = Math.max(42, r * 0.75);
        const barH = Math.max(5, r * 0.08);
        const x = (enemy.x || 0) - barW * 0.5;
        const y = (enemy.y || 0) - r * 0.72;
        ctx.save();
        ctx.fillStyle = "rgba(8,12,20,0.76)";
        ctx.fillRect(x, y, barW, barH);
        const grad = ctx.createLinearGradient(x, y, x + barW, y);
        grad.addColorStop(0, "#ff6258");
        grad.addColorStop(0.55, "#ffb14d");
        grad.addColorStop(1, "#fff2b0");
        ctx.fillStyle = grad;
        ctx.fillRect(x + 1, y + 1, Math.max(0, (barW - 2) * hpRatio), Math.max(1, barH - 2));
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, barW, barH);
        ctx.restore();
      }
    });
  }


  global.BCBEnemyGfx = Object.freeze({ draw: drawEnemies, drawEnemies });

  global.BCBGfxRefresh?.();
})(window);
