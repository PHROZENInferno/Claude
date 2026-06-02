#!/usr/bin/env node
const fs = require('fs');
function read(path){ return fs.readFileSync(path, 'utf8'); }
function assert(cond,msg){ if(!cond){ console.error('[FAIL]', msg); process.exit(1); } console.log('[OK]', msg); }
const mix = read('js/audio/audio-mix.js');
const sfx = read('js/audio/sfx.js');
const vfx = read('js/systems/vfx-subsystem.js');
const scoring = read('js/systems/scoring-system.js');
assert(/pointerup/.test(mix) && /touchend/.test(mix) && /click/.test(mix), 'mobile unlock listens to pointerup/touchend/click');
assert(/_silentPrimeDone/.test(mix) && /createBuffer\(1, 1/.test(mix), 'silent WebAudio prime installed');
assert(/playDecodedSFX/.test(sfx) && /queuePendingSFX/.test(sfx) && /flushPendingSFX/.test(sfx), 'decoded mobile SFX path and queue installed');
assert(/emitPodComboAura[\s\S]*return false;/.test(vfx), 'pod combo aura suppressed');
assert(/emitShieldBubbleAura[\s\S]*shield\.bubbleAura[\s\S]*shader\.shieldBubble/.test(vfx), 'shield bubble halo restored for explicit shield events');
assert(!/emitPodComboAura\?\.\(app/.test(scoring), 'scoring no longer spawns pod aura');
