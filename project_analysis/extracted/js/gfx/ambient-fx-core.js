/**
 * ambient-fx-core.js - gemeinsame Paletten, Limits, Runtime-State und RNG-Helfer
 * -----------------------------------------------------------------------------
 * Phase 7 Ambient-FX-Refactor. Die Funktionen bleiben klassische Browser-
 * Script-Bindings, damit die bestehende BudAmbientFX-Fassade ohne Build-Step
 * weiter funktioniert.
 */
"use strict";

/**
 * ===========================================================================
 * AMBIENT / SPECIAL CANVAS FX
 * ===========================================================================
 */

/**
 * Farbpaletten.
 */
const SPORE_C = ["#8bff9d", "#b8ffca", "#d4ffba", "#a8e89f", "#c4ffd6"];
const DUST_C = ["#d4cfff", "#e8e4ff", "#f8f6ff", "#cfc9ff", "#e0dbff"];
const SPARK_C = ["#ffe06a", "#ffb15e", "#ff9c3b", "#fff066", "#ffcc4d"];
const NANITE_C = ["#5ee9ff", "#8df8ff", "#3ac8ff", "#a8f4ff", "#7aecff"];
const CONFETTI_C = [
  "#ff2bc4",
  "#5dff74",
  "#5ee9ff",
  "#ffe06a",
  "#ff8dd9",
  "#9d7bff",
  "#64ffb4",
  "#ffa34e"
];

/**
 * Performance-Limits.
 */
const MAX_AMBIENT = 90;
const MAX_CELEBRATE = 120;
const REALITY_DUR = 1.25;

/**
 * Interner FX-State.
 */
const ambientParticles = [];
const celebrateParticles = [];
const naniteOrbiters = [];
const teslaArcs = [];

// Menu FX
const menuStars = [];
	const menuLeds = [];
	const menuFlares = [];
	const menuFlickers = [];

	let menuIdleReady = false;
	let menuIdleTime = 0;

let orbitReady = false;
let realityActive = false;
let realityTimer = 0;

/**
 * RNG-Helfer.
 */
function rnd() {
  return Math.random();
}

/**
 * Zufälliges Array-Element.
 */
function pick(arr) {
  return arr[Math.floor(rnd() * arr.length)];
}
