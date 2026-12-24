// ==UserScript==
// @name         Dagorath-PvP-SkillPlayer
// @namespace    http://tampermonkey.net/
// @version      3.0.1
// @updateURL    https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-pvp-skillplayer.user.js
// @downloadURL  https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-pvp-skillplayer.user.js
// @description  Plays your PvP turns for you. AUTO PLAY kept off all battle, follows your build exactly and re-plans the best combination from your real tokens if it can't; background-tab safe.
// @author       Dagorath Alliance
// @match        https://demonicscans.org/*
// @match        https://www.demonicscans.org/*
// @match        https://veyragame.com/*
// @match        https://www.veyragame.com/*
// @exclude      https://demonicscans.org/title/*
// @exclude      https://www.demonicscans.org/title/*
// @exclude      https://veyragame.com/title/*
// @exclude      https://www.veyragame.com/title/*
// @supportURL   https://gist.github.com/sudoneos/b36ed8b9c5cb57344ba11ad6c069d03b
// @grant        GM_addElement
// @grant        GM.addElement
// @noframes
// @run-at       document-idle
// ==/UserScript==

// Patched copy (Onponmon), based on Dagorath-PvP-SkillPlayer 3.0:
//   3.0.1 (2026-12-24): solo loop. "Run solo matches" queues, plays and returns to the lobby until the
//   solo tokens are at 0, then switches itself off. Off until pressed; never refills tokens.

function dagSkillPlayerMain(SCRIPT_VERSION) {
    'use strict';

    // Background-tab mitigation (Chromium/Brave/Chrome):
    // Chromium can heavily throttle timers in hidden tabs. A very low-level Web Audio
    // keepalive can prevent some intensive timer throttling, but browsers may still
    // suspend the page or audio context. Start/resume only after a real user gesture.
    // It is deliberately only enabled while the tab is hidden.
    const dagBackgroundKeepAlive = (() => {
        let ctx = null, oscillator = null, gain = null, started = false;
        function start() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                if (!ctx) {
                    ctx = new AudioCtx();
                    oscillator = ctx.createOscillator();
                    gain = ctx.createGain();
                    oscillator.type = 'sine';
                    oscillator.frequency.value = 22;
                    gain.gain.value = 0.00001; // effectively inaudible; do not alter normal game audio
                    oscillator.connect(gain);
                    gain.connect(ctx.destination);
                    oscillator.start();
                    started = true;
                }
                if (document.hidden && ctx.state === 'suspended') ctx.resume().catch(() => {});
                if (!document.hidden && ctx.state === 'running') ctx.suspend().catch(() => {});
            } catch (e) {
                console.debug('[SkillPlayer] background keepalive unavailable:', e);
            }
        }
        document.addEventListener('pointerdown', start, { passive: true });
        document.addEventListener('keydown', start, { passive: true });
        document.addEventListener('visibilitychange', start);
        return { start };
    })();
    try { const b = document.getElementById('dagSPv2Boot'); if (b) b.remove(); window.__dagSPv2Started = true; } catch {}

    // ---------------------------------------------------------------------
    // HOW IT WORKS
    //  - The game's own AUTO PLAY lets the server play your turns, which doesn't
    //    count for season achievements. This script keeps the battle on manual
    //    (enemy turns at 1s) and clicks YOUR skills with the game's own useSkill().
    //  - Opening: a build you make in the panel (✏️ Build my own), one skill per
    //    turn. It follows the real turn number, protects tokens for full-bar hits,
    //    and drops to your ticked skills if anything goes wrong.
    //  - After the opening: your ticked skills (rotate, or top priority first).
    //    If none can be used: your full-bar skill when the bar is full, else Slash.
    //  - Separate Solo and Party setups. Set it up in the PvP lobby (pvp.php).
    // ---------------------------------------------------------------------

    const NS = 'dagPvpSkillPlayer';
    const SELECTED_KEY = NS + ':selectedSkills';   // array of skill id strings, priority order
    const UI = 'dagSPv2';                            // our own panel ids (old copies used 'dagPvpSkillPlayer')
    const LEGACY_ENABLED_KEY = NS + ':enabled';      // on/off switch shared by the OLD skill players
    const ENABLED_KEY = NS + ':v2:enabled';          // our own on/off switch
    // First run: take over the old on/off value.
    try {
        if (localStorage.getItem(ENABLED_KEY) === null)
            localStorage.setItem(ENABLED_KEY, localStorage.getItem(LEGACY_ENABLED_KEY) === 'false' ? 'false' : 'true');
    } catch {}
    // Keep the old skill players (Dagorath-UI built-in, old v1 script) switched off,
    // and remove their panel, so only this one plays your turns.
    function silenceOldSkillPlayers() {
        try { if (localStorage.getItem(LEGACY_ENABLED_KEY) !== 'false') localStorage.setItem(LEGACY_ENABLED_KEY, 'false'); } catch {}
        const old = document.getElementById('dagPvpSkillPlayerPanel');
        if (old) old.remove();
    }
    silenceOldSkillPlayers();
    const ACTION_DELAY_MS = 1000; // "combat 1 sec" pacing between our own actions

    // ---- storage keys ----
    const OPEN = NS + ':opening';
    const K = {
        on:       OPEN + ':enabled',
        cls:      OPEN + ':class',
        preset:   OPEN + ':preset',
        progress: OPEN + ':progress',
        editor:   OPEN + ':editorOpen',
        custom:   OPEN + ':myPresets',     // { classKey: { name: [steps] } }
        draft:    OPEN + ':builderDraft',  // the builder's own scratch list (separate from what plays)
        clsSet:   OPEN + ':classChosen',   // true once you pick a class yourself
        vs:       OPEN + ':vsClass',       // { warrior|mage|hunter|cleric: 'my:BuildName' } - build per opponent class
        mode:     NS + ':listMode',      // 'rotate' (v1 default) | 'priority'
    };
    // v2.4: two separate setups. 'solo' keeps the original keys (so old settings carry over),
    // 'party' gets its own copy of everything.
    const TYPE_KEY = NS + ':battleTypeOverride';   // 'auto' | 'solo' | 'party'
    const kOf = (name, set) => (set === 'party' ? K[name] + ':party' : K[name]);
    const selKey = (set) => (set === 'party' ? NS + ':party:selectedSkills' : SELECTED_KEY);
    (function seedPartyFromSolo() {
        // First time: start the Party setup as a copy of Solo, so nothing is empty.
        try {
            if (localStorage.getItem(selKey('party')) === null && localStorage.getItem(SELECTED_KEY) !== null)
                localStorage.setItem(selKey('party'), localStorage.getItem(SELECTED_KEY));
        } catch {}
    })();

    const TURN_CONFIRM_MS = 2500;
    const TOKEN_CAP = 40;             // PvP tokens never go above 40
    const NEXT_TURN_TIMEOUT_MS = 3000; // act again if the turn change wasn't seen (the page only refreshes ~1/s)
    const MAX_RETRIES = 2;            // a refused skill is tried twice, then the backup is used the same turn

    // =====================================================================
    // CLASS SKILLS (shown in the lobby before your first battle; in battle the game's own list is used)
    // [name, token cost, needs full bar, target]. Passives are left out.
    // =====================================================================
    const CLASSES = {
        archer: {
            label: 'Archer',
            signature: ['Piercing Starshot', 'Deadeye Release', 'Black Sky Volley', 'Poison Bloom'],
            kit: [['Slash', 0], ['Power Slash', 9], /* Hunter */ ['Back Stab', 3], ['Killer Instinct', 5], /* Archer */ ['Deadeye Release', 8], ['Poison Bloom', 12], ['Black Sky Volley', 15], ['Piercing Starshot', 15, 1]],
        },
        berserker: {
            label: 'Berserker',
            signature: ['Skullsplitter', 'Rampage Howl', 'Ragnarok Cleave'],
            kit: [['Slash', 0], ['Power Slash', 9], /* Warrior */ ['Ironclad Strike', 6], ['Warrior Aura', 6], ['Blood Pact', 5], ['Taunt', 10], /* Berserker */ ['Skullsplitter', 8], ['Rampage Howl', 12], ['Ragnarok Cleave', 15, 1]],
        },
        paladin: {
            label: 'Paladin',
            signature: ['Radiant Guard', 'Judgment Bash', 'Aegis Intervention', 'Sanctified Verdict'],
            kit: [['Slash', 0], ['Power Slash', 9], /* Warrior */ ['Ironclad Strike', 6], ['Warrior Aura', 6], ['Blood Pact', 5], ['Taunt', 10], /* Paladin */ ['Judgment Bash', 5], ['Aegis Intervention', 6], ['Radiant Guard', 8], ['Sanctified Verdict', 15, 1]],
        },
        grandmage: {
            label: 'Grand Mage',
            signature: ['Meteor Sigil', 'Mana Collapse', 'Elemental Dominion', 'Astral Cataclysm'],
            kit: [['Slash', 0], ['Power Slash', 9], /* Mage */ ['Fireball', 6], ['Arcane Sacrifice', 3, 0, 'self'], /* Grand Mage */ ['Meteor Sigil', 6], ['Elemental Dominion', 8], ['Mana Collapse', 12], ['Astral Cataclysm', 15, 1]],
        },
        magicknight: {
            label: 'Magic Knight',
            signature: ['Runebound Slash', 'Spellbreaker Cut', 'Mirror Aegis', 'Eclipse Sever'],
            kit: [['Slash', 0], ['Power Slash', 9], /* Mage */ ['Fireball', 6], ['Arcane Sacrifice', 3, 0, 'self'], /* Magic Knight */ ['Runebound Slash', 6], ['Spellbreaker Cut', 8], ['Mirror Aegis', 10], ['Eclipse Sever', 15, 1]],
        },
        assassin: {
            label: 'Assassin',
            signature: ['Venom Rend', 'Death Mark', 'Final Wish'],
            kit: [['Slash', 0], ['Power Slash', 9], /* Hunter */ ['Back Stab', 3], ['Killer Instinct', 5], /* Assassin */ ['Venom Rend', 8], ['Death Mark', 8], ['Final Wish', 15, 1]],
        },
        saint: {
            label: 'Saint',
            signature: ['Blessed Recovery', 'Divine Barrier', 'Heaven Mercy'],
            kit: [['Slash', 0], ['Power Slash', 9], /* Cleric */ ['Heal', 5, 0, 'self'], ['Judgment Seal', 3, 0, 'self'], ['Sanctified Breach', 3, 0, 'self'], /* Saint */ ['Blessed Recovery', 8], ['Divine Barrier', 12], ['Heaven Mercy', 15, 1]],
        },
        inquisitor: {
            label: 'Inquisitor',
            signature: ['Brand of Guilt', 'Purifying Flame', 'Confession Breaker', 'Final Sentence'],
            kit: [['Slash', 0], ['Power Slash', 9], /* Cleric */ ['Heal', 5, 0, 'self'], ['Judgment Seal', 3, 0, 'self'], ['Sanctified Breach', 3, 0, 'self'], /* Inquisitor */ ['Brand of Guilt', 8], ['Confession Breaker', 8], ['Purifying Flame', 12], ['Final Sentence', 15, 1]],
        },
        // Base classes = no advanced class yet: builds work the same, with only the base class's skills.
        hunter: {
            label: 'Hunter (no advanced class)', base: true,
            signature: ['Back Stab', 'Killer Instinct'],
            kit: [['Slash', 0], ['Power Slash', 9], ['Back Stab', 3], ['Killer Instinct', 5]],
        },
        warrior: {
            label: 'Warrior (no advanced class)', base: true,
            signature: ['Ironclad Strike', 'Warrior Aura', 'Blood Pact', 'Taunt'],
            kit: [['Slash', 0], ['Power Slash', 9], ['Ironclad Strike', 6], ['Warrior Aura', 6], ['Blood Pact', 5], ['Taunt', 10]],
        },
        mage: {
            label: 'Mage (no advanced class)', base: true,
            signature: ['Fireball', 'Arcane Sacrifice'],
            kit: [['Slash', 0], ['Power Slash', 9], ['Fireball', 6], ['Arcane Sacrifice', 3, 0, 'self']],
        },
        cleric: {
            label: 'Cleric (no advanced class)', base: true,
            signature: ['Heal', 'Judgment Seal', 'Sanctified Breach'],
            kit: [['Slash', 0], ['Power Slash', 9], ['Heal', 5, 0, 'self'], ['Judgment Seal', 3, 0, 'self'], ['Sanctified Breach', 3, 0, 'self']],
        },
    };
    const isBaseClass = () => !!(CLASSES[classKey()] && CLASSES[classKey()].base);

    // ---- storage helpers ----
    function loadSelected(set) {
        try { return JSON.parse(localStorage.getItem(selKey(set))) || []; }
        catch { return []; }
    }
    function saveSelected(arr, set) {
        localStorage.setItem(selKey(set), JSON.stringify(arr));
    }
    function isEnabled() {
        return localStorage.getItem(ENABLED_KEY) === 'true';
    }
    function setEnabled(v) {
        localStorage.setItem(ENABLED_KEY, v ? 'true' : 'false');
        renderToggleState();
    }
    const lsGet = (k, fb) => { try { const v = localStorage.getItem(k); return v === null ? fb : JSON.parse(v); } catch { return fb; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    // ---- access to the page's own battle state (shared JS scope, @grant none) ----
    function pageReady() {
        return typeof stateData !== 'undefined' && stateData && typeof useSkill === 'function';
    }
    // Setup mode: the PvP lobby shows the panel so you can prepare before a battle.
    const isLobby = () => location.pathname === '/pvp.php';
    // Only PvP pages (the PvP lobby and PvP battles). PvE / Olympus boss pages are left alone.
    const isPvpPage = () => /pvp/i.test(location.pathname);
    const SKILL_CACHE = NS + ':skillCache';           // { classKey: [skills seen in your last battle] }
    function liveSkills() {
        try { if (typeof mySkills !== 'undefined' && Array.isArray(mySkills)) return mySkills; } catch {}
        return [];
    }
    function lobbySkills() {
        const ck = (typeof classKey === 'function') ? classKey() : 'archer';
        const cache = lsGet(SKILL_CACHE, {}) || {};
        if (Array.isArray(cache[ck]) && cache[ck].length) return cache[ck];
        const c = CLASSES[ck];
        return ((c && c.kit) || [['Slash', 0], ['Power Slash', 9]]).map(([name, cost, full, target]) => ({
            id: 'name:' + name, name, cost,
            target: target || 'enemy',
            requires_full_resource: full ? 1 : 0, resource_cost: full ? 100 : 0,
        }));
    }
    function getSkills() {
        const live = liveSkills();
        if (live.length) return live;
        return isLobby() ? lobbySkills() : [];
    }
    // Remember your real skills from battles, so the lobby shows them next time.
    let lastCachedSig = '';
    function rememberSkills() {
        const live = liveSkills();
        if (!live.length) return;
        const sig = live.map(x => x.id).join(',');
        if (sig === lastCachedSig) return;
        lastCachedSig = sig;
        const ck = detectClass() || classKey();
        const cache = lsGet(SKILL_CACHE, {}) || {};
        cache[ck] = live.map(x => ({ id: x.id, name: x.name, cost: x.cost, target: x.target,
            requires_full_resource: x.requires_full_resource, resource_cost: x.resource_cost }));
        lsSet(SKILL_CACHE, cache);
        // Skills ticked in setup mode before we knew their real ids: swap in the real ids.
        ['solo', 'party'].forEach(set => {
            const cur = loadSelected(set);
            if (!cur.some(x => String(x).startsWith('name:'))) return;
            const fixed = cur.map(x => {
                if (!String(x).startsWith('name:')) return x;
                const hit = live.find(sk => norm(sk.name) === norm(String(x).slice(5)));
                return hit ? String(hit.id) : x;
            });
            saveSelected([...new Set(fixed)], set);
        });
    }
    const PASSIVES = new Set(["poisoner's instinct", 'mana shield', 'stun', 'blood frenzy', 'evasion instinct', 'miracle thread']);
    function usableSkills(skills) {
        skills = (skills || []).filter(s => !PASSIVES.has(norm(s.name)));
        // Only skills we can auto-target safely: attacks (enemy) and self-cast.
        // Heal / revive need an explicit ally target click and are left manual.
        return skills.filter(s => {
            const t = String(s.target || 'enemy');
            return t === 'enemy' || t === 'self';
        });
    }
    function myTurnNow() {
        try {
            if (typeof isMyTurn === 'undefined') return false;
            return typeof isMyTurn === 'function' ? !!isMyTurn() : !!isMyTurn;
        } catch { return false; }
    }
    function meNow() { return (typeof stateData !== 'undefined' && stateData && stateData.me) || {}; }
    // Your own card in the battle (party battles may keep your tokens / bar here instead of in "me").
    function myUnit() {
        try {
            const me = meNow(), teams = (stateData && stateData.teams) || {};
            const ids = [me.key, me.unit_key, me.player_key, me.user_id, me.id, me.username, me.name].filter(v => v != null && v !== '').map(String);
            for (const side of Object.keys(teams)) {
                const units = Object.values((teams[side] && teams[side].players_by_num) || {});
                const u = units.find(x => x && (x.is_me || x.isMe || x.me === true || x.self === true ||
                    [x.key, x.user_id, x.id, x.username, x.name].some(v => v != null && ids.includes(String(v)))));
                if (u) return u;
            }
        } catch {}
        return null;
    }
    const numOf = (...vals) => { for (const v of vals) { const n = Number(v); if (v != null && v !== '' && Number.isFinite(n)) return n; } return null; };
    // Last resort: the "YOUR TOKENS 40" box on the battle page.
    let domTokCache = { at: 0, v: null };
    function tokensFromPage() {
        if (Date.now() - domTokCache.at < 400) return domTokCache.v;
        let v = null;
        try { const m = (document.body.innerText || '').match(/your tokens\s*\n?\s*(\d+)/i); if (m) v = Number(m[1]); } catch {}
        domTokCache = { at: Date.now(), v };
        return v;
    }
    const tokensNow = () => {
        const me = meNow(), u = myUnit() || {};
        const v = numOf(me.tokens, me.pvp_tokens, me.token, u.tokens, u.pvp_tokens, u.token);
        return v != null ? v : (numOf(tokensFromPage()) || 0);
    };
    const focusNow = () => { const me = meNow(), u = myUnit() || {}; return numOf(me.advanced_resource, me.resource, u.advanced_resource, u.resource) || 0; };
    const focusMax = () => { const me = meNow(), u = myUnit() || {}; return Math.max(1, numOf(me.advanced_resource_max, me.resource_max, u.advanced_resource_max, u.resource_max) || 100); };

    function canAfford(skill) {
        const cost = Number(skill.cost || 0);
        const tokens = tokensNow();
        if (cost > tokens) return false;

        const resourceCost = Number(skill.resource_cost || 0);
        if (resourceCost > 0) {
            const requiresFull = Number(skill.requires_full_resource || 0) > 0;
            const resource = focusNow();
            const resourceMax = focusMax();
            if (requiresFull && resource < resourceMax) return false;
            if (!requiresFull && resource < resourceCost) return false;
        }
        return true;
    }

    function pickEnemyTarget() {
        if (typeof selectedTargetKey !== 'undefined' && selectedTargetKey) return true;
        try {
            if (typeof autoSelectSoloEnemyTarget === 'function' && autoSelectSoloEnemyTarget()) {
                return true;
            }
        } catch { /* not a solo battle, fall through */ }

        // Generic fallback for party ladders: pick first living enemy manually.
        try {
            const enemyTeam = stateData.teams && stateData.teams.enemy;
            if (!enemyTeam || !enemyTeam.players_by_num) return false;
            const living = Object.values(enemyTeam.players_by_num).find(u => u && u.alive && u.key);
            if (!living) return false;
            selectedTargetKey = String(living.key);
            if (typeof selectedTargetName !== 'undefined') {
                selectedTargetName = living.username || living.name || 'Enemy';
            }
            if (typeof renderFormations === 'function') renderFormations();
            if (typeof renderStatus === 'function') renderStatus();
            return true;
        } catch {
            return false;
        }
    }

    const refusedThisTurn = new Set();   // skill ids the game refused this turn
    function cheapestAttack() {
        const attackSkills = usableSkills(getSkills()).filter(s => String(s.target || 'enemy') === 'enemy' && !refusedThisTurn.has(String(s.id)));
        // Full bar: never waste it on a Slash if your full-bar skill (e.g. Starshot) is affordable.
        const fullBar = attackSkills.filter(s => Number(s.requires_full_resource || 0) > 0 && canAfford(s))
            .sort((a, b) => Number(b.cost || 0) - Number(a.cost || 0));
        if (fullBar.length) return fullBar[0];
        attackSkills.sort((a, b) => Number(a.cost || 0) - Number(b.cost || 0));
        return attackSkills.find(canAfford) || null;
    }

    // =====================================================================
    // CHECKED LIST (v1 logic, plus optional strict priority mode)
    // =====================================================================
    let sequenceIndex = 0;
    const listMode = (set) => (lsGet(kOf('mode', set), 'rotate') === 'priority' ? 'priority' : 'rotate');

    function pickListSkill(set) {
        const skills = usableSkills(getSkills());
        const selected = loadSelected(set);
        const start = listMode(set) === 'priority' ? 0 : sequenceIndex;

        if (selected.length > 0) {
            for (let i = 0; i < selected.length; i++) {
                const targetIdx = (start + i) % selected.length;
                const id = selected[targetIdx];
                const skill = skills.find(s => String(s.id) === id || id === 'name:' + s.name);
                if (skill && canAfford(skill) && !refusedThisTurn.has(String(skill.id))) {
                    sequenceIndex = (targetIdx + 1) % selected.length;
                    return { skill };
                }
            }
        }
        const fb = cheapestAttack();
        return fb ? { skill: fb } : null;
    }

    // =====================================================================
    // OPENING SEQUENCE (v2)
    // =====================================================================
    const firstClass = Object.keys(CLASSES)[0];
    const classKey = () => (CLASSES[lsGet(K.cls, firstClass)] ? lsGet(K.cls, firstClass) : firstClass);
    const myPresets = () => { const all = lsGet(K.custom, {}); return (all && all[classKey()]) || {}; };
    function saveMyPreset(name, steps) {
        const all = lsGet(K.custom, {}) || {};
        all[classKey()] = all[classKey()] || {};
        all[classKey()][name] = steps;
        lsSet(K.custom, all);
    }
    function deleteMyPreset(name) {
        const all = lsGet(K.custom, {}) || {};
        if (all[classKey()]) { delete all[classKey()][name]; lsSet(K.custom, all); }
    }
    function presetSteps(key) {
        if (String(key).startsWith('my:')) { const s = myPresets()[key.slice(3)]; return Array.isArray(s) ? s.slice() : null; }
        return null;                                   // only your own builds exist
    }
    const presetKey = (set) => { const p = lsGet(kOf('preset', set), ''); return presetSteps(p) ? p : ''; };   // '' = no build picked
    function detectClass() {
        const names = new Set(liveSkills().length ? liveSkills().map(s => norm(s.name)) : []);
        if (!names.size) return null;
        const pick = (wantBase) => {
            let best = null, bestHits = 0;
            Object.entries(CLASSES).forEach(([k, c]) => {
                if (!!c.base !== wantBase) return;
                const hits = (c.signature || []).filter(n => names.has(norm(n))).length;
                if (hits > bestHits) { best = k; bestHits = hits; }
            });
            return best;
        };
        return pick(false) || pick(true);
    }
    const openingOn = () => true;          // pick "No build" to play without an opening
    // ---- 🎭 Build per opponent class ----
    const BASES = [
        ['warrior', '⚔️ Warrior', ['berserker', 'paladin', 'warrior']],
        ['mage',    '🔮 Mage',    ['grand mage', 'magic knight', 'mage']],
        ['hunter',  '🏹 Hunter',  ['archer', 'assassin', 'hunter']],
        ['cleric',  '✨ Cleric',  ['saint', 'inquisitor', 'cleric']],
    ];
    const baseLabel = (b) => (BASES.find(x => x[0] === b) || [, b])[1];
    function baseFromText(txt) {
        const t = ' ' + String(txt || '').toLowerCase() + ' ';
        for (const [b, , words] of BASES) if (words.some(w => new RegExp('[^a-z]' + w + '[^a-z]').test(t))) return b;
        return null;
    }
    // The opponent's base class: from the game's data (class fields first), else from the enemy card on the page.
    function enemyBaseNow() {
        try {
            const units = Object.values((stateData.teams && stateData.teams.enemy && stateData.teams.enemy.players_by_num) || {})
                .filter(u => u && (u.key || u.username || u.name));
            const living = units.filter(u => u.alive !== false);
            const CLASSY = /class|role|job|path|spec|archetype/i;
            for (const u of (living.length ? living : units)) {
                const vals = [];
                for (const [k, v] of Object.entries(u)) {
                    if (typeof v === 'string' && CLASSY.test(k)) vals.push(v);
                    else if (v && typeof v === 'object' && !Array.isArray(v))          // one level deeper, e.g. u.class_info.name
                        for (const [k2, v2] of Object.entries(v)) if (typeof v2 === 'string' && (CLASSY.test(k) || CLASSY.test(k2))) vals.push(v2);
                }
                const b = baseFromText(vals.join(' '));
                if (b) return b;
            }
        } catch {}
        return enemyBaseFromPage();
    }
    // The enemy card on the page ("ENEMY DEFENSE" shows e.g. "Mage" and "Magic Knight 25/100").
    // Never reads your own side: it stops as soon as a box also contains your formation.
    function enemyBaseFromPage() {
        try {
            const heads = [...document.querySelectorAll('h1,h2,h3,h4,div,span')]
                .filter(e => e.children.length === 0 && /^\s*enemy (defense|team|side)\b/i.test(e.textContent || ''));
            heads.sort((a, b) => (/side/i.test(a.textContent) ? 1 : 0) - (/side/i.test(b.textContent) ? 1 : 0));   // the enemy card first
            // every piece of text separately (so "Somebody" + "Mage" never run together), skipping the Skill Player panel
            const textOf = (el) => {
                const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                for (let n = walk.nextNode(); n; n = walk.nextNode()) {
                    if (n.parentElement && n.parentElement.closest('#' + UI + 'Panel, #' + UI + 'Chart, select, option, script, style')) continue;
                    const t = n.textContent.trim(); if (t) out.push(t);
                }
                return out.join(' | ');
            };
            // the enemy side's text, level by level (never past a box that also holds your own side)
            const levels = [];
            for (const h of heads) {
                let box = h;
                for (let i = 0; i < 7 && box.parentElement; i++) {
                    box = box.parentElement;
                    if (box === document.body || box === document.documentElement || box.querySelector('#' + UI + 'Panel')) break;
                    const t = textOf(box);
                    if (/your formation|allied side|allied turn|your side|bottom team/i.test(t)) break;
                    levels.push(t);
                }
            }
            // 1st: a piece of text that IS a class name ("Warrior", "Magic Knight", "Paladin 75/100"),
            //      so a player called e.g. "xX_Mage_Xx" can't fool it
            for (const t of levels) for (const piece of t.split(' | ')) {
                const clean = piece.replace(/[\d\s\/%.]+$/, '').trim().toLowerCase();
                const hit = BASES.find(([, , words]) => words.includes(clean));
                if (hit) return hit[0];
            }
            // 2nd: a class word anywhere in the enemy side
            for (const t of levels) { const b = baseFromText(t.replace(/enemy (defense|side|team)/ig, ' ')); if (b) return b; }
        } catch {}
        return null;
    }
    // Decided once per battle (before your build starts), so the build never changes half-way.
    let vsCache = { match: null, base: null, locked: false };
    function opponentBase() {
        if (!pageReady()) return null;
        const mk = matchKey();
        if (vsCache.match !== mk) vsCache = { match: mk, base: null, locked: false };
        if (!vsCache.locked) {
            vsCache.base = enemyBaseNow();
            if (vsCache.base || getProgress().step > 0) vsCache.locked = true;
        }
        return vsCache.base;
    }
    const vsMap = (set) => lsGet(kOf('vs', set), {}) || {};
    // The build that plays: the one set for this opponent's class, otherwise your default build.
    function activeBuildKey(set) {
        if (set === 'party') return presetKey(set);    // party: targets change all the time, so no auto-pick
        const b = pageReady() && set === playSet() ? opponentBase() : null;
        const k = b && vsMap(set)[b];
        return k && presetSteps(k) ? k : presetKey(set);
    }
    // Solo: how many opponent classes have their own build in 🎭 (0 = auto-pick off)
    const autoCount = (set) => set === 'party' ? 0 : BASES.filter(([b]) => vsMap(set)[b] && presetSteps(vsMap(set)[b])).length;
    function openingSeq(set) {
        return presetSteps(activeBuildKey(set)) || [];   // always the build's latest steps
    }

    const PAGE_KEY = 'page-' + Date.now();
    function matchKey() {
        try {
            const q = new URL(location.href).searchParams;
            const u = q.get('match_id') || q.get('active_id');
            if (u) return 'm' + u;
        } catch {}
        try {
            const m = (typeof stateData !== 'undefined' && stateData && stateData.match) || {};
            const id = m.id || m.match_id || m.active_id || m.battle_id;
            if (id) return 'm' + id;
        } catch {}
        return PAGE_KEY;
    }
    function getProgress() {
        const p = lsGet(K.progress, null);
        const mk = matchKey();
        return (!p || p.match !== mk) ? { match: mk, step: 0 } : p;
    }
    const saveProgress = (p) => lsSet(K.progress, p);
    const openingActive = (set) => { const p = getProgress(); return openingOn(set) && !p.dropped && !p.pending && p.step < openingSeq(set).length; };
    // ---- Which of YOUR turns is it? ----
    // Every move you make (yourself, the game's timer, the game's Auto Play or this script) changes your bar
    // (0→25→50→75→100→0). The script watches the bar from the start of the battle - even while Auto-play
    // is off - so it always knows how many of your turns have been played.
    // ---- Your bar's cycle ----
    // Each move adds 25. The first full bar needs 4 moves (full on turn 5). After a full-bar move the game
    // keeps that move's 25, so the bar starts again at 25 and is full every 4th turn: 5, 9, 13, 17, 21, 25, 29…
    // (seen in battle logs for Archer, Assassin and Grand Mage). If the script ever sees your bar land
    // somewhere else after a full-bar move - twice in a row - it uses that instead.
    const AFTER_FULL_KEY = NS + ':barAfterFull2';
    try { localStorage.removeItem(NS + ':barAfterFull'); } catch {}
    function afterFull() {
        try { const v = (lsGet(AFTER_FULL_KEY, {}) || {})[classKey()]; if (v === 0 || v === 25 || v === 50) return v; } catch {}
        return 25;
    }
    function learnAfterFull(v) {
        if (v % 25 || v < 0 || v > 50) return;
        const all = lsGet(AFTER_FULL_KEY, {}) || {}, ck = classKey(), cur = afterFull();
        if (v === cur) { if (all[ck + '?'] !== undefined) { delete all[ck + '?']; lsSet(AFTER_FULL_KEY, all); } return; }
        if (all[ck + '?'] === v) { all[ck] = v; delete all[ck + '?']; logAction(`ℹ️ Your bar restarts at ${v} after a full-bar move - builder updated`); }
        else all[ck + '?'] = v;
        lsSet(AFTER_FULL_KEY, all);
    }
    const nextBar = (f) => (f >= 100 ? afterFull() : Math.min(100, f + 25));
    // bar at the START of each move of a build (move 1 starts at 0)
    function barAtStep(i) { let f = 0; for (let k = 0; k < i; k++) f = nextBar(f); return f; }
    // how many of your moves take the bar from a to b (1 if it can't tell)
    function barSteps(a, b) {
        if (a % 25 || b % 25 || a < 0 || b < 0 || a > 100 || b > 100) return 1;
        let f = a;
        for (let n = 1; n <= 8; n++) { f = nextBar(f); if (f === b) return n; }
        return 1;
    }
    const TURNS_KEY = OPEN + ':turnCounter';
    function updateTurnCounter() {
        if (!pageReady()) return null;
        const mk = matchKey(), bar = focusNow();
        let tc = lsGet(TURNS_KEY, null);
        if (!tc || tc.match !== mk) {
            // Seen from the very first turn (bar empty, full tokens)? Then the count is exact.
            const fresh = bar === 0 && tokensNow() === TOKEN_CAP;
            tc = { match: mk, seen: 0, lastBar: bar, exact: fresh, offset: 0, armed: false, lastTok: tokensNow() };
            if (!fresh) logAction('ℹ️ Joined this battle part-way: can\'t tell the turn number for sure');
        } else if (bar !== tc.lastBar) {
            // The bar goes 0 → 25 → 50 → 75 → 100 → 0. Count how many steps it moved, so two quick
            // moves seen in one page refresh (e.g. 25 → 75) still count as two turns.
            // Your bar can also move when it ISN'T your turn (e.g. a class effect during the enemy's turn).
            // So a change only counts as one of your turns if we saw it was your turn since the last one,
            // or your tokens moved (your own move always changes them, except Slash at 40).
            // A move always looks like +25 (or full → 0). Anything else with no token change is not a move.
            const tok = tokensNow(), tokMoved = tok !== tc.lastTok, looksLikeMove = bar === nextBar(tc.lastBar);
            // your own move straight after a full bar: it's ONE move wherever the bar lands (and we learn where)
            const ownFullMove = tc.armed && tc.lastBar >= 100 && bar < 100;
            if (ownFullMove) learnAfterFull(bar);
            if ((tc.armed && looksLikeMove) || tokMoved || ownFullMove) {
                tc.seen += (looksLikeMove || ownFullMove) ? 1 : barSteps(tc.lastBar, bar);
                tc.armed = false; tc.lastTok = tok;
            }
            tc.lastBar = bar;
        }
        if (myTurnNow()) tc.armed = true;
        lsSet(TURNS_KEY, tc);
        return tc;
    }
    // Keep the opening on the right step: step = your turns played so far.
    function alignOpeningToTurn(set) {
        const tc = lsGet(TURNS_KEY, null);
        const p = getProgress();
        if (!tc || tc.match !== matchKey() || p.dropped) return;
        const len = openingSeq(set).length;
        if (!tc.exact) {
            // Unknown turn number and the opening hasn't started in this battle: safest is to skip it.
            if (p.step === 0 && tc.seen === 0 && (focusNow() !== 0 || tokensNow() !== TOKEN_CAP)) {
                p.dropped = true; saveProgress(p);
                logAction('⚠️ Turn unknown - playing ticked skills this battle');
            }
            return;
        }
        const turnNow = tc.seen - (tc.offset || 0);
        if (p.pending) {
            if (turnNow < 0) return;                       // waiting for the turn the repeat starts on
            p.pending = false; p.step = turnNow; saveProgress(p); return;
        }
        if (turnNow !== p.step) {
            if (turnNow >= len) {
                if (p.step >= len) return;            // already over: nothing to say
                p.step = len; logAction(`↻ ${tc.seen} turns already played - opening is over, playing your ticked skills`);
            }
            else { logAction(`↻ This is your turn ${turnNow + 1} - continuing the opening from step ${turnNow + 1}`); p.step = turnNow; }
            saveProgress(p); openingRetries = 0;
        }
    }

    // Start a build right now, in the middle of a battle. It starts at the step that matches your bar
    // (bar 0 → move 1, 25 → move 2 … full bar → move 5), so its ⚡ moves still land on full-bar turns.
    function startBuildNow(set) {
        if (!pageReady() || set !== playSet()) return;
        const tc = lsGet(TURNS_KEY, null);
        if (!tc || tc.match !== matchKey()) return;
        const bar = focusNow();
        const want = bar >= 100 ? 100 : Math.max(0, Math.min(75, Math.round(bar / 25) * 25));
        let phase = 0; while (phase < 8 && barAtStep(phase) !== want) phase++;
        if (phase >= 8) phase = 0;
        tc.offset = tc.seen - phase; tc.exact = true; lsSet(TURNS_KEY, tc);
        saveProgress({ match: matchKey(), step: phase });
        openingRetries = 0; openingTrouble = 0;
        const len = openingSeq(set).length;
        logAction(len ? `▶ Build switched - playing from move ${phase + 1}` : '▶ Ticked skills only from now on');
    }

    // ---- Solo or Party? ----
    let typeCache = { match: null, type: null };
    function detectBattleType() {
        try {
            const m = (typeof stateData !== 'undefined' && stateData && stateData.match) || {};
            const txt = [m.ladder, m.ladder_type, m.mode, m.type, m.format].filter(Boolean).join(' ').toLowerCase();
            if (/party|team|group|guild/.test(txt)) return 'party';
            if (/solo|1v1|duel/.test(txt)) return 'solo';
        } catch {}
        try {
            const pill = [...document.querySelectorAll('.pill')].find(p => /ladder/i.test((p.querySelector('.lbl') || {}).textContent || ''));
            const v = ((pill && pill.querySelector('.val')) || {}).textContent || '';
            if (/party/i.test(v)) return 'party';
            if (/solo/i.test(v)) return 'solo';
        } catch {}
        try {
            if (/1v1 duel/i.test(document.body.innerText || '')) return 'solo';
        } catch {}
        try {
            const count = (side) => Object.values((stateData.teams && stateData.teams[side] && stateData.teams[side].players_by_num) || {})
                .filter(u => u && u.key && (u.username || u.name)).length;
            if (count('ally') > 1 || count('enemy') > 1) return 'party';
        } catch {}
        return 'solo';
    }
    const typeOverride = () => { const v = lsGet(TYPE_KEY, 'auto'); return v === 'solo' || v === 'party' ? v : 'auto'; };
    function autoBattleType() {
        const mk = matchKey();
        if (typeCache.match !== mk || !typeCache.type) {
            if (!pageReady()) return 'solo';
            typeCache = { match: mk, type: detectBattleType() };
        }
        return typeCache.type;
    }
    const playSet = () => (typeOverride() === 'auto' ? autoBattleType() : typeOverride());
    let editSet = null;                       // which setup the panel is showing
    const getEditSet = () => editSet || playSet();

    function findSkillByName(name) {
        let want = norm(name);
        const list = usableSkills(getSkills());
        return list.find(s => norm(s.name) === want) ||
               list.find(s => norm(s.name).replace(/\s/g, '') === want.replace(/\s/g, '')) || null;
    }

    let openingRetries = 0;
    let openingTrouble = 0;          // problems in a row; at 3 the opening is dropped for this match
    const OPENING_TROUBLE_LIMIT = 3;

    // Play the rest of the opening on paper from the REAL tokens and bar right now.
    // Returns how many full-bar turns would fail to fire their planned (paid) skill.
    // slashNow: true = play Slash this turn, or a skill object = play that skill this turn instead of the planned one
    function brokenFullBarTurns(seq, step, slashNow) {
        let t = tokensNow(), f = focusNow(), broken = 0;
        for (let i = step; i < seq.length; i++) {
            const planned = findSkillByName(seq[i]);
            const now = i === step && slashNow ? (slashNow === true ? { cost: 0, requires_full_resource: 0 } : slashNow) : null;
            const sk = now || planned;
            const boosted = f >= 100;
            const cost = sk ? Number(sk.cost || 0) : 0;
            const full = sk ? Number(sk.requires_full_resource || 0) > 0 : false;
            const ok = !!sk && cost <= t && (!full || boosted);
            if (!ok && boosted && planned && Number(planned.cost || 0) > 0 && i > step) broken++;
            const spent = ok ? cost : 0;
            t = Math.min(TOKEN_CAP, t - spent + (spent === 0 ? 3 : 0));
            f = nextBar(f);
        }
        return broken;
    }

    // v2.7: does the rest of your build still work from your REAL tokens? (every paid / ⚡ step affordable)
    function presetStillWorks(seq, step) {
        let t = tokensNow(), f = focusNow();
        for (let i = step; i < seq.length; i++) {
            const sk = findSkillByName(seq[i]);
            if (!sk) return false;
            const cost = Number(sk.cost || 0), full = Number(sk.requires_full_resource || 0) > 0;
            if (cost > t || (full && f < 100)) return false;
            t = Math.min(TOKEN_CAP, t - cost + (cost === 0 ? 3 : 0));
            f = nextBar(f);
        }
        return true;
    }
    // v2.7: best combination for the rest of the build, from your REAL tokens and bar, by your 📊 damage.
    // Exact search over every turn left (tokens 0-40 x skills): picks the skill to play NOW.
    function bestComboNow(seq, step) {
        const table = dmgTable();
        const skills = usableSkills(getSkills()).filter(s => String(s.target || 'enemy') === 'enemy' && !refusedThisTurn.has(String(s.id)));
        if (!skills.length || skills.some(s => !table[s.name] || table[s.name].n == null)) return null;   // needs every skill's damage
        const H = Math.max(1, Math.min(40, seq.length - step));
        const bars = []; { let f = focusNow(); for (let i = 0; i < H; i++) { bars.push(f); f = nextBar(f); } }
        const val = (s, i) => {
            const r = table[s.name] || {}, boosted = bars[i] >= 100;
            const hit = boosted && r.f != null ? r.f : r.n;
            const dot = r.d != null && r.k ? r.d * Math.min(r.k, H - 1 - i) : 0;
            return (hit || 0) + dot;
        };
        // V[i][t] = best damage from turn i with t tokens
        let next = new Array(TOKEN_CAP + 1).fill(0);
        let choiceNow = null;
        for (let i = H - 1; i >= 0; i--) {
            const cur = new Array(TOKEN_CAP + 1).fill(-Infinity), pick = new Array(TOKEN_CAP + 1).fill(null);
            for (let t = 0; t <= TOKEN_CAP; t++) {
                for (const s of skills) {
                    const cost = Number(s.cost || 0), full = Number(s.requires_full_resource || 0) > 0;
                    if (cost > t || (full && bars[i] < 100)) continue;
                    const t2 = Math.min(TOKEN_CAP, t - cost + (cost === 0 ? 3 : 0));
                    const v = val(s, i) + next[t2];
                    const planned = i === 0 && norm(s.name) === norm(seq[step] || '');
                    if (v > cur[t] + 1e-6 || (Math.abs(v - cur[t]) <= 1e-6 && planned)) { cur[t] = v; pick[t] = s; }
                }
                if (cur[t] === -Infinity) cur[t] = next[Math.min(TOKEN_CAP, t + 3)];
            }
            if (i === 0) choiceNow = pick[Math.max(0, Math.min(TOKEN_CAP, tokensNow()))];
            next = cur;
        }
        return choiceNow;
    }

    function pickOpeningSkill(set) {
        {   // v2.7: preset first; if it can't work any more from your real tokens, the best combination instead
            const seq0 = openingSeq(set), step0 = getProgress().step;
            if (!presetStillWorks(seq0, step0)) {
                const best = bestComboNow(seq0, step0);
                if (best && canAfford(best)) {
                    const planned = seq0[step0];
                    return { skill: best, note: norm(best.name) === norm(planned || '') ? `re-planned for 🪙${tokensNow()}` : `re-planned for 🪙${tokensNow()}: ${best.name} instead of ${planned}` };
                }
            }
        }
        const seq = openingSeq(set);
        const step = getProgress().step;
        const wanted = seq[step];
        let skill = findSkillByName(wanted);
        let note = '';
        if (!skill) note = `"${wanted}" not found`;
        else if (openingRetries >= MAX_RETRIES) { note = `${skill.name} was refused`; skill = null; }
        else if (!canAfford(skill)) { note = `${skill.name} not affordable (🪙${tokensNow()}, bar ${focusNow()})`; skill = null; }

        // Token guard: on a normal turn, don't spend if it means your next full-bar hit can't fire.
        if (skill && focusNow() < 100 && Number(skill.cost || 0) > 0 && !Number(skill.requires_full_resource || 0)) {
            const ifSpend = brokenFullBarTurns(seq, step, false);
            const ifSlash = brokenFullBarTurns(seq, step, true);
            if (ifSpend > ifSlash) {
                const slash = usableSkills(getSkills()).find(x => Number(x.cost || 0) === 0 && String(x.target || 'enemy') === 'enemy');
                if (slash) return { skill: slash, note: `saved 🪙 for the full-bar hit instead of ${skill.name}`, guard: true };
            }
        }
        // Safety net: never waste a full bar on a free hit. If the build says Slash (or another free skill) on a
        // full-bar turn and your ⚡ skill is affordable without costing a later full-bar hit, use the ⚡ skill.
        if (skill && Number(skill.cost || 0) === 0 && focusNow() >= focusMax()) {
            const big = usableSkills(getSkills())
                .filter(x => Number(x.requires_full_resource || 0) > 0 && String(x.target || 'enemy') === 'enemy' && !refusedThisTurn.has(String(x.id)) && canAfford(x))
                .sort((a, b) => Number(b.cost || 0) - Number(a.cost || 0))[0];
            if (big && brokenFullBarTurns(seq, step, big) <= brokenFullBarTurns(seq, step, false))
                return { skill: big, note: `full bar: ${big.name} instead of ${skill.name}` };
        }
        if (skill) return { skill };
        // Full bar but the planned hit can't be paid: use the full bar on your strongest affordable attack
        // (by your 📊 damage, else the priciest) - as long as it doesn't cost a later full-bar hit.
        if (focusNow() >= focusMax()) {
            const dmg = dmgTable();
            const power = (x) => { const r = dmg[x.name] || {}; const v = r.f != null ? r.f : r.n; return v != null ? v : Number(x.cost || 0); };
            const slashBroken = brokenFullBarTurns(seq, step, true);
            const best = usableSkills(getSkills())
                .filter(x => String(x.target || 'enemy') === 'enemy' && !refusedThisTurn.has(String(x.id)) && canAfford(x) && Number(x.cost || 0) > 0)
                .filter(x => brokenFullBarTurns(seq, step, x) <= slashBroken)
                .sort((a, b) => power(b) - power(a))[0];
            if (best) return { skill: best, note: `${note} → ${best.name} on the full bar`, trouble: true };
        }
        const fb = cheapestAttack();
        return fb ? { skill: fb, note: `${note} → ${fb.name}`, trouble: true } : null;
    }

    // Compare real tokens with what the plan expected at this step (to spot where tokens go missing).
    let lastPlanWarnStep = -1;
    function checkAgainstPlan(set) {
        const step = getProgress().step;
        if (step === lastPlanWarnStep) return;
        const plan = planTurns(openingSeq(set)).turns;
        if (!plan[step]) return;
        const expected = plan[step].tokensBefore, real = tokensNow();
        if (expected !== real) {
            lastPlanWarnStep = step;
            logAction(`ℹ️ Turn ${step + 1}: you have 🪙${real}, the plan expected 🪙${expected} (${real > expected ? '+' : ''}${real - expected})`);
            logMove(`  ℹ️ before turn ${step + 1}: 🪙${real}, plan said 🪙${expected}`);
        }
    }

    // Did our action go through? (turn passed, or tokens/focus changed)
    async function confirmTurnPassed(before) {
        const start = Date.now();
        while (Date.now() - start < TURN_CONFIRM_MS) {
            if (tokensNow() !== before.tokens || focusNow() !== before.focus) return true;
            if (!myTurnNow()) sawTurnEnd = true;
            await sleep(120);
        }
        return sawTurnEnd;   // turn moved on even though we didn't see the numbers change
    }

    // The bar shows where you are in the 5-turn cycle (every skill adds 25):
    // 0 -> 1st turn of the cycle, 25 -> 2nd, 50 -> 3rd, 75 -> 4th, 100 -> 5th (full bar).
    // If the opening ever slips (a missed or extra move), jump to the next step that matches the bar.
    function resyncOpening(set) {
        const bar = focusNow();
        if (bar % 25 !== 0 || bar > 100 || focusMax() !== 100) return;
        const p = getProgress();
        const len = openingSeq(set).length;
        if (barAtStep(p.step) === bar) return;
        let s = p.step;
        while (s < len && barAtStep(s) !== bar) s++;
        if (s !== p.step) {
            logAction(`↻ Re-synced opening: step ${p.step + 1} → ${Math.min(s, len) + 1} to match your bar (${bar})`);
            p.step = s; saveProgress(p); openingRetries = 0;
        }
    }

    // Never wait forever on the game: give up after a few seconds and try again next tick.
    function withTimeout(promise, ms) {
        return Promise.race([Promise.resolve(promise), new Promise(r => setTimeout(() => r('__timeout__'), ms))]);
    }

    // Keep enemy turns at 1s (solo). At most one request every 5 seconds; AUTO PLAY is handled separately.
    let lastFastModeAt = 0;
    const fastTry = { match: null, tries: 0, off: false };
    async function ensureFastMode() {
        if (typeof currentSoloControlMode !== 'function' || typeof setSoloControlMode !== 'function') return;
        if (gameAutoOn() || Date.now() - lastFastModeAt < 5000) return;
        const mk = matchKey();
        if (fastTry.match !== mk) Object.assign(fastTry, { match: mk, tries: 0, off: false });
        if (fastTry.off) return;
        try {
            if (currentSoloControlMode() === 'fast_enemy') { fastTry.tries = 0; return; }
            // v2.7.1: if the game doesn't take it after 3 tries (e.g. not available in this battle), stop asking
            if (fastTry.tries >= 3) { fastTry.off = true; logAction('ℹ️ 1-second turns not available in this battle - left as the game set it'); return; }
            fastTry.tries++;
            lastFastModeAt = Date.now();
            await withTimeout(setSoloControlMode('fast_enemy'), 4000);
        } catch { fastTry.tries++; }
    }
    const gameAutoOn = () => { try { return typeof currentAutoPlayEnabled === 'function' && !!currentAutoPlayEnabled(); } catch { return false; } };

    // The game's own AUTO PLAY: the server plays your turns while it's on (and they don't count).
    // We try to switch it off at most twice per battle, checking in between. If it keeps coming back
    // (a party setting or another script), we stop touching it - no tug-of-war - and play nothing
    // until it's off, so there are never two moves in one turn.
    const autoFight = { match: null, tries: 0, lastTry: 0, gaveUp: false };
    async function handleGameAutoPlay() {
        const mk = matchKey();
        if (autoFight.match !== mk) Object.assign(autoFight, { match: mk, tries: 0, lastTry: 0, gaveUp: false, offSince: 0 });
        if (!gameAutoOn()) { if (!autoFight.offSince) autoFight.offSince = Date.now(); return false; }
        // It stayed off for a while before coming back: a one-off, not a tug-of-war - allow 2 new tries.
        if (autoFight.offSince && Date.now() - autoFight.offSince > 20000) { autoFight.tries = 0; autoFight.gaveUp = false; }
        autoFight.offSince = 0;
        if (autoFight.gaveUp && Date.now() - autoFight.lastTry < 20000) return true;
        if (Date.now() - autoFight.lastTry < 4000) return true;          // give the last try time to land
        if (autoFight.tries >= 2) {
            if (Date.now() - autoFight.lastTry > 20000) { autoFight.tries = 0; autoFight.gaveUp = false; return true; }   // v2.7: try again later, never give up
            autoFight.gaveUp = true;
            logAction('⚠️ AUTO PLAY keeps turning back on (another script or a teammate?) - turn it off so your build plays.');
            return true;
        }
        autoFight.tries++; autoFight.lastTry = Date.now();
        try {
            if (autoFight.tries === 1 && typeof setSoloControlMode === 'function' && playSet() !== 'party') {
                await withTimeout(setSoloControlMode('fast_enemy'), 4000);    // solo: back to manual, enemy 1s
            } else {
                const btn = document.getElementById('autoPlayBtn');          // party: the AUTO PLAY button (one press)
                if (btn && !btn.disabled) btn.click();
            }
        } catch {}
        logAction(`⚠️ AUTO PLAY was on - switching it off (${autoFight.tries}/2)`);
        return true;
    }

    // Party hybrid: AUTO PLAY stays ON for everyone else's turns (fast fights), and is switched OFF only
    // for YOUR turn so your build plays (the server's AUTO PLAY would otherwise play your turn itself).
    // If you switch AUTO PLAY off (or on) yourself, the script follows your choice for the rest of the battle.
    // AUTO PLAY acts about 1s into your turn, and the page only learns it's your turn on its next refresh,
    // so switching it off AT your turn often comes too late. Instead we learn how long one round takes
    // (time between two of your turns) and switch AUTO PLAY off a few seconds BEFORE your next turn.
    let HYB_LEAD_MS = 700;           // ms after the player before you starts: when to pause (self-adjusting)
    const hyb = { match: null, clickAt: 0, expect: null, lastBar: null, moved: false, myTn: null, gap: 0, sawMine: false, tn: null, tnAt: 0, pausedAt: 0, pauseTn: null, stolen: 0, margin: 0, safeLogged: false };
    setInterval(() => { try { if (pageReady()) hybTimes(); } catch {} }, 50);   // notice each move within 50ms
    function clickAutoBtn() {
        const btn = document.getElementById('autoPlayBtn');
        if (!btn || btn.disabled) return false;
        hyb.clickAt = Date.now(); hyb.expect = !gameAutoOn(); btn.click(); return true;
    }
    // Party setting (panel): "⚡ Fast party fights". ON (default): the script manages AUTO PLAY itself -
    // ON for everyone else's turns, OFF just before and during yours. OFF: the script never touches AUTO PLAY.
    const PARTY_AUTO_KEY = NS + ':partyAutoHelp';
    const partyAutoHelp = () => lsGet(PARTY_AUTO_KEY, true) !== false;   // v2.9: back - AUTO PLAY on for everyone, paused only for your turn
    // Timing (all from what the game shows): every fighter's move raises turn_no by 1, and with AUTO PLAY on
    // the game plays each fighter 1s after their turn starts. So when we see the player JUST BEFORE you start,
    // their move lands ~1s later and your turn starts right then. We switch AUTO PLAY off at that moment:
    // after their move (so they never wait out their 10s timer) and before the game could play yours.
    function hybTimes() {
        const now = Date.now();
        let tn = null;
        try { const v = Number(stateData.match.turn_no); if (Number.isFinite(v)) tn = v; } catch {}
        if (tn !== null && tn !== hyb.tn) { hyb.tn = tn; hyb.tnAt = now; }
    }
    // v2.6: every turn the game plays for you makes the pause start one fighter earlier (up to 2),
    // and after 2 stolen turns AUTO PLAY simply stays OFF for the rest of the battle, so your
    // build (and your tokens for the full-bar hits) can't be spent by the game again.
    let lastStolenAt = 0;
    function hybStolen() {
        if (Date.now() - lastStolenAt < 4000) return;      // the same stolen turn seen twice
        lastStolenAt = Date.now();
        hyb.stolen++; hyb.margin = Math.min(2, hyb.margin + 1);
        logMove(`  ⏱️ the game played one of your turns (${hyb.stolen} this battle) - pausing AUTO PLAY a step earlier, build re-planned from your tokens`);
    }
    // v2.9: the page refreshes the battle about once a second; near your turn we ask it to refresh
    // every ~250 ms (the game's own pollState), so the script sees your turn before AUTO PLAY's ~1 s.
    let lastPollAt = 0, pollBroken = false;
    function fastPoll() {
        if (pollBroken || typeof pollState !== 'function' || Date.now() - lastPollAt < 250) return;
        lastPollAt = Date.now();
        try { const r = pollState(); if (r && typeof r.catch === 'function') r.catch(() => {}); }
        catch (e) { pollBroken = true; console.debug('[SkillPlayer] pollState not usable, fast refresh off', e); }
    }
    function partyHybrid() {
        if (!partyAutoHelp()) return;
        hybTimes();
        const mk = matchKey(), on = gameAutoOn(), now = Date.now(), bar = focusNow(), tn = hyb.tn;
        if (hyb.match !== mk) Object.assign(hyb, { match: mk, clickAt: 0, expect: null, lastBar: bar, moved: false, myTn: null, gap: 0, sawMine: false, pausedAt: 0, pauseTn: null, stolen: 0, margin: 0, safeLogged: false });
        const mine = myTurnNow();
        // v2.9.1: fighters still alive on both sides (a fighter who died no longer takes a turn)
        let living = 0;
        try { for (const side of ['ally', 'enemy']) for (const u of Object.values((stateData.teams[side] || {}).players_by_num || {})) if (u && u.alive !== false && !(u.hp != null && Number(u.hp) <= 0)) living++; } catch {}
        const markMyTurn = (t) => {
            if (t == null) return;
            if (hyb.myTn != null && t > hyb.myTn) { const g = t - hyb.myTn; if (g >= 2 && g <= 20) hyb.gap = hyb.gap ? Math.min(g, Math.round((hyb.gap + g) / 2)) : g; }
            hyb.myTn = t;
            hyb.livingAtMine = living;
        };
        if (mine && !hyb.sawMine) {
            markMyTurn(tn);
            // we paused but the player before you then sat on their timer: pause a bit later next time
            if (hyb.pausedAt && hyb.pauseTn === tn - 1 && now - hyb.pausedAt > 3000) HYB_LEAD_MS = Math.min(1600, HYB_LEAD_MS + 200);
            hyb.pausedAt = 0;
        }
        if (bar !== hyb.lastBar) {
            if (!hyb.sawMine && !mine && tn != null && now - lastActionAt > 5000) {
                markMyTurn(tn - 1);                                   // the game played your turn without us
                HYB_LEAD_MS = Math.max(200, HYB_LEAD_MS - 200);       // pause a bit earlier next time
                hybStolen();
            }
            hyb.lastBar = bar;
        }
        hyb.sawMine = mine;
        if (waitTurnEnd) hyb.moved = true;
        if (!mine) hyb.moved = false;
        if (hyb.expect !== null) { if (on === hyb.expect || now - hyb.clickAt > 2500) hyb.expect = null; else return; }
        const alive = (typeof myAlive === 'undefined' || myAlive) && !(meNow() && meNow().alive === false);
        if (hyb.myTn == null && !mine) return;                       // before your first turn: AUTO PLAY as you set it
        let n = hyb.gap;
        if (!n) { n = 0; try { for (const side of ['ally', 'enemy']) for (const u of Object.values((stateData.teams[side] || {}).players_by_num || {})) if (u && u.alive !== false && !(u.hp != null && Number(u.hp) <= 0)) n++; } catch {} n = Math.max(2, n); }
        // v2.9.1: fighters who died since your last turn make this round shorter, so your turn comes sooner
        const died = hyb.livingAtMine != null ? Math.max(0, hyb.livingAtMine - living) : 0;
        const due = hyb.myTn != null ? hyb.myTn + Math.max(1, n - died) : null;
        let wantOff = false;
        const safeMode = false;   // v2.9: never slow the whole battle down; pause earlier instead (margin) + re-plan
        if (safeMode && !hyb.safeLogged) { hyb.safeLogged = true; logAction('⚠️ The game played 2 of your turns - AUTO PLAY stays OFF for the rest of this battle so your build plays.'); }
        if (alive && safeMode) wantOff = true;                                             // safe mode: never let the game play you
        else if (alive && mine && !hyb.moved) wantOff = true;                              // your turn
        else if (alive && !mine && tn != null && due != null) {
            if (hyb.margin && tn >= due - 1 - hyb.margin && tn < due - 1) wantOff = true;  // pause earlier after a stolen turn
            else if (tn === due - 1 && now - hyb.tnAt >= HYB_LEAD_MS) wantOff = true;     // the player before you has just moved
            else if (tn >= due && tn <= due + 1) wantOff = true;                           // your turn is starting
        }
        // your turn is near (or here and not played yet): refresh faster so we act before the game does
        if (alive && ((mine && !hyb.moved) || (!mine && tn != null && due != null && tn >= due - 1 - hyb.margin && tn <= due + 1))) fastPoll();
        if (wantOff && on && !hyb.pausedAt) { hyb.pausedAt = now; hyb.pauseTn = tn; }
        if (on !== !wantOff && clickAutoBtn()) logAction(wantOff ? 'Party: AUTO PLAY paused for your turn' : 'Party: AUTO PLAY back on');
    }

    // ---- main loop ----
    let acting = false;
    let waitTurnEnd = false;     // we already moved this turn: wait until the turn changes
    let lastActionAt = 0;
    let sawTurnEnd = false;
    let actingSince = 0;
    let myTurnSeenAt = 0;            // when we first saw that it's your turn
    const REACT_MS = 0;              // v2.7: act the moment your turn starts (never let the 10 s turn timer run out)
    let logCountAtMove = 0;
    let lastStateSig = '';
    function logCount() { try { return typeof logDetailsMap !== 'undefined' && logDetailsMap ? Object.keys(logDetailsMap).length : 0; } catch { return 0; } }
    async function tick() {
        // Watchdog: if a move has been "in progress" for too long, unstick it.
        if (acting && Date.now() - actingSince > 15000) {
            acting = false; waitTurnEnd = false;
            logAction('🔧 Was stuck waiting on the game - unstuck');
        }
        if (!isPvpPage()) return;     // never play or count turns outside PvP
        silenceOldSkillPlayers();
        rememberSkills();
        updateTurnCounter();          // counts your turns even while Auto-play is off
        updateStatus();
        if (!isEnabled() || !pageReady()) return;
        if (stateData.match && stateData.match.ended) return;
        if (!myTurnNow()) { waitTurnEnd = false; sawTurnEnd = true; refusedThisTurn.clear(); openingRetries = 0; myTurnSeenAt = 0; }
        // tokens/bar changed without us (e.g. the game's turn timer played): it's a new turn
        const sig = tokensNow() + '/' + focusNow();
        if (!acting && sig !== lastStateSig) { refusedThisTurn.clear(); openingRetries = 0; }
        lastStateSig = sig;
        if (waitTurnEnd && logCount() > logCountAtMove + 1) waitTurnEnd = false;   // enemy acted since our move
        if (acting) return;

        if (acting) return;
        acting = true; actingSince = Date.now();
        let autoOnNow = false;
        const party = playSet() === 'party';
        try {
            if (party && partyAutoHelp()) { partyHybrid(); if (!gameAutoOn()) await ensureFastMode(); }   // fast: AUTO PLAY on between your turns, off for yours
            else {                                          // solo, or party with Fast party fights OFF: AUTO PLAY stays OFF all battle
                autoOnNow = await handleGameAutoPlay();
                if (!autoOnNow) await ensureFastMode();     // v2.7.1: party too - teammates' / enemies' turns at 1 s
            }
        }
        finally { acting = false; }
        if (autoOnNow) return;                 // the game is playing this turn: never add a second move

        const alive = typeof myAlive === 'undefined' || myAlive;
        if (!myTurnNow() || !alive) return;
        if (waitTurnEnd && Date.now() - lastActionAt < NEXT_TURN_TIMEOUT_MS) return;
        // A short moment at the start of your turn, so you can still tick / untick skills before it acts.
        if (!myTurnSeenAt) myTurnSeenAt = Date.now();
        if (Date.now() - myTurnSeenAt < (party && partyAutoHelp() ? 0 : REACT_MS)) return;   // hybrid: act at once, before AUTO PLAY's 1s timer

        acting = true;
        actingSince = Date.now();
        try {
            const set = playSet();
            const thisTurn = turnNo();          // your turn number right now (null if unknown)
            alignOpeningToTurn(set);
            if (openingActive(set)) {
                const tc = lsGet(TURNS_KEY, null);
                if (!tc || !tc.exact) resyncOpening(set);   // no exact count: line up with the bar instead
                if ((getProgress().run || 1) === 1) checkAgainstPlan(set);
            }
            const inOpening = openingActive(set);
            const pick = inOpening ? pickOpeningSkill(set) : pickListSkill(set);
            if (!pick) return; // nothing affordable this turn, wait for next
            const skill = pick.skill;
            const target = String(skill.target || 'enemy');
            if (target === 'enemy' && !pickEnemyTarget()) return;

            const before = { tokens: tokensNow(), focus: focusNow() };
            sawTurnEnd = false;
            const res = await withTimeout(useSkill(String(skill.id), target), 6000);
            if (res === '__timeout__') logAction(`${skill.name}: the game took too long to answer`);
            const ok = await confirmTurnPassed(before);
            const after = `🪙${before.tokens}→${tokensNow()}`;
            // Was that change really OUR move? (a paid skill lowers tokens, a free one never does)
            const delta = tokensNow() - before.tokens, paid = Number(skill.cost || 0) > 0;
            // v2.6.1: a paid skill must cost EXACTLY its price. If tokens moved by another amount, the game's
            // AUTO PLAY played a different skill that turn (e.g. Black Sky Volley 15 instead of Deadeye 8).
            const notOurs = ok && ((paid && delta !== -Number(skill.cost || 0)) || (!paid && delta < 0));
            const gameSkill = notOurs && delta < 0 ? usableSkills(getSkills()).find(x => Number(x.cost || 0) === -delta) : null;
            if (res === '__timeout__' || notOurs) {
                // The game didn't answer in time or played the turn itself (turn timer): wait for the next turn.
                waitTurnEnd = true; lastActionAt = Date.now(); logCountAtMove = logCount();
                refusedThisTurn.clear(); openingRetries = 0;
                logAction(notOurs ? `The game played that turn itself (${after}) - continuing next turn` : 'No answer from the game - continuing next turn');
                if (notOurs && playSet() === 'party') { HYB_LEAD_MS = Math.max(200, HYB_LEAD_MS - 200); if (partyAutoHelp()) hybStolen(); }
                if (notOurs) logMove(`  ⏱️ ${thisTurn ? 'turn ' + thisTurn : 'a turn'}: the game played it itself${gameSkill ? ' (' + gameSkill.name + ')' : ''} (${after}) - ${skill.name} not played`);
                return;
            }
            if (ok) { waitTurnEnd = true; lastActionAt = Date.now(); logCountAtMove = logCount(); refusedThisTurn.clear(); }
            else refusedThisTurn.add(String(skill.id));

            if (inOpening) {
                const p = getProgress();
                if (ok) {
                    setLast(`Opening ${p.step + 1}: ${skill.name}${pick.note ? ' (' + pick.note + ')' : ''}`);
                    logMove(`Turn ${p.step + 1} · ${skill.name} · ${after}${pick.note ? ' · ' + pick.note : ''}`);
                    p.step++;
                    openingRetries = 0;
                    openingTrouble = pick.trouble ? openingTrouble + 1 : 0;
                } else if (!myTurnNow()) {
                    // the turn ended before our click landed (e.g. AUTO PLAY was faster): not the build's fault
                    logMove(`  ⏱️ turn ${p.step + 1}: the game moved first - ${skill.name} not played`);
                } else {
                    openingRetries++;
                    openingTrouble++;
                    setLast(`${skill.name}: no response, retrying`);
                    logAction(`${skill.name}: no response, will retry`);
                }
                if (openingTrouble >= OPENING_TROUBLE_LIMIT) {
                    p.dropped = true;
                    openingTrouble = 0;
                    logAction('⚠️ Build kept failing - playing ticked skills this battle');
                }
                saveProgress(p);
            } else if (ok) {
                setLast(skill.name);
                logMove(`${thisTurn ? 'Turn ' + thisTurn + ' · ' : ''}${skill.name} · ${after}`);
            }
        } catch (e) {
            console.warn('[SkillPlayer] action failed:', e);
        } finally {
            setTimeout(() => { acting = false; }, ACTION_DELAY_MS);
        }
    }

    // ---------------------------------------------------------------------
    // SOLO LOOP (added in this patched copy, not by the Dagorath Alliance)
    // Lobby: check the solo tokens -> press the game's own "Find Solo Match" -> the Skill Player plays the
    // battle -> back to the lobby. At 0 tokens it switches itself off. It never touches the refill buttons.
    // The state lives in sessionStorage: only the tab you started it in loops, and it survives page loads.
    // Every wait compares clock times inside loopTick (driven by the Worker clock), so hidden tabs keep going.
    // ---------------------------------------------------------------------
    const LOOP = { LOBBY_MS: 3000, END_MS: 4000, RETRY_MS: 60000, NO_REPLY_MS: 45000, STUCK_MS: 180000, NET_MS: 30000, STALE_MS: 600000, MAX_FAILS: 5 };
    const LOOP_KEY = NS + ':soloLoop';
    const loopGet = () => { try { return JSON.parse(sessionStorage.getItem(LOOP_KEY) || 'null') || {}; } catch { return {}; } };
    const loopSave = (o) => { try { sessionStorage.setItem(LOOP_KEY, JSON.stringify(o)); } catch {} };
    const loopOn = () => loopGet().on === true;
    const pageAt = Date.now();
    const lp = { nextAt: pageAt + LOOP.LOBBY_MS, clickedAt: 0, reply: null, realAlert: null, endedAt: 0, sig: '', sigAt: pageAt, leaving: false, leaveAt: 0, text: '' };

    function loopSay(text) { lp.text = text; loopDraw(); }
    function loopRestoreAlert() { if (lp.realAlert) { window.alert = lp.realAlert; lp.realAlert = null; } }
    function loopStop(why) {
        const st = loopGet();
        if (!st.on) return;
        Object.assign(st, { on: false, queued: false, why, endAt: Date.now() });
        loopSave(st);
        loopRestoreAlert();
        lp.clickedAt = 0; lp.text = '';
        console.log('[SkillPlayer] solo loop stopped:', why);
        try { refreshPanelIfNeeded(true); } catch {}   // not ready yet while the script is still starting
    }
    function loopStart() {
        const now = Date.now();
        setEnabled(true);                           // the loop needs "Play my turns"
        loopSave({ on: true, startAt: now, beat: now, played: 0, won: 0, fails: 0, reloads: 0, queued: false, last: '' });
        Object.assign(lp, { nextAt: now + LOOP.LOBBY_MS, clickedAt: 0, reply: null, endedAt: 0, sig: '', sigAt: now, leaving: false, leaveAt: 0, text: '' });
        refreshPanelIfNeeded(true);
    }
    // Solo tokens as the lobby shows them ("Tokens: 27" in the Solo Ladder box); null when not on the page.
    function loopTokens() {
        const btn = document.querySelector('.js-matchmake[data-ladder="solo"], .js-refill[data-ladder="solo"]');
        const box = btn && btn.closest('section');
        for (const p of box ? box.querySelectorAll('.info-pill') : []) {
            const m = (p.textContent || '').match(/tokens\s*:\s*([\d,]+)/i);
            if (m) return Number(m[1].replace(/,/g, ''));
        }
        return null;
    }
    function loopFail(why) {
        const st = loopGet();
        st.fails = (st.fails || 0) + 1; st.queued = false;
        loopSave(st);
        if (st.fails >= LOOP.MAX_FAILS) return loopStop(`${LOOP.MAX_FAILS} problems in a row (last: ${why})`);
        lp.nextAt = Date.now() + LOOP.RETRY_MS;
        loopSay(`${why} - trying again in ${Math.round(LOOP.RETRY_MS / 1000)}s (${st.fails}/${LOOP.MAX_FAILS})`);
    }
    // Load a page only after checking that the site answers, so a dropped connection can't strand the tab
    // on the browser's error page (where no script runs).
    async function loopGo(url) {
        if (lp.leaving || Date.now() < lp.leaveAt) return;
        lp.leaving = true;
        try {
            const res = await withTimeout(fetch(url, { credentials: 'same-origin', cache: 'no-store' }), 20000);
            if (!loopOn()) return;
            if (res && res.ok) {
                if (res.redirected && new URL(res.url).pathname !== new URL(url, location.href).pathname) return loopStop('the game sent us to another page (logged out?)');
                loopSave({ ...loopGet(), beat: Date.now() });
                location.href = url;
                lp.leaveAt = Date.now() + LOOP.NET_MS;
                return;
            }
        } catch {} finally { lp.leaving = false; }
        lp.leaveAt = Date.now() + LOOP.NET_MS;
        loopSay('No answer from the game - trying again');
    }
    function loopLobby(st, now) {
        if (lp.clickedAt) {                          // queue pressed: the game moves to the battle by itself
            if (lp.reply !== null) {
                const msg = lp.reply;
                lp.reply = null; lp.clickedAt = 0; loopRestoreAlert();
                if (/token/i.test(msg)) return loopStop(`the game said "${msg.slice(0, 80)}"`);
                return loopFail(msg.slice(0, 80) || 'Matchmaking failed');
            }
            if (now - lp.clickedAt > LOOP.NO_REPLY_MS) loopGo('/pvp.php');
            return;
        }
        if (now < lp.nextAt) return;
        // Queued before this page loaded, but no battle was opened.
        if (st.queued) return loopFail('Queued, but no battle opened');
        const tokens = loopTokens();
        if (tokens === 0) return loopStop('out of tokens');
        const btn = document.querySelector('.js-matchmake[data-ladder="solo"]');
        if (tokens === null || !btn || btn.disabled) {
            if (now - pageAt > LOOP.RETRY_MS) return loopGo('/pvp.php');
            loopFail('Solo tokens or the match button not found');
            return;
        }
        // The game reports matchmaking errors with alert(), which would freeze the tab all night: read it instead.
        lp.reply = null;
        if (!lp.realAlert) { lp.realAlert = window.alert; window.alert = (m) => { lp.reply = String(m == null ? '' : m); }; }
        lp.clickedAt = now;
        loopSave({ ...st, queued: true, beat: now });
        loopSay(`Finding a match (${tokens} token${tokens === 1 ? '' : 's'} left)`);
        btn.click();
    }
    function loopBattle(st, now) {
        const solo = (() => { try { return !!IS_SOLO_BATTLE && !IS_SPECTATOR; } catch { return false; } })();
        if (!solo) return loopSay('Waiting: this is not your solo match');
        const id = new URLSearchParams(location.search).get('match_id') || '';
        const match = pageReady() ? stateData.match : null;
        if (match && match.ended) {
            if (!lp.endedAt) {
                lp.endedAt = now;
                if (st.last !== id) {
                    let mine = 'ally';
                    try { mine = MY_BATTLE_SIDE; } catch {}
                    st.played = (st.played || 0) + 1;
                    if (String(match.winner_side || '') === mine) st.won = (st.won || 0) + 1;
                }
                loopSave({ ...st, last: id, queued: false, fails: 0, reloads: 0 });
                loopSay('Match over - back to the lobby');
            }
            if (now - lp.endedAt >= LOOP.END_MS) loopGo('/pvp.php');
            return;
        }
        if (st.queued) loopSave({ ...st, queued: false });
        let sig = '';
        try { sig = match ? `${match.turn_no}/${lastLogId}` : ''; } catch {}
        if (sig !== lp.sig) { lp.sig = sig; lp.sigAt = now; loopSay('Playing'); }
        else if (now - lp.sigAt > LOOP.STUCK_MS) {
            if ((st.reloads || 0) >= LOOP.MAX_FAILS) return loopStop('the battle stopped moving');
            loopSave({ ...st, reloads: (st.reloads || 0) + 1 });
            lp.sigAt = now;
            loopSay('Battle not moving - reloading');
            loopGo(location.pathname + location.search);
        }
    }
    function loopTick() {
        const st = loopGet();
        if (!st.on || !isPvpPage()) return;
        const now = Date.now();
        if (!isEnabled()) return loopStop('"Play my turns" was switched off');
        if (now - (st.beat || 0) > 30000) { st.beat = now; loopSave(st); }
        if (isLobby()) loopLobby(st, now);
        else if (location.pathname === '/pvp_battle.php') loopBattle(st, now);
    }
    // Coming back to a tab whose loop died long ago (browser closed, tab restored) must not start queueing.
    if (loopOn() && pageAt - (loopGet().beat || 0) > LOOP.STALE_MS) loopStop('the tab was away for too long');

    function loopDraw() {
        const el = document.getElementById(UI + 'LoopStat');
        if (!el) return;
        const st = loopGet();
        const score = `${st.played || 0} played, ${st.won || 0} won`;
        el.textContent = st.on ? `${lp.text || 'Starting'} · ${score}`
            : st.why ? `Stopped ${new Date(st.endAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}: ${st.why} · ${score}`
            : 'Plays solo matches until your tokens run out, then stops.';
    }
    function buildLoopBox() {
        const on = loopOn();
        const box = document.createElement('div');
        box.style.cssText = 'margin-bottom:8px;';
        const b = document.createElement('button');
        b.type = 'button'; b.id = UI + 'LoopBtn';
        b.textContent = on ? '⏹ Stop solo loop' : '🔁 Run solo matches';
        b.title = on ? 'Stops queueing. The current battle is still played.' : 'Queues and plays solo matches in this tab until you have 0 solo tokens. Never refills tokens.';
        b.style.cssText = btnCss + 'width:100%; padding:7px; font-weight:700;' + (on ? 'background:#6b2b2b;' : '');
        b.onclick = () => { if (loopOn()) loopStop('stopped by you'); else loopStart(); refreshPanelIfNeeded(true); };
        const stat = document.createElement('div');
        stat.id = UI + 'LoopStat';
        stat.style.cssText = 'margin-top:4px; font-size:10px; color:#9aa0be; line-height:1.35;';
        box.append(b, stat);
        return box;
    }

    const clock = () => { try { loopTick(); } catch (e) { console.warn('[SkillPlayer] solo loop:', e); } tick(); };
    let tickTimer = setInterval(clock, 300);
    // v2.6: hidden tabs slow page timers down (Chrome: to once a second or even once a minute), so the
    // script reacted too late and the game played your turn. A Worker clock keeps ticking on time.
    try {
        const src = 'setInterval(function(){postMessage(0)},200);';
        const wk = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
        let first = true;
        wk.onmessage = () => {
            if (first) { first = false; clearInterval(tickTimer); tickTimer = null; }
            try { if (pageReady()) hybTimes(); } catch {}
            clock();
        };
        wk.onerror = () => { if (!tickTimer) tickTimer = setInterval(clock, 300); };
    } catch (e) { console.debug('[SkillPlayer] worker clock unavailable, using normal timers', e); }

    // Two battle tabs at once share the same saved turn count and can confuse each other.
    // Each battle tab says "I'm here" every 2s; if another one did too recently, show a small note.
    const TABS_KEY = NS + ':battleTabs';
    const TAB_ID = Math.random().toString(36).slice(2);
    function checkOtherTabs() {
        const now = Date.now();
        const all = lsGet(TABS_KEY, {}) || {};
        for (const id of Object.keys(all)) if (now - all[id] > 6000) delete all[id];
        const inBattle = isPvpPage() && pageReady() && !(stateData && stateData.match && stateData.match.ended);
        if (inBattle) all[TAB_ID] = now; else delete all[TAB_ID];
        lsSet(TABS_KEY, all);
        const others = Object.keys(all).filter(id => id !== TAB_ID).length;
        const el = document.getElementById(UI + 'Tabs');
        if (el) el.style.display = inBattle && others ? 'block' : 'none';
    }
    setInterval(checkOtherTabs, 2000);
    window.addEventListener('beforeunload', () => { try { const all = lsGet(TABS_KEY, {}) || {}; delete all[TAB_ID]; lsSet(TABS_KEY, all); } catch {} });

    // ---- floating picker UI ----
    let lastSkillSignature = '';
    function skillSignature(skills) {
        return skills.map(s => s.id).join(',');
    }

    function renderToggleState() {
        const toggle = document.getElementById(UI + 'Toggle');
        if (toggle) toggle.checked = isEnabled();
    }

    // "Last moves" shows only YOUR moves (one line each). Everything else is a notice:
    // only the latest notice is shown, on its own line, with a count instead of repeats.
    const actionLog = [];
    let lastMoveLine = '';
    function logMove(text) {
        if (text === lastMoveLine) return;            // never show the same move twice
        lastMoveLine = text;
        actionLog.unshift(text);
        if (actionLog.length > 30) actionLog.pop();
        lsSet(NS + ':lastBattleMoves', { match: matchKey(), at: Date.now(), moves: actionLog.slice() });
        const el = document.getElementById(UI + 'Log');
        if (el) el.textContent = actionLog.join('\n');
    }
    let notice = { text: '', count: 0 };
    function logAction(text) {
        console.log('[SkillPlayer]', text);
        if (!/^⚠️/.test(text)) return;                 // info lines: console only (the game has its own battle log)
        if (notice.text === text) notice.count++;
        else notice = { text, count: 1 };
        drawNotice();
    }
    function drawNotice() {
        const el = document.getElementById(UI + 'Notice');
        if (!el) return;
        el.style.display = notice.text ? 'block' : 'none';
        el.textContent = notice.text + (notice.count > 1 ? `  (×${notice.count})` : '');
    }
    const turnNo = () => { const tc = lsGet(TURNS_KEY, null); return tc && tc.match === matchKey() && tc.exact ? tc.seen + 1 : null; };
    const setLast = () => updateStatus();

    function updateStatus() {
        const el = document.getElementById(UI + 'OpenStatus');
        if (el) {
            const set = getEditSet();
            const seq = openingSeq(set);
            const step = getProgress().step;
            if (isLobby() && !pageReady()) el.textContent = autoCount(set) ? `Ready: 🎭 build picked by opponent (${autoCount(set)}/4)` : seq.length ? `Ready: ${seq.length} turns` : 'No build - ticked skills play from turn 1';
            else if (set !== playSet()) el.textContent = `Editing ${set === 'party' ? 'Party' : 'Solo'} (not this battle)`;
            else if (!seq.length) el.textContent = 'No build picked - playing your ticked skills';
            else if (getProgress().dropped) el.textContent = 'Opening skipped this battle - playing your ticked skills';
            else if (step >= seq.length) el.textContent = `Build done - playing ticked skills`;
            else el.textContent = `▶ Turn ${step + 1} of ${seq.length} · next: ${seq[step]}`;
            // which build is playing against this opponent
            const vsEl = document.getElementById(UI + 'Vs');
            if (vsEl) {
                const b = pageReady() && set === playSet() ? opponentBase() : null;
                const k = activeBuildKey(set);
                const mapped = b && vsMap(set)[b] && presetSteps(vsMap(set)[b]);
                vsEl.style.display = set !== 'party' && pageReady() && set === playSet() && Object.keys(vsMap(set)).length ? 'block' : 'none';
                vsEl.textContent = !b ? (k ? `🎭 Opponent class not detected - using your Backup (⭐ ${k.slice(3)})` : '🎭 Opponent class not detected - playing ticked skills')
                    : `🎭 vs ${baseLabel(b)} → ${k ? '⭐ ' + k.slice(3) : 'ticked skills'}${mapped ? '' : ' (Backup)'}`;
            }
        }
        const last = document.getElementById(UI + 'Last');
        let paused = '';
        try { if (pageReady() && isEnabled() && playSet() === 'party' && partyAutoHelp()) paused = gameAutoOn() ? '<span>⚡ fast</span>' : '<span>⏸ AUTO PLAY paused</span>'; } catch {}
        if (last) {
            if (pageReady()) {
                const f = focusNow(), fm = focusMax(), pct = Math.max(0, Math.min(100, Math.round(f / fm * 100)));
                last.innerHTML = `<span class="tok">🪙 ${tokensNow()}</span><span class="sp-gauge${f >= fm ? ' full' : ''}" title="Bar ${f}/${fm}"><i style="width:${pct}%"></i></span><span>${f >= fm ? '⚡ FULL' : f + '/' + fm}</span>${paused}`;
            } else last.textContent = isLobby() ? 'Setup - applies to your next battle' : 'Waiting for battle data…';
        }
    }

    const btnCss = 'background:#2d3154; color:#e6e8ff; border:none; border-radius:5px; padding:3px 6px; cursor:pointer; font-size:11px;';
    const selCss = 'background:#1f2233; color:#e6e8ff; border:1px solid #333a5c; border-radius:5px; padding:2px; font-size:11px; width:100%;';

    // Plan the turns on paper: tokens and bar before/after each turn.
    // Every skill adds 25 to the bar; after a full-bar move it restarts (see afterFull()).
    // On a full-bar turn the hit is boosted (and your full-bar skill unlocks).
    function planTurns(seq) {
        let t = 40, f = 0;
        const turns = seq.map(name => {
            const s = findSkillByName(name);
            const boosted = f >= 100;
            const tokensBefore = t;
            let ok = true, why = '';
            const full = s ? Number(s.requires_full_resource || 0) > 0 : false;
            const cost = s ? Number(s.cost || 0) : 0;
            if (!s) { ok = false; why = 'not one of your skills'; }
            else if (full && f < 100) { ok = false; why = 'bar not full yet'; }
            else if (cost > t) { ok = false; why = 'not enough tokens'; }
            const spent = ok ? cost : 0;              // if it can't be used, Slash happens instead
            const weakOnBoost = boosted && ok && !full && cost === 0;   // full bar spent on a free hit
            t = Math.min(TOKEN_CAP, t - spent + (spent === 0 ? 3 : 0));   // tokens never go above 40
            f = nextBar(f);
            return { name, ok, why, tokens: t, tokensBefore, boosted, weakOnBoost };
        });
        return { turns, next: { turn: seq.length + 1, tokens: t, bar: f, boosted: f >= 100 } };
    }
    // How many turns until the bar is full, given the bar now.
    const turnsUntilFull = (bar) => (bar >= 100 ? 0 : Math.ceil((100 - bar) / 25));

    // The builder is a scratchpad: it starts closed and empty every time a page loads
    // (it stays as-is while you switch tabs on the same page).
    let builderDraft = [];
    let builderOpen = false;
    let viewOpen = false;          // 👁 view of a saved build
    let dmgOpen = false;           // 📊 My skill damage section
    let vsOpen = false;            // 🎭 Build per opponent box
    try { localStorage.removeItem(K.draft); localStorage.removeItem(K.editor); } catch {}   // forget old saved drafts

    // =====================================================================
    // 📈 DAMAGE CHART (opens from 👁 on a saved build)
    // You type each skill's damage once (750K, 1.2M, 3B); it's saved for your class.
    // The chart shows the damage of each turn of the build, so builds can be compared:
    // burst early (squishy opponents) or steady over time (tanky / healing opponents).
    // =====================================================================
    const DMG_KEY = OPEN + ':damage';                  // { classKey: { skillName: { n: normal, f: on full bar } } }
    const C_THIS = '#c08a1e', C_CMP = '#3f95e6';       // validated pair on the dark panel (CVD + contrast)
    function parseDmg(raw) {
        let t = String(raw || '').trim().toLowerCase().replace(/\s+/g, '');
        if (!t) return null;
        if (/^[\d,]+$/.test(t)) t = t.replace(/,/g, '');          // 1,121,306
        else t = t.replace(',', '.');                                // 1,2m -> 1.2m
        const m = t.match(/^(\d+(?:\.\d+)?)([kmbt])?$/);
        if (!m) return NaN;
        return Math.round(parseFloat(m[1]) * ({ k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[m[2]] || 1));
    }
    function fmtDmg(n) {
        if (n == null || isNaN(n)) return '–';
        const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']].find(([v]) => Math.abs(n) >= v);
        if (!u) return String(Math.round(n));
        const x = n / u[0];
        return (x >= 100 ? Math.round(x) : Math.round(x * 100) / 100) + u[1];
    }
    const dmgTable = () => { const all = lsGet(DMG_KEY, {}) || {}; return all[classKey()] || {}; };
    function setDmg(name, field, val) {
        const all = lsGet(DMG_KEY, {}) || {};
        const c = all[classKey()] = all[classKey()] || {};
        const row = c[name] = c[name] || {};
        if (val == null) delete row[field]; else row[field] = val;
        lsSet(DMG_KEY, all);
    }
    // "33K x2" = 33K on each of the next 2 turns (damage over time). Returns {d, k}, null (empty) or NaN (typo).
    function parseDot(raw) {
        const t = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
        if (!t) return null;
        const m = t.match(/^(.+?)\s*(?:x|×|\*|for|\s)\s*(\d{1,2})\s*(?:turns?|t)?$/);
        if (!m) return NaN;
        const d = parseDmg(m[1].trim()), k = parseInt(m[2], 10);
        if (d == null || Number.isNaN(d) || !k) return NaN;
        return { d, k };
    }
    const fmtDot = (row) => row && row.d != null && row.k ? `${fmtDmg(row.d)} x${row.k}` : '';
    // Damage of each turn of a build. A turn that "won't work" is played as Slash, like in battle.
    // Skills with ⏳ damage over time also add their extra hits to the following turns (each cast stacks).
    function buildDamage(steps) {
        const table = dmgTable();
        const turns = planTurns(steps).turns.map((p, i) => {
            const name = p.ok ? p.name : 'Slash';
            const row = table[name] || {};
            const val = p.boosted && row.f != null ? row.f : row.n;
            return { turn: i + 1, name, planned: p.name, swapped: !p.ok, boosted: p.boosted, tokens: p.tokens, hit: val == null ? null : val, dot: 0, dotFrom: [] };
        });
        turns.forEach((t, i) => {
            const row = table[t.name] || {};
            if (row.d == null || !row.k) return;
            for (let j = i + 1; j <= i + row.k && j < turns.length; j++) { turns[j].dot += row.d; turns[j].dotFrom.push(t.name); }
        });
        turns.forEach(t => { t.dmg = t.hit == null ? null : t.hit + t.dot; });
        return turns;
    }
    function buildStats(turns, hp) {
        const known = turns.filter(t => t.dmg != null);
        const total = known.reduce((a, t) => a + t.dmg, 0);
        const first5 = turns.slice(0, 5).reduce((a, t) => a + (t.dmg || 0), 0);
        const best = known.reduce((b, t) => (!b || t.dmg > b.dmg ? t : b), null);
        let killTurn = null, run = 0;
        if (hp) for (const t of turns) { run += t.dmg || 0; if (run >= hp) { killTurn = t.turn; break; } }
        return { total, avg: known.length ? total / known.length : 0, first5Share: total ? first5 / total : 0, best, killTurn, missing: turns.length - known.length };
    }

    // Small, simple pop-up: the chart, an optional second build on top, one line per build.
    const styleOf = (share) => share >= 0.45 ? '⚡ Burst' : share <= 0.30 ? '🐢 Slow start' : '⚖️ Even';
    function openDamageChart(buildName, draftSteps) {
        const old = document.getElementById(UI + 'Chart');
        if (old) old.remove();
        const overlay = document.createElement('div');
        overlay.id = UI + 'Chart';
        overlay.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(5,6,15,.6); display:flex; align-items:center; justify-content:center; font:12px/1.4 Arial, sans-serif; color:#e6e8ff;';
        const box = document.createElement('div');
        box.style.cssText = 'width:min(380px, 94vw); background:#14162a; border:1px solid #333a5c; border-radius:12px; padding:10px 12px; box-shadow:0 14px 40px rgba(0,0,0,.6);';
        overlay.appendChild(box);
        const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
        const onKey = (e) => { if (e.key === 'Escape') close(); };
        document.addEventListener('keydown', onKey);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
        let cmpName = '';

        function draw() {
            box.innerHTML = '';
            const mine = myPresets();
            const others = Object.keys(mine).filter(n => n !== buildName);
            if (cmpName && !mine[cmpName]) cmpName = '';
            const A = buildDamage(draftSteps || mine[buildName] || []);
            const Bt = cmpName ? buildDamage(mine[cmpName]) : null;

            // header: title + close
            const head = document.createElement('div');
            head.style.cssText = 'display:flex; align-items:center; gap:6px; margin-bottom:6px;';
            const h = document.createElement('div');
            h.style.cssText = 'flex:1; font-weight:700; font-size:13px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;';
            h.textContent = `📈 ${buildName}`;
            const x = document.createElement('button');
            x.type = 'button'; x.textContent = '✖'; x.title = 'Close';
            x.style.cssText = btnCss + 'padding:2px 8px;';
            x.onclick = close;
            head.append(h, x);
            box.appendChild(head);

            // nothing typed yet: one clear instruction, no empty chart
            if (A.every(t => t.dmg == null) && (!Bt || Bt.every(t => t.dmg == null))) {
                const ask = document.createElement('div');
                ask.style.cssText = 'padding:14px 6px; text-align:center; color:#e8c26a;';
                ask.textContent = 'Type your skill damage first in 📊 My skill damage (in the panel).';
                box.appendChild(ask);
                return;
            }

            // compare (only if there's another build)
            if (others.length) {
                const row = document.createElement('div');
                row.style.cssText = 'display:flex; align-items:center; gap:6px; margin-bottom:4px; font-size:11px; color:#9aa0be;';
                const lab = document.createElement('span'); lab.textContent = 'Compare with';
                const sel = document.createElement('select');
                sel.style.cssText = selCss + 'width:auto; flex:1;';
                sel.add(new Option('— nothing —', ''));
                others.forEach(n => sel.add(new Option('⭐ ' + n, n)));
                sel.value = cmpName;
                sel.onchange = () => { cmpName = sel.value; draw(); };
                row.append(lab, sel);
                box.appendChild(row);
            }

            box.appendChild(drawChart(A, Bt, buildName, cmpName));

            // one line per build: colour key + total + burst/steady
            [[A, C_THIS, buildName], ...(Bt ? [[Bt, C_CMP, cmpName]] : [])].forEach(([T, c, n]) => {
                const st = buildStats(T);
                const line = document.createElement('div');
                line.style.cssText = 'display:flex; align-items:center; gap:6px; font-size:11px; margin-top:4px;';
                const key = document.createElement('span');
                key.style.cssText = `display:inline-block; width:12px; height:3px; border-radius:2px; background:${c}; flex:none;`;
                const nm = document.createElement('span');
                nm.textContent = n;
                nm.style.cssText = 'flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;';
                const val = document.createElement('span');
                const lastT = T[T.length - 1];
                val.textContent = `${fmtDmg(st.total)} · 🪙${lastT ? lastT.tokens : '–'}${lastT && lastT.turn !== 15 ? ' @' + lastT.turn : ''} · ${styleOf(st.first5Share)}`;
                val.title = lastT ? `Tokens left after turn ${lastT.turn}` : '';
                val.style.cssText = 'font-weight:700; white-space:nowrap;';
                line.append(key, nm, val);
                box.appendChild(line);
            });

            const missing = [...new Set([...A, ...(Bt || [])].filter(t => t.dmg == null).map(t => t.name))];
            const foot = document.createElement('div');
            foot.style.cssText = 'font-size:10px; color:#9aa0be; margin-top:6px;';
            foot.textContent = missing.length
                ? `⚠️ No damage typed for ${missing.join(', ')} (📊 My skill damage).`
                : 'Line = total damage so far (⏳ damage over time included). 🪙 = tokens left at the end of the build. ⚡ Burst = most damage early (squishy foes) · ⚖️ Even / 🐢 Slow start = steady (tanky or healing foes).';
            if (missing.length) foot.style.color = '#e8c26a';
            box.appendChild(foot);
        }

        // the line chart (one axis, hover a turn to see the skill and damage)
        function drawChart(A, Bt, nameA, nameB) {
            const W = 360, H = 150, L = 38, R = 10, T = 12, Bm = 22;
            const wrap = document.createElement('div');
            wrap.style.cssText = 'position:relative;';
            const ns = 'http://www.w3.org/2000/svg';
            const svg = document.createElementNS(ns, 'svg');
            svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
            svg.setAttribute('width', '100%');
            svg.style.display = 'block';
            const el = (tag, attrs) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; };
            const N = Math.max(A.length, Bt ? Bt.length : 0, 1);
            // cumulative: each point = total damage dealt up to that turn
            const cumOf = (S) => { let run = 0; return S.map(t => { run += t.dmg || 0; return run; }); };
            const cA = cumOf(A), cB = Bt ? cumOf(Bt) : null;
            const maxV = Math.max(1, ...cA, ...(cB || []));
            const step = (() => { const raw = maxV / 2, p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; })();
            const top = step * Math.ceil(maxV / step);
            const xOf = (turn) => L + (N === 1 ? (W - L - R) / 2 : (turn - 1) * (W - L - R) / (N - 1));
            const yOf = (v) => T + (H - T - Bm) * (1 - v / top);
            A.forEach(t => { if (t.boosted) el('rect', { x: xOf(t.turn) - 7, y: T, width: 14, height: H - T - Bm, fill: 'rgba(232,194,106,0.14)', rx: 3 }); });
            for (let v = 0; v <= top + 1e-9; v += step) {
                el('line', { x1: L, x2: W - R, y1: yOf(v), y2: yOf(v), stroke: v === 0 ? '#3a3f63' : '#22263f', 'stroke-width': 1 });
                const tx = el('text', { x: L - 5, y: yOf(v) + 3, 'text-anchor': 'end', 'font-size': 9, fill: '#9aa0be' }); tx.textContent = fmtDmg(v);
            }
            // x labels: first, ⚡ turns, last
            const marks = [1, N, ...A.filter(t => t.boosted).map(t => t.turn)].filter((v, i, a) => a.indexOf(v) === i);
            marks.forEach(i => {
                const b = (A[i - 1] || {}).boosted;
                const tx = el('text', { x: xOf(i), y: H - 6, 'text-anchor': 'middle', 'font-size': 9, fill: b ? '#e8c26a' : '#9aa0be' });
                tx.textContent = (b ? '⚡' : '') + i;
            });
            // smooth curve through the points (monotone: never dips or overshoots between turns)
            const smooth = (P) => {
                if (P.length < 2) return P.length ? `M${P[0][0]},${P[0][1]}` : '';
                // Catmull-Rom style slopes, with the bends kept between each pair of points so the total never dips
                const n = P.length, tg = P.map((p, i) => {
                    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
                    return (b[1] - a[1]) / (b[0] - a[0]);
                });
                const clamp = (v, a, b) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));
                let d = `M${P[0][0]},${P[0][1]}`;
                for (let i = 0; i < n - 1; i++) {
                    const h = (P[i + 1][0] - P[i][0]) / 3, y0 = P[i][1], y1 = P[i + 1][1];
                    d += ` C${P[i][0] + h},${clamp(y0 + tg[i] * h, y0, y1)} ${P[i + 1][0] - h},${clamp(y1 - tg[i + 1] * h, y0, y1)} ${P[i + 1][0]},${y1}`;
                }
                return d;
            };
            [[A, cA, C_THIS], ...(Bt ? [[Bt, cB, C_CMP]] : [])].forEach(([S, C, color]) => {
                const pts = S.map((t, i) => [xOf(t.turn), yOf(C[i])]);
                const d = smooth(pts);
                if (d) el('path', { d, fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
                S.forEach((t, i) => el('circle', { cx: pts[i][0], cy: pts[i][1], r: t.boosted ? 3.5 : 2.5, fill: color, stroke: '#14162a', 'stroke-width': 1.5 }));
            });
            const cross = el('line', { y1: T, y2: H - Bm, stroke: '#9aa0be', 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' });
            const tip = document.createElement('div');
            tip.style.cssText = 'position:absolute; pointer-events:none; display:none; background:#0b0d1a; border:1px solid #333a5c; border-radius:6px; padding:4px 6px; font-size:10px; white-space:nowrap; z-index:2;';
            const colW = N === 1 ? (W - L - R) : (W - L - R) / (N - 1);
            for (let i = 1; i <= N; i++) {
                const hit = el('rect', { x: xOf(i) - colW / 2, y: T, width: colW, height: H - T, fill: 'transparent' });
                hit.addEventListener('mouseenter', () => {
                    cross.setAttribute('x1', xOf(i)); cross.setAttribute('x2', xOf(i)); cross.setAttribute('visibility', 'visible');
                    const a = A[i - 1], b = Bt && Bt[i - 1];
                    const one = (t, c, C) => t ? `<span style="color:${c}">●</span> ${t.name} +${t.hit == null ? '?' : fmtDmg(t.hit)}${t.dot ? ` ⏳+${fmtDmg(t.dot)}` : ''} · total <b>${fmtDmg(C[i - 1])}</b> · 🪙${t.tokens}` : '';
                    tip.innerHTML = [`<b>Turn ${i}${(a || b || {}).boosted ? ' ⚡' : ''}</b>`, one(a, C_THIS, cA), one(b, C_CMP, cB)].filter(Boolean).join('<br>');
                    tip.style.display = 'block';
                    const px = xOf(i) / W * wrap.clientWidth;
                    tip.style.left = Math.min(Math.max(px - 90, 0), Math.max(wrap.clientWidth - 230, 0)) + 'px';
                    tip.style.top = '0px';
                });
                hit.addEventListener('mouseleave', () => { cross.setAttribute('visibility', 'hidden'); tip.style.display = 'none'; });
            }
            wrap.append(svg, tip);
            return wrap;
        }

        draw();
        document.documentElement.appendChild(overlay);
    }

    // Chart button action: open it, or if damage is missing, open 📊 My skill damage at the empty boxes.
    function chartOrAskDamage(name, steps) {
        const f = damageFilled();
        if (f.total && f.done === f.total) { openDamageChart(name, steps); return; }
        dmgOpen = true; dmgFlash = Date.now();
        refreshPanelIfNeeded(true);
        setTimeout(() => { const el = document.querySelector('#' + UI + 'Panel [data-dmg-missing]'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); } }, 50);
    }
    let dmgFlash = 0;
    // How many of your class's skills have a damage number typed in.
    function damageFilled() {
        const skills = usableSkills(getSkills()), t = dmgTable();
        return { total: skills.length, done: skills.filter(s => t[s.name] && t[s.name].n != null).length };
    }

    // 📊 My skill damage: type every skill's damage once; it stays saved for your class until you change it.
    function buildDamageSection() {
        const box = document.createElement('div');
        box.style.cssText = 'background:#1a1d33; border:1px solid #333a5c; border-radius:8px; padding:7px; margin-bottom:8px;';
        box.className = 'sp-card';
        const skills = usableSkills(getSkills());
        const table = dmgTable();
        const filled = skills.filter(s => table[s.name] && table[s.name].n != null).length;
        const head = document.createElement('button');
        head.type = 'button';
        head.style.cssText = btnCss + 'width:100%; text-align:left; padding:5px 7px; font-weight:700; display:flex; justify-content:space-between;';
        const label = CLASSES[classKey()] ? CLASSES[classKey()].label : '';
        head.innerHTML = '';
        const ht = document.createElement('span'); ht.className = 'sp-h'; ht.style.margin = '0'; ht.innerHTML = '<b>2</b>Skill damage <span class="sp-sub">· used to re-plan</span>';
        const hc = document.createElement('span'); hc.textContent = `${filled}/${skills.length} ${dmgOpen ? '▾' : '▸'}`;
        hc.style.cssText = 'font-weight:400; color:' + (filled === skills.length && skills.length ? '#8fd19e' : '#e8c26a') + ';';
        head.append(ht, hc);
        if (!(filled === skills.length && skills.length)) head.classList.add('sp-attn');
        head.onclick = () => { dmgOpen = !dmgOpen; refreshPanelIfNeeded(true); };
        box.appendChild(head);
        if (!dmgOpen) return box;

        const help = document.createElement('div');
        help.style.cssText = 'font-size:10px; color:#9aa0be; margin:6px 0;';
        help.textContent = 'One hit, from your battle log: 13K, 750K, 1.2M. "⚡ full bar" only if it hits harder then. "⏳ Later" (optional) = extra hits on the next turns, e.g. 33K x2.';
        box.appendChild(help);
        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid; grid-template-columns:1fr 54px 54px 62px; gap:3px 4px; align-items:center;';
        const hdr = (t) => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'font-size:9px; color:#9aa0be;'; return d; };
        grid.append(hdr('Skill'), hdr('Damage'), hdr('⚡ full bar'), hdr('⏳ Later'));
        const inputCss = 'width:100%; box-sizing:border-box; background:#0f1120; color:#e6e8ff; border:1px solid #333a5c; border-radius:5px; padding:2px 4px; font-size:10px;';
        skills.forEach(sk => {
            const fullOnly = Number(sk.requires_full_resource || 0) > 0;
            const lab = document.createElement('div');
            lab.textContent = sk.name + (fullOnly ? ' ⚡' : '');
            lab.style.cssText = 'font-size:10px;';
            grid.appendChild(lab);
            ['n', 'f'].forEach(field => {
                if (field === 'f' && fullOnly) { grid.appendChild(document.createElement('div')); return; }
                const inp = document.createElement('input');
                inp.type = 'text';
                inp.placeholder = field === 'n' ? '—' : 'same';
                inp.title = field === 'n' ? 'Damage of one hit, e.g. 750K' : 'Damage on a full-bar turn (leave empty if the same)';
                const row = table[sk.name];
                inp.value = row && row[field] != null ? fmtDmg(row[field]) : '';
                const missing = field === 'n' && !inp.value;
                inp.style.cssText = inputCss + (missing ? 'border:2px solid #e8c26a; background:#2a2410;' + (Date.now() - dmgFlash < 3000 ? 'box-shadow:0 0 6px #e8c26a;' : '') : '');
                if (missing) { inp.setAttribute('data-dmg-missing', '1'); inp.placeholder = 'needed'; }
                inp.onchange = () => {
                    const v = parseDmg(inp.value);
                    if (Number.isNaN(v)) { inp.style.borderColor = '#d9534f'; inp.title = 'Use a number with K, M or B, e.g. 750K'; return; }
                    setDmg(sk.name, field, v);
                    lsSet(DMG_KEY + ':updated', Date.now());
                    inp.value = v == null ? '' : fmtDmg(v);
                    inp.style.borderColor = field === 'n' && v == null ? '#c08a1e' : '#2e5a3a';
                    // update the counter without closing the section
                    const t2 = dmgTable();
                    const f2 = skills.filter(s => t2[s.name] && t2[s.name].n != null).length;
                    hc.textContent = `${f2}/${skills.length} ▾`;
                    hc.style.color = f2 === skills.length ? '#8fd19e' : '#e8c26a';
                };
                grid.appendChild(inp);
            });
            // ⏳ damage over time: "33K x2" = 33K on each of the next 2 turns. Optional, never locks the chart.
            // Shown for skills that usually hit over time; any other skill gets a small "+" if you need it.
            const dotLikely = /volley|poison|venom|bloom|flame|burn|bleed|brand|sigil|ignite|toxic|curse|rot/i.test(sk.name);
            if (!dotLikely && !fmtDot(table[sk.name])) {
                const add = document.createElement('button');
                add.type = 'button'; add.textContent = '+'; add.title = 'This skill also hits on later turns? Tap to add it';
                add.style.cssText = btnCss + 'padding:0 6px; font-size:10px; justify-self:start; opacity:.6;';
                add.onclick = () => { add.replaceWith(makeDot()); };
                grid.appendChild(add);
                return;
            }
            grid.appendChild(makeDot());
            function makeDot() {
            const dot = document.createElement('input');
            dot.type = 'text';
            dot.placeholder = '—';
            dot.title = 'Extra damage on the next turns, e.g. 33K x2 = 33K on each of your next 2 turns. Leave empty if none.';
            dot.value = fmtDot(table[sk.name]);
            dot.style.cssText = inputCss;
            dot.onchange = () => {
                const v = parseDot(dot.value);
                if (Number.isNaN(v)) { dot.style.borderColor = '#d9534f'; dot.title = 'Write damage x turns, e.g. 33K x2'; return; }
                setDmg(sk.name, 'd', v ? v.d : null);
                setDmg(sk.name, 'k', v ? v.k : null);
                lsSet(DMG_KEY + ':updated', Date.now());
                dot.value = fmtDot(v);
                dot.style.borderColor = v ? '#2e5a3a' : '#333a5c';
            };
            return dot;
            }
        });
        box.appendChild(grid);
        const upd = lsGet(DMG_KEY + ':updated', null);
        const foot = document.createElement('div');
        foot.style.cssText = 'font-size:10px; color:#9aa0be; margin-top:5px;';
        foot.textContent = 'Saved as you type' + (upd ? ` · updated ${new Date(upd).toLocaleDateString()}` : '');
        box.appendChild(foot);
        return box;
    }

    function buildOpeningSection() {
        // Pick your class automatically: always in a real battle (your skills decide),
        // and the first time on the lobby.
        if (liveSkills().length || !lsGet(K.clsSet, false)) {
            const found = detectClass();
            if (found && found !== classKey()) {
                lsSet(K.cls, found);
                ['solo', 'party'].forEach(st => lsSet(kOf('preset', st), ''));
            }
        }

        const box = document.createElement('div');
        box.style.cssText = 'background:#1a1d33; border:1px solid #333a5c; border-radius:8px; padding:7px; margin-bottom:8px;';
        box.className = 'sp-card';

        const SET = getEditSet();
        const head = document.createElement('div');
        head.style.cssText = 'font-weight:600; margin-bottom:6px;';
        head.className = 'sp-h';
        head.innerHTML = '<b>1</b>Build <span class="sp-sub">· your turn-by-turn plan</span>';

        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid; grid-template-columns:48px 1fr; gap:4px; align-items:center;';
        const classSel = document.createElement('select');
        classSel.style.cssText = selCss;
        Object.entries(CLASSES).forEach(([k, c]) => classSel.add(new Option(c.label, k)));
        classSel.value = classKey();
        const presetSel = document.createElement('select');
        presetSel.style.cssText = selCss + 'flex:1; min-width:0;';
        const viewBtn = document.createElement('button');
        viewBtn.type = 'button'; viewBtn.textContent = '👁'; viewBtn.title = 'Show the steps of this build';
        viewBtn.style.cssText = btnCss;
        const buildPick = document.createElement('div');
        buildPick.style.cssText = 'display:flex; gap:4px; align-items:center; min-width:0;';
        buildPick.append(presetSel, viewBtn);
        const lblC = document.createElement('span'); lblC.textContent = 'Class';
        const lblP = document.createElement('span'); lblP.textContent = 'Build';
        grid.append(lblC, classSel, lblP, buildPick);
        // First time on the PvP page (no battle yet, class never picked): ask to pick the class first,
        // so builds are made with the right skills.
        const classUnknown = !liveSkills().length && !lsGet(K.clsSet, false) && !((lsGet(SKILL_CACHE, {}) || {})[classKey()]);
        if (classUnknown) {
            classSel.style.cssText += 'border:2px solid #e8c26a;';
            const ask = document.createElement('div');
            ask.style.cssText = 'grid-column:1 / -1; font-size:10px; color:#ffe7a8;';
            ask.textContent = '⚠️ Pick your class first (it\'s set for you after your first battle).';
            grid.appendChild(ask);
        }

        // read-only view of the picked build's steps
        const viewBox = document.createElement('div');
        viewBox.style.cssText = 'display:none; margin-top:5px; padding:5px; border-radius:7px; background:#0f1120; border:1px solid #333a5c;';

        const autoNote = document.createElement('div');
        autoNote.style.cssText = 'display:none; font-size:10px; color:#8fd19e; margin:3px 0 0;';
        const note = document.createElement('div');
        note.style.cssText = 'font-size:10px; color:#9aa0be; margin:4px 0;';

        const status = document.createElement('div');
        status.id = UI + 'OpenStatus';
        status.style.cssText = 'font-size:11px; color:#9fb3d9; margin:4px 0;';
        status.className = 'sp-now';

        const row = document.createElement('div');
        row.style.cssText = 'display:flex; gap:4px;';
        const buildBtn = document.createElement('button');
        buildBtn.type = 'button'; buildBtn.style.cssText = btnCss + 'flex:1;';
        const delBtn = document.createElement('button');
        delBtn.type = 'button'; delBtn.textContent = '❌'; delBtn.title = 'Delete this build';
        delBtn.style.cssText = btnCss + 'background:#5a2e2e;';
        row.append(buildBtn, delBtn);

        // ---------- "Build my own" area ----------
        const builder = document.createElement('div');
        builder.style.cssText = 'margin-top:6px; border-top:1px solid #333a5c; padding-top:6px;';

        const help1 = document.createElement('div');
        help1.style.cssText = 'font-size:11px; font-weight:600; margin-bottom:3px;';
        help1.textContent = '1. Tap skills in order';
        const skillBtns = document.createElement('div');

        const help2 = document.createElement('div');
        help2.style.cssText = 'font-size:11px; font-weight:600; margin:6px 0 3px;';
        help2.textContent = '2. Your turns (🪙 = tokens left)';
        const turnsBox = document.createElement('div');
        turnsBox.style.cssText = 'display:flex; flex-wrap:wrap; gap:3px;';
        const turnsMsg = document.createElement('div');
        turnsMsg.style.cssText = 'font-size:10px; margin-top:3px;';
        const nextBox = document.createElement('div');
        const legend = document.createElement('div');
        legend.style.cssText = 'font-size:10px; color:#9aa0be; margin-top:3px;';
        legend.textContent = '⚡ = full bar · red = won\'t work';

        const editRow = document.createElement('div');
        editRow.style.cssText = 'display:flex; gap:4px; margin-top:5px;';
        const undoBtn = document.createElement('button');
        undoBtn.type = 'button'; undoBtn.textContent = '↩ Undo'; undoBtn.style.cssText = btnCss + 'flex:1;';
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button'; clearBtn.textContent = '🗑 Clear'; clearBtn.style.cssText = btnCss + 'flex:1;';
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button'; copyBtn.textContent = '📋 Copy build'; copyBtn.title = 'Load the build picked above into the builder, to change it';
        copyBtn.style.cssText = btnCss + 'flex:1;';
        editRow.append(undoBtn, clearBtn, copyBtn);

        const help3 = document.createElement('div');
        help3.style.cssText = 'font-size:11px; font-weight:600; margin:6px 0 3px;';
        help3.textContent = '3. Save';
        const saveRow = document.createElement('div');
        saveRow.style.cssText = 'display:flex; gap:4px;';
        const saveBtn = document.createElement('button');
        saveBtn.type = 'button'; saveBtn.textContent = '💾 Save build';
        saveBtn.style.cssText = btnCss + 'flex:1; background:#2e5a3a;';
        const draftChartBtn = document.createElement('button');
        draftChartBtn.type = 'button'; draftChartBtn.textContent = '📈 Chart';
        draftChartBtn.title = 'Damage chart of what is in the builder (you can compare it with your saved builds)';
        draftChartBtn.style.cssText = btnCss + 'background:#3a3016; color:#ffe7a8; border:1px solid #c08a1e;';
        draftChartBtn.onclick = () => { if (!current().length) { alert('Add some turns first.'); return; } chartOrAskDamage('Builder (not saved)', current()); };
        saveRow.append(saveBtn, draftChartBtn);

        builder.append(help1, skillBtns, help2, turnsBox, nextBox, turnsMsg, legend, editRow, help3, saveRow);

        const vsBox = document.createElement('div');
        vsBox.style.cssText = 'margin:4px 0;';
        const vsLine = document.createElement('div');
        vsLine.id = UI + 'Vs';
        vsLine.style.cssText = 'display:none; font-size:10px; color:#ffe7a8; margin:-2px 0 4px;';

        // ---------- behaviour ----------
        const current = () => builderDraft;
        const setCurrent = (steps) => { builderDraft = steps.slice(); drawTurns(); };

        function drawVs() {
            vsBox.innerHTML = '';
            const ac = autoCount(SET);
            lblP.textContent = ac ? 'Backup' : 'Build';
            lblP.title = ac ? 'Used when the opponent\'s class has no build in 🎭, or can\'t be read' : '';
            autoNote.style.display = ac ? 'block' : 'none';
            autoNote.textContent = ac === 4
                ? '🎭 Auto-pick ON (4/4): the right build is chosen when the battle starts. Backup is only used if the opponent can\'t be read.'
                : `🎭 Auto-pick ON (${ac}/4): classes without a build in 🎭 get the Backup.`;
            const mine = Object.keys(myPresets());
            if (SET === 'party') {                      // ⚡ quick switch: tap a build, it plays until you tap another
                vsBox.style.display = mine.length ? 'block' : 'none';
                if (!mine.length) return;
                const cur = presetKey(SET);
                const lab = document.createElement('div');
                lab.style.cssText = 'font-size:10px; color:#9aa0be; margin:2px 0 3px;';
                lab.textContent = 'Switch build (works mid-battle):';
                const row = document.createElement('div');
                row.style.cssText = 'display:flex; flex-wrap:wrap; gap:4px;';
                [['', '🗡️ Ticked only'], ...mine.map(n => ['my:' + n, '⭐ ' + n])].forEach(([k, txt]) => {
                    const b = document.createElement('button');
                    b.type = 'button'; b.textContent = txt;
                    const on = k === cur;
                    b.style.cssText = btnCss + 'padding:3px 7px;' + (on ? 'background:#c9a24a; color:#14162a; font-weight:700;' : '');
                    if (on) b.className = 'on';
                    b.title = on ? 'Playing now' : 'Play this from your next turn';
                    b.onclick = () => { presetSel.value = k; usePreset(k); drawVs(); };
                    row.appendChild(b);
                });
                vsBox.append(lab, row);
                return;
            }
            vsBox.style.display = mine.length >= 2 ? 'block' : 'none';
            if (mine.length < 2) return;
            const map = vsMap(SET);
            const setCount = BASES.filter(([b]) => map[b] && presetSteps(map[b])).length;
            const head = document.createElement('button');
            head.type = 'button';
            head.style.cssText = btnCss + 'width:100%; text-align:left; display:flex; justify-content:space-between; padding:4px 6px;';
            const h1 = document.createElement('span'); h1.textContent = '🎭 Build per opponent';
            const h2 = document.createElement('span'); h2.textContent = `${setCount}/4 ${vsOpen ? '▾' : '▸'}`;
            h2.style.color = setCount ? '#8fd19e' : '#9aa0be';
            head.append(h1, h2);
            head.onclick = () => { vsOpen = !vsOpen; drawVs(); };
            vsBox.appendChild(head);
            if (!vsOpen) return;
            const help = document.createElement('div');
            help.style.cssText = 'font-size:10px; color:#9aa0be; margin:4px 0;';
            help.textContent = 'Picked automatically from the opponent\'s class.';
            const g = document.createElement('div');
            g.style.cssText = 'display:grid; grid-template-columns:72px 1fr; gap:3px 4px; align-items:center;';
            BASES.forEach(([b, label]) => {
                const l = document.createElement('span'); l.textContent = label; l.style.cssText = 'font-size:11px;';
                const sel = document.createElement('select');
                sel.style.cssText = selCss + 'min-width:0;';
                const bk = presetKey(SET);   // what "default" plays: your Backup build, or only ticked skills
                sel.add(new Option(bk ? `Backup (${bk.slice(3)})` : 'Ticked skills only', ''));
                mine.forEach(n => sel.add(new Option('⭐ ' + n, 'my:' + n)));
                sel.value = map[b] && presetSteps(map[b]) ? map[b] : '';
                sel.onchange = () => {
                    const m = vsMap(SET);
                    if (sel.value) m[b] = sel.value; else delete m[b];
                    lsSet(kOf('vs', SET), m);
                    drawVs(); updateStatus();
                };
                g.append(l, sel);
            });
            vsBox.append(help, g);
        }

        function fillPresets() {
            drawVs();
            presetSel.innerHTML = '';
            const mine = Object.keys(myPresets());
            presetSel.add(new Option(mine.length ? '— No build (ticked skills only) —' : '— Empty: make one with ✏️ —', ''));
            mine.forEach(n => presetSel.add(new Option('⭐ ' + n, 'my:' + n)));
            presetSel.value = presetKey(SET);
            presetSel.classList.toggle('sp-attn', !presetKey(SET) && !autoCount(SET));
            showNote();
        }
        function showNote() {
            const k = presetSel.value;
            const steps = presetSteps(k);
            note.textContent = steps ? `${steps.length} turns · tap 👁 to see them` : '';   // the status line below already explains "no build"
            note.style.color = '';
            if (steps) {   // a ⚡ skill placed on a turn where the bar isn't full (e.g. a build made for 5, 10, 15)
                const off = planTurns(steps).turns.map((t, i) => (!t.ok && t.why === 'bar not full yet') ? i + 1 : 0).filter(Boolean);
                if (off.length) { note.textContent = `⚠️ ⚡ skill on turn ${off.join(', ')} but the bar is full on 5, 9, 13, 17… - edit this build (✏️ → 📋 Copy build)`; note.style.color = '#ffb4a2'; }
            }
            note.style.display = steps ? '' : 'none';
            delBtn.style.display = steps ? '' : 'none';
            viewBtn.style.display = steps ? '' : 'none';
            if (!steps) { viewOpen = false; }
            drawView();
        }
        function usePreset(k) {
            lsSet(kOf('preset', SET), k);
            showNote();
            if (SET === 'party') startBuildNow(SET);   // party: a new pick takes over right away, mid-battle too
            updateStatus();
        }
        function drawView() {
            const steps = presetSteps(presetSel.value);
            viewBox.style.display = viewOpen && steps ? 'block' : 'none';
            viewBtn.textContent = viewOpen ? '🙈' : '👁';
            viewBtn.title = viewOpen ? 'Hide the steps' : 'Show the steps of this build';
            if (!viewOpen || !steps) return;
            viewBox.innerHTML = '';
            const wrap = document.createElement('div');
            wrap.style.cssText = 'display:flex; flex-wrap:wrap; gap:3px;';
            planTurns(steps).turns.forEach((p, i) => {
                const chip = document.createElement('span');
                chip.textContent = `${p.boosted ? '⚡ ' : ''}${i + 1}. ${p.name} 🪙${p.tokens}`;
                chip.title = !p.ok ? `Won't work: ${p.why}` : (p.boosted ? 'Full-bar turn' : '');
                chip.className = 'sp-chip' + (!p.ok ? ' bad' : p.boosted ? ' boost' : '');
                chip.style.cssText = 'padding:2px 6px; border-radius:10px; font-size:10px; ' +
                    (!p.ok ? 'background:#6b2424; color:#ffd2c8;' : p.boosted ? 'background:#4a3a12; color:#ffe7a8; border:1px solid #e8c26a;' : 'background:#2d3154;');
                wrap.appendChild(chip);
            });
            const tip = document.createElement('div');
            tip.style.cssText = 'font-size:10px; color:#9aa0be; margin-top:4px;';
            tip.textContent = 'To change it: ✏️ Build my own → 📋 Copy build.';
            const chartBtn = document.createElement('button');
            chartBtn.type = 'button';
            const fill = damageFilled();
            const ready = fill.total > 0 && fill.done === fill.total;   // the chart needs every skill's damage
            chartBtn.textContent = ready ? '📈 Damage chart' : `🔒 Damage chart · fill 📊 My skill damage (${fill.done}/${fill.total})`;
            chartBtn.style.cssText = btnCss + 'width:100%; margin-top:5px; padding:5px; ' + (ready
                ? 'background:#3a3016; color:#ffe7a8; border:1px solid #c08a1e;'
                : 'opacity:.75; font-size:10px;');
            chartBtn.title = ready ? '' : 'Tap to see which damage boxes are still empty';
            chartBtn.onclick = () => chartOrAskDamage(presetSel.value.slice(3));
            viewBox.append(wrap, chartBtn, tip);
        }

        function drawSkillButtons() {
            skillBtns.innerHTML = '';
            const skills = usableSkills(getSkills());
            if (!skills.length) { skillBtns.textContent = 'Waiting for your skills…'; return; }
            skills.forEach(s => {
                const b = document.createElement('button');
                b.type = 'button';
                const full = Number(s.requires_full_resource || 0) > 0;
                b.textContent = `${s.name} (${s.cost || 0})${full ? ' ⚡' : ''}`;
                b.title = full ? 'Needs a full bar' : 'Costs ' + (s.cost || 0) + ' tokens';
                b.style.cssText = btnCss + 'margin:2px;';
                b.dataset.skill = s.name;
                b.onclick = () => setCurrent([...current(), s.name]);
                skillBtns.appendChild(b);
            });
        }
        // Dim the skills you can't use on the next turn (you can still tap them).
        function shadeSkillButtons(next) {
            skillBtns.querySelectorAll('button[data-skill]').forEach(b => {
                const sk = findSkillByName(b.dataset.skill);
                if (!sk) return;
                const full = Number(sk.requires_full_resource || 0) > 0;
                const cost = Number(sk.cost || 0);
                let why = '';
                if (full && !next.boosted) why = 'bar not full on the next turn';
                else if (cost > next.tokens) why = 'not enough tokens on the next turn';
                b.style.opacity = why ? '0.4' : '1';
                b.style.boxShadow = (full && next.boosted) ? '0 0 0 2px #e8c26a' : 'none';
                b.title = why ? `Can't use next turn: ${why}` : (full ? 'Full-bar skill - ready next turn!' : `Costs ${cost} tokens`);
            });
        }

        function drawTurns() {
            turnsBox.innerHTML = '';
            const plan = planTurns(current());
            const next = plan.next;
            shadeSkillButtons(next);

            // the "next turn" preview, so you know before tapping
            const until = turnsUntilFull(next.bar);
            nextBox.style.cssText = 'margin-top:5px; padding:5px 7px; border-radius:7px; font-size:11px; ' +
                (next.boosted ? 'background:#4a3a12; border:1px solid #e8c26a; color:#ffe7a8;' : 'background:#0f1120; border:1px solid #333a5c;');
            const barTxt = `bar ${next.bar}/100`;
            nextBox.textContent = next.boosted
                ? `Next: turn ${next.turn} · 🪙${next.tokens} · ⚡ FULL BAR - boosted hit, use your strongest skill!`
                : `Next: turn ${next.turn} · 🪙${next.tokens} · ${barTxt} · ⚡ full in ${until} turn${until === 1 ? '' : 's'}`;

            if (!plan.turns.length) {
                turnsBox.textContent = 'Empty - tap skills above to add turn 1.';
                turnsMsg.textContent = '';
                return;
            }
            plan.turns.forEach((p, i) => {
                const chip = document.createElement('span');
                chip.textContent = `${p.boosted ? '⚡ ' : ''}${i + 1}. ${p.name} 🪙${p.tokens}`;
                let style = 'padding:2px 6px; border-radius:10px; font-size:10px; ';
                let tip = p.boosted ? 'FULL BAR turn: boosted hit. ' : '';
                if (!p.ok) { style += 'background:#6b2424; color:#ffd2c8;'; tip += `Won't work: ${p.why} (Slash will be used instead)`; }
                else if (p.weakOnBoost) { style += 'background:#5a4410; color:#ffe7a8; border:1px dashed #e8c26a;'; tip += 'Boost wasted on a free hit - put a strong skill here.'; }
                else if (p.boosted) { style += 'background:#4a3a12; color:#ffe7a8; border:1px solid #e8c26a;'; tip += 'Good: strong skill on the full bar.'; }
                else { style += 'background:#2d3154;'; tip += 'OK'; }
                chip.style.cssText = style;
                chip.className = 'sp-chip' + (!p.ok ? ' bad' : p.weakOnBoost ? ' weak boost' : p.boosted ? ' boost' : '');
                chip.title = tip;
                turnsBox.appendChild(chip);
            });
            const bad = plan.turns.filter(p => !p.ok).length;
            const wasted = plan.turns.filter(p => p.weakOnBoost).length;
            const boosts = plan.turns.filter(p => p.boosted).length;
            const lines = [];
            if (bad) lines.push(`⚠️ ${bad} red turn(s) won't work - Slash will be used there.`);
            if (wasted) lines.push(`⚡ ${wasted} full-bar turn(s) spent on a free hit - a strong skill there hits harder.`);
            if (!bad && !wasted) lines.push(`✅ All ${plan.turns.length} turns work · ${boosts} full-bar turn${boosts === 1 ? '' : 's'} used well.`);
            turnsMsg.style.color = bad ? '#ffb4a2' : (wasted ? '#ffe7a8' : '#8fd19e');
            turnsMsg.textContent = lines.join(' ') + ' (Hover a turn for details.)';
        }

        const applyBuilder = (open) => {
            builder.style.display = open ? 'block' : 'none';
            buildBtn.textContent = open ? '✖ Close the builder' : '✏️ Make / edit a build';
        };

        classSel.onchange = () => {
            lsSet(K.cls, classSel.value);
            lsSet(K.clsSet, true);
            fillPresets();
            // a new class means new skills: reset both Solo and Party openings
            ['solo', 'party'].forEach(st => lsSet(kOf('preset', st), ''));
            usePreset('');
            drawSkillButtons();
            drawTurns();
            if (isLobby() && !liveSkills().length) refreshPanelIfNeeded(true);
        };
        presetSel.onchange = () => usePreset(presetSel.value);
        viewBtn.onclick = () => { viewOpen = !viewOpen; drawView(); };
        buildBtn.onclick = () => { builderOpen = builder.style.display === 'none'; applyBuilder(builderOpen); };
        undoBtn.onclick = () => setCurrent(current().slice(0, -1));
        clearBtn.onclick = () => { if (!current().length || confirm('Remove all turns?')) setCurrent([]); };
        copyBtn.onclick = () => {
            const steps = presetSteps(presetSel.value);
            if (!steps) { alert('Pick a build first (in the Build list above).'); return; }
            if (current().length && !confirm('Replace what is in the builder with the picked build?')) return;
            setCurrent(steps);
        };
        saveBtn.onclick = () => {
            const steps = current();
            if (!steps.length) { alert('Add some turns first.'); return; }
            const picked = presetSel.value.startsWith('my:') ? presetSel.value.slice(3) : '';
            const name = (prompt('Name your build (same name replaces it):', picked) || '').trim();
            if (!name) return;
            if (myPresets()[name] && !confirm(`"${name}" already exists. Replace it?`)) return;
            saveMyPreset(name, steps);
            lsSet(kOf('preset', SET), 'my:' + name);
            fillPresets();                                      // your new build is now the one that plays
            setCurrent([]);                                     // empty builder, ready for the next one
            turnsMsg.style.color = '#8fd19e';
            turnsMsg.textContent = `💾 Saved "${name}" for ${SET === 'party' ? 'Party' : 'Solo'}.`;
            updateStatus();
            setLast(`Saved build "${name}"`);
        };
        delBtn.onclick = () => {
            const k = presetSel.value;
            if (!k.startsWith('my:')) return;
            if (!confirm(`Delete your build "${k.slice(3)}"?`)) return;
            deleteMyPreset(k.slice(3));
            ['solo', 'party'].forEach(st => {
                if (lsGet(kOf('preset', st), '') === k) lsSet(kOf('preset', st), '');
                const m = vsMap(st); Object.keys(m).forEach(b => { if (m[b] === k) delete m[b]; }); lsSet(kOf('vs', st), m);
            });
            fillPresets();
            usePreset('');
        };
        fillPresets();
        drawSkillButtons();
        drawTurns();
        applyBuilder(builderOpen);

        box.append(head, grid, autoNote, viewBox, note, vsBox, status, vsLine, row, builder);
        return box;
    }


    // =====================================================================
    // v2.8 SKIN - looks only. Three themes; the choice is saved per browser.
    // =====================================================================
    const THEME_KEY = NS + ':theme';
    const THEMES = [['graphite', 'Graphite'], ['neon', 'Neon'], ['matrix', 'Matrix']];
    const themeNow = () => 'graphite';   // v2.9: Graphite locked in
    function ensureSkin() {
        if (document.getElementById(UI + 'Skin')) return;
        const st = document.createElement('style');
        st.id = UI + 'Skin';
        st.textContent = `
#${UI}Panel.sp{--bg:#101218;--card:#161922;--field:#0c0e13;--btn:#1d212c;--line:#2a2f3b;--text:#e7e9ee;--mute:#8b91a1;--accent:#f5b942;--accent2:#6fd3c1;--bad:#ff7a7a;--attn:rgba(245,185,66,.28);--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--font:Inter,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;--glow:none;
  background:var(--bg)!important;border:1px solid var(--line)!important;border-radius:10px!important;color:var(--text)!important;font:12px/1.45 var(--font)!important;box-shadow:0 14px 38px rgba(0,0,0,.6),var(--glow)!important;width:min(272px,calc(100vw - 16px))!important;padding:10px 11px!important;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
#${UI}Panel.sp[data-theme=neon]{--bg:#0d0718;--card:#150c27;--field:#0a0514;--btn:#1d1236;--line:#3b2170;--text:#f6eeff;--mute:#a48fcf;--accent:#ff3df2;--accent2:#2ef2ff;--bad:#ff6b8b;--attn:rgba(255,61,242,.35);--glow:0 0 18px rgba(255,61,242,.25),0 0 2px rgba(46,242,255,.6)}
#${UI}Panel.sp[data-theme=matrix]{--bg:#020a04;--card:#041309;--field:#010603;--btn:#06200f;--line:#0f4a22;--text:#b9ffca;--mute:#4f9a66;--accent:#39ff6a;--accent2:#a6ff00;--bad:#ff5f5f;--attn:rgba(57,255,106,.25);--font:var(--mono);--glow:0 0 14px rgba(57,255,106,.18);
  background-image:repeating-linear-gradient(0deg,rgba(57,255,106,.035) 0 1px,transparent 1px 3px)!important}
#${UI}Panel.sp *{box-sizing:border-box}
#${UI}Panel.sp .sp-title{font:700 11px var(--mono)!important;letter-spacing:.22em;text-transform:uppercase;color:var(--accent)!important;padding-bottom:7px;margin-bottom:8px!important;border-bottom:1px solid var(--line)}
#${UI}Panel.sp[data-theme=neon] .sp-title,#${UI}Panel.sp[data-theme=neon] .sp-h{text-shadow:0 0 8px var(--accent)}
#${UI}Panel.sp[data-theme=matrix] .sp-title,#${UI}Panel.sp[data-theme=matrix] .sp-h{text-shadow:0 0 6px var(--accent)}
#${UI}Panel.sp .sp-ver{font:400 9px var(--mono);color:var(--mute);letter-spacing:.08em;margin-left:6px}
#${UI}Panel.sp .sp-card{background:var(--card)!important;border:1px solid var(--line)!important;border-radius:8px!important;padding:8px!important;margin-bottom:8px!important}
#${UI}Panel.sp .sp-h{font:700 10px var(--mono)!important;letter-spacing:.14em;text-transform:uppercase;color:var(--accent2)!important;margin-bottom:6px!important}
#${UI}Panel.sp .sp-h b{color:var(--accent);margin-right:6px}
#${UI}Panel.sp .sp-sub{font-size:10px;color:var(--mute);letter-spacing:0;text-transform:none;text-shadow:none;font-family:var(--font)}
#${UI}Panel.sp button{background:var(--btn)!important;color:var(--text)!important;border:1px solid var(--line)!important;border-radius:6px!important;font-family:var(--font)!important;transition:border-color .15s,background .15s}
#${UI}Panel.sp button:hover{border-color:var(--accent)!important}
#${UI}Panel.sp button.on,#${UI}Panel.sp .sp-tab.on{background:var(--accent)!important;color:var(--bg)!important;border-color:var(--accent)!important;font-weight:700}
#${UI}Panel.sp select,#${UI}Panel.sp input[type=text]{background:var(--field)!important;color:var(--text)!important;border:1px solid var(--line)!important;border-radius:6px!important;font-family:var(--font)!important}
#${UI}Panel.sp input[type=checkbox]{accent-color:var(--accent)}
#${UI}Panel.sp .sp-switch{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 9px!important;font:700 11px var(--mono)!important;letter-spacing:.08em;text-transform:uppercase;margin-bottom:6px!important}
#${UI}Panel.sp .sp-switch input{width:15px;height:15px}
#${UI}Panel.sp .sp-stat{font:11px var(--mono)!important;color:var(--mute)!important;margin:0 0 8px!important;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
#${UI}Panel.sp .sp-stat .tok{color:var(--accent);font-weight:700}
#${UI}Panel.sp .sp-gauge{flex:1;min-width:60px;height:5px;background:var(--field);border:1px solid var(--line);border-radius:3px;overflow:hidden}
#${UI}Panel.sp .sp-gauge i{display:block;height:100%;background:var(--accent2)}
#${UI}Panel.sp .sp-gauge.full i{background:var(--accent);box-shadow:0 0 6px var(--accent)}
#${UI}Panel.sp .sp-note{font-size:10px!important;color:var(--mute)!important;border-left:2px solid var(--accent2);padding-left:7px;margin:0 0 8px!important}
#${UI}Panel.sp .sp-chip{background:var(--btn)!important;color:var(--text)!important;border:1px solid var(--line)!important;border-radius:5px!important;font-family:var(--mono)!important}
#${UI}Panel.sp .sp-chip.boost{border-color:var(--accent)!important;color:var(--accent)!important}
#${UI}Panel.sp .sp-chip.bad{border-color:var(--bad)!important;color:var(--bad)!important}
#${UI}Panel.sp .sp-chip.weak{border-style:dashed!important;border-color:var(--accent)!important}
#${UI}Panel.sp .sp-row{background:var(--field)!important;border:1px solid var(--line);border-radius:6px!important}
#${UI}Panel.sp .sp-now{font:11px var(--mono)!important;color:var(--text)!important;background:var(--field);border:1px solid var(--line);border-radius:6px;padding:5px 7px;margin:6px 0!important}
#${UI}Panel.sp .sp-attn{outline:1px solid var(--accent)!important;box-shadow:0 0 0 3px var(--attn)!important;animation:spPulse 1.8s ease-in-out infinite}
@keyframes spPulse{0%,100%{box-shadow:0 0 0 2px var(--attn)}50%{box-shadow:0 0 0 5px var(--attn)}}
#${UI}Panel.sp #${UI}Notice{background:var(--field)!important;border:1px solid var(--accent)!important;color:var(--text)!important}
#${UI}Panel.sp .sp-foot{display:flex;align-items:center;gap:6px;margin-top:8px;padding-top:7px;border-top:1px solid var(--line);font-size:10px;color:var(--mute)}
#${UI}Panel.sp .sp-foot select{width:auto!important;font-size:10px!important;padding:1px 3px!important}
`;
        (document.head || document.documentElement).appendChild(st);
    }

    function buildPanel(skills) {
        let panel = document.getElementById(UI + 'Panel');
        if (panel) panel.remove();

        ensureSkin();
        panel = document.createElement('div');
        panel.id = UI + 'Panel';
        panel.className = 'sp';
        panel.dataset.theme = themeNow();
        panel.style.cssText = `
            position:fixed; right:max(8px, env(safe-area-inset-right, 0px)); bottom:max(8px, env(safe-area-inset-bottom, 0px)); z-index:99999; width:min(250px, calc(100vw - 16px));
            max-height:min(72vh, 680px); overflow:auto;
            background:#14162a; border:1px solid #333a5c; border-radius:12px;
            padding:10px; color:#e6e8ff; font:12px/1.4 Arial, sans-serif;
            box-shadow:0 10px 28px rgba(0,0,0,.55);
        `;

        const title = document.createElement('div');
        title.style.cssText = 'display:flex; align-items:center; font-weight:700; font-size:13px; margin-bottom:6px; cursor:pointer;';
        title.className = 'sp-title';
        const titleTxt = document.createElement('span');
        titleTxt.style.cssText = 'flex:1;';
        titleTxt.innerHTML = (isLobby() && !pageReady() ? 'Skill Player · Setup' : 'Skill Player') + '<span class="sp-ver">v' + String(SCRIPT_VERSION || '') + '</span>';
        const folded = lsGet(UI + ':folded', false) === true;
        const foldBtn = document.createElement('span');
        foldBtn.textContent = folded ? '▸' : '▾';
        foldBtn.style.cssText = 'padding:0 4px; color:#9aa0be;';
        title.title = folded ? 'Show the panel' : 'Fold the panel';
        title.append(titleTxt, foldBtn);
        title.onclick = () => { lsSet(UI + ':folded', !folded); refreshPanelIfNeeded(true); };


        // ---- Solo / Party setup switch ----
        const EDIT = getEditSet();
        const typeBox = document.createElement('div');
        typeBox.style.cssText = 'margin-bottom:8px;';
        const tabs = document.createElement('div');
        tabs.style.cssText = 'display:flex; gap:4px;';
        [['solo', '🗡️ Solo'], ['party', '👥 Party']].forEach(([st, label]) => {
            const b = document.createElement('button');
            b.type = 'button';
            const playing = pageReady() && playSet() === st;
            b.textContent = label + (playing ? ' ▶' : '');
            b.title = playing ? 'This setup is being used in this battle' : 'Show this setup';
            b.style.cssText = btnCss + 'flex:1; padding:5px;' + (EDIT === st ? 'background:#c9a24a; color:#14162a; font-weight:700;' : '');
            b.className = 'sp-tab' + (EDIT === st ? ' on' : '');
            b.onclick = () => { editSet = st; refreshPanelIfNeeded(true); };
            tabs.appendChild(b);
        });
        const typeRow = document.createElement('div');
        typeRow.style.cssText = 'display:flex; align-items:center; gap:4px; margin-top:4px; font-size:10px; color:#9aa0be;';
        const typeTxt = document.createElement('span');
        typeTxt.style.cssText = 'flex:1;';
        const det = pageReady() ? (autoBattleType() === 'party' ? 'Party' : 'Solo') : '…';
        typeTxt.textContent = (isLobby() && !pageReady())
            ? (typeOverride() === 'auto' ? 'Battle type: picked automatically' : `Battles: always ${typeOverride() === 'party' ? 'Party' : 'Solo'}`)
            : (typeOverride() === 'auto' ? `This battle: ${det} (auto)` : `This battle: always ${typeOverride() === 'party' ? 'Party' : 'Solo'}`);
        const typeSel = document.createElement('select');
        typeSel.style.cssText = selCss + 'width:auto;';
        typeSel.add(new Option('Auto-detect', 'auto'));
        typeSel.add(new Option('Always Solo', 'solo'));
        typeSel.add(new Option('Always Party', 'party'));
        typeSel.value = typeOverride();
        typeSel.title = 'Pick by hand if the auto-detect gets it wrong';
        typeSel.onchange = () => { lsSet(TYPE_KEY, typeSel.value); editSet = null; refreshPanelIfNeeded(true); };
        typeRow.append(typeTxt, typeSel);
        typeBox.append(tabs, typeRow);

        const toggleWrap = document.createElement('label');
        toggleWrap.style.cssText = 'display:flex; align-items:center; gap:6px; cursor:pointer; font-weight:600; margin-bottom:8px;';
        toggleWrap.className = 'sp-switch' + (isEnabled() ? '' : ' sp-attn');
        const toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.id = UI + 'Toggle';
        toggle.checked = isEnabled();
        toggle.onchange = () => {
            setEnabled(toggle.checked);
            refreshPanelIfNeeded(true);
            if (!pageReady() || (stateData && stateData.match && stateData.match.ended)) return;
            if (toggle.checked) { autoFight.tries = 0; autoFight.gaveUp = false; autoFight.lastTry = 0; return; }   // the script takes over again (switches AUTO PLAY off)
            // Unticked mid-battle: hand the battle back to the game's AUTO PLAY so it keeps fighting.
            try { const btn = document.getElementById('autoPlayBtn'); if (!gameAutoOn() && btn && !btn.disabled) btn.click(); } catch {}
        };
        const toggleLabel = document.createElement('span');
        toggleLabel.innerHTML = 'Play my turns <span class="sp-sub">' + (isEnabled() ? '· ON' : '· OFF - tick to start') + '</span>';
        toggleWrap.title = 'Untick to play by hand. This is not the game\'s AUTO PLAY button (that one is switched off so your turns count).';
        toggleWrap.appendChild(toggle);
        toggleWrap.appendChild(toggleLabel);

        const last = document.createElement('div');
        last.id = UI + 'Last';
        last.style.cssText = 'font-size:10px; color:#9aa0be; margin:-4px 0 8px;';
        last.className = 'sp-stat';

        const listHead = document.createElement('div');
        listHead.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:4px; font-weight:600;';
        const listTitle = document.createElement('span');
        listTitle.className = 'sp-h'; listTitle.style.margin = '0';
        listTitle.innerHTML = '<b>3</b>After the build';
        const modeSel = document.createElement('select');
        modeSel.style.cssText = selCss + 'width:auto;';
        modeSel.add(new Option('Rotate list', 'rotate'));
        modeSel.add(new Option('Top priority first', 'priority'));
        modeSel.value = listMode(EDIT);
        modeSel.onchange = () => { lsSet(kOf('mode', EDIT), modeSel.value); sequenceIndex = 0; };
        listHead.append(listTitle, modeSel);

        const list = document.createElement('div');
        list.style.cssText = 'display:flex; flex-direction:column; gap:3px; max-height:130px; overflow:auto;';

        const attackable = usableSkills(skills);
        const selected = loadSelected(EDIT);

        attackable.sort((a, b) => {
            const pos = (sk) => { const i = selected.indexOf(String(sk.id)); return i !== -1 ? i : selected.indexOf('name:' + sk.name); };
            const idxA = pos(a);
            const idxB = pos(b);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return 0;
        });

        if (!attackable.length) {
            const empty = document.createElement('div');
            empty.style.cssText = 'color:#9aa0be;';
            empty.textContent = 'Waiting for skill data…';
            list.appendChild(empty);
        }

        attackable.forEach(skill => {
            const id = String(skill.id);
            const row = document.createElement('div');
            row.style.cssText = 'display:flex; align-items:center; gap:6px; background:#1f2233; padding:5px 7px; border-radius:7px;';
            row.className = 'sp-row';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            const alt = 'name:' + skill.name;
            cb.checked = selected.includes(id) || selected.includes(alt);
            cb.onchange = () => {
                let cur = loadSelected(EDIT);
                if (cb.checked) {
                    if (!cur.includes(id) && !cur.includes(alt)) cur.push(id);
                } else {
                    cur = cur.filter(x => x !== id && x !== alt);
                }
                saveSelected(cur, EDIT);
                refreshPanelIfNeeded(true);              // show the new order right away (used from your next move)
            };

            const label = document.createElement('span');
            label.style.cssText = 'flex:1; text-transform:capitalize;';
            label.textContent = `${skill.name || 'Skill'} (${skill.cost || 0} 🪙)${Number(skill.requires_full_resource || 0) > 0 ? ' ⚡' : ''}`;

            const up = document.createElement('button');
            up.type = 'button';
            up.textContent = '↑';
            up.title = 'Higher priority';
            up.style.cssText = 'background:#2d3154; color:#e6e8ff; border:none; border-radius:5px; width:20px; cursor:pointer;';
            up.onclick = () => reorder(id, -1, EDIT);

            const down = document.createElement('button');
            down.type = 'button';
            down.textContent = '↓';
            down.title = 'Lower priority';
            down.style.cssText = up.style.cssText;
            down.onclick = () => reorder(id, 1, EDIT);

            row.appendChild(cb);
            row.appendChild(label);
            row.appendChild(up);
            row.appendChild(down);
            list.appendChild(row);
        });

        const hint = document.createElement('div');
        hint.style.cssText = 'margin-top:8px; font-size:10px; color:#9aa0be;';
        hint.textContent = 'Used once your build\'s turns are done: tick skills, top = first. Changes apply from your next move.';

        panel.appendChild(title);
        if (folded) {                               // folded: just the on/off switch, tokens and warnings
            panel.appendChild(toggleWrap);
            panel.appendChild(last);
            panel.appendChild(buildLoopBox());
            const nEl = document.createElement('div');
            nEl.id = UI + 'Notice';
            nEl.style.cssText = 'display:none; padding:4px 6px; border-radius:6px; background:#2a2440; color:#e6d8ff; font-size:10px;';
            panel.appendChild(nEl);
            document.documentElement.appendChild(panel);
            drawNotice();
            updateStatus();
            loopDraw();
            return;
        }
        panel.appendChild(typeBox);
        panel.appendChild(toggleWrap);
        panel.appendChild(last);
        panel.appendChild(buildLoopBox());
        if (getEditSet() === 'party') {   // v2.9: ⚡ Fast party fights (default ON)
            const fw = document.createElement('label');
            fw.className = 'sp-switch';
            fw.style.cssText = 'display:flex; align-items:flex-start; gap:7px; cursor:pointer;';
            const fc = document.createElement('input');
            fc.type = 'checkbox'; fc.checked = partyAutoHelp(); fc.style.marginTop = '1px';
            fc.onchange = () => {
                lsSet(PARTY_AUTO_KEY, fc.checked);
                Object.assign(autoFight, { tries: 0, gaveUp: false, lastTry: 0 });
                // OFF = AUTO PLAY off for the whole battle, switched off right now if it is on
                if (!fc.checked && pageReady() && isEnabled() && gameAutoOn()) { const b = document.getElementById('autoPlayBtn'); if (b && !b.disabled) b.click(); }
                refreshPanelIfNeeded(true);
            };
            const ft = document.createElement('span');
            ft.innerHTML = 'Fast party fights <span class="sp-sub">' + (partyAutoHelp()
                ? '· ON: everyone plays at 1 s, AUTO PLAY is paused only for your turn'
                : '· OFF: AUTO PLAY off all battle, teammates take up to 10 s') + '</span>';
            fw.append(fc, ft);
            panel.appendChild(fw);
        } else {
            const fw = document.createElement('div');
            fw.className = 'sp-note';
            fw.textContent = 'AUTO PLAY is kept off, so only your build plays your turns.';
            panel.appendChild(fw);
        }
        panel.appendChild(buildOpeningSection());
        panel.appendChild(buildDamageSection());
        panel.appendChild(listHead);
        panel.appendChild(list);
        panel.appendChild(hint);

        // warn when this setup has nothing ticked (it would only ever Slash + full-bar skill)
        if (!loadSelected(EDIT).length) {
            const empty = document.createElement('div');
            empty.style.cssText = 'margin-top:6px; padding:5px; border-radius:6px; background:#4a3a12; color:#ffe7a8; font-size:10px;';
            empty.textContent = '⚠️ Nothing ticked: only Slash (and your ⚡ skill on a full bar).';
            panel.appendChild(empty);
        }

        const noticeEl = document.createElement('div');
        noticeEl.id = UI + 'Notice';
        noticeEl.style.cssText = 'display:none; margin-top:6px; padding:5px 7px; border-radius:6px; background:#2a2440; color:#e6d8ff; font-size:10px; line-height:1.4; white-space:normal;';
        panel.appendChild(noticeEl);
        const tabsEl = document.createElement('div');
        tabsEl.id = UI + 'Tabs';
        tabsEl.style.cssText = 'display:none; margin-top:5px; font-size:10px; color:#e8c26a; line-height:1.35;';
        tabsEl.textContent = '⚠️ A battle is open in another tab too - keep only one battle tab open, or the turn count can get mixed up.';
        panel.appendChild(tabsEl);
        const foot = document.createElement('div');
        foot.className = 'sp-foot';
        panel.appendChild(foot);
        if (pageReady() || lsGet(NS + ':lastBattleMoves', null)) {
            const diag = document.createElement('button');
            diag.type = 'button'; diag.textContent = pageReady() ? 'Copy battle info (bug report)' : 'Copy last battle info (bug report)';
            diag.style.cssText = 'margin-top:6px; background:none; border:none; color:#6f7594; font-size:10px; cursor:pointer; padding:0; text-decoration:underline;';
            diag.onclick = showBattleInfo;
            diag.style.cssText += 'margin:0 0 0 auto; background:none!important; border:none!important;';
            foot.appendChild(diag);
        }
        document.documentElement.appendChild(panel);
        drawNotice();
        updateStatus();
        loopDraw();
    }

    // What the script sees right now, to paste in a bug report (no passwords or account data).
    function battleInfo() {
        const prim = (o) => { const r = {}; if (o) for (const k of Object.keys(o)) { const v = o[k]; if (v == null || ['string', 'number', 'boolean'].includes(typeof v)) r[k] = v; } return r; };
        const teams = (stateData && stateData.teams) || {};
        const sides = {};
        for (const side of Object.keys(teams)) {
            const units = Object.values((teams[side] && teams[side].players_by_num) || {});
            sides[side] = { count: units.length, fields: units[0] ? Object.keys(units[0]) : [] };
        }
        const pick = (f) => { try { return typeof window[f] === 'function' ? 'fn' : typeof window[f]; } catch { return '?'; } };
        return JSON.stringify({
            version: (GM_info_safe()), page: location.pathname,
            type: { auto: pageReady() ? autoBattleType() : null, override: typeOverride(), playing: playSet() },
            read: { tokens: tokensNow(), bar: focusNow(), barMax: focusMax(), myTurn: myTurnNow(), unitFound: !!myUnit() },
            me: prim(meNow()), myUnit: prim(myUnit()), match: prim(stateData && stateData.match), teams: sides,
            game: { autoPlay: gameAutoOn(), soloMode: (() => { try { return typeof currentSoloControlMode === 'function' ? currentSoloControlMode() : null; } catch { return 'err'; } })(),
                    funcs: ['useSkill', 'currentAutoPlayEnabled', 'setSoloControlMode', 'currentSoloControlMode', 'autoSelectSoloEnemyTarget'].map(f => f + ':' + pick(f)).join(' '),
                    pills: [...document.querySelectorAll('.pill, button')].map(b => (b.innerText || '').trim()).filter(t => /auto|turn|party|solo/i.test(t)).slice(0, 12) },
            pageFns: (() => { try { return Object.keys(window).filter(k => { try { return typeof window[k] === 'function' && /poll|refresh|state|sync|load|fetch|update|tick|render/i.test(k); } catch { return false; } }).slice(0, 60).join(' '); } catch { return ''; } })(),
            matchKeys: (() => { try { return Object.keys(stateData.match || {}).join(' '); } catch { return ''; } })(),
            stateKeys: (() => { try { return Object.keys(stateData || {}).join(' '); } catch { return ''; } })(),
            skills: getSkills().map(x => `${x.name}:${x.cost}${Number(x.requires_full_resource || 0) ? '⚡' : ''}:${x.target || ''}`),
            script: { enabled: isEnabled(), progress: getProgress(), turns: lsGet(TURNS_KEY, null), build: openingSeq(playSet()).length, ticked: loadSelected(playSet()).length },
            lastMoves: actionLog.length ? actionLog.slice().reverse() : ((lsGet(NS + ':lastBattleMoves', null) || {}).moves || []).slice().reverse(), notice: notice.text,
        }, null, 1);
    }
    function GM_info_safe() { return SCRIPT_VERSION || '?'; }
    function showBattleInfo() {
        const text = battleInfo();
        const ov = document.createElement('div');
        ov.style.cssText = 'position:fixed; inset:0; z-index:100001; background:rgba(5,6,15,.6); display:flex; align-items:center; justify-content:center; font:12px Arial, sans-serif; color:#e6e8ff;';
        const box = document.createElement('div');
        box.style.cssText = 'width:min(420px, 94vw); background:#14162a; border:1px solid #333a5c; border-radius:12px; padding:10px 12px;';
        const t = document.createElement('div'); t.textContent = '🩺 Battle info - copy it and paste it in your bug report'; t.style.cssText = 'font-weight:700; margin-bottom:6px;';
        const ta = document.createElement('textarea'); ta.value = text; ta.readOnly = true;
        ta.style.cssText = 'width:100%; height:180px; box-sizing:border-box; background:#0f1120; color:#cfd4f5; border:1px solid #333a5c; border-radius:6px; font:10px monospace;';
        const row = document.createElement('div'); row.style.cssText = 'display:flex; gap:6px; margin-top:6px;';
        const copy = document.createElement('button'); copy.type = 'button'; copy.textContent = '📋 Copy'; copy.style.cssText = btnCss + 'flex:1; padding:5px;';
        copy.onclick = async () => { ta.select(); let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { try { ok = document.execCommand('copy'); } catch {} } copy.textContent = ok ? '✅ Copied' : 'Select the text and press Ctrl+C'; };
        const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Close'; close.style.cssText = btnCss + 'padding:5px 10px;';
        close.onclick = () => ov.remove();
        ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
        row.append(copy, close); box.append(t, ta, row); ov.appendChild(box); document.documentElement.appendChild(ov);
        ta.focus(); ta.select();
    }

    function reorder(id, dir, set) {
        const cur = loadSelected(set);
        let idx = cur.indexOf(id);
        if (idx === -1) { const sk = getSkills().find(x => String(x.id) === id); if (sk) idx = cur.indexOf('name:' + sk.name); }
        if (idx === -1) return; // must be checked first
        const newIdx = idx + dir;
        if (newIdx < 0 || newIdx >= cur.length) return;
        [cur[idx], cur[newIdx]] = [cur[newIdx], cur[idx]];
        saveSelected(cur, set);
        refreshPanelIfNeeded(true);
    }

    // Runs on the whole site, but the panel only appears where a battle is.
    const looksLikeBattlePage = () => /battle/i.test(location.pathname);
    const battleHere = () => pageReady() || getSkills().length > 0;
    let noBattleSince = 0;
    let lastTypeSig = '';

    function refreshPanelIfNeeded(force = false) {
        const skills = getSkills();
        const sig = skillSignature(skills);
        const panelEl = document.getElementById(UI + 'Panel');
        const exists = !!panelEl;
        if (!isPvpPage() || (!battleHere() && !looksLikeBattlePage() && !isLobby())) {
            // e.g. a battle window that closed on Olympus / PvP lobby: tidy up after a while
            if (exists) {
                if (!noBattleSince) noBattleSince = Date.now();
                else if (Date.now() - noBattleSince > 10000) { panelEl.remove(); lastSkillSignature = ''; noBattleSince = 0; }
            }
            return;
        }
        noBattleSince = 0;
        const typeSig = pageReady() ? playSet() : '';
        if (typeSig !== lastTypeSig) { lastTypeSig = typeSig; force = true; }
        if (force || !exists || sig !== lastSkillSignature) {
            lastSkillSignature = sig;
            buildPanel(skills);
        }
    }

    // If something breaks while drawing the panel, show a small red note instead of nothing,
    // so players (on phone too) can send a screenshot of the error.
    function showBootError(e) {
        try {
            if (document.getElementById(UI + 'Err')) return;
            const d = document.createElement('div');
            d.id = UI + 'Err';
            d.style.cssText = 'position:fixed; right:8px; bottom:8px; z-index:100002; max-width:min(260px, calc(100vw - 16px)); background:#3a1414; color:#ffd2c8; border:1px solid #d9534f; border-radius:8px; padding:6px 8px; font:11px/1.4 Arial, sans-serif;';
            d.textContent = `⚔️ Skill Player ${GM_info_safe()} error: ${(e && e.message) || e} - send a screenshot of this. (tap to hide)`;
            d.onclick = () => d.remove();
            (document.body || document.documentElement).appendChild(d);
        } catch {}
    }
    const safeRefresh = () => { try { refreshPanelIfNeeded(); } catch (e) { console.warn('[SkillPlayer] panel failed:', e); showBootError(e); } };
    setInterval(safeRefresh, 1000);
    setTimeout(safeRefresh, 800);
}

// ---------------------------------------------------------------------
// LOADER: the Skill Player must run INSIDE the game page (it presses the game's own skill
// buttons and reads your tokens). GM_addElement lets Tampermonkey put it there even on
// browsers / sites where page security would block it (e.g. Firefox). Runs once per page.
// ---------------------------------------------------------------------
(function () {
    'use strict';
    let version = '?';
    try { version = GM_info.script.version; } catch {}
    // A tiny badge while starting: if the Skill Player can't start on this browser, it stays and says so
    // (instead of showing nothing). It's removed the moment the Skill Player runs. PvP pages only.
    if (/pvp/i.test(location.pathname)) {
        try {
            const b = document.createElement('div');
            b.id = 'dagSPv2Boot';
            b.textContent = '⚔️ Skill Player ' + version + ' starting…';
            b.style.cssText = 'position:fixed; right:8px; bottom:8px; z-index:100003; background:#14162a; color:#e8c26a; border:1px solid #c08a1e; border-radius:8px; padding:5px 8px; font:11px Arial, sans-serif;';
            document.documentElement.appendChild(b);
            setTimeout(() => {
                const still = document.getElementById('dagSPv2Boot');
                if (still) { still.style.background = '#3a1414'; still.style.color = '#ffd2c8'; still.style.borderColor = '#d9534f';
                    still.textContent = '⚔️ Skill Player ' + version + ': your browser blocked it from starting on this page. Send a screenshot (tap to hide).';
                    still.onclick = () => still.remove(); }
            }, 6000);
        } catch {}
    }
    const code = '(' + dagSkillPlayerMain.toString() + ')(' + JSON.stringify(version) + ');\n//# sourceURL=Dagorath-PvP-SkillPlayer.page.js';
    // Tampermonkey / Violentmonkey: GM_addElement (works even where page security blocks normal scripts).
    // Other userscript apps (e.g. "Userscripts" for iPhone Safari): GM.addElement or a normal script tag.
    try {
        if (typeof GM_addElement === 'function') { GM_addElement('script', { textContent: code }); return; }
        if (typeof GM !== 'undefined' && GM && typeof GM.addElement === 'function') { GM.addElement('script', { textContent: code }); return; }
    } catch (e) { console.warn('[SkillPlayer] GM_addElement failed, trying plain inject', e); }
    try {
        const s = document.createElement('script');
        s.textContent = code;
        (document.head || document.documentElement).appendChild(s);
        s.remove();
    } catch (e) { console.warn('[SkillPlayer] could not start', e); }
})();