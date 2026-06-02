/**
 * daily-terpmatch.js
 * -----------------------------------------------------------------------------
 * Daily-Terp-Match-Feature: Deckaufbau, Pair-Matching, Guide, Claim und Rendering.
 *
 * Hinweis zur Architektur:
 * Die frühere Daily-Datei war eine IIFE mit gemeinsamem Closure-Scope.
 * Für den Refactor registriert jedes Fachmodul seine Funktionen auf
 * window.BCBSDCDailyCore. Die Funktionen werden in diesem Core-Scope erzeugt,
 * damit bestehende interne Aufrufe ohne API-Bruch funktionieren.
 */
(function attachDailyModule(window) {
  const core = window.BCBSDCDailyCore = window.BCBSDCDailyCore || {};
  // Absichtlich kein strict mode: with(core) bildet den ehemaligen Closure-Scope nach.
  with (core) {
    const TERP_LAYOUT_198 = true;
    core.TERP_LAYOUT_198 = TERP_LAYOUT_198;
    const TERP_CARD_SCALE_198_R3 = 0.86; // legacy smoke marker
    const TERP_CARD_SCALE_198_R7_LANDSCAPE = 0.84;
    const TERP_CARD_SCALE_198_R7_PORTRAIT = 0.80;
    const TERP_ASSET_ALIASES = Object.freeze({
      // Asset-list compatibility: prefer the current asset-pack file names,
      // but keep ASCII aliases for older TerpMatch data exports before the
      // icon fallback is used.
      "kraeuter.png": ["krÑuter.png", "kräuter.png", "kraeuter.png"],
      "kräuter.png": ["krÑuter.png", "kräuter.png", "kraeuter.png"],
      "krÑuter.png": ["krÑuter.png", "kräuter.png", "kraeuter.png"],
      "suess.png": ["suess.png", "süß.png"],
      "süß.png": ["süß.png", "suess.png"],
      "eukalyptus.png": ["eukalyptus.png", "eucalyptol.png"]
    });

    /** @function terpAssetCandidates - returns ordered minigame asset paths before icon fallback. */
    core.terpAssetCandidates = function terpAssetCandidates(src) {
        const raw = String(src || "").trim();
        if (!raw) return [];
        const normalized = raw.replace(/^\.\//, "").replace(/^\.\.\//, "");
        const file = normalized.split(/[\/]/).pop() || normalized;
        const names = TERP_ASSET_ALIASES[file] || [file];
        const out = [];
        const add = (path) => {
          const value = String(path || "").trim();
          if (value && !out.includes(value)) out.push(value);
        };
        if (/^(https?:)?\/\//i.test(raw) || /^data:/i.test(raw)) add(raw);
        if (/^(?:assets\/|\.\.?\/assets\/)/i.test(normalized)) add(normalized.replace(/^\.\//, ""));
        names.forEach((name) => add(`assets/img/minigame/${name}`));
        return out;
      }

    /** @function terpCardImageSrc - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.terpCardImageSrc = function terpCardImageSrc(card) {
        return terpAssetCandidates(card?.img || "")[0] || "";
      }

    /** @function preloadTerpGuideAssets - starts all TerpMatch thumb requests before the guide is painted. */
    core.preloadTerpGuideAssets = function preloadTerpGuideAssets(list = TERP_PAIRS) {
        const pairs = Array.isArray(list) && list.length ? list : (TERP_PAIRS || []);
        for (const pair of pairs) {
          for (const src of [pair?.img?.terp, pair?.img?.note]) {
            for (const candidate of terpAssetCandidates(src)) getCachedImage(candidate);
          }
        }
      }

    // Backward-compatible name for older callers/tests. Icons are only fallback;
    // these requests warm the real Terp/Aroma PNG thumbnails first; icon only as fallback.
    core.preloadTerpGuideThumbs = function preloadTerpGuideThumbs(list = TERP_PAIRS) {
        return preloadTerpGuideAssets(list);
      }

    /** @function getTerpDeckLayout - 1.9.8: centered deck with safe-zone clamping. */
    core.getTerpDeckLayout = function getTerpDeckLayout(app, board, cardCount, portrait) {
      const count = Math.max(1, Math.floor(Number(cardCount || TERP_MATCH_PAIR_COUNT * 2)));

      // 16 Karten: Desktop und Portrait bleiben als 4x4-Block erhalten.
      // 1.9.7: Der Block wird nicht mehr an einem exportierten linken Board-Feld
      // ausgerichtet, sondern an board.centerX/centerY und innerhalb board.bounds geklemmt.
      const cols = 4;
      const rows = Math.ceil(count / cols);
      const safeBoard = board || { x: 0, y: 0, w: 1, h: 1 };
      const minSide = Math.max(1, Math.min(Number(safeBoard.w || 1), Number(safeBoard.h || 1)));
      const gap = Math.max(4, Math.round(minSide * (portrait ? 0.010 : 0.012)));
      const cardAspect = 4 / 3;

      const maxCardW = (safeBoard.w - (cols - 1) * gap) / cols;
      const maxCardH = (safeBoard.h - (rows - 1) * gap) / rows;
      let cardW = Math.floor(Math.min(maxCardW, maxCardH * cardAspect));
      let cardH = Math.floor(cardW / cardAspect);
      if (cardH > maxCardH) {
        cardH = Math.floor(maxCardH);
        cardW = Math.floor(cardH * cardAspect);
      }
      // 1.9.8:7 mobile hardening: desktop remains slightly below the old 86% fit,
      // portrait uses a stricter 80% scale so the 4x4 block no longer crowds
      // the painted mobile frame or the footer controls.
      const activeScale = portrait ? TERP_CARD_SCALE_198_R7_PORTRAIT : TERP_CARD_SCALE_198_R7_LANDSCAPE;
      cardW = Math.max(18, Math.floor(cardW * activeScale));
      cardH = Math.max(14, Math.floor(cardH * activeScale));

      const deckW = cols * cardW + (cols - 1) * gap;
      const deckH = rows * cardH + (rows - 1) * gap;
      const bounds = safeBoard.bounds && Number.isFinite(Number(safeBoard.bounds.w))
        ? safeBoard.bounds
        : safeBoard;
      const centerX = Number.isFinite(Number(safeBoard.centerX)) ? Number(safeBoard.centerX) : safeBoard.x + safeBoard.w * 0.5;
      const centerY = Number.isFinite(Number(safeBoard.centerY)) ? Number(safeBoard.centerY) : safeBoard.y + safeBoard.h * 0.5;
      const minX = Number(bounds.x || 0);
      const minY = Number(bounds.y || 0);
      const maxX = minX + Number(bounds.w || safeBoard.w || deckW) - deckW;
      const maxY = minY + Number(bounds.h || safeBoard.h || deckH) - deckH;
      const clampDeck = (value, min, max) => {
        if (!Number.isFinite(value)) return Math.round(min);
        if (max < min) return Math.round(min + (max - min) * 0.5);
        return Math.round(Math.max(min, Math.min(max, value)));
      };

      return {
        cols,
        rows,
        gap,
        cardW,
        cardH,
        deckW,
        deckH,
        x: clampDeck(centerX - deckW * 0.5, minX, maxX),
        y: clampDeck(centerY - deckH * 0.5, minY, maxY)
      };
    }

    /** @function resetTerp - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.resetTerp = function resetTerp(startNow = true) {
        const deck = [];
        const r = rand(hash(`${playerId()}|${todayKey()}|terpmatch|${Date.now()}`));
        const pairPool = TERP_PAIRS.slice();

        /**
         * Fisher-Yates-Shuffle für die verfügbare Paarliste.
         * Dadurch ist jede neue Runde anders aufgebaut.
         */
        for (let i = pairPool.length - 1; i > 0; i -= 1) {
          const j = Math.floor(r() * (i + 1));
          [pairPool[i], pairPool[j]] = [pairPool[j], pairPool[i]];
        }

        /**
         * Nur so viele Paare nutzen, wie das 4x4-Board aufnehmen soll.
         * TERP_MATCH_PAIR_COUNT = 8 ergibt 16 Karten.
         */
        const activePairs = pairPool.slice(0, TERP_MATCH_PAIR_COUNT);
        preloadTerpGuideAssets(activePairs);

        for (const pair of activePairs) {
          /**
           * Namenskarte:
           * Zeigt den Terpen-Namen und lädt das dazugehörige Terpen-PNG.
           *
           * Beispiel:
           * text: "Ocimen"
           * img:  "ocimen.png"
           */
          deck.push({
            id: `${pair.terp}:name`,
            pair: pair.terp,
            text: pair.terp,
            sub: "Terpen",
            icon: pair.icon,
            img: pair.img?.terp || "",
            matched: false,
            open: false
          });

          /**
           * Aromakarte:
           * Zeigt die Aroma-Note und lädt das dazugehörige Aroma-PNG.
           *
           * Beispiel:
           * text: "Süß"
           * img:  "suess.png"
           */
          deck.push({
            id: `${pair.terp}:note`,
            pair: pair.terp,
            text: pair.note,
            sub: "Aroma",
            icon: pair.icon,
            img: pair.img?.note || "",
            matched: false,
            open: false
          });
        }

        /**
         * Fisher-Yates-Shuffle für das fertige Kartendeck.
         * Danach sind Namen- und Aroma-Karten frei verteilt.
         */
        for (let i = deck.length - 1; i > 0; i -= 1) {
          const j = Math.floor(r() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }

        Object.assign(state.terp, {
          active: startNow,
          timeLeft: TERP_DURATION,
          score: 0,
          matches: 0,
          moves: 0,
          wrong: 0,
          selected: [],
          cards: deck,
          revealTimer: 0,
          finished: false,
          message: startNow ? "Match Terpen-Namen mit dem passenden Aroma." : ""
        });
      }

    /** @function finishTerp - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.finishTerp = function finishTerp() {
        state.terp.active = false;
        state.terp.finished = true;
        const { store, pid, day, data } = profileDay();
        data.terp.best = Math.max(Number(data.terp.best || 0), state.terp.score);
        data.terp.bestMatches = Math.max(Number(data.terp.bestMatches || 0), state.terp.matches);
        data.metrics.terpMatch += state.terp.matches;
        store[pid][day] = data;
        writeStore(store);
        const totalPairs = Math.floor(state.terp.cards.length / 2);
        state.terp.message = `Run beendet: ${state.terp.matches}/${totalPairs} Paare, ${state.terp.score} Punkte.`;
      }

    /** @function terpTier - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.terpTier = function terpTier(score, matches) {
        return tierForModeScore("terpmatch", { score, matches });
      }

    /** @function claimTerpReward - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.claimTerpReward = function claimTerpReward() {
        const { store, pid, day, data } = profileDay();
        const score = Math.max(Number(data.terp.best || 0), state.terp.score);
        const matches = Math.max(Number(data.terp.bestMatches || 0), state.terp.matches);
        const tier = terpTier(score, matches);
        if (!tier || tierRank(data.terp.claimedTier) >= tierRank(tier)) return;
        const reward = tierReward("terpmatch", tier, data.terp.claimedTier);
        if (!reward) return;
        data.terp.claimedTier = tier;
        store[pid][day] = data;
        writeStore(store);
        addPlayerReward(reward);
        state.terp.message = `${reward.label} claimed: ${rewardText(reward)}`;
        toast(state.terp.message, 2200);
        burstFx(0.5, 0.5, 34, "#b388ff");
      }

    /** @function pickTerpCard - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.pickTerpCard = function pickTerpCard(index) {
        if (!state.terp.active || state.terp.revealTimer > 0) return;
        const card = state.terp.cards[index];
        if (!card || card.matched || card.open) return;
        card.open = true;
        state.terp.selected.push(index);
        if (state.terp.selected.length === 2) {
          state.terp.moves += 1;
          const [aIdx, bIdx] = state.terp.selected;
          const a = state.terp.cards[aIdx];
          const b = state.terp.cards[bIdx];
          if (a && b && a.pair === b.pair && a.id !== b.id) {
            a.matched = true;
            b.matched = true;
            state.terp.matches += 1;
            state.terp.score += 150 + Math.ceil(state.terp.timeLeft) + Math.max(0, 60 - state.terp.moves * 3);
            state.terp.selected = [];
            state.terp.message = `Match: ${a.pair} / ${b.text}`;
            burstFx(0.5, 0.5, 18, "#b388ff");
            if (state.terp.matches * 2 >= state.terp.cards.length) finishTerp();
          } else {
            state.terp.wrong += 1;
            state.terp.score = Math.max(0, state.terp.score - 30);
            state.terp.revealTimer = 0.8;
            state.terp.message = "Kein Match – kurz merken, dann weiter.";
          }
        }
      }

    /** @function getTerpRenderLayout - 1.9.8-r4: active render-path layout; smaller centered deck, HUD inside painted frame. */
    core.getTerpRenderLayout = function getTerpRenderLayout(x, y, panelW, panelH, portrait) {
        const sx = (v) => x + panelW * v;
        const sy = (v) => y + panelH * v;
        const sw = (v) => panelW * v;
        const sh = (v) => panelH * v;
        const clamp = (value, min, max) => {
          const lo = Math.min(min, max);
          const hi = Math.max(min, max);
          return Math.max(lo, Math.min(hi, value));
        };

        // 1.9.8:7: portrait HUD is generated inside the painted top frame.
        // The old exported x-values pushed BEST outside the right frame on phones.
        const hudY = sy(portrait ? 0.128 : 0.180);
        const hudH = sh(portrait ? 0.046 : 0.040);
        const portraitHudLabels = ["Zeit", "Score", "Matches", "Moves", "Falsch", "Best"];
        const portraitHudLeft = 0.088;
        const portraitHudRight = 0.914;
        const portraitHudGap = 0.007;
        const portraitHudW = (portraitHudRight - portraitHudLeft - portraitHudGap * (portraitHudLabels.length - 1)) / portraitHudLabels.length;
        const hud = portrait
          ? portraitHudLabels.map((label, index) => ({
              label,
              x: portraitHudLeft + index * (portraitHudW + portraitHudGap),
              w: portraitHudW
            }))
          : [
              { label: "Zeit", x: 820 / 2719, w: 140 / 2719 },
              { label: "Score", x: 1000 / 2719, w: 170 / 2719 },
              { label: "Matches", x: 1210 / 2719, w: 140 / 2719 },
              { label: "Moves", x: 1390 / 2719, w: 140 / 2719 },
              { label: "Falsch", x: 1570 / 2719, w: 140 / 2719 },
              { label: "Best", x: 1750 / 2719, w: 140 / 2719 }
            ];

        const controlH = Math.max(24, Math.min(sh(portrait ? 0.041 : 0.050), panelH * (portrait ? 0.046 : 0.054)));
        const controlW = Math.max(70, Math.min(sw(portrait ? 0.260 : 0.160), panelW * (portrait ? 0.260 : 0.160)));
        const controlGap = Math.max(7, Math.min(24, panelW * (portrait ? 0.022 : 0.040)));
        const totalControlsW = controlW * 3 + controlGap * 2;
        const controlY = sy(portrait ? 0.818 : 0.862);
        const controlX = x + (panelW - totalControlsW) * 0.5;
        const guideH = Math.max(20, Math.min(controlH * 0.58, sh(portrait ? 0.029 : 0.033)));
        const guideTargetY = controlY + controlH + Math.max(5, controlGap * 0.38);
        const guideSafeBottom = y + panelH * (portrait ? 0.914 : 0.962);
        const guideY = Math.min(guideSafeBottom - guideH, guideTargetY);

        const message = {
          x: x + panelW * (portrait ? 0.075 : 0.12),
          y: sy(portrait ? 0.772 : 0.808),
          w: panelW * (portrait ? 0.85 : 0.76),
          h: Math.max(16, sh(portrait ? 0.029 : 0.033))
        };

        // 1.9.8: the card board is centered on the actual visible image.
        // The old desktop export placed the board at x=302/2719, which kept the
        // 4x4 card block visually left-heavy. Center is now exactly panel center;
        // bounds only stop overlap with HUD/message/buttons. Equivalent centered x: x + (panelW - boardW) * 0.5.
        const boardW = sw(portrait ? 0.820 : 0.610);
        const boardH = sh(portrait ? 0.480 : 0.570);
        const boardTopLimit = Math.max(hudY + hudH + sh(portrait ? 0.036 : 0.030), sy(portrait ? 0.206 : 0.205));
        const buttonTop = Math.min(controlY, guideY);
        const boardBottomLimit = Math.min(message.y - sh(portrait ? 0.030 : 0.028), buttonTop - sh(portrait ? 0.064 : 0.070), sy(portrait ? 0.744 : 0.788));
        const centerX = x + panelW * 0.5;
        const centerY = y + panelH * (portrait ? 0.490 : 0.525);
        const minBoardX = x + panelW * (portrait ? 0.050 : 0.060);
        const maxBoardX = x + panelW * (portrait ? 0.950 : 0.940) - boardW;
        const minBoardY = boardTopLimit;
        const maxBoardY = Math.max(minBoardY, boardBottomLimit - boardH);
        const board = {
          x: clamp(centerX - boardW * 0.5, minBoardX, maxBoardX),
          y: clamp(centerY - boardH * 0.5, minBoardY, maxBoardY),
          w: boardW,
          h: Math.max(60, Math.min(boardH, Math.max(60, boardBottomLimit - boardTopLimit))),
          centerX,
          centerY,
          bounds: {
            x: minBoardX,
            y: minBoardY,
            w: Math.max(80, x + panelW * (portrait ? 0.950 : 0.940) - minBoardX),
            h: Math.max(80, boardBottomLimit - minBoardY)
          }
        };

        return {
          hudY,
          hudH,
          hud: hud.map((item) => Object.assign({}, item, { x: sx(item.x), w: sw(item.w), y: hudY, h: hudH })),
          board,
          message,
          controls: {
            back: { x: controlX, y: controlY, w: controlW, h: controlH },
            start: { x: controlX + controlW + controlGap, y: controlY, w: controlW, h: controlH },
            claim: { x: controlX + (controlW + controlGap) * 2, y: controlY, w: controlW, h: controlH },
            guide: { x: controlX + controlW + controlGap, y: guideY, w: controlW, h: guideH }
          },
          guide: {
            w: Math.min(panelW - 28, Math.max(sw(portrait ? 0.90 : 0.84), panelW * (portrait ? 0.88 : 0.78))),
            h: Math.min(panelH - 46, Math.max(sh(portrait ? 0.70 : 0.66), panelH * (portrait ? 0.66 : 0.60)))
          }
        };
      }

    /** @function drawTerpGuideThumb - 1.9.8: guide thumbnails use assets first; icons are fallback only. */
    core.drawTerpGuideThumb = function drawTerpGuideThumb(ctx, src, fallbackIcon, x, y, size) {
        const candidates = terpAssetCandidates(src);
        ctx.save();
        round(ctx, x, y, size, size, Math.max(5, size * 0.18));
        ctx.clip();
        let drawn = false;
        for (const candidate of candidates) {
          if (drawSpriteSafe(ctx, getCachedImage(candidate), x, y, size, size)) { drawn = true; break; }
        }
        if (!drawn) {
          ctx.fillStyle = "rgba(179,136,255,0.16)";
          ctx.fillRect(x, y, size, size);
          ctx.strokeStyle = "rgba(255,255,255,0.22)";
          ctx.strokeRect(x + 1, y + 1, Math.max(1, size - 2), Math.max(1, size - 2));
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `900 ${Math.max(10, Math.floor(size * 0.50))}px Arial`;
          ctx.fillText(String(fallbackIcon || "✦"), x + size * 0.5, y + size * 0.53);
        }
        ctx.restore();
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 1;
        round(ctx, x + 0.5, y + 0.5, Math.max(1, size - 1), Math.max(1, size - 1), Math.max(5, size * 0.18));
        ctx.stroke();
      }

    /** @function drawTerpGuidePopup - 1.9.8: Terp guide content is clipped and row-spaced by popup height, with thumbnail pairs. */
    core.drawTerpGuidePopup = function drawTerpGuidePopup(app, ctx, x, y, panelW, panelH, layout, portrait) {
        const pw = layout.guide.w;
        const ph = layout.guide.h;
        const px = x + (panelW - pw) / 2;
        const py = y + (panelH - ph) / 2;
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.86)";
        round(ctx, px, py, pw, ph, 18); ctx.fill();
        ctx.strokeStyle = "rgba(0,229,255,0.82)";
        ctx.lineWidth = 1.5;
        round(ctx, px, py, pw, ph, 18); ctx.stroke();
        const closeSize = Math.max(28, Math.min(36, ph * 0.09));
        const closeBtn = button(app, "daily:terp:guide:close", "X", px + pw - closeSize - 12, py + 12, closeSize, closeSize, true);
        drawButton(ctx, closeBtn, app.pointer?.hoverId === closeBtn.id);
        const title = window.BCBSDCLanguage?.t?.("daily.terpmatch.guide.title", "Alle 24 Terp-Kombinationen:") || "Alle 24 Terp-Kombinationen:";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = "#d7fff4";
        const titleFont = dailyTextFont(ctx, title, Math.max(40, pw - closeSize - 54), Math.max(11, Math.min(20, ph * 0.065)), 9, "900");
        ctx.font = titleFont;
        ctx.fillText(dailyFitText(ctx, title, Math.max(40, pw - closeSize - 54), titleFont), px + 22, py + 22);

        const body = { x: px + 16, y: py + 58, w: pw - 32, h: ph - 76 };
        ctx.beginPath();
        round(ctx, body.x, body.y, body.w, body.h, 12);
        ctx.clip();
        const list = TERP_PAIRS.slice(0, 24);
        preloadTerpGuideAssets(list);
        const colsGuide = portrait ? (body.w > 560 ? 2 : 1) : (body.w > 900 ? 3 : 2);
        const rowsGuide = Math.ceil(list.length / colsGuide);
        const colGap = Math.max(8, Math.min(18, body.w * 0.018));
        const rowGap = Math.max(4, Math.min(10, body.h * 0.012));
        const colW = Math.max(80, (body.w - colGap * (colsGuide - 1)) / colsGuide);
        const rowH = Math.max(18, (body.h - rowGap * (rowsGuide - 1)) / rowsGuide);
        const thumb = Math.max(24, Math.min(rowH - 2, colW * (portrait ? 0.230 : 0.190), 52));
        const arrowW = Math.max(12, Math.min(20, colW * 0.075));
        const textFont = dailyTextFont(ctx, "Caryophyllen Pfeffer", Math.max(20, colW - thumb * 2 - arrowW - 10), Math.max(7, Math.min(11, rowH * 0.38)), 6, "800");
        ctx.font = textFont;
        ctx.textBaseline = "middle";
        for (let i = 0; i < list.length; i += 1) {
          const p = list[i];
          const col = i % colsGuide;
          const row = Math.floor(i / colsGuide);
          const cellX = body.x + col * (colW + colGap);
          const cellY = body.y + row * (rowH + rowGap);
          if (cellY + rowH > body.y + body.h + 1) break;
          const ty = cellY + (rowH - thumb) * 0.5;
          drawTerpGuideThumb(ctx, p.img?.terp || "", p.icon, cellX, ty, thumb);
          ctx.fillStyle = "rgba(215,255,244,0.86)";
          ctx.textAlign = "center";
          ctx.font = textFont;
          ctx.fillText("↔", cellX + thumb + arrowW * 0.5 + 2, cellY + rowH * 0.5);
          drawTerpGuideThumb(ctx, p.img?.note || "", p.icon, cellX + thumb + arrowW + 4, ty, thumb);
          ctx.textAlign = "left";
          ctx.fillStyle = "#f4fffb";
          const textX = cellX + thumb * 2 + arrowW + 10;
          const textW = Math.max(16, colW - (textX - cellX) - 2);
          ctx.fillText(dailyFitText(ctx, `${p.terp} / ${p.note}`, textW, textFont), textX, cellY + rowH * 0.5);
        }
        ctx.restore();
      }

    /** @function renderTerp - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.renderTerp = function renderTerp(app, ctx, x, y, panelW, panelH, t) {
        const { data } = profileDay();
        const layoutW = Number(app?.renderer?.layoutWidth || ctx.canvas.width || panelW);
        const layoutH = Number(app?.renderer?.layoutHeight || ctx.canvas.height || panelH);
        const portrait = layoutH > layoutW;
        const totalPairs = Math.floor(state.terp.cards.length / 2) || TERP_MATCH_PAIR_COUNT;

        const skin = getCachedImage(portrait ? TERP_SKIN_PORTRAIT : TERP_SKIN_LANDSCAPE);
        if (!drawSpriteSafe(ctx, skin, x, y, panelW, panelH)) {
          const fallbackSkin = getCachedImage(TERP_SKIN_BG);
          if (!drawSpriteSafe(ctx, fallbackSkin, x, y, panelW, panelH)) drawArena(ctx, { x, y, w: panelW, h: panelH }, t, "#b388ff");
        }

        const layout = getTerpRenderLayout(x, y, panelW, panelH, portrait);
        // Keep TerpMatch guide thumbnails warm while the screen is visible. The
        // guide uses the PNG thumbs first; icons are only a true missing-asset fallback.
        preloadTerpGuideThumbs();
        const values = {
          "Zeit": `${Math.ceil(state.terp.timeLeft)}s`,
          "Score": `${state.terp.score}`,
          "Matches": `${state.terp.matches}/${totalPairs}`,
          "Moves": `${state.terp.moves}`,
          "Falsch": `${state.terp.wrong}`,
          "Best": `${data.terp.best || 0}`
        };

        for (const item of layout.hud) {
          const r = dailyHudRect(app, `daily:terp:hud:${item.label}`, `Terp ${item.label}`, item.x, item.y, item.w, item.h);
          ctx.save();
          round(ctx, r.x + 1, r.y + 1, Math.max(2, r.w - 2), Math.max(2, r.h - 2), Math.max(4, r.h * 0.08));
          ctx.clip();
          // 1.9.7: Daily Terp HUD text scales to each skin field and stays within the painted HUD frame.
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#9fe7db";
          const labelFont = dailyTextFont(ctx, item.label, Math.max(10, r.w * 0.88), Math.max(7, r.h * (portrait ? 0.26 : 0.34)), 7, "700");
          ctx.font = labelFont;
          ctx.fillText(dailyFitText(ctx, item.label, Math.max(10, r.w * 0.88), labelFont), r.x + r.w * 0.5, r.y + r.h * (portrait ? 0.34 : 0.38));
          ctx.fillStyle = "#ffffff";
          const value = values[item.label] || "0";
          const valueFont = dailyTextFont(ctx, value, Math.max(10, r.w * 0.88), Math.max(8, r.h * (portrait ? 0.38 : 0.44)), 8, "900");
          ctx.font = valueFont;
          ctx.fillText(dailyFitText(ctx, value, Math.max(10, r.w * 0.88), valueFont), r.x + r.w * 0.5, r.y + r.h * (portrait ? 0.75 : 0.73));
          ctx.restore();
        }

        const cardBack = getCachedImage(TERP_CARD_BACK);
        const deck = getTerpDeckLayout(app, layout.board, state.terp.cards.length, portrait);
        state.terp.cardRects = [];
        for (let i = 0; i < state.terp.cards.length; i += 1) {
          const card = state.terp.cards[i];
          const col = i % deck.cols;
          const row = Math.floor(i / deck.cols);
          const baseX = deck.x + col * (deck.cardW + deck.gap);
          const baseY = deck.y + row * (deck.cardH + deck.gap);
          const hover = app.pointer?.hoverId === `daily:terp:card:${i}`;
          const hoverScale = hover ? 1.018 : 1;
          const drawW = deck.cardW * hoverScale;
          const drawH = deck.cardH * hoverScale;
          const cx = baseX - (drawW - deck.cardW) * 0.5;
          const cy = baseY - (drawH - deck.cardH) * 0.5;
          state.terp.cardRects[i] = { x: cx, y: cy, w: drawW, h: drawH };
          const open = card.open || card.matched || !state.terp.active;
          const hoverPulse = hover ? (0.14 + Math.sin(t * 8 + i) * 0.05) : 0;
          ctx.fillStyle = card.matched ? "rgba(57,255,20,0.18)" : open ? "rgba(179,136,255,0.22)" : `rgba(0,229,255,${0.02 + hoverPulse})`;
          round(ctx, cx, cy, drawW, drawH, Math.max(8, drawH * 0.08)); ctx.fill();
          ctx.strokeStyle = card.matched ? "#39FF14" : open ? "#b388ff" : hover ? "#d7fff4" : "rgba(173,118,255,0.42)";
          ctx.lineWidth = hover ? 3 : 2;
          ctx.shadowColor = hover ? "rgba(0,229,255,0.65)" : "transparent";
          ctx.shadowBlur = hover ? 14 : 0;
          round(ctx, cx, cy, drawW, drawH, Math.max(8, drawH * 0.08)); ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          if (open) {
            const faceImg = getCachedImage(terpCardImageSrc(card));
            if (!drawSpriteSafe(ctx, faceImg, cx, cy, drawW, drawH)) {
              ctx.save();
              round(ctx, cx + 4, cy + 4, Math.max(2, drawW - 8), Math.max(2, drawH - 8), Math.max(7, drawH * 0.06));
              ctx.clip();
              ctx.fillStyle = "#ffffff";
              ctx.font = portrait ? "900 16px Arial" : "900 14px Arial";
              ctx.fillText(card.icon, cx + drawW / 2, cy + drawH * 0.30);
              const nameFont = dailyTextFont(ctx, card.text, Math.max(20, drawW - 12), portrait ? 12 : 10, 7, "900");
              ctx.font = nameFont;
              ctx.fillText(dailyFitText(ctx, card.text, Math.max(20, drawW - 12), nameFont), cx + drawW / 2, cy + drawH * 0.58);
              ctx.fillStyle = "#bdfcff";
              const subFont = dailyTextFont(ctx, card.sub, Math.max(20, drawW - 12), portrait ? 10 : 9, 7, "700");
              ctx.font = subFont;
              ctx.fillText(dailyFitText(ctx, card.sub, Math.max(20, drawW - 12), subFont), cx + drawW / 2, cy + drawH * 0.80);
              ctx.restore();
            }
          } else if (!drawSpriteSafe(ctx, cardBack, cx, cy, drawW, drawH)) {
            ctx.fillStyle = "#8e53ff";
            ctx.font = portrait ? "900 20px Sport, Urban, Arial" : "900 16px Sport, Urban, Arial";
            ctx.fillText("✦", cx + drawW / 2, cy + drawH * 0.60);
          }
        }

        const bestScore = Math.max(data.terp.best || 0, state.terp.score);
        const bestMatches = Math.max(data.terp.bestMatches || 0, state.terp.matches);
        const back = button(app, "daily:back", "BACK", layout.controls.back.x, layout.controls.back.y, layout.controls.back.w, layout.controls.back.h, true);
        const start = button(app, "daily:terp:start", state.terp.active ? "RUNNING" : "START", layout.controls.start.x, layout.controls.start.y, layout.controls.start.w, layout.controls.start.h, !state.terp.active);
        const availableTier = terpTier(bestScore, bestMatches);
        const claim = button(app, "daily:terp:claim", tierButtonLabel(data.terp.claimedTier, availableTier), layout.controls.claim.x, layout.controls.claim.y, layout.controls.claim.w, layout.controls.claim.h, !!availableTier && tierRank(data.terp.claimedTier) < tierRank(availableTier));
        const guideBtn = button(app, "daily:terp:guide", "ANLEITUNG", layout.controls.guide.x, layout.controls.guide.y, layout.controls.guide.w, layout.controls.guide.h, true);

        // 1.9.7: Status text is placed in the free band between card deck and buttons.
        // It is never allowed to share vertical space with the centered card block.
        const terpMessage = state.terp.message || "Terpen-Namen mit Aroma-Karten verbinden.";
        const deckBottom = deck.y + deck.deckH;
        const buttonTop = Math.min(back.y, start.y, claim.y, guideBtn.y);
        const messageGap = Math.max(6, panelH * 0.012);
        const freeBandTop = deckBottom + messageGap;
        const freeBandBottom = buttonTop - messageGap;
        const freeBandH = freeBandBottom - freeBandTop;
        if (freeBandH >= Math.max(12, panelH * 0.018)) {
          const msgH = Math.max(12, Math.min(layout.message.h, freeBandH));
          const msgY = Math.max(freeBandTop, Math.min(layout.message.y, freeBandBottom - msgH));
          ctx.save();
          round(ctx, layout.message.x, msgY, layout.message.w, msgH, Math.max(7, msgH * 0.35));
          ctx.clip();
          ctx.fillStyle = "#7dfb58";
          const terpMsgFont = dailyTextFont(ctx, terpMessage, Math.max(40, layout.message.w - 16), Math.max(7, msgH * 0.54), 7, "800");
          ctx.font = terpMsgFont;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(dailyFitText(ctx, terpMessage, Math.max(40, layout.message.w - 16), terpMsgFont), layout.message.x + layout.message.w * 0.5, msgY + msgH * 0.5);
          ctx.restore();
        }

        const backSkin = getCachedImage(MINIGAME_BACK_BUTTON);
        if (!drawImageButton(ctx, backSkin, back, app.pointer?.hoverId === back.id)) drawButton(ctx, back, app.pointer?.hoverId === back.id);
        const startSkin = getCachedImage(MINIGAME_START_BUTTON);
        const lockSkin = getCachedImage(MINIGAME_LOCKED_BUTTON);
        drawSkinnedButton(ctx, startSkin, null, start, start.label, start.enabled, app.pointer?.hoverId === start.id);
        if (!claim.enabled) drawSkinnedButton(ctx, lockSkin, null, claim, claim.label, claim.enabled, app.pointer?.hoverId === claim.id);
        else drawSkinnedButton(ctx, startSkin, null, claim, claim.label, claim.enabled, app.pointer?.hoverId === claim.id);
        drawButton(ctx, guideBtn, app.pointer?.hoverId === guideBtn.id);

        if (state.terp.showGuideUntil > performance.now()) {
          preloadTerpGuideAssets();
          drawTerpGuidePopup(app, ctx, x, y, panelW, panelH, layout, portrait);
        }
      }


  }
})(window);
