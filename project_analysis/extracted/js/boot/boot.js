/**
 * boot/boot.js
 * Frueherer Boot-/Runtime-Fehlerfaenger aus game.js.
 */
/**
 * =============================================================================
 * GLOBALER BOOT-/RUNTIME-FEHLERFÄNGER
 * =============================================================================
 * Zweck:
 * - Fängt ungefangene JavaScript-Fehler ab.
 * - Zeigt den Fehler direkt im Canvas an.
 * - Verhindert "schwarzer Bildschirm ohne Hinweis".
 *
 * Wichtig:
 * Dieser Handler ist besonders nützlich, wenn renderer.js, systems.js,
 * assets oder globale Module nicht korrekt geladen wurden.
 */
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
window.addEventListener("error", (event) => {
  window.BCBSDCConsole.error("[BOOT ERROR]", event.error || event.message);

  if (typeof document === "undefined" || !document?.getElementById) return;
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  // Fallback-Größe, falls Renderer noch nicht initialisiert wurde.
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  ctx.fillStyle = "#120000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ff8080";
  ctx.font = "700 22px Arial";
  ctx.textAlign = "center";
  ctx.fillText("JS BOOT ERROR", canvas.width / 2, canvas.height * 0.4);

  ctx.font = "16px Arial";
  ctx.fillText(String(event.message || "Unknown error"), canvas.width / 2, canvas.height * 0.48);
});
}
