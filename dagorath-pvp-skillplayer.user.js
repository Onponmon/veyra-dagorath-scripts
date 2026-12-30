// ==UserScript==
// @name         Dagorath-PvP-SkillPlayer
// @namespace    http://tampermonkey.net/
// @version      4.1.10.4
// @updateURL    https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-pvp-skillplayer.user.js
// @downloadURL  https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-pvp-skillplayer.user.js
// @description  v4.0: no builds needed for every class (Archer, Assassin, Hunter, Berserker, Paladin, Warrior, Saint, Inquisitor, Cleric, Grand Mage, Magic Knight, Mage) - every move auto-planned from skill numbers, crit stats and learned damage (guaranteed kills, fewest turns to kill, Party area damage). v3.2: Auto Solo off by default, shared-storage-safe history. Grand Mage Solo decisions (Classic, Hybrid, Adaptive), local battle history and damage learning. Includes hit cards, base classes, Party and Auto Solo coordination.
// @author       Dagorath Alliance
// @match        https://demonicscans.org/*
// @match        https://www.demonicscans.org/*
// @match        https://veyragame.com/*
// @match        https://www.veyragame.com/*
// @exclude      https://demonicscans.org/game_mail.php*
// @exclude      https://www.demonicscans.org/game_mail.php*
// @exclude      https://demonicscans.org/title/*
// @exclude      https://www.demonicscans.org/title/*
// @exclude      https://veyragame.com/game_mail.php*
// @exclude      https://www.veyragame.com/game_mail.php*
// @exclude      https://veyragame.com/title/*
// @exclude      https://www.veyragame.com/title/*
// @supportURL   https://gist.github.com/sudoneos/b36ed8b9c5cb57344ba11ad6c069d03b
// @grant        GM_addElement
// @grant        GM.addElement
// @noframes
// @run-at       document-idle
// ==/UserScript==
// Patched copy (Onponmon), based on Dagorath-PvP-SkillPlayer 4.1.10. Our changes are marked "4.1.10.1", "4.1.10.2", "4.1.10.3" and "4.1.10.4":
//   4.1.10.1 (2026-12-28), phones only: the panel sits above the Mobile Interface's bottom bar and under the game's menus
//   and dialogs; folded, it is one small row (on/off + tokens, solo loop button). Computers: exactly as in 4.1.10.
//   4.1.10.2 (2026-12-29), phones only: the folded button says what it is ("Skill Player ▴ / Plays your turns" instead of
//   "ON · 🪙 13 ▴"); the "Hit taken" / "Last hit" cards are one line under each fighter; the page ends above the folded panel.
//   4.1.10.4 (2026-12-30), phones only: the folded panel is as wide as its buttons in Safari too (the left one was cut off).
//   4.1.10.3 (2026-12-30): on a computer, drag the panel by its title; the place is remembered. "⇥" (computers and phones) tucks
//   it into a tab at the side of the screen; press the tab to get it back, drag it up, down or to the other side.
//   PvP match: "Copy log" on the game's Battle Logs card.
// 4.1.9: solo loop by Onponmon ("Run solo matches": queues and plays solo matches until your solo tokens are at 0,
//        then switches itself off; never refills tokens) + veyragame.com. 4.1.8: Seal -> Power Slash fix, enemy healing.

// v4.0.4: read "Combined critical chance" and "Critical damage multiplier" of the PvP Attack Set
// (Stats page → Pet & combat breakdown). Works on a live page or on a background-fetched copy.
function dagReadPvpCrit(doc) {
    try {
        const T = (el) => String(el.textContent || '').replace(/\s+/g, ' ');
        let best = null;
        for (const el of doc.querySelectorAll('div, section, article, td, li')) {
            const t = T(el);
            if (!/PvP Attack Set/i.test(t) || !/Combined critical chance/i.test(t)) continue;
            if (/PvP Defense Set/i.test(t) || /PvE Set/i.test(t)) continue;
            if (!best || t.length < best.length) best = t;
        }
        if (!best) return null;
        const c = best.match(/Combined critical chance\s*([\d.,]+)\s*%/i), m = best.match(/Critical damage multiplier\s*[×x]?\s*([\d.,]+)/i);
        if (!c || !m) return null;
        const crit = Number(c[1].replace(',', '.')), mult = Number(m[1].replace(',', '.'));
        if (!(crit > 0 && crit <= 100 && mult >= 1 && mult < 20)) return null;
        // class weapons that change skills (v4.0.6): Seleneion = Black Sky Volley rain 3x normal damage per tick
        let seleneion = false;
        for (const el of doc.querySelectorAll('div, section, article, td, li, table')) {
            const t = T(el);
            if (/PvP Attack Set/i.test(t) && /Equipped pieces|Equipment/i.test(t) && !/PvP Defense Set|PvE Set/i.test(t) && /Seleneion/i.test(t)) { seleneion = true; break; }
        }
        return { crit, mult, seleneion };
    } catch { return null; }
}
function dagSaveCrit(v, src) {
    try {
        const k = 'dagPvpSkillPlayer:archer33:cfg';
        const all = JSON.parse(localStorage.getItem(k) || '{}') || {};
        all.crit = v.crit; all.mult = v.mult; all.critAuto = { at: Date.now(), src };
        if (v.seleneion != null) all.rainWeapon = v.seleneion ? 'seleneion' : '';
        localStorage.setItem(k, JSON.stringify(all));
    } catch {}
}

function dagSkillPlayerMain(SCRIPT_VERSION) {
    'use strict';
    // Prevent two copies of this customized version starting in one page.
    if (window.__dagSPv2Started) {
        document.getElementById('dagSPv2Boot')?.remove();
        return;
    }

    // Background-tab mitigation (Chromium/Brave/Chrome):
    // Chromium can heavily throttle timers in hidden tabs. A very low-level Web Audio
    // keepalive can prevent some intensive timer throttling, but browsers may still
    // suspend the page or audio context. Start/resume only after a real user gesture.
    // It is deliberately only enabled while the tab is hidden.
    (() => {
        let ctx = null, oscillator = null, gain = null;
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
    })();
    try { const b = document.getElementById('dagSPv2Boot'); if (b) b.remove(); window.__dagSPv2Started = true; } catch {}

    // ---------------------------------------------------------------------
    // HOW IT WORKS
    //  - The game's own AUTO PLAY lets the server play your turns, which doesn't
    //    count for season achievements. This script keeps the battle on manual
    //    (enemy turns at 1s) and clicks YOUR skills with the game's own useSkill().
    //  - Grand Mage Solo: Hybrid can override the next move to finish or survive.
    //    Adaptive forecasts four moves. Classic keeps the original logic.
    //  - Opening: a build you make in the panel (✏️ Build my own), one skill per
    //    turn. It follows the real turn number, protects tokens for full-bar hits,
    //    and drops to your ticked skills if anything goes wrong.
    //  - After the opening: your ticked skills (rotate, or top priority first).
    //    If none can be used: your full-bar skill when the bar is full, else Slash.
    //  - Separate Solo and Party setups. Set it up in the PvP lobby (pvp.php).
    // ---------------------------------------------------------------------

    const NS = 'dagPvpSkillPlayer';
    const SELECTED_KEY = NS + ':selectedSkills';   // array of skill id strings, priority order
    // 4.1.10.1: phone layout (same gate as the Mobile Interface); everything below that uses it is undone when it stops matching
    const PHONE = '(max-width: 600px), (orientation: landscape) and (max-height: 500px) and (pointer: coarse)';
    const phoneMq = window.matchMedia(PHONE);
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
    // The old PvP AutoFarm must never queue or cast skills in parallel with this script.
    // Its Tampermonkey entry should also be disabled by the user.
    try { localStorage.setItem('dagPvpSoloAutoFarm:enabled', 'false'); } catch {}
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
        if (!v) { publishSoloReady(false); releaseAutoSoloLease(); soloStatus = 'Waiting for the PvP lobby'; }
        renderToggleState();
        updateAutoSoloPanel();
    }
    const lsGet = (k, fb) => { try { const v = localStorage.getItem(k); return v === null ? fb : JSON.parse(v); } catch { return fb; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const sleep = (ms) => new Promise(r => { setTimeout(r, ms); });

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
    // Base classes and characters with only the starter attacks need no advanced resource.
    // Prefer live skills over the last class saved by another character in this browser.
    function usesBaseTurns() {
        const live = liveSkills();
        if (!live.length) return isBaseClass();
        if (live.some(s => Number(s.requires_full_resource) > 0)) return false;
        const found = detectClass();
        if (found) return !!CLASSES[found].base;
        const active = usableSkills(live);
        return active.length > 0 && active.every(s => ['slash', 'power slash'].includes(norm(s.name)));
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
    // v4.1.2: in Adapted autoplay the old build machinery is switched off completely (no build steps, no 'build kept failing')
    const plannerOn = () => { try { return archer.active(); } catch { return false; } };
    const openingActive = (set) => { if (plannerOn()) return false; const p = getProgress(); return openingOn(set) && !p.dropped && !p.pending && p.step < openingSeq(set).length; };
    // ---- Which of YOUR turns is it? ----
    // For advanced classes each move (manual, timer or script) changes the bar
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
    function serverTurn() {
        try { return numOf(stateData.match.turn_no); } catch { return null; }
    }
    // Count only turns we observed as our own. Enemy moves and repeated polls cannot
    // advance the build. A change of turn_no also works if a fast enemy turn was missed.
    function updateBaseCounter(tc, mk, bar) {
        const mine = myTurnNow(), tn = serverTurn(), tok = tokensNow();
        if (!tc || tc.match !== mk || !tc.baseMode) {
            const p = getProgress();
            tc = { match: mk, baseMode: true, seen: p.step, offset: 0, armed: false,
                exact: p.step > 0 || tok === TOKEN_CAP || (tn != null && tn <= 2) };
        }
        if (tc.armed && (!mine || (tn != null && tc.ownTurn != null && tn > tc.ownTurn))) {
            tc.seen++;
            tc.armed = false;
        }
        if (mine) {
            if (!tc.armed || tc.ownTurn == null) tc.ownTurn = tn;
            tc.armed = true;
        }
        tc.lastTok = tok;
        tc.lastBar = bar;
        lsSet(TURNS_KEY, tc);
        return tc;
    }
    function updateTurnCounter() {
        if (!pageReady()) return null;
        const mk = matchKey(), bar = focusNow();
        let tc = lsGet(TURNS_KEY, null);
        if (usesBaseTurns()) return updateBaseCounter(tc, mk, bar);
        if (!tc || tc.match !== mk || tc.baseMode) {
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
        // A confirmed move can be visible in the build before a turn transition
        // reaches the page. A static bar must never rewind a confirmed step.
        if (tc.baseMode && !p.pending && tc.seen < p.step + (tc.offset || 0)) {
            tc.seen = p.step + (tc.offset || 0);
            lsSet(TURNS_KEY, tc);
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
        const want = tc.baseMode ? 0 : bar >= 100 ? 100 : Math.max(0, Math.min(75, Math.round(bar / 25) * 25));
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
    // v4.0.2: no builds any more, so the battle type is always detected automatically (no override)
    const typeOverride = () => 'auto';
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
        const base = usesBaseTurns();
        let t = tokensNow(), f = base ? 0 : focusNow();
        for (let i = step; i < seq.length; i++) {
            const sk = findSkillByName(seq[i]);
            if (!sk) return false;
            const cost = Number(sk.cost || 0), full = Number(sk.requires_full_resource || 0) > 0;
            if (cost > t || (full && f < 100)) return false;
            t = Math.min(TOKEN_CAP, t - cost + (cost === 0 ? 3 : 0));
            if (!base) f = nextBar(f);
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
        const bars = [], base = usesBaseTurns();
        let f = base ? 0 : focusNow();
        for (let i = 0; i < H; i++) { bars.push(f); if (!base) f = nextBar(f); }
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
        const baseMode = usesBaseTurns();
        let skill = findSkillByName(wanted);
        let note = '';
        if (!skill) note = `"${wanted}" not found`;
        else if (openingRetries >= MAX_RETRIES) { note = `${skill.name} was refused`; skill = null; }
        else if (!canAfford(skill)) { note = `${skill.name} not affordable (🪙${tokensNow()}, bar ${focusNow()})`; skill = null; }

        // Token guard: on a normal turn, don't spend if it means your next full-bar hit can't fire.
        if (!baseMode && skill && focusNow() < 100 && Number(skill.cost || 0) > 0 && !Number(skill.requires_full_resource || 0)) {
            const ifSpend = brokenFullBarTurns(seq, step, false);
            const ifSlash = brokenFullBarTurns(seq, step, true);
            if (ifSpend > ifSlash) {
                const slash = usableSkills(getSkills()).find(x => Number(x.cost || 0) === 0 && String(x.target || 'enemy') === 'enemy');
                if (slash) return { skill: slash, note: `saved 🪙 for the full-bar hit instead of ${skill.name}`, guard: true };
            }
        }
        // Safety net: never waste a full bar on a free hit. If the build says Slash (or another free skill) on a
        // full-bar turn and your ⚡ skill is affordable without costing a later full-bar hit, use the ⚡ skill.
        if (!baseMode && skill && Number(skill.cost || 0) === 0 && focusNow() >= focusMax()) {
            const big = usableSkills(getSkills())
                .filter(x => Number(x.requires_full_resource || 0) > 0 && String(x.target || 'enemy') === 'enemy' && !refusedThisTurn.has(String(x.id)) && canAfford(x))
                .sort((a, b) => Number(b.cost || 0) - Number(a.cost || 0))[0];
            if (big && brokenFullBarTurns(seq, step, big) <= brokenFullBarTurns(seq, step, false))
                return { skill: big, note: `full bar: ${big.name} instead of ${skill.name}` };
        }
        if (skill) return { skill };
        // Full bar but the planned hit can't be paid: use the full bar on your strongest affordable attack
        // (by your 📊 damage, else the priciest) - as long as it doesn't cost a later full-bar hit.
        if (!baseMode && focusNow() >= focusMax()) {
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
            if (before.baseMode && before.match === matchKey()) {
                const tn = serverTurn();
                if (!myTurnNow() || (before.turn != null && tn != null && tn > before.turn)) {
                    // Observe the edge even when this confirmation runs between two ticks.
                    if (!sawTurnEnd) updateTurnCounter();
                    sawTurnEnd = true;
                    if (before.free) return true;
                }
            }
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
        if (usesBaseTurns()) return;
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
        return Promise.race([Promise.resolve(promise), new Promise(r => { setTimeout(() => r('__timeout__'), ms); })]);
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
        } catch { /* counted before the request */ }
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
    // ON between your turns. With Fast party fights disabled, keep AUTO PLAY off.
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
    // to leave more time for the planned move.
    let lastStolenAt = 0;
    function hybStolen() {
        if (Date.now() - lastStolenAt < 4000) return;      // the same stolen turn seen twice
        lastStolenAt = Date.now();
        hyb.stolen++; hyb.margin = Math.min(2, hyb.margin + 1);
        logMove(`  ⏱️ the game played one of your turns (${hyb.stolen} this battle) - pausing AUTO PLAY a step earlier, build re-planned from your tokens`);
    }
    // v2.9: the page refreshes the battle about once a second; near your turn we ask it to refresh
    // every ~250 ms (the game's own pollState), so the script sees your turn before AUTO PLAY's ~1 s.
    let lastPollAt = 0, pollBroken = false, pollPending = false;
    function fastPoll() {
        if (pollPending || pollBroken || typeof pollState !== 'function' || Date.now() - lastPollAt < 250) return;
        lastPollAt = Date.now();
        try {
            const r = pollState();
            if (r && typeof r.then === 'function') {
                pollPending = true;
                Promise.resolve(r).catch(() => {}).finally(() => { pollPending = false; });
            }
        }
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
        if (hyb.myTn == null && !mine) {                             // v4.1.1: before your first turn: AUTO PLAY ON (fast from the start),
            if (alive) fastPoll();                                   // refreshing fast so your first turn is caught before the game plays it
            if (alive && !on && clickAutoBtn()) logAction('Party: AUTO PLAY on (fast party fight)');
            return;
        }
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
    // Grand Mage Solo adviser. No networking, timers or extra actions.
    const smart = (() => {
        const ROOT = NS + ':gm31:',
            MODE = ROOT + 'mode',
            KEEP = 12;
        const modes = ['Classic', 'Hybrid', 'Adaptive'];
        const mode = () => modes.find(x => x === lsGet(MODE, 'Hybrid')) || 'Hybrid';
        const names = CLASSES.grandmage.kit.map(a => a[0]);
        const canonical = n => names.find(s => norm(s) === norm(n)) || clean(n);
        const [SL, PS, FB, AS, MS, ED, MC, AC] = names;
        const factors = {
            [SL]: 1,
            [FB]: 8,
            [AS]: 2,
            [MS]: 9,
            [ED]: 12,
            [MC]: 20,
            [AC]: 16
        };
        const costs = new Map();
        for (const c of Object.values(CLASSES)) for (const [name, n] of c.kit) costs.set(norm(name), n);
        const clean = (x, n = 96) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
        const flag = x => x === true || x === 1 || x === '1' || x === 'true';
        const value = (...args) => {
            for (let x of args) {
                if (typeof x === 'string') {
                    x = x.trim();
                    if (/^\d{1,3}([., ]\d{3})+$/.test(x)) x = x.replace(/\D/g, '');
                    if (!/^\d+(\.\d+)?$/.test(x)) continue;
                    x = Number(x);
                }
                if (Number.isFinite(x) && x >= 0 && x < 1e15) return x;
            }
            return null;
        };
        const hp = u => value(u?.hp, u?.current_hp, u?.hp_current, u?.health);
        const label = u => clean(u?.username || u?.name || u?.display_name || u?.user_name);
        const median = arr => arr.length ? arr.slice().sort((a, b) => a - b)[Math.floor((arr.length - 1) / 2)] : 0;
        const fmt = n => Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '?';
        function identity(ally) {
            const me = meNow(),
                id = me.user_id || ally?.user_id || me.player_id || ally?.player_id;
            const key = id ? 'id-' + id : label(ally) || label(me);
            return key ? encodeURIComponent(norm(key)) : '';
        }
        let active = null,
            history = [],
            seenAt = 0,
            storageIssue = false,
            lastProblem = '';
        const db = who => ROOT + 'book:' + who;
        function validBook(who) {
            if (!who) return [];
            const a = lsGet(db(who), []);
            return Array.isArray(a) ? a.filter(m => m && Array.isArray(m.hits) && Array.isArray(m.lines) && Array.isArray(m.choices)).slice(0, KEEP) : [];
        }
        function lobbyKey() {
            const id = identity(null);
            if (id || !isLobby()) return id;
            try {
                return sessionStorage.getItem(ROOT + 'tab') || '';
            } catch {
                return '';
            }
        }
        function save() {
            if (!active?.dirty || !active.who) return;
            const {
                who,
                rec
            } = active;
            try {
                const prev = validBook(who).filter(m => m.id !== rec.id);
                const items = [rec, ...prev].sort((a, b) => b.at - a.at).slice(0, KEEP);
                // Bound local storage even for many long battles. Only retire
                // older entries from this adviser's own per-player history.
                let data = JSON.stringify(items);
                while (data.length > 250000 && items.length > 1) {   // v3.2: ~250 KB per player (was 1.25 MB) - the site's ~5 MB is shared by every script
                    items.pop();
                    data = JSON.stringify(items);
                }
                localStorage.setItem(db(who), data);
                active.dirty = false;
                storageIssue = false;
            } catch {
                storageIssue = true;
            }
        }
        function start(who, id, foe) {
            if (active && active.who === who && active.rec.id === id) return;
            save();
            const all = validBook(who);
            history = all.filter(m => m.id !== id);
            const rec = all.find(m => m.id === id) || {
                id,
                foe,
                at: Date.now(),
                result: 'Open',
                lines: [],
                hits: [],
                choices: []
            };
            active = {
                who,
                rec,
                dirty: true,
                stamp: '',
                raw: new Set(rec.lines.map(x => x.key)),
                events: new Set(rec.hits.map(x => x.key))
            };
            if (who) try {
                sessionStorage.setItem(ROOT + 'tab', who);
            } catch {}
        }
        function units(side) {
            return Object.values(stateData.teams?.[side]?.players_by_num || {}).filter(x => x && (x.key || label(x) || hp(x) != null));
        }
        function context() {
            if (location.pathname.toLowerCase() !== '/pvp_battle.php' || !pageReady() || playSet() !== 'solo' || detectClass() !== 'grandmage' || detectBattleType() !== 'solo') return null;
            const friends = units('ally'),
                others = units('enemy');
            if (friends.length > 1 || others.length !== 1) return null;
            // Do not mix up combatants when the page is between renders.
            if (friends[0]?.user_id && meNow().user_id && String(friends[0].user_id) !== String(meNow().user_id)) return null;
            const me = meNow(),
                ally = friends[0] || me,
                foe = others[0],
                m = stateData.match || {};
            const id = String(m.id || m.match_id || m.active_id || m.battle_id || matchKey());
            return {
                who: identity(ally),
                id,
                me,
                ally,
                foe,
                m,
                turn: value(m.turn_no, m.turn_number),
                own: hp(ally) ?? hp(me),
                enemy: hp(foe),
                opponent: label(foe) || 'Opponent',
                player: label(ally) || label(me)
            };
        }
        function effects(u, side) {
            const out = {
                shield: value(u.shield_amount, u.shield_hp, u.shield_value, u.shield?.amount, u.shield) || 0,
                ward: flag(u.has_shield) || u.shield === true,
                weak: 0,
                rupture: 0,
                dot: 0,
                debuff: flag(u.has_debuff) || flag(u.debuffed),
                block: false,
                amp: false,
                marks: []
            };
            const visit = (v, group = '', key = '', depth = 0) => {
                if (!v || depth > 3) return;
                if (Array.isArray(v)) {
                    for (const p of v.slice(0, 30)) visit(p, group, '', depth + 1);
                    return;
                }
                if (typeof v === 'object' && !v.name && !v.label && !v.effect_name && !v.title && !v.code && !v.effect_key && !v.type && !v.kind && !v.turns && !v.remaining_turns && !v.value) {
                    for (const [k, p] of Object.entries(v).slice(0, 30)) visit(p, group, k, depth + 1);
                    return;
                }
                const text = clean([key, typeof v === 'string' ? v : '', v.name, v.label, v.effect_name, v.title, v.code, v.effect_key, v.type, v.kind].filter(Boolean).join(' ')).replace(/_/g, ' ');
                const turns = value(v.turns_remaining, v.remaining_turns, v.turns, v.duration, text.match(/(\d+)\s*t(?:urns?)?\b/i)?.[1]) ?? 1;
                if (!text || !turns || v.active === false) return;
                if (out.marks.length < 10) out.marks.push(text.slice(0, 48));
                if (/shield|barrier|aegis/i.test(text)) {
                    out.ward = true;
                    out.shield = Math.max(out.shield, value(v.amount, v.shield_hp, v.value, v.remaining) || 0);
                }
                if (/elemental rupture|^rupture\b/i.test(text)) out.rupture = turns;
                if (/vulnerable/i.test(text)) out.weak = turns;
                if (/immune|invulnerab|invincib|untargetable/i.test(text)) out.block = true;
                if (/frostfire|bleed|burn|poison/i.test(text)) out.dot += value(v.damage_per_turn, v.tick_damage) ?? Math.floor((value(v.damage_remaining, v.remaining_damage) || 0) / turns);
                if (/arcane sacrifice|damage boost|empowered/i.test(text)) out.amp = true;
                if (group === 'debuffs' || flag(v.is_debuff) || /debuff|vulnerable|frostfire|poison|burn|bleed|silenc|stun|rupture/i.test(text)) out.debuff = true;
            };
            for (const k of ['buffs', 'debuffs', 'effects', 'statuses', 'status_effects', 'active_effects', 'active_buffs', 'active_debuffs', 'shield']) {
                if (k !== 'shield' || typeof u[k] === 'object') visit(u[k], k === 'active_debuffs' ? 'debuffs' : k, k === 'shield' ? 'shield' : '');
            }
            const el = document.querySelector?.('#' + side + 'Formation .pSlot');
            if (el) for (const m of (el.innerText || el.textContent || '').matchAll(/\b(Elemental Rupture|Vulnerable|Frostfire|Poison|Bleed|Burn|Silence|Stun|Shield|Barrier|Invulnerable|Arcane Sacrifice)\s+(\d+)t\b/gi)) if (!out.marks.some(x => norm(x).includes(norm(m[1])))) visit(m[0]);
            out.ward ||= out.shield > 0;
            return out;
        }
        // Only battle lines are retained. The whole page, game requests and
        // full player objects never go into the journal.
        function feed() {
            const rows = [stateData.logs, stateData.battle_logs, stateData.battle_log, stateData.log, stateData.match?.logs].find(a => Array.isArray(a) && a.length);
            if (rows) {
                const result = rows.slice(-360).map(x => typeof x === 'string' ? {
                    msg: x
                } : {
                    msg: x?.message || x?.log_text || x?.text || x?.log_message || x?.content || x?.msg,
                    at: x?.created_at || x?.timestamp || x?.time,
                    id: x?.id ?? x?.log_id
                }).filter(x => typeof x.msg === 'string');
                if (result.length) return result;
            }
            if (!document.querySelector) return [];
            let box = document.querySelector('#battleLogs,#battleLog,#battleLogBody,#logsContainer,#logContainer,#battleLogContainer,.battle-log,.log-box,.logBox,.logs-body,.battle-log-list,#logsBox,#logBox,#battleLogList,#logsList,#logList,#logFeed,#battleFeed,#battleLogFeed,#logs,.battle-logs,.battleLogs,.log-list,.logs-list,.logsBox,.logFeed,[data-battle-log]');
            if (!box) {
                const t = Array.from(document.querySelectorAll('h2,h3,h4,.card-h,.card-title,.title')).find(n => /^battle logs\b/i.test(clean(n.textContent)));
                const title = t || Array.from(document.querySelectorAll('.card .card-h *,h5,strong,b')).find(n => /^battle logs$/i.test(clean(n.textContent)));
                box = title?.closest('.card')?.querySelector('.card-b') || title?.parentElement?.nextElementSibling;
                if (box && !/takes the turn|used .+ on|damage|battle AI/i.test(box.textContent)) return [];
            }
            if (!box || box.closest('#' + UI + 'Panel') || box.contains(document.getElementById(UI + 'Panel'))) return [];
            const arr = (box.innerText || box.textContent || '').slice(-65000).split(/\n+/).map(s => clean(s, 640)).filter(Boolean);
            const lines = [];
            for (let line of arr) {
                const time = line.match(/(?:\d{4}-\d\d-\d\d\s+)?\d\d:\d\d:\d\d/)?.[0];
                if (time) line = line.replace(time, '').trim();
                if (line && !/^(?:Battle Logs|Live feed)$/i.test(line)) lines.push({
                    msg: line,
                    at: time
                });else if (time && lines.length) lines[lines.length - 1].at = time;
            }
            return lines;
        }

        // Match structured events with text from newest to oldest, including
        // repeated damage values. Save an explicit zero and exclude HP deltas
        // from learning to avoid treating capped overkill as normal damage.
        function collect(c) {
            const a = active,
                r = a.rec;
            const lines = feed(),
                count = new Map();
            const entries = typeof logDetailsMap !== 'undefined' && logDetailsMap ? logDetailsMap instanceof Map ? Array.from(logDetailsMap.entries()) : Object.entries(logDetailsMap) : [];
            const tail = entries[entries.length - 1];
            const stamp = JSON.stringify([c.turn, c.own, c.enemy, entries.length, tail?.[0], tail?.[1]?.formula?.target_damage_dealt, lines.length, lines[0], lines[lines.length - 1]]);
            if (a.stamp === stamp) return;
            a.stamp = stamp;
            if (lines.length > 1 && lines[0].at && lines[lines.length - 1].at && String(lines[0].at) > String(lines[lines.length - 1].at)) lines.reverse();
            for (const line of lines) {
                const msg = clean(line.msg, 540),
                    at = clean(line.at, 32);
                if (!msg || !at && line.id == null && !/damage|used |heals?|turn|victory|defeat|charge|shield|stun|tokens?|wins?|suffers|battle/i.test(msg)) continue;
                const base = line.id != null ? 'i' + clean(line.id, 36) : at + '|' + msg;
                const n = (count.get(base) || 0) + 1;
                count.set(base, n);
                const key = base + '#' + n;
                if (a.raw.has(key)) continue;
                a.raw.add(key);
                r.lines.push({
                    key,
                    msg,
                    at
                });
                a.dirty = true;
            }
            if (r.lines.length > 360) r.lines.splice(0, r.lines.length - 360);
            const matches = [];
            let ai = false;
            for (const row of r.lines) {
                if (/takes the turn/i.test(row.msg)) ai = false;
                if (/runs out of time.*battle AI/i.test(row.msg)) ai = true;
                const m = row.msg.match(/^(.+?) used (.+?) on (.+?)\s*[-–]\s*dealt\s+([\d,.]+)\s+damage/i);
                if (!m) continue;
                const mine = norm(m[1]) === norm(c.player) || norm(m[3]) === norm(c.opponent);
                if (!mine && norm(m[1]) !== norm(c.opponent) && norm(m[3]) !== norm(c.player)) continue;
                matches.push({
                    row,
                    mine,
                    name: canonical(m[2]),
                    d: value(m[4]),
                    ai,
                    used: false
                });
                ai = false;
            }
            const batch = [];
            for (const [k, e] of entries.slice(-240).reverse()) {
                if (e?.kind !== 'attack' || !['ally', 'enemy'].includes(e.target?.side)) continue;
                if (e.match_id != null && String(e.match_id) !== c.id && 'm' + e.match_id !== c.id) continue;
                const mine = e.target.side === 'enemy',
                    name = canonical(e.skill?.name || e.skill_name || 'Attack');
                const amount = value(e.formula?.target_damage_dealt, e.target?.damage_dealt, e.target_damage_dealt, e.damage);
                const before = value(e.target?.hp_before),
                    after = value(e.target?.hp_after);
                const d = amount ?? (before != null && after != null ? Math.max(0, before - after) : null);
                if (d == null) continue;
                const key = 'e' + clean(e.log_id ?? e.id ?? k, 48) + '|' + [e.turn_no, mine, name, d, before].join('/');
                const prior = r.hits.find(x => x.key === key);
                let pair;
                for (let j = matches.length - 1; j >= 0; j--) {
                    const p = matches[j];
                    if (p.used || p.mine !== mine || p.name !== name || amount != null && p.d !== amount) continue;
                    const src = 'f' + p.row.key;
                    if (prior?.source && prior.source !== src) continue;
                    if (!prior?.source && r.hits.some(x => x.source === src && !x.key.startsWith('f'))) continue;
                    pair = p;
                    p.used = true;
                    break;
                }
                batch.push({
                    key,
                    e,
                    pair,
                    mine,
                    name,
                    d: pair?.d ?? d,
                    loss: amount == null && !pair
                });
            }
            batch.reverse();
            for (const p of matches) if (!p.used && p.d != null) batch.push({
                key: 'f' + p.row.key,
                e: {},
                pair: p,
                mine: p.mine,
                name: p.name,
                d: p.d,
                loss: false
            });
            for (const {
                key,
                e,
                pair,
                mine,
                name,
                d,
                loss
            } of batch) {
                const source = pair ? 'f' + pair.row.key : '';
                const old = r.hits.find(x => x.key === key) || source && r.hits.find(x => x.source === source && x.key.startsWith('f'));
                // Do not bind a delayed feed line for an identical previous
                // attack to a new structured hit while only one side updates.
                if (!old && key.startsWith('f') && r.hits.some(x => x.source === source)) continue;
                if (a.events.has(key) && !old) continue;
                if (old && (!source || old.source)) continue;
                const f = e.formula || {},
                    t = pair?.row.msg || clean(e.message || e.text, 540);
                const server = value(e.turn_no, e.turn_number);
                const flags = [f.critical, f.is_critical, f.is_crit, f.crit, f.critical_hit, f.is_critical_hit, e.critical, e.is_critical, e.is_crit, e.attacker?.is_crit];
                const crit = /true critical hit/i.test(t) || [f.true_critical, f.true_critical_hit, f.is_true_critical, f.is_true_crit, e.true_critical].some(flag) ? 'true' : flags.some(flag) || /\((?:critical|critical hit)\)/i.test(t) ? 'crit' : pair || flags.some(v => [0, '0', false].includes(v)) ? 'normal' : 'unknown';
                const self = value(f.opponent_damage, f.attacker_damage_taken, e.opponent_damage, t.match(/opponent damage:\s*(\d+(?:,\d{3})*)/i)?.[1]);
                const heal = value(t.match(/\bheals\s+(\d+(?:,\d{3})*)/i)?.[1]);
                const pre = mine && !old ? [...r.choices].reverse().find(x => !x.actual && (server != null ? x.turn === server : x.turn == null || c.turn == null || c.turn - x.turn <= 2)) : null;
                const marker = old?.pre ?? (pre ? {
                    charge: pre.charge,
                    altered: pre.altered
                } : null);
                const full = /arcane overload/i.test(t) || flag(f.arcane_overload) || flag(e.arcane_overload) || value(e.attacker?.advanced_resource_before, marker?.charge) === 100;
                const h = {
                    key: old?.key || key,
                    source,
                    turn: server ?? old?.turn ?? pre?.turn ?? null,
                    mine,
                    name,
                    d,
                    crit,
                    full,
                    loss,
                    self,
                    heal,
                    ai: !!pair?.ai,
                    pre: marker
                };
                if (old) Object.assign(old, h);else {
                    r.hits.push(h);
                    a.events.add(key);
                }
                const choice = pre || (old && mine ? r.choices.find(x => x.turn === h.turn && x.actual === name) : null);
                if (choice) {
                    choice.actual = name;
                    choice.ai = h.ai;
                    choice.damage = d;
                }
                a.dirty = true;
            }
            if (r.hits.length > 240) r.hits.splice(0, r.hits.length - 240);
        }
        function observe(force = false) {
            if (!force && Date.now() - seenAt < 450) return null;
            seenAt = Date.now();
            try {
                const c = context();
                if (!c) return null;
                start(c.who, c.id, c.opponent);
                const r = active.rec;
                if (r.foe !== c.opponent) {
                    r.foe = c.opponent;
                    active.dirty = true;
                }
                collect(c);
                const state = clean(c.m.status);
                const result = c.enemy === 0 && c.own === 0 ? 'Both down' : c.enemy === 0 ? 'Win' : c.own === 0 ? 'Loss' : /^(victory|defeat|draw)$/i.test(state) ? state : flag(c.m.ended) || /^(finished|ended|complete|completed)$/i.test(state) ? 'Ended' : 'Open';
                if (r.result !== result && result !== 'Open') {
                    r.result = result;
                    active.dirty = true;
                }
                if (active.dirty) save();
                return c;
            } catch (err) {
                problem(err);
                return null;
            }
        }
        function problem(err) {
            if (!lastProblem) console.debug('[SkillPlayer] Grand Mage adviser unavailable', err);
            lastProblem = 'Incomplete battle data · Classic fallback';
        }

        // Unmarked hits, HP-only differences, criticals, and shots into an
        // altered target are kept in the report but never certify a finisher.
        function model(c, ally) {
            const r = active.rec,
                own = r.hits.filter(h => h.mine);
            const good = h => h.mine && h.d > 0 && !h.loss && !h.pre?.altered && h.crit === 'normal' && h.name !== AC && h.name !== AS;
            const sample = h => h.d / (h.full ? 1.4 : 1);
            const normal = own.filter(good);
            const bases = arr => arr.filter(h => factors[h.name] && h.name !== FB).map(h => sample(h) / factors[h.name]);
            const local = bases(normal).slice(-5);
            const old = history.slice(0, 6).flatMap(m => m.hits.filter(good).slice(-10));
            const manual = classKey() === 'grandmage' ? dmgTable() : {};
            const core = value(c.me.core_attack, c.me.core_atk, c.ally.core_attack, c.ally.core_atk) || 0;   // v3.2: no per-player hard-coded value
            const rough = own.filter(h => h.d > 0 && !h.loss && h.crit === 'unknown' && !h.pre?.altered && ![AC, AS, FB].includes(h.name));
            const trusted = local.length > 0;
            const unit = median(local) || value(manual[SL]?.n) || median(bases(rough).slice(-4)) || median(bases(old));
            const last = own.slice(-5);
            const recHeal = median(last.map(h => h.heal || 0));
            const ret = median(last.filter(h => h.self != null && costs.get(norm(h.name)) > 0).map(h => h.self));
            const actions = r.hits.filter(h => !h.mine && h.d > 0).slice(-12);
            const evaded = r.lines.filter(x => /evaded with Evasion Instinct/i.test(x.msg) && norm(x.msg).startsWith(norm(c.player) + ' used ')).length;
            const accuracy = 1 - Math.min(.8, evaded / (own.length + 2));
            const healEvents = r.lines.map(row => {
                const m = row.msg.match(/^(.+?) used Heal and restored ([\d,]+) HP/i);
                return m && norm(m[1]) === norm(c.opponent) ? value(m[2]) : null;
            }).filter(Boolean);
            const power = names.map(name => {
                const hits = normal.filter(h => h.name === name).slice(-3);
                const same = median(hits.map(sample));
                const fromTable = value(manual[name]?.n) || 0;
                const prev = median(old.filter(h => h.name === name).map(sample));
                const calc = name === PS ? 0 : unit * (factors[name] || 0) + (name === FB && unit ? core * .11 : 0);
                const n = same || trusted && calc || fromTable || calc || prev;
                const known = !!(same || trusted && calc && ![AS, AC].includes(name));
                const self = median(last.filter(h => h.name === name && h.self != null).map(h => h.self)) || (name === SL ? 0 : ret);
                const spread = same ? Math.min(...hits.map(sample)) / same : local.length ? Math.min(...local) / median(local) : 1;
                return {
                    name,
                    n,
                    known,
                    self,
                    spread: Math.min(1, spread),
                    boost: value(manual[name]?.f) || 0,
                    source: same ? 'observed' : trusted && calc ? 'inferred' : fromTable ? 'manual' : prev ? 'history' : 'estimate'
                };
            });
            const tokens = value(c.foe.tokens, c.foe.pvp_tokens, c.foe.token);
            const resource = value(c.foe.advanced_resource, c.foe.resource);
            function danger(tok, bar) {
                let amount = 0,
                    peak = 0,
                    criticalPeak = 0,
                    price = 0;
                for (const name of new Set(actions.map(x => x.name))) {
                    const cost = costs.get(norm(name)) ?? null;
                    if (cost != null && tok != null && tok < cost) continue;
                    const hits = actions.filter(x => x.name === name);
                    const high = Math.max(...hits.map(x => x.d));
                    const regular = hits.filter(x => x.crit === 'normal').map(x => x.d);
                    const typical = regular.length ? median(regular) : high * (hits.every(x => ['crit', 'true'].includes(x.crit)) ? .55 : 1);
                    // Observed pattern only. Keep residual risk below full charge.
                    const phase = norm(name) === 'final wish' && bar != null && bar < 100 ? .18 : 1;
                    const expected = (typical + .22 * (high - typical)) * phase;
                    peak = Math.max(peak, high);
                    if (phase === 1) {
                        for (const hit of hits) if (['crit', 'true'].includes(hit.crit)) criticalPeak = Math.max(criticalPeak, hit.d);
                    }
                    if (expected > amount) {
                        amount = expected;
                        price = cost;
                    }
                }
                return {
                    amount: Math.round(amount * (ally.weak ? 1.15 : 1)),
                    peak,
                    criticalPeak,
                    price
                };
            }
            return {
                accuracy,
                power,
                unit,
                local: local.length,
                tokens,
                resource,
                recHeal,
                enemyHeal: median(healEvents.slice(-4)),
                danger,
                evidence: trusted ? 'current fight' : unit ? 'estimate' : 'learning'
            };
        }
        function decide(c, classic, kind) {
            const me = effects(c.ally, 'ally'),
                foe = effects(c.foe, 'enemy');
            const m = model(c, me),
                tok = tokensNow(),
                bar = focusNow(),
                restart = afterFull();
            const planned = classic?.skill?.name || '—';
            const permitted = usableSkills(liveSkills()).filter(s => names.includes(canonical(s.name)) && s.id != null && !refusedThisTurn.has(String(s.id)) && !flag(s.disabled) && !flag(s.on_cooldown) && !value(s.cooldown_remaining, s.cooldown_turns_left) && value(s.cost) != null && (String(s.target || 'enemy') === 'enemy' || canonical(s.name) === AS));
            const options = permitted.map(skill => ({
                ...m.power[names.indexOf(canonical(skill.name))],
                skill,
                cost: Number(skill.cost),
                full: skill.name === AC || flag(skill.requires_full_resource),
                resource: value(skill.resource_cost) || 0
            }));
            const available = (p, t, b) => p.cost <= t && (!p.full || b >= 100) && b >= p.resource;
            const ready = options.filter(p => available(p, tok, bar) && canAfford(p.skill));
            const initial = {
                t: tok,
                b: bar,
                h: c.own + me.shield,
                e: c.enemy,
                shield: foe.shield,
                ward: foe.ward,
                rupture: foe.rupture,
                debuff: foe.debuff ? 1 : 0,
                sac: 0,
                et: m.tokens,
                eb: m.resource
            };
            function damage(p, s) {
                const over = s.b >= 100;
                let d = over && p.boost && !p.known ? p.boost : p.n * (over ? 1.4 : 1);
                if (p.name === MC && s.ward) d *= 1.35;
                if (p.name === AC && (s.debuff || s.rupture)) d *= 1.5;
                if (s.rupture) d *= 1.2;
                if (s.sac) d *= 1.16;
                return d - s.shield * (p.name === MC ? .5 : 1);
            }
            const threat = m.danger(m.tokens, m.resource);
            const risk = threat.amount + me.dot;
            const danger = !!(risk && risk >= initial.h * .9);
            const usable = ready.map(p => {
                const d = Math.max(0, damage(p, initial));
                // No critical, speculative buff, pending tick or future explosion
                // qualifies as a finisher. Reserve ten percent and recent variance.
                const conservative = Math.max(0, p.n * (bar >= 100 && p.name !== AC ? 1.4 : 1) * p.spread * .9 - foe.shield);
                const safe = m.accuracy >= .85 && p.known && !foe.block && !(foe.ward && !foe.shield) && conservative >= c.enemy + m.recHeal && p.self < initial.h && p.name !== AS;
                return {
                    ...p,
                    d,
                    safe
                };
            });
            const row = {
                turn: c.turn,
                mode: kind,
                plan: planned,
                pick: planned,
                why: 'Build',
                own: c.own,
                enemy: c.enemy,
                tokens: tok,
                charge: bar,
                enemyTokens: m.tokens,
                enemyBar: m.resource,
                threat: risk,
                peak: threat.peak,
                accuracy: m.accuracy,
                heal: m.recHeal,
                base: Math.round(m.unit),
                samples: m.local,
                altered: foe.ward || !!foe.rupture || !!foe.weak || me.amp || foe.block,
                ours: me.marks,
                theirs: foe.marks,
                amount: Math.round(usable.find(x => x.name === planned)?.d || 0) || null
            };
            function choose(x, reason, line) {
                if (x) {
                    row.pick = x.name;
                    row.amount = Math.round(x.d) || null;
                    row.basis = x.source;
                }
                row.why = reason;
                if (line) row.path = line;
                return {
                    row,
                    skill: x?.skill
                };
            }
            if (kind === 'Classic') return choose(null, 'Classic · observe only');
            if (!usable.length || bar > 100 || focusMax() !== 100 || tok > TOKEN_CAP || !c.own || !c.enemy || foe.block || value(c.me.advanced_resource, c.ally.advanced_resource, c.me.resource, c.ally.resource) == null) return choose(null, 'Incomplete or protected · Classic');
            const kill = usable.filter(x => x.safe).sort((a, b) => a.cost - b.cost || b.d - a.d)[0];
            if (kill) return choose(kill, 'Finisher · estimated without crit');
            if (!m.unit && !usable.some(x => x.d > 0)) return choose(null, 'Learning · no damage sample');
            // Use this duel's observed critical multipliers. Include misses in the
            // denominator and keep true criticals distinct from guaranteed damage.
            if (m.local && threat.criticalPeak + me.dot >= initial.h && threat.criticalPeak > 0 && !foe.block && !(foe.ward && !foe.shield)) {
                const ratios = [];
                for (const hit of active.rec.hits.filter(h => h.mine && !h.loss && !h.pre?.altered && h.crit !== 'unknown')) {
                    const baseline = m.power.find(p => p.name === hit.name);
                    if (!baseline?.known || !baseline.n) continue;
                    ratios.push(['crit', 'true'].includes(hit.crit) ? hit.d / (baseline.n * (hit.full ? 1.4 : 1)) : 0);
                }
                const threshold = c.enemy + m.recHeal;
                const candidates = usable.filter(p => p.known && p.self < initial.h && p.d > 0 && p.name !== AS).map(p => {
                    const passing = ratios.filter(r => r > 1 && (p.d + foe.shield) * r - foe.shield >= threshold).length;
                    return {
                        p,
                        passing
                    };
                }).filter(x => x.passing > 0).sort((a, b) => b.passing - a.passing || b.p.d - a.p.d);
                if (candidates.length) {
                    const best = candidates[0];
                    return choose(best.p, 'Critical finisher possible · ' + best.passing + '/' + ratios.length + ' observed outcomes');
                }
            }
            const previous = active.rec.choices.slice().reverse().find(x => x.turn != null && c.turn != null && x.turn === c.turn - 2);
            const followUp = previous?.mode === 'Hybrid' && previous.path?.length === 2 && previous.pick === previous.path[0] && !previous.ai && (!previous.actual || previous.actual === previous.pick);
            const prepare = bar === 75 && (planned === AS || planned === SL);
            const recurringHeal = planned === SL && m.recHeal > m.unit;
            if (kind === 'Hybrid' && m.local && (followUp || prepare || recurringHeal)) {
                const reasons = [];
                if (followUp) reasons.push('recheck forecast');
                if (prepare) reasons.push('prepare Overload');
                if (recurringHeal) reasons.push('recurring heal');
                const reason = 'Two turns · ' + reasons.join(' + ');
                const nextTokens = t => Math.min(TOKEN_CAP, t);
                let best = null,
                    original = null;
                for (const first of usable.filter(p => p.n)) {
                    const reply = threat.amount * (first.name === ED && !foe.rupture ? .85 : 1) * (first.name === AS ? 1.45 : 1) + me.dot;
                    if (initial.h <= first.self + reply) continue;
                    const next = {
                        ...initial,
                        sac: first.name === AS ? 1 : 0,
                        t: nextTokens(tok - first.cost + (first.cost === 0 ? 3 : 0)),
                        b: bar === 100 ? restart : bar + 25,
                        rupture: first.name === ED ? 2 : Math.max(0, foe.rupture - 1),
                        shield: Math.max(0, -damage(first, initial))
                    };
                    next.ward = next.shield > 0;
                    const explosion = first.name === MS ? m.unit * 3 * (bar === 100 ? 2 : 1) : 0;
                    const immediate = first.d * m.accuracy - m.recHeal;
                    for (const second of options.filter(p => p.n && p.name !== AS && available(p, next.t, next.b))) {
                        const later = Math.max(0, damage(second, next)) * m.accuracy - m.recHeal;
                        const secondBlast = (followUp || planned === AS) && second.name === MS && initial.h > first.self + second.self + 2 * reply ? .75 * m.unit * 3 * (next.b === 100 ? 2 : 1) * m.accuracy : 0;
                        const score = immediate - first.self + .90 * (later + explosion * m.accuracy + secondBlast - second.self);
                        const candidate = {
                            first,
                            second,
                            score
                        };
                        if (!best || score > best.score) best = candidate;
                        if (first.name === planned && (!original || score > original.score)) original = candidate;
                    }
                }
                if (best && best.first.name !== planned && (!original || best.score > original.score + m.unit * .35)) return choose(best.first, reason, [best.first.name, best.second.name]);
                if (best && (followUp || prepare) && risk < initial.h && best.first.name === planned) return choose(best.first, reason, [best.first.name, best.second.name]);
            }
            if (danger) {
                const max = usable.filter(x => x.name !== AS && x.d > 0 && x.self < initial.h).sort((a, b) => b.d - a.d)[0];
                if (max) {
                    const protect = usable.find(p => p.name === ED && p.d > 0 && threat.amount * .85 + me.dot + p.self < initial.h);
                    if (max.d < c.enemy && protect && risk >= initial.h && !foe.rupture) return choose(protect, 'Survival · reduce next hit');
                    return choose(max, 'Danger · strongest direct hit');
                }
            }
            if (kind === 'Hybrid') return choose(null, 'Build · no clear override');
            // Predict four own actions with a possible enemy reply between each.
            // Replan every turn. Future buffs, enemy actions and attack order are
            // hypotheses. Never use speculative damage as a new training sample.
            if (!m.unit) return choose(null, 'Learning · need a base hit');
            const blast = median(active.rec.lines.map(x => value(x.msg.match(/Meteor Sigil delayed explosion hits .+? for ([\d,]+) damage/i)?.[1])).filter(Boolean)) || m.unit * 3;
            const time = Date.now();
            let nodes = 0,
                best = null;
            function advance(s, p, depth) {
                const x = damage(p, s);
                const z = {
                    ...s,
                    t: Math.min(TOKEN_CAP, s.t - p.cost + (p.cost === 0 ? 3 : 0)),
                    b: s.b >= 100 ? restart : s.b + 25,
                    shield: Math.max(0, -x),
                    h: s.h - p.self,
                    e: s.e - Math.max(0, x),
                    sac: p.name === AS ? 1 : 0,
                    debuff: Math.max(0, s.debuff - 1),
                    rupture: p.name === ED ? 2 : Math.max(0, s.rupture - 1)
                };
                z.ward = z.shield > 0;
                if (z.h <= 0 || z.e <= 0) return z;
                z.e += m.recHeal;
                if (!depth) z.e -= foe.dot;
                if (z.e <= 0) return z;
                const reply = m.danger(s.et, s.eb);
                if (m.enemyHeal > 0 && s.et != null && s.et >= 5 && z.e < c.enemy * .78) {
                    z.e += m.enemyHeal;
                    z.et -= 5;
                } else {
                    z.h -= reply.amount * (s.rupture || p.name === ED ? .85 : 1) * (p.name === AS ? 1.45 : 1);
                    if (z.et != null && reply.price != null) z.et = Math.min(TOKEN_CAP, z.et - reply.price + (reply.price === 0 ? 3 : 0));
                }
                if (s.eb != null) z.eb = s.eb >= 100 ? 25 : s.eb + 25;
                if (!depth) z.h -= me.dot;
                if (z.h > 0 && p.name === MS) z.e -= blast * (s.b >= 100 ? 2 : 1);
                return z;
            }
            const scale = Math.max(c.enemy, m.unit * 8, 1);
            function search(s, depth, path, first, score) {
                if (++nodes > 3800 || nodes % 32 === 0 && Date.now() - time > 22) {
                    nodes = 3801;
                    return;
                }
                const pool = depth === 0 ? usable : options;
                for (const p of pool) {
                    if (!available(p, s.t, s.b) || !p.n || p.name === AS && (s.b !== 75 || s.t < 15 || m.danger(s.et, s.eb).amount * 1.6 >= s.h)) continue;
                    const z = advance(s, p, depth);
                    const seq = path.concat(p.name),
                        head = first || p;
                    let v = score + (s.e - Math.max(0, z.e) - .28 * (s.h - z.h)) * Math.pow(.86, depth);
                    if (p.name === AS) v -= m.unit * 2;
                    if (z.h <= 0) v -= scale * 2;else if (z.e <= 0) v += scale * (3 - .45 * depth);else if (depth < 3) {
                        search(z, depth + 1, seq, head, v);
                        continue;
                    } else v += Math.min(15, z.t) * m.unit * .15;
                    if (!best || v > best.v) best = {
                        v,
                        seq,
                        head
                    };
                }
            }
            search(initial, 0, [], null, 0);
            return best ? choose(best.head, 'Adaptive · ' + m.evidence, best.seq) : choose(null, 'No complete forecast · Classic');
        }
        function pick(original) {
            try {
                const c = observe(true);
                if (!c || !original?.skill || !c.own || !c.enemy || flag(c.m.ended)) return original;
                // Keep the original refusal/retry handling for this same turn.
                if (refusedThisTurn.size && refusedThisTurn.has(String(original.skill.id))) return original;
                const prev = active.rec.choices;
                const result = decide(c, original, mode());
                const row = result.row;
                if (row.turn == null || !prev.length || prev[prev.length - 1].turn !== row.turn || prev[prev.length - 1].pick !== row.pick) {
                    prev.push(row);
                    if (prev.length > 120) prev.shift();
                    active.dirty = true;
                }
                lastProblem = '';
                draw();
                if (result.skill && result.skill !== original.skill && result.skill.name !== original.skill.name) return {
                    skill: result.skill,
                    note: row.why + ' · ' + row.pick + ' over ' + row.plan
                };
            } catch (err) {
                problem(err);
            }
            return original;
        }
        // A cost match alone cannot identify two spells with the same price.
        // Confirm only a new attack from this player, matched to this turn.
        function beforeCast() {
            try {
                if (!active || location.pathname !== '/pvp_battle.php' || playSet() !== 'solo' || detectClass() !== 'grandmage') return null;
                return {
                    rec: active.rec,
                    at: active.rec.hits.length,
                    choice: active.rec.choices[active.rec.choices.length - 1]
                };
            } catch {
                return null;
            }
        }
        function mismatch(ref) {
            if (!ref || !ref.choice || ref.choice.mode === 'Classic') return false;
            try {
                const c = observe(true);
                if (!c || ref.rec !== active.rec || ref.rec.hits.length <= ref.at) return false;
                const row = ref.choice;
                return !!(row.actual && (row.ai || names.includes(row.actual) && norm(row.pick) !== norm(row.actual)));
            } catch {
                return false;
            }
        }
        const msg = x => x.ai ? 'Game AI' : x.actual && norm(x.pick) !== norm(x.actual) ? 'Different move' : x.actual ? 'Observed' : 'Requested';
        function report(r, rawOnly = false) {
            const out = ['Grand Mage Solo · ' + r.id + ' · ' + r.foe + ' · ' + r.result];
            const lines = r.lines.map(x => (x.at ? x.at + '  ' : '') + x.msg);
            if (!rawOnly) {
                out.push('', 'Decisions · damage estimates exclude crits and delayed hits');
                for (const x of r.choices) {
                    out.push('Turn ' + (x.turn ?? '?') + ' · ' + x.mode + ' · ' + x.why, 'HP ' + fmt(x.own) + ' vs ' + fmt(x.enemy) + ' | Tokens ' + fmt(x.tokens) + ' vs ' + fmt(x.enemyTokens) + ' | Charge ' + fmt(x.charge) + ' vs ' + fmt(x.enemyBar), 'Plan ' + x.plan + ' → ' + x.pick + ' | Est. ' + fmt(x.amount) + ' | Threat ' + fmt(x.threat) + ' | Heal / hit ' + fmt(x.heal), msg(x) + ' · ' + (x.actual || x.pick) + ' · ' + fmt(x.damage) + ' | Normal base ' + fmt(x.base) + ' (' + x.samples + ' samples)');
                    if (x.ours.length || x.theirs.length) out.push('Effects · self ' + (x.ours.join(', ') || '—') + ' | enemy ' + (x.theirs.join(', ') || '—'));
                    if (x.accuracy != null) out.push('Estimated hit chance ' + Math.round(x.accuracy * 100) + '% · largest affordable hit seen ' + fmt(x.peak));
                    if (x.path) out.push('Forecast · ' + x.path.join(' → '));
                    out.push('');
                }
                const groups = new Map();
                for (const h of r.hits.filter(h => h.mine && !h.loss)) {
                    const k = [h.name, h.full ? 'Overload' : 'base', h.crit, h.pre?.altered ? 'modified' : ''].filter(Boolean).join(' · ');
                    if (!groups.has(k)) groups.set(k, []);
                    groups.get(k).push(h.d);
                }
                if (groups.size) out.push('Observed damage · median', ...Array.from(groups, ([k, v]) => k + '  ' + fmt(median(v)) + '  (n=' + v.length + ')'), '');
            }
            if (lines.length) out.push('Battle Logs · captured feed', ...lines);
            if (!lines.length || !rawOnly) out.push('', 'Recorded attacks · structured or feed data', ...r.hits.map(h => (h.mine ? 'Dealt' : 'Taken') + ' · ' + h.name + ' · ' + fmt(h.d) + ' · ' + (h.loss ? 'HP loss' : h.crit) + (h.full ? ' · Overload' : '') + (h.ai ? ' · Game AI' : '') + (h.self != null ? ' · Return ' + fmt(h.self) : '')));
            if (!r.hits.length && !lines.length) out.push('Waiting for visible battle entries.');
            return out.join('\n');
        }
        const make = (tag, text, css) => {
            const node = document.createElement(tag);
            if (text != null) node.textContent = text;
            if (css) node.style.cssText = css;
            return node;
        };
        function records() {
            if (active && !isLobby()) return [active.rec, ...history].slice(0, KEEP);
            return validBook(lobbyKey());
        }
        function journal() {
            observe(true);
            const list = records();
            const old = document.getElementById(UI + 'Journal');
            if (old) old.remove();
            const overlay = make('div', null, 'position:fixed;inset:0;z-index:100009;background:#050914ca;display:grid;place-items:center;padding:10px;color:#e5edf7;font:13px/1.5 system-ui;');
            overlay.id = UI + 'Journal';
            const card = make('div', null, 'box-sizing:border-box;width:min(720px,95vw);max-height:93vh;overflow:auto;background:#111a29;border:1px solid #495675;border-radius:16px;padding:16px;box-shadow:0 12px 64px #0009;');
            card.setAttribute('role', 'dialog');
            card.setAttribute('aria-label', 'Grand Mage history');
            const control = 'padding:7px 10px;border:1px solid #42506a;background:#202d42;color:#eaf1ff;border-radius:7px;cursor:pointer;font:600 12px system-ui;';
            const head = make('div', null, 'display:flex;align-items:center;justify-content:space-between;gap:8px;');
            const close = make('button', 'Close', control);
            close.type = 'button';
            close.onclick = () => overlay.remove();
            head.append(make('strong', 'Grand Mage · Solo history', 'color:#ffcb6b;font-size:16px;'), close);
            const select = make('select', null, control + 'display:block;width:100%;margin:12px 0;');
            for (let i = 0; i < list.length; i++) {
                const m = list[i];
                select.add(new Option('#' + m.id + '  ·  ' + m.foe + '  ·  ' + m.result + '  ·  ' + m.choices.length + ' decisions', String(i)));
            }
            const ta = make('textarea', null, 'box-sizing:border-box;display:block;width:100%;height:min(52vh,510px);resize:vertical;white-space:pre-wrap;background:#070e1b;color:#daedff;border:1px solid #384968;border-radius:8px;padding:12px;font:12px/1.6 monospace;');
            ta.readOnly = true;
            ta.setAttribute('aria-label', 'Battle log snapshot');
            const foot = make('div', null, 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px');
            const copy = make('button', 'Copy log', control + 'background:#f4bd55;color:#161b29;'),
                detail = make('button', 'Show feed only', control);
            const notice = make('span', '', 'font-size:11px;color:#80ddcc;');
            copy.type = 'button';
            detail.type = 'button';
            let raw = false;
            const update = () => {
                const r = list[Number(select.value)];
                ta.value = r ? report(r, raw) : 'No Grand Mage Solo matches recorded in this tab yet.';
                ta.scrollTop = 0;
                notice.textContent = '';
                copy.disabled = detail.disabled = !r;
                detail.textContent = raw ? 'Show decisions too' : 'Show feed only';
            };
            select.onchange = update;
            detail.onclick = () => {
                raw = !raw;
                update();
            };
            copy.onclick = async () => {
                let ok = false;
                try {
                    await navigator.clipboard.writeText(ta.value);
                    ok = true;
                } catch {
                    ta.focus();
                    ta.select();
                    try {
                        ok = document.execCommand('copy');
                    } catch {}
                }
                notice.textContent = ok ? 'Copied' : 'Text selected · copy manually';
            };
            update();
            foot.append(copy, detail, notice);
            card.append(head, select, ta, foot, make('div', 'Local snapshots · up to 12 matches per player, last 360 feed lines per match.', 'font-size:11px;color:#a6b3cd;margin-top:10px'));
            overlay.appendChild(card);
            overlay.onclick = ev => {
                if (ev.target === overlay) overlay.remove();
            };
            overlay.onkeydown = ev => {
                if (ev.key === 'Escape') overlay.remove();
            };
            document.documentElement.appendChild(overlay);
            close.focus();
        }
        function draw() {
            const box = document.getElementById(UI + 'Why');
            if (!box) return;
            const r = active?.rec,
                x = r?.choices[r.choices.length - 1],
                kind = mode();
            let line = kind === 'Classic' ? 'Original build · learning on' : kind === 'Hybrid' ? 'Build + finishers and survival' : 'Four-turn forecast · experimental';
            if (x && x.mode === kind) {
                line = x.why + '\n' + (x.plan === x.pick ? x.pick : x.plan + ' → ' + x.pick) + ' · ~' + fmt(x.amount) + ' dmg\n' + 'Enemy HP ' + fmt(x.enemy) + ' · Risk ' + (x.threat ? fmt(x.threat) : '—');
                if (x.actual && (x.actual !== x.pick || x.ai)) line += '\n' + msg(x) + ' · ' + x.actual;
                if (x.path) line += '\n' + x.path.join(' → ');
            }
            if (r?.hits.length) line += '\nRecorded hits · ' + r.hits.filter(h => h.mine).length + ' dealt / ' + r.hits.filter(h => !h.mine).length + ' taken';
            if (lastProblem) line = lastProblem;
            if (storageIssue || active && !active.who) line += '\nHistory in memory only';
            if (box.textContent !== line) box.textContent = line;
        }
        function section() {
            const box = make('div', null, 'background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px;margin-bottom:8px;');
            const top = make('div', null, 'display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;');
            const s = make('select', null, 'max-width:100%;font-size:11px;padding:4px;');
            s.id = UI + 'Strategy';
            s.setAttribute('aria-label', 'Grand Mage Solo strategy');
            for (const k of modes) s.add(new Option(k, k));
            s.value = mode();
            s.onchange = () => {
                lsSet(MODE, s.value);
                draw();
                refreshPanelIfNeeded(true);
            };
            const h = make('strong', 'GM · SOLO', 'color:var(--accent2);font:700 11px var(--mono);letter-spacing:.08em;');
            h.title = 'Grand Mage Solo only. Smart modes can choose any usable Grand Mage skill. Classic follows the original setup.';
            top.append(h, s);
            const why = make('div', null, 'color:var(--text);font-size:11px;line-height:1.45;overflow-wrap:anywhere;white-space:pre-line;margin:5px 0;');
            why.id = UI + 'Why';
            const button = make('button', 'History  ·  Copy battle log', 'width:100%;padding:5px;font-size:11px;');
            button.id = UI + 'History';
            button.type = 'button';
            button.onclick = journal;
            box.append(top, why, button);
            return box;
        }
        function visible() {
            return isLobby() ? classKey() === 'grandmage' : detectClass() === 'grandmage' && detectBattleType() === 'solo' && playSet() === 'solo' && location.pathname === '/pvp_battle.php';
        }
        return {
            observe,
            pick,
            beforeCast,
            mismatch,
            save,
            section,
            draw,
            visible
        };
    })();

    // =====================================================================
    // v4.0 AUTO PLANNER - no builds needed. Every move is planned from the game's own skill numbers
    // (tooltips: "xN normal PvP damage"), your crit stats (stats card) and your 1x hit, learned from your
    // battle log. Order each turn:
    //  1) GUARANTEED KILL: if non-crit damage can kill the target within 3 turns, play that plan.
    //  2) Archer vs Cleric: Starshot on every full bar, Slash otherwise (your rule).
    //  3) Solo: the fewest turns in which expected damage kills the enemy's real HP (+10% spare); re-planned
    //     every turn. Party: the most expected damage over the next turns, area skills x living enemies.
    //  "For N turns" effects (marks, Seal, Brand, Rupture, Condemn, Bloom poison, Blood Pact) are counted on
    //  your NEXT hit only - a safe under-estimate. Skills whose PvP numbers aren't known are never planned.
    // =====================================================================
    const archer = (() => {
        const ROOT = NS + ':archer33:';
        const AUTO = new Set(['archer', 'assassin', 'hunter', 'berserker', 'paladin', 'warrior', 'saint', 'inquisitor', 'cleric', 'grandmage', 'magicknight', 'mage']);
        const HUNTERS = new Set(['archer', 'assassin', 'hunter']);
        const FULLX = { archer: 1.35, grandmage: 1.40, magicknight: 1.35 };   // full bar final damage: Perfect Focus / Arcane Overload / Runic Momentum
        const MARKS = { poison: 0, mark: 0.25, rupture: 0.20, brand: 0.25, seal: 0.32, pact: 0.10, condemn: 0.20, sac: 0.16 };
        const T = {
            'slash': { x: 1 }, 'power slash': { x: 10 },                      // Power Slash ~10x (estimate)
            'back stab': { x: 4 }, 'killer instinct': { x: 6, ki: 1 },
            'deadeye release': { x: 12, deadeye: 1 }, 'poison bloom': { x: 16, applies: 'poison' },
            'black sky volley': { x: 20, rain: 1 }, 'piercing starshot': { x: 24, xParty: 20, cp: 0.35, cm: 0.6, cmPois: 0.4 },
            'venom rend': { x: 0, pct: 0.03, pctPois: 0.06 }, 'death mark': { x: 12, applies: 'mark' },
            'final wish': { x: 30, cp: 0.40, cm: 1.0, pctPoisAdd: 0.05 },
            'ironclad strike': { x: 6 }, 'warrior aura': { x: 6 }, 'blood pact': { x: 5, applies: 'pact' }, 'taunt': { x: 10 },
            'radiant guard': { x: 12 }, 'judgment bash': { x: 8 }, 'aegis intervention': { x: 9 }, 'sanctified verdict': { x: 24 },
            'skullsplitter': { x: 13, fullBonus: 0.4 }, 'rampage howl': { x: 20 }, 'ragnarok cleave': { x: 25, alwaysCrit: 1 },
            'judgment seal': { x: 4, applies: 'seal' },
            // Mage base + Grand Mage + Magic Knight
            'fireball': { x: 8, splash: 0.10 }, 'arcane sacrifice': { x: 2, applies: 'sac' },
            'meteor sigil': { x: 9, delayed: 3 }, 'mana collapse': { x: 20 }, 'elemental dominion': { x: 12, applies: 'rupture' },
            'astral cataclysm': { x: 10, aoe: 1, debuffBonus: 0.5 },
            'runebound slash': { x: 9 }, 'spellbreaker cut': { x: 12 }, 'mirror aegis': { x: 15 }, 'eclipse sever': { x: 24 * 1.35 },
            'blessed recovery': { x: 12 }, 'divine barrier': { x: 18 }, 'heaven mercy': { x: 24 },
            'brand of guilt': { x: 12, applies: 'brand' }, 'purifying flame': { x: 18 }, 'confession breaker': { x: 12 },
            'final sentence': { x: 24, perDebuff: 0.30 },
        };
        let why = '', unit = 0, rains = { match: null, turns: [] };
        const cls = () => (liveSkills().length ? detectClass() : classKey()) || '';
        // v4.1: 'Adapted autoplay' (this planner) or 'My own sequence' (builds + ticked list, as before 4.0)
        const ownMode = () => lsGet(NS + ':playMode', 'auto') === 'own';
        const supported = () => AUTO.has(cls());
        const handlesClass = () => supported() && !ownMode();
        const visible = () => !ownMode() && (isLobby() ? AUTO.has(classKey()) : (pageReady() && AUTO.has(detectClass()) && location.pathname === '/pvp_battle.php'));
        const active = () => visible() && !isLobby();
        const cfg = () => {
            const c = lsGet(ROOT + 'cfg', {}) || {};
            const num = (v, d, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : d; };
            return { crit: num(c.crit, 25, 0, 100) / 100, mult: num(c.mult, 1.5, 1, 10), proc: num(c.proc, 10, 0, 100) / 100 };
        };
        const livingFoes = () => { try { return Object.values(stateData.teams.enemy.players_by_num || {}).filter(u => u && u.alive !== false && !(u.hp != null && Number(u.hp) <= 0) && (u.key || u.username)); } catch { return []; } };
        function foe() {
            const all = livingFoes();
            try { if (typeof selectedTargetKey !== 'undefined' && selectedTargetKey) { const t = all.find(u => String(u.key) === String(selectedTargetKey)); if (t) return t; } } catch {}
            return all[0] || null;
        }
        /* v4.1.8: enemy healing per turn = what you dealt since your last turn (your damage_dealt counter)
           minus how much HP he actually lost. Kill estimates and plans now count it (a healing Cleric
           sat at 40-70K for 30 turns while it kept saying 'kill in ~20 turns'). */
        let healTrack = { match: null, key: null, hp: null, dealt: null, samples: [] };
        function updateHeal() {
            try {
                const me = myUnit(), f = foe(); if (!me || !f) return;
                const dealt = numv(me.damage_dealt), hpNow = numv(f.hp); if (dealt == null || hpNow == null) return;
                if (healTrack.match !== matchKey() || healTrack.key !== String(f.key)) healTrack = { match: matchKey(), key: String(f.key), hp: hpNow, dealt, samples: [] };
                else if (dealt !== healTrack.dealt || hpNow !== healTrack.hp) {
                    const d = dealt - healTrack.dealt, lost = healTrack.hp - hpNow;
                    if (d >= 0) { healTrack.samples.push(Math.max(0, d - lost)); if (healTrack.samples.length > 6) healTrack.samples.shift(); }
                    healTrack.hp = hpNow; healTrack.dealt = dealt;
                }
            } catch {}
        }
        function healPerTurn() {
            if (healTrack.match !== matchKey() || healTrack.samples.length < 2) return 0;
            return healTrack.samples.reduce((a, b) => a + b, 0) / healTrack.samples.length;
        }
        const poisoned = (u) => { try { return /poison/i.test(String(u.effect_badge || '') + ' ' + JSON.stringify(u.effects || '')); } catch { return false; } };
        const numv = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
        // remember the mark your last move put on the target (Brand, Seal, Death Mark, Rupture, Bloom, Pact, Condemn)
        let lastPick = null, lastMove = null;
        function played(name, turn) {
            if (rains.match !== matchKey()) rains = { match: matchKey(), turns: [] };
            // v4.1.8: the turn the move was MADE on - by now turnNo() may already be the next turn, which lost
            // the mark for the next move (Cleric never played Seal -> Power Slash; Volley rain counted a turn late)
            const t = turn != null ? turn : turnNo();
            const row = T[norm(name)] || {};
            lastMove = { match: matchKey(), turn: t, applies: row.applies || null,
                condemn: cls() === 'inquisitor' && !!lastPick && norm(lastPick.name) === norm(name) && lastPick.f0 >= 100 && row.x > 0 };
            if (norm(name) === 'black sky volley' && t != null) rains.turns.push(t);
        }
        function activeRains() {
            if (rains.match !== matchKey()) return [0, 0];
            const t = turnNo(); if (t == null) return [0, 0];
            return [rains.turns.includes(t - 1) ? 1 : 0, rains.turns.includes(t - 2) ? 1 : 0];
        }
        // your "1x" (non-crit, no full bar) from YOUR battle-log lines; the lowest value wins (safe)
        let unitAt = 0;
        function learnUnit(c) {
            if (Date.now() - unitAt < 1500) return;
            unitAt = Date.now();
            try {
                const me = myUnit(), name = String((me && me.username) || '').trim(); if (!name) return;
                const texts = [];
                try {
                    const log = typeof logDetailsMap !== 'undefined' ? logDetailsMap : null;
                    if (log) for (const e of (log instanceof Map ? Array.from(log.values()) : Object.values(log)).slice(-120)) {
                        const t = e && (e.message || e.text || e.log_text || e.log_message || e.content || e.msg);
                        if (typeof t === 'string') texts.push(t);
                    }
                } catch {}
                if (texts.length < 3) texts.push(...String(document.body.innerText || '').slice(-60000).split('\n'));
                const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const re = new RegExp('^\\s*' + esc + ' used (.+?) on .+? - dealt ([\\d,.]+) damage(.*)$', 'i');
                const samples = [];
                for (const line of texts) {
                    const mm = String(line).match(re); if (!mm) continue;
                    const sk = norm(mm[1]), row = T[sk];
                    if (!row || !row.x || row.ki || row.cp || row.alwaysCrit || row.fullBonus || row.pct || row.splash || row.aoe || sk === 'eclipse sever') continue;
                    const d = Number(mm[2].replace(/[.,]/g, '')); if (!(d > 0)) continue;
                    const rest = mm[3] || '';
                    const full = /perfect focus/i.test(rest) ? 1.35 : 1;
                    const crit = /^\s*\(critical\)/i.test(rest);
                    const bonus = sk === 'deadeye release' ? Number((rest.match(/\+(\d+)% crit damage/i) || [0, 0])[1]) / 100 : 0;
                    samples.push(d / (row.x * full * (crit ? c.mult + bonus : 1)));
                }
                // v4.0.4: poison chance = 10% (Poisoner's Instinct) + every "+X% poison proc chance" in your attack breakdowns
                try {
                    if (HUNTERS.has(cls())) {
                        const log = typeof logDetailsMap !== 'undefined' ? logDetailsMap : null;
                        const ents = log ? (log instanceof Map ? Array.from(log.values()) : Object.values(log)) : [];
                        for (let i = ents.length - 1; i >= 0 && i >= ents.length - 80; i--) {
                            const j = JSON.stringify(ents[i] || '');
                            if (!/poison proc chance/i.test(j) || j.indexOf(name) < 0) continue;
                            let sum = 10;
                            for (const mm2 of j.matchAll(/\+(\d+(?:\.\d+)?)% poison proc chance/gi)) sum += Number(mm2[1]);
                            const all = lsGet(ROOT + 'cfg', {}) || {};
                            if (all.proc !== sum) { all.proc = sum; all.procAuto = { at: Date.now() }; lsSet(ROOT + 'cfg', all); }
                            break;
                        }
                    }
                } catch {}
                if (samples.length) unit = Math.min(...samples.slice(-8));
                try {   // v4.0.6: your real Volley rain tick (weapons like Seleneion change it)
                    const u0 = unit > 0 ? unit : Number(lsGet(ROOT + 'unit', 0));
                    if (u0 > 0 && cls() === 'archer') {
                        const ticks = [];
                        for (const line of texts) { const mr = String(line).match(/arrow rain hits .+? for ([\d,.]+) damage/i); if (mr) ticks.push(Number(mr[1].replace(/[.,]/g, '')) / u0); }
                        if (ticks.length) lsSet(ROOT + 'rainX', Math.round(Math.min(...ticks) * 100) / 100);
                    }
                } catch {}
                if (samples.length) {
                    lsSet(ROOT + 'unit', Math.round(unit));
                    // v4.0.3: remember this battle's 1x hit with its date, to show your growth over time
                    try {
                        const hist = lsGet(ROOT + 'hist', {}) || {}, mk = matchKey();
                        hist[mk] = { at: (hist[mk] && hist[mk].at) || Date.now(), u: Math.round(unit) };
                        const keys = Object.keys(hist).sort((a, b) => hist[a].at - hist[b].at);
                        while (keys.length > 400) delete hist[keys.shift()];
                        lsSet(ROOT + 'hist', hist);
                    } catch {}
                }
            } catch {}
        }
        // ---- the planner: forward search over your next turns (tokens, marks, Volley rain) ----
        function makeCtx(party) {
            const c = cfg(), k = cls(), enemy = foe(), me = myUnit() || {};
            const hunter = HUNTERS.has(k);
            const skills = usableSkills(liveSkills()).filter(s => T[norm(s.name)] && !refusedThisTurn.has(String(s.id)));
            const opt = skills.map((s, i) => { const r = T[norm(s.name)]; return { i, s, r, x: party && r.xParty ? r.xParty : r.x, cost: Number(s.cost || 0), full: Number(s.requires_full_resource || 0) > 0 }; });
            const marksUsed = [...new Set(opt.map(o => o.r.applies).filter(Boolean).concat(k === 'inquisitor' ? ['condemn'] : []))];
            const base = usesBaseTurns();
            const hpNow = numv(me.hp), hpMax = numv(me.hp_max);
            return {
                c, k, hunter, opt, marksUsed, base, party,
                N: party ? Math.max(1, livingFoes().length) : 1,
                Q: hunter ? 1 - Math.pow(1 - c.proc, 3) : 0,
                tok: tokensNow(), f0: base ? 0 : focusNow(),
                pois0: enemy ? poisoned(enemy) : false,
                shield0: enemy ? (numv(enemy.shield) || 0) > 0 : false,
                hp: enemy ? numv(enemy.hp) : null, maxHP: enemy ? numv(enemy.hp_max) : null,
                berserk: k === 'berserker' && hpNow != null && hpMax ? 1 + Math.max(0, 1 - hpNow / hpMax) : 1,
                // Volley rain per tick in 1x units: learned from your log, else your weapon, else the tooltip (1x normal = 2 units)
                rainX: Number(lsGet(ROOT + 'rainX', 0)) || ((lsGet(ROOT + 'cfg', {}) || {}).rainWeapon === 'seleneion' ? 6 : 2),
                // enemy dodge: Assassin Evasion Instinct = 20% + Speed Energy / 5
                evade: enemy && /assassin/i.test(String(enemy.advanced_class_slug || '')) ? Math.min(0.95, 0.20 + (numv(enemy.advanced_resource) || 0) / 500) : 0,
            };
        }
        function hit(ctx, o, bar, marks, pois, first, floor) {
            const { c, k } = ctx, r = o.r, full = bar >= 100 && !ctx.base;
            const has = (m) => ctx.marksUsed.includes(m) && (marks >> ctx.marksUsed.indexOf(m)) & 1;
            let mult = (full ? (FULLX[k] || 1) : 1) * (full && k === 'assassin' ? 2 : 1) * (full && r.fullBonus ? 1 + r.fullBonus : 1) * ctx.berserk;
            let debuffs = pois ? 1 : 0;
            for (const m of ctx.marksUsed) if (has(m)) {
                if (m !== 'poison' && m !== 'pact' && m !== 'sac') debuffs++;
                if (m === 'rupture' && (norm(o.s.name) === 'slash' || norm(o.s.name) === 'power slash')) continue;
                mult *= 1 + MARKS[m];
            }
            if (r.perDebuff) mult *= 1 + r.perDebuff * debuffs;
            if (r.debuffBonus && debuffs > 0) mult *= 1 + r.debuffBonus;
            if (r.splash && ctx.N > 1) mult *= 1 + r.splash * (ctx.N - 1);
            if (first && ctx.shield0 && norm(o.s.name) === 'mana collapse') mult *= 1.35;
            let x = o.x * mult;
            let p = c.crit + (r.cp || 0), m = c.mult + (r.cm || 0);
            if (r.deadeye) { p += bar / 500; m += bar / 100; }
            if (r.ki) m += pois ? 1.5 : 1.0;
            if (r.cmPois && pois) m += r.cmPois;
            if (has('mark') && pois) m += 0.5;
            if (r.alwaysCrit) p = 1;
            p = Math.min(1, p);
            if (floor === 'parts') return { x: r.alwaysCrit ? x * c.mult : x, xc: r.alwaysCrit ? x * c.mult : x * m, p: r.alwaysCrit ? 1 : p, ev: ctx.evade || 0 };
            let d = floor ? (r.alwaysCrit ? x * c.mult : x) : x * ((1 - p) + p * m);
            if (ctx.evade) d *= floor ? 0 : 1 - ctx.evade;   // a dodged hit deals nothing - never 'guaranteed' vs an evader
            const u = unit > 0 ? unit : 0;
            if (u && ctx.maxHP) {
                if (r.pct) d += ctx.maxHP * (pois ? r.pctPois : r.pct) / u;
                if (r.pctPoisAdd && pois) d += ctx.maxHP * r.pctPoisAdd / u;
            }
            return d;
        }
        // returns per turn t: { best, first } = most damage reachable within t+1 turns, and the first move for it
        // v4.0.11: chance that a move kills THIS turn (counts crits): 1 if a non-crit already kills, crit chance if only a crit does
        function killNowChance(ctx, hp) {
            let best = null;
            const [R1, R2] = ctx.k === 'archer' ? activeRains() : [0, 0];
            for (const o of ctx.opt) {
                if (!canAfford(o.s) || (o.full && ctx.f0 < 100) || o.x <= 0) continue;
                const q = hit(ctx, o, ctx.f0, 0, ctx.pois0 ? 1 : 0, true, 'parts');
                const extra = (R1 + R2 + (o.r.rain ? 1 : 0)) * (ctx.rainX || 0) * (o.r.aoe ? 1 : 1);
                const need = hp * 1.02 / unit;
                let pk = q.x + extra >= need ? 1 : q.xc + extra >= need ? q.p : 0;
                pk *= 1 - q.ev;
                if (pk > 0 && (!best || pk > best.pk || (pk === best.pk && q.xc > best.xc))) best = { o, pk, xc: q.xc };
            }
            return best;
        }
        const LEAN = new Set(['back stab', 'killer instinct', 'power slash']);
        function plan(ctx, H, floor) {
            const nb = ctx.marksUsed.length, MS = 1 << nb, RS = ctx.k === 'archer' ? 4 : 1, S = 41 * MS * RS;
            const bars = [ctx.f0]; for (let i = 1; i < H; i++) bars.push(ctx.base ? 0 : nextBar(bars[i - 1]));
            const [R1, R2] = ctx.k === 'archer' ? activeRains() : [0, 0];
            const idx = (t, mk, r) => (t * MS + mk) * RS + r;
            let F = new Float64Array(S).fill(-1), FM = new Int16Array(S).fill(-1);
            let mk0 = 0;
            if (lastMove && lastMove.match === matchKey() && lastMove.turn != null && lastMove.turn === turnNo() - 1) {
                if (lastMove.applies && ctx.marksUsed.includes(lastMove.applies)) mk0 |= 1 << ctx.marksUsed.indexOf(lastMove.applies);
                if (lastMove.condemn && ctx.marksUsed.includes('condemn')) mk0 |= 1 << ctx.marksUsed.indexOf('condemn');
            }
            F[idx(Math.max(0, Math.min(40, ctx.tok)), mk0, RS === 4 ? R1 * 2 + R2 : 0)] = 0;
            const out = [];
            const poisBit = ctx.marksUsed.indexOf('poison'), condBit = ctx.marksUsed.indexOf('condemn');
            const starO = ctx.opt.find(o => norm(o.s.name) === 'piercing starshot'), starCost = starO ? starO.cost : null;
            const volO = ctx.opt.find(o => norm(o.s.name) === 'black sky volley'), volCost = volO ? volO.cost : null;
            for (let t = 0; t < H; t++) {
                const G = new Float64Array(S).fill(-1), GM = new Int16Array(S).fill(-1);
                for (let s = 0; s < S; s++) {
                    if (F[s] < 0) continue;
                    const r = s % RS, mk = Math.floor(s / RS) % MS, tok = Math.floor(s / (RS * MS));
                    const r1 = r >> 1, r2 = r & 1;
                    // full bar + 15 tokens: one enemy left -> Piercing Starshot; several (Party) -> Black Sky Volley
                    const bigName = (ctx.N || 1) > 1 ? 'black sky volley' : 'piercing starshot', bigCost = (ctx.N || 1) > 1 ? volCost : starCost;
                    const starOk = ctx.k === 'archer' && !floor && bars[t] >= 100 && bigCost != null && tok >= bigCost;
                    for (const o of ctx.opt) {
                        if (o.cost > tok || (o.full && bars[t] < 100)) continue;
                        if (t === 0 && !canAfford(o.s)) continue;
                        // v4.0.9 (Archer): no cheap token-spending hits (Back Stab, Killer Instinct, Power Slash) unless they
                        // give a guaranteed kill - Slash builds tokens instead. Full bar + 15 tokens = Piercing Starshot.
                        if (ctx.k === 'archer' && !floor && LEAN.has(norm(o.s.name))) continue;
                        if (starOk && norm(o.s.name) !== bigName) continue;
                        const known = (poisBit >= 0 && (mk >> poisBit) & 1) || (t === 0 && ctx.pois0);
                        let d;
                        if (known || floor || !ctx.Q) d = hit(ctx, o, bars[t], mk, known ? 1 : 0, t === 0, floor);
                        else d = ctx.Q * hit(ctx, o, bars[t], mk, 1, t === 0, false) + (1 - ctx.Q) * hit(ctx, o, bars[t], mk, 0, t === 0, false);
                        const pv = known ? 1 : (floor ? 0 : ctx.Q);
                        if (RS === 4) d += ctx.N * (r1 + r2 + (o.r.rain ? 1 : 0)) * ctx.rainX * (1 + 0.5 * pv);
                        if (o.r.aoe) d *= ctx.N;
                        if (!floor && o.r.delayed) d += o.r.delayed * (bars[t] >= 100 ? 2 : 1);   // Meteor explodes next turn (twice at 100 Charge)
                        let nmk = 0;
                        if (o.r.applies && ctx.marksUsed.includes(o.r.applies)) nmk |= 1 << ctx.marksUsed.indexOf(o.r.applies);
                        if (condBit >= 0 && bars[t] >= 100 && o.x > 0) nmk |= 1 << condBit;
                        const nt = Math.min(40, tok - o.cost + (o.cost === 0 ? 3 : 0));
                        const ns = idx(nt, nmk, RS === 4 ? (o.r.rain ? 2 : 0) + r1 : 0);
                        const v = F[s] + d * (floor ? 1 : Math.pow(0.995, t));   // near-ties: damage now beats the same damage later
                        if (v > G[ns]) { G[ns] = v; GM[ns] = t === 0 ? o.i : FM[s]; }
                    }
                }
                F = G; FM = GM;
                let best = -1, first = -1;
                for (let s = 0; s < S; s++) if (F[s] > best) { best = F[s]; first = FM[s]; }
                out.push({ best, first });
            }
            return out;
        }
        // v4.0.7 SURVIVAL: how many of your turns you'll live - your HP / damage taken per round (measured in this
        // fight from your own HP drops; before that, by enemy class: casters/hunters ~6 turns from full, others ~15).
        const FAST = /^(grandmage|magicknight|mage|archer|assassin|hunter)$/;
        let hpLog = { match: null, rows: [] };
        function survivalTurns(party) {
            try {
                const me = myUnit() || {}, hp = numv(me.hp), mx = numv(me.hp_max);
                if (!(hp > 0) || !(mx > 0)) return 0;
                const t = turnNo();
                if (hpLog.match !== matchKey()) hpLog = { match: matchKey(), rows: [] };
                const last = hpLog.rows[hpLog.rows.length - 1];
                if (!last || last.t !== t) hpLog.rows.push({ t, hp });
                const drops = [];
                for (let i = 1; i < hpLog.rows.length; i++) { const a = hpLog.rows[i - 1], b = hpLog.rows[i]; const turns = Math.max(1, (b.t ?? 0) - (a.t ?? 0)); drops.push(Math.max(0, a.hp - b.hp) / turns); }
                const recent = drops.slice(-3), avg = recent.length ? recent.reduce((x, y) => x + y, 0) / recent.length : 0;
                if (avg > 0) return Math.max(1, Math.floor(hp / avg));
                if (party) return 0;                                   // party: no prior, only what's measured
                const e = foe(), slug = String((e && (e.advanced_class_slug || e.role)) || '').toLowerCase().replace(/\s+/g, '');
                const full = FAST.test(slug) ? 6 : 15;
                return Math.max(1, Math.round(full * hp / mx));
            } catch { return 0; }
        }
        function lean(original) {   // Archer fallback: Slash instead of Back Stab / Killer Instinct / Power Slash
            try {
                if (cls() !== 'archer' || !original?.skill || !LEAN.has(norm(original.skill.name))) return original;
                const sl = usableSkills(liveSkills()).find(s => norm(s.name) === 'slash' && !refusedThisTurn.has(String(s.id)));
                return sl ? { skill: sl, note: 'Slash (builds tokens)' } : null;   // v4.1.7: no Slash right now -> wait, never a cheap filler
            } catch { return original; }
        }
        function pick(original, inOpening) {
            try {
                if (!active() || !original?.skill) return original;
                // v4.0.13: a refused move (e.g. target just died) is re-planned here (refused skills are left out),
                // not handed back to the old sequence logic, which picked Back Stab
                const party = playSet() === 'party';
                const ctx = makeCtx(party);
                if (!ctx.opt.length) return lean(original);
                const byIdx = (i) => ctx.opt.find(o => o.i === i);
                const go = (o, text) => { lastPick = { name: o.s.name, f0: ctx.f0 }; why = text; if (!previewing) nextWhy = ''; setTimeout(draw, 0); return norm(o.s.name) === norm(original.skill.name) ? { ...original, note: why } : { skill: o.s, note: why }; };
                learnUnit(ctx.c);
                if (!(unit > 0)) { const su = Number(lsGet(ROOT + 'unit', 0)); if (su > 0) unit = su; }
                const hp = ctx.hp;
                // 0) v4.1.10 Archer vs the Cleric family (Cleric, Saint, Inquisitor): they can revive, so a 'kill' is not the end -
                //    only Piercing Starshot ever spends tokens (on a full bar), Slash otherwise, so the next Starshot is
                //    there after the revive. No Volley / Deadeye even for a 'guaranteed kill'.
                let vsClericFam = false; try { vsClericFam = !party && ctx.k === 'archer' && opponentBase() === 'cleric'; } catch {}
                if (vsClericFam) {
                    const star = ctx.opt.find(o => norm(o.s.name) === 'piercing starshot' && canAfford(o.s));
                    const slash = ctx.opt.find(o => norm(o.s.name) === 'slash');
                    const ch = ctx.f0 >= 100 && star ? star : slash;
                    if (ch) return go(ch, `vs Cleric/Saint/Inquisitor (can revive) · ${ch.s.name}${ch === slash && ctx.f0 >= 100 ? ' (saving for Starshot)' : ''}`);
                }
                // 1) guaranteed kill THIS turn (non-crit)
                let fl = null, gt = -1;
                if (unit > 0 && hp > 0) {
                    const need = hp * 1.05 / unit, H = previewing ? healPerTurn() : (updateHeal(), healPerTurn());
                    // v4.0.13: kill checks count damage on THIS target only - not Volley rain / splash on all enemies
                    const kctx = { ...ctx, N: 1 };
                    fl = plan(kctx, 3, true);
                    gt = fl.findIndex((x, i) => x.best >= need + H * i / unit);   // v4.1.8: he heals between your turns
                    // v4.1.6 Party, 2+ enemies alive, full bar next turn: if a full-bar Volley next turn still kills him for
                    // sure, Slash now and wait - same kill, plus full-bar rain on all the others
                    if (ctx.k === 'archer' && (ctx.N || 1) > 1 && !ctx.base && ctx.f0 < 100 && nextBar(ctx.f0) >= 100) {
                        const vo = ctx.opt.find(o => norm(o.s.name) === 'black sky volley');
                        const sl = ctx.opt.find(o => norm(o.s.name) === 'slash' && canAfford(o.s));
                        if (vo && sl && tokensNow() + 3 >= vo.cost) {
                            const [R1, R2] = activeRains();
                            const q = hit({ ...kctx, f0: 100 }, vo, 100, 0, ctx.pois0 ? 1 : 0, true, 'parts');
                            const rainNext = (R2 + 1) * (ctx.rainX || 0);   // rain still falling next turn + the new Volley's
                            if ((q.x + rainNext) * (1 - q.ev) >= need)
                                return go(sl, `Slash now · full-bar Black Sky Volley next turn still kills him (${Math.round(hp / 1000)}K) and rains on all ${ctx.N}`);
                        }
                    }
                    if (gt === 0 && byIdx(fl[0].first)) return go(byIdx(fl[0].first), `Guaranteed kill now · ${byIdx(fl[0].first).s.name} (enemy ${Math.round(hp / 1000)}K HP)`);
                    // 1a) v4.0.11: a likely kill now (with crit) beats a 'sure' kill 2-3 turns later - you may not live that long
                    const kn = killNowChance(kctx, hp);
                    // next turn is a full bar (and this isn't one): only gamble now if the kill is very likely (80%)
                    const fullNext = !ctx.base && ctx.f0 < 100 && nextBar(ctx.f0) >= 100;
                    if (kn && kn.pk >= (fullNext ? 0.8 : 0.5)) return go(kn.o, `Likely kill now (${Math.round(kn.pk * 100)}%) · ${kn.o.s.name} (enemy ${Math.round(hp / 1000)}K HP)`);
                }
                // 1b) Archer, full bar + 15 tokens: one enemy left -> Piercing Starshot; several (Party) -> Black Sky Volley (rain hits them all)
                if (ctx.k === 'archer' && ctx.f0 >= 100) {
                    const many = (ctx.N || 1) > 1, nm = many ? 'black sky volley' : 'piercing starshot';
                    const big = ctx.opt.find(o => norm(o.s.name) === nm && canAfford(o.s));
                    if (big) return go(big, many ? `Full bar · Black Sky Volley · ${ctx.N} enemies` : 'Full bar · Piercing Starshot');
                }
                // 1c) sure kill within 2-3 turns
                if (gt > 0 && byIdx(fl[gt].first)) return go(byIdx(fl[gt].first), `Guaranteed kill in ${gt + 1} turns · ${byIdx(fl[gt].first).s.name} (enemy ${Math.round(hp / 1000)}K HP)`);
                // 2) Archer vs Cleric: Starshot on every full bar, Slash otherwise
                let vsCleric = false; try { vsCleric = !party && ctx.k === 'archer' && opponentBase() === 'cleric'; } catch {}
                if (vsCleric) {
                    const star = ctx.opt.find(o => norm(o.s.name) === 'piercing starshot' && canAfford(o.s)), slash = ctx.opt.find(o => norm(o.s.name) === 'slash');
                    const ch = ctx.f0 >= 100 && star ? star : slash;
                    if (ch) return go(ch, 'vs Cleric · ' + ch.s.name);
                }
                // 3) Solo: fewest turns to kill the enemy's real HP - but never longer than you'll survive
                if (!party && unit > 0 && hp > 0) {
                    const ex = plan(ctx, 40, false), need = hp / unit;   // v4.0.6: no spare - re-planning every turn absorbs bad luck
                    const H = healPerTurn(), hNote = H > 0 ? ` (he heals ~${H >= 1000 ? (H / 1000).toFixed(1) + 'K' : Math.round(H)}/turn)` : '';
                    // v4.1.8: count his healing - the plan that out-damages it soonest (banking tokens for a burst if needed)
                    const t = ex.findIndex((x, i) => x.best >= need + H * i / unit);
                    let pickT = t >= 0 ? t : Math.min(23, ex.length - 1), mode = (t >= 0 ? 'kill in ~' + (t + 1) + ' turns' : (H > 0 ? 'his healing outpaces your damage → max damage' : 'max damage')) + hNote;
                    // v4.0.12: if you won't live to finish him, don't die on unspent tokens - most damage over the turns you
                    // have left (at least 2, so 'Slash now, full-bar hit next' still counts; no cheap fillers - see LEAN).
                    const S = survivalTurns(false);
                    if (S > 0 && (t < 0 || t + 1 > S + 1)) {
                        const H = Math.max(2, Math.min(12, S)), sx = plan(ctx, H, false);
                        const so = byIdx(sx[H - 1].first);
                        if (so) return go(so, `Auto · ${so.s.name} · enemy ${(hp / 1e6).toFixed(2)}M HP, you last ~${S} turn${S > 1 ? 's' : ''} → most damage in ${H}`);
                    }
                    const o = byIdx(ex[pickT].first);
                    if (o) return go(o, `Auto · ${o.s.name} · enemy ${(hp / 1e6).toFixed(2)}M HP → ${mode}`);
                }
                // 4) most expected damage over the next 12 turns (Party, or before your 1x is known)
                const ex = plan(ctx, 12, false), o = byIdx(ex[ex.length - 1].first);
                if (o) return go(o, `Best damage · ${o.s.name}${ctx.N > 1 ? ' · ' + ctx.N + ' enemies' : ''}`);
                return lean(original);
            } catch (e) { console.debug('[SkillPlayer] auto planner', e); return lean(original); }
        }
        // v4.1.3: the box shows the move just played (and why) + 'Next:' the move planned for your next turn
        let nextWhy = '', previewAt = 0, previewing = false;
        function draw() {
            const el = document.getElementById(UI + 'ArcherWhy'); if (!el) return;
            const txt = (why ? why : '') + (nextWhy ? (why ? '\n' : '') + '➡️ Next: ' + nextWhy : '');
            el.style.whiteSpace = 'pre-line';
            if (txt && el.textContent !== txt) el.textContent = txt;
        }
        function preview() {
            try {
                if (!active() || Date.now() - previewAt < 1500) return;
                previewAt = Date.now();
                const sl = usableSkills(liveSkills()).find(s => norm(s.name) === 'slash');
                if (!sl) return;
                const keepWhy = why, keepPick = lastPick;
                previewing = true;
                let r; try { r = pick({ skill: sl }, false); } finally { previewing = false; }
                const reason = why; why = keepWhy; lastPick = keepPick;
                if (!r || !r.skill) return;
                const nm = (focusNow() >= 100 && Number(r.skill.requires_full_resource || 0) ? '⚡' : '') + r.skill.name;
                const rs = String(reason || '').replace(/^Auto · /, '').split(' · ').map(x => x.startsWith(r.skill.name) ? x.slice(r.skill.name.length).trim() : x).filter(x => x.trim()).join(' · ').replace(' · ' + r.skill.name + ' (', ' (');
                nextWhy = nm + (rs ? ' — ' + rs : '');
                draw();
            } catch {}
        }
        function statsCard() {
            const box = document.createElement('div');
            box.className = 'sp-card';
            const h = document.createElement('div'); h.className = 'sp-h'; h.innerHTML = '<b>1</b>Your stats <span class="sp-sub">· every move is planned for you</span>';
            const g = document.createElement('div'); g.style.cssText = 'display:grid;grid-template-columns:1fr 64px;gap:4px 6px;align-items:center;font-size:11px;';
            const c = lsGet(ROOT + 'cfg', {}) || {};
            const fields = [['crit', 'Combined critical chance %', '52.2'], ['mult', 'Critical damage multiplier ×', '2.259']];
            if (HUNTERS.has(cls())) fields.push(['proc', 'Poison chance per hit %', '10']);
            fields.forEach(([k, label, ph]) => {
                const l = document.createElement('span'); l.textContent = label;
                const i = document.createElement('input'); i.type = 'text'; i.value = c[k] ?? ''; i.placeholder = ph;
                i.style.cssText = 'width:100%;font-size:11px;padding:3px 5px;';
                if (c[k] == null && k !== 'proc') i.classList.add('sp-attn');
                i.onchange = () => {
                    const all = lsGet(ROOT + 'cfg', {}) || {}; const n = Number(String(i.value).replace(/[%x×\s]/gi, '').replace(',', '.'));
                    if (Number.isFinite(n) && n > 0) { all[k] = n; lsSet(ROOT + 'cfg', all); i.classList.remove('sp-attn'); i.style.borderColor = ''; }
                    else i.style.borderColor = '#d9534f';
                };
                g.append(l, i);
            });
            const where = document.createElement('div'); where.className = 'sp-sub'; where.style.cssText = 'margin-top:5px;font-size:10px;';
            where.textContent = c.critAuto
                ? `✅ Read automatically from your Stats page (${new Date(c.critAuto.at).toLocaleString()}). Opening the Stats page updates them; they also refresh from the PvP lobby every 6 h.`
                : 'Open your Stats page once and these fill in by themselves (or type them from Pet & combat breakdown → PvP Attack Set).';
            const u = Number(lsGet(ROOT + 'unit', 0));
            const learned = document.createElement('div'); learned.style.cssText = 'margin-top:5px;font-size:11px;';
            learned.textContent = u > 0 ? `Your 1× hit: ${fmtDmg(u)} (learned from your battles)` : 'Your 1× hit: learned in your first battle';
            // v4.0.3: growth of your 1x hit - daily median, compared with 7 and 30 days ago, plus a small chart
            const growth = document.createElement('div'); growth.style.cssText = 'margin-top:4px;font-size:10px;';
            try {
                const hist = Object.values(lsGet(ROOT + 'hist', {}) || {}).filter(h => h && h.u > 0 && h.at > 0);
                const byDay = new Map();
                for (const h of hist) { const d = new Date(h.at); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(h.u); }
                const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor((b.length - 1) / 2)]; };
                const days = [...byDay.keys()].sort().map(k => ({ k, v: med(byDay.get(k)), t: new Date(k + 'T12:00:00').getTime() }));
                if (days.length) {
                    const last = days[days.length - 1];
                    const ago = (n) => { const lim = last.t - n * 86400000; const old = days.filter(d => d.t <= lim); return old.length ? old[old.length - 1] : null; };
                    const pct = (o) => (o ? ((last.v / o.v - 1) * 100) : null);
                    const w = pct(ago(7)), m = pct(ago(30));
                    const fmtp = (x) => (x >= 0 ? '+' : '') + x.toFixed(1) + '%';
                    const parts = [];
                    if (w != null) parts.push(`${fmtp(w)} vs 7 days ago`);
                    if (m != null) parts.push(`${fmtp(m)} vs 30 days ago`);
                    const txt = document.createElement('div');
                    txt.className = 'sp-sub';
                    txt.textContent = parts.length ? '📈 ' + parts.join(' · ') : `📈 Tracking since ${new Date(days[0].t).toLocaleDateString()} (${hist.length} battle${hist.length === 1 ? '' : 's'})`;
                    growth.appendChild(txt);
                    const pts = days.slice(-60);
                    if (pts.length >= 2) {
                        const W = 230, H = 34, lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)), span = Math.max(1, hi - lo);
                        const xy = pts.map((p, i) => [4 + i * (W - 8) / (pts.length - 1), H - 4 - (p.v - lo) / span * (H - 8)]);
                        const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
                        svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', '100%'); svg.style.display = 'block'; svg.style.marginTop = '3px';
                        const path = document.createElementNS(ns, 'path');
                        path.setAttribute('d', xy.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '));
                        path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'var(--accent2)'); path.setAttribute('stroke-width', '1.6');
                        const dot = document.createElementNS(ns, 'circle'); const e = xy[xy.length - 1];
                        dot.setAttribute('cx', e[0]); dot.setAttribute('cy', e[1]); dot.setAttribute('r', '2.6'); dot.setAttribute('fill', 'var(--accent)');
                        const tip = document.createElementNS(ns, 'title'); tip.textContent = `${fmtDmg(pts[0].v)} on ${new Date(pts[0].t).toLocaleDateString()} → ${fmtDmg(last.v)} today`;
                        svg.append(path, dot, tip); growth.appendChild(svg);
                    }
                }
            } catch {}
            const now = document.createElement('div'); now.className = 'sp-now'; now.id = UI + 'ArcherWhy';
            now.textContent = why || (c.crit == null || c.mult == null ? 'Fill in the numbers above' : 'Ready');
            box.append(h, g, where, learned, growth, now);
            return box;
        }
        // v4.0.5 PARTY TARGETING: taunting enemy (the game forces it) > Clerics (healers: Saint, Inquisitor, Cleric),
        // lowest HP first > lowest-HP enemy. A target the game refused this turn is skipped.
        let badTargets = { turn: null, keys: new Set() };
        function targetRefused(key) {
            const t = turnNo(); if (badTargets.turn !== t) badTargets = { turn: t, keys: new Set() };
            if (key) badTargets.keys.add(String(key));
        }
        function chooseTarget() {
            try {
                if (playSet() !== 'party') return false;
                const t = turnNo(); if (badTargets.turn !== t) badTargets = { turn: t, keys: new Set() };
                const all = livingFoes().filter(u => u.key && !badTargets.keys.has(String(u.key)));
                if (!all.length) return false;
                const hpv = (u) => { const n = Number(u.hp); return Number.isFinite(n) ? n : Infinity; };
                const txt = (u) => String(u.effect_badge || '') + ' ' + JSON.stringify(u.effects || '');
                const healer = (u) => /cleric/i.test(String(u.role || '')) || /^(saint|inquisitor|cleric)$/i.test(String(u.advanced_class_slug || ''));
                const byHp = (a, b) => hpv(a) - hpv(b);
                const taunt = all.filter(u => /taunt/i.test(txt(u))).sort(byHp)[0];
                const heal = all.filter(healer).sort(byHp)[0];
                const pickU = taunt || heal || all.slice().sort(byHp)[0];
                if (typeof selectedTargetKey !== 'undefined' && String(selectedTargetKey) === String(pickU.key)) return true;
                selectedTargetKey = String(pickU.key);
                if (typeof selectedTargetName !== 'undefined') selectedTargetName = pickU.username || pickU.name || 'Enemy';
                if (typeof renderFormations === 'function') renderFormations();
                if (typeof renderStatus === 'function') renderStatus();
                return true;
            } catch { return false; }
        }
        return { visible, active, pick, preview, played, draw, statsCard, handlesClass, supported, ownMode, chooseTarget, targetRefused };
    })();

    let acting = false;
    let targetRetried = false;   // v4.0.13
    let slashHoldUntil = 0;      // v4.1.7
    const moveNo = { match: null, n: 0 };   // v4.1.2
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
        smart.observe();
        updateTurnCounter();          // counts your turns even while Auto-play is off
        updateStatus();
        if (!isEnabled() || !pageReady()) return;
        if (stateData.match && stateData.match.ended) return;
        if (!myTurnNow()) { waitTurnEnd = false; sawTurnEnd = true; refusedThisTurn.clear(); openingRetries = 0; myTurnSeenAt = 0; if (isEnabled()) archer.preview(); }   // v4.1.3: show the next move in advance
        // tokens/bar changed without us (e.g. the game's turn timer played): it's a new turn
        const sig = tokensNow() + '/' + focusNow();
        if (!acting && sig !== lastStateSig) { refusedThisTurn.clear(); openingRetries = 0; }
        lastStateSig = sig;
        if (waitTurnEnd && logCount() > logCountAtMove + 1) waitTurnEnd = false;   // enemy acted since our move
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
        if (!isEnabled() || !pageReady() || stateData.match?.ended || autoOnNow) return;                 // the game is playing this turn: never add a second move

        const alive = typeof myAlive === 'undefined' || myAlive;
        if (!myTurnNow() || !alive) return;
        if (waitTurnEnd && Date.now() - lastActionAt < NEXT_TURN_TIMEOUT_MS) return;
        // When the turn is ready, use the configured reaction delay.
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
            if (set === 'party' && archer.active()) archer.chooseTarget();   // v4.0.5: healers first, then the lowest HP
            const inOpening = openingActive(set);
            const cursorBefore = sequenceIndex;
            const classicPick = inOpening ? pickOpeningSkill(set) : pickListSkill(set);
            // v4.1.4: in Adapted autoplay never fall back to the old build/ticked list (it played a Back Stab when the
            // planner was briefly not ready, e.g. while the skill list reloaded) - wait for the next check instead
            if (!archer.ownMode() && archer.supported() && !archer.active()) return;
            if (Date.now() < slashHoldUntil) return;   // v4.1.7: short pause after a refused Slash
            const pick = archer.active() ? archer.pick(classicPick, inOpening) : set === 'solo' ? smart.pick(classicPick) : classicPick;
            if (!inOpening && pick !== classicPick) sequenceIndex = cursorBefore;
            if (!pick) return; // nothing affordable this turn, wait for next
            const skill = pick.skill;
            const target = String(skill.target || 'enemy');
            if (target === 'enemy' && !pickEnemyTarget()) return;

            const before = { tokens: tokensNow(), focus: focusNow(), baseMode: usesBaseTurns(),
                turn: serverTurn(), match: matchKey(), free: Number(skill.cost || 0) === 0 };
            sawTurnEnd = false;
            const smartBefore = smart.beforeCast();
            const res = await withTimeout(useSkill(String(skill.id), target), 6000);
            if (res === '__timeout__') logAction(`${skill.name}: the game took too long to answer`);
            const ok = await confirmTurnPassed(before);
            if (before.baseMode && before.match !== matchKey()) return;
            const after = `🪙${before.tokens}→${tokensNow()}`;
            // Was that change really OUR move? (a paid skill lowers tokens, a free one never does)
            const delta = tokensNow() - before.tokens, paid = Number(skill.cost || 0) > 0;
            // v2.6.1: a paid skill must cost EXACTLY its price. If tokens moved by another amount, the game's
            // AUTO PLAY played a different skill that turn (e.g. Black Sky Volley 15 instead of Deadeye 8).
            const observedOther = ok && smart.mismatch(smartBefore);
            const notOurs = ok && (observedOther || (paid && delta !== -Number(skill.cost || 0)) || (!paid && delta < 0));
            const gameSkill = observedOther ? {name: smartBefore.choice.actual} : notOurs && delta < 0 ? usableSkills(getSkills()).find(x => Number(x.cost || 0) === -delta) : null;
            if (res === '__timeout__' || notOurs) {
                // The game didn't answer in time or played the turn itself (turn timer): wait for the next turn.
                waitTurnEnd = true; lastActionAt = Date.now(); logCountAtMove = logCount();
                refusedThisTurn.clear(); openingRetries = 0;
                logAction(notOurs ? `The game played that turn itself (${after}) - continuing next turn` : 'No answer from the game - continuing next turn');
                if (notOurs && playSet() === 'party') { HYB_LEAD_MS = Math.max(200, HYB_LEAD_MS - 200); if (partyAutoHelp()) hybStolen(); }
                if (notOurs && plannerOn()) { if (moveNo.match !== matchKey()) Object.assign(moveNo, { match: matchKey(), n: 0 }); moveNo.n++; }
                if (notOurs) logMove(`  ⏱️ ${plannerOn() ? 'turn ' + moveNo.n : thisTurn ? 'turn ' + thisTurn : 'a turn'}: the game played it itself${gameSkill ? ' (' + gameSkill.name + ')' : ''} (${after}) - ${skill.name} not played`);
                return;
            }
            if (ok) { archer.played(skill.name, thisTurn); waitTurnEnd = true; lastActionAt = Date.now(); logCountAtMove = logCount(); refusedThisTurn.clear(); targetRetried = false; }
            else {
                // v4.0.13 Party: a refusal usually means the target just died - switch target first and keep the skill;
                // only if the new target refuses it too is the skill left out for this turn
                if (set === 'party' && archer.active() && myTurnNow() && !targetRetried) { targetRetried = true; try { archer.targetRefused(selectedTargetKey); selectedTargetKey = null; } catch {} }
                // v4.1.7: Slash is never left out in Adapted autoplay (that's what left only Back Stab after a kill) -
                // new target, short pause, try again
                else if (plannerOn() && String(skill.name).trim().toLowerCase() === 'slash') { selectedTargetKey = null; targetRetried = false; slashHoldUntil = Date.now() + 1000; }
                else { refusedThisTurn.add(String(skill.id)); targetRetried = false; }
            }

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
                if (plannerOn()) {   // v4.1.2: your own move count + the planner's reason
                    if (moveNo.match !== matchKey()) Object.assign(moveNo, { match: matchKey(), n: 0 });
                    moveNo.n++;
                    logMove(`Turn ${moveNo.n} · ${skill.name} · ${after}${pick.note ? ' · ' + pick.note : ''}`);
                } else logMove(`${thisTurn ? 'Turn ' + thisTurn + ' · ' : ''}${skill.name} · ${after}`);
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
            : el.dataset.mini ? '' : 'Plays solo matches until your tokens run out, then stops.';   // 4.1.10.1: mini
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
        const workerUrl = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        let wk;
        try { wk = new Worker(workerUrl); } finally { URL.revokeObjectURL(workerUrl); }
        let first = true;
        wk.onmessage = () => {
            if (first) { first = false; clearInterval(tickTimer); tickTimer = null; }
            try { if (pageReady()) hybTimes(); } catch {}
            clock();
        };
        wk.onerror = () => {
            wk.onmessage = null;
            wk.terminate();
            if (!tickTimer) tickTimer = setInterval(clock, 300);
        };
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

    // =====================================================================
    // AUTO SOLO MATCHMAKING -- sourced from the previous PvP Solo AutoFarm.
    // The original Skill Player continues to own ALL PvP skill choices,
    // openings, priority and Party actions. This module ONLY enters Solo
    // matches and returns to the lobby when a Solo result is confirmed.
    // =====================================================================
    const PRIORITY_SHADOW_KEY = 'dagorath_priority_shadow_collect_v1';
    const PRIORITY_WAVE_KEY = 'dagorath_priority_wave_due_v1';
    const PRIORITY_PVP_KEY = 'dagorath_priority_pvp_ready_v1';
    const WAVE_AUTO_KEY = 'dag_wave3_miniboss5b_auto_v110';
    const WAVE_NEXT_KEY = 'dag_wave3_miniboss5b_next_check_v152';
    const WAVE_PENDING_KEY = 'dag_wave3_miniboss5b_pending_scan_v152';
    const WAVE_HANDOFF_START_KEY = NS + ':v2:waveHandoffStartedAt';
    const SOLO_NEXT_QUEUE_AT_KEY = NS + ':v2:nextQueueNotBefore';
    const WAVE_HANDOFF_MAX_MS = 90_000; // never let a dead watcher freeze PvP indefinitely
    const PVP_POST_MATCH_GAP_MS = 12_000; // time for Wave's 10s watcher to claim its turn
    function waveAutoArmed(){
        try{return JSON.parse(localStorage.getItem(WAVE_AUTO_KEY)||'null')?.enabled===true;}
        catch{return false;}
    }
    function waveScanOutstanding(){
        if(!waveAutoArmed())return false;
        try{
            const pending=JSON.parse(localStorage.getItem(WAVE_PENDING_KEY)||'null');
            if(pending?.ready===true)return true;
            const next=Number(localStorage.getItem(WAVE_NEXT_KEY));
            return Number.isFinite(next)&&next>0&&next<=Date.now();
        }catch{return false;}
    }
    function timeboxedWaveHandoff(){
        if(!waveScanOutstanding()){
            try{localStorage.removeItem(WAVE_HANDOFF_START_KEY);}catch{}
            return false;
        }
        const now=Date.now();
        let started=Number(localStorage.getItem(WAVE_HANDOFF_START_KEY)||0);
        if(!started||started>now){started=now;localStorage.setItem(WAVE_HANDOFF_START_KEY,String(started));}
        // The Wave watcher might have been suspended by the browser. A stale
        // signal is not a reason to prevent all PvP for the rest of the night.
        if(now-started>WAVE_HANDOFF_MAX_MS)return false;
        return true;
    }
    function higherPrioritySoloPending() {
        try {
            const ready = (k) => {const r=JSON.parse(localStorage.getItem(k)||'null');return r?.ready===true && Number(r.until)>Date.now();};
            if(ready(PRIORITY_SHADOW_KEY))return 'Shadowbridge collection';
            if(ready(PRIORITY_WAVE_KEY) && waveAutoArmed()){
                if(timeboxedWaveHandoff())return 'Wave mini-bosses';
            }else if(timeboxedWaveHandoff())return 'Wave mini-bosses (overdue scan)';
        }catch{}
        return null;
    }
    function publishSoloReady(ready) {
        try {
            if(ready)localStorage.setItem(PRIORITY_PVP_KEY,JSON.stringify({ready:true,until:Date.now()+12000,reason:'Solo queue has tokens/button'}));
            else localStorage.removeItem(PRIORITY_PVP_KEY);
        }catch{}
    }
    const AUTO_SOLO_KEY = NS + ':v2:autoSoloQueue';
    const SOLO_COOLDOWN_KEY = 'dagPvpSoloAutoFarm:tokensCooldownUntil';
    const QUEUE_RETRY_MS = 8000;
    const SOLO_TOKEN_BACKOFF_MS = 3 * 60 * 60 * 1000;
    const SOLO_DUNGEON_LEASE = 'dagorath_dungeon_mutation_owner_v422';
    const SOLO_COMBAT_OWNER = 'dagorath_global_attack_owner';
    const SOLO_COMBAT_HEARTBEAT = 'dagorath_global_attack_heartbeat';
    const SOLO_TAB_ID_KEY = NS + ':v2:autoSoloTabId';
    const AUTO_FARM_STATUS_URL = '/auto_farm_status.php';
    const LEASE_MS = 60000;
    const LEASE_STALE_MS = 30000;
    const soloTabId = (() => {
        try {
            let id = sessionStorage.getItem(SOLO_TAB_ID_KEY);
            if (!id) {
                id = 'pvp-sp-' + Date.now() + '-' + Math.random().toString(36).slice(2);
                sessionStorage.setItem(SOLO_TAB_ID_KEY, id);
            }
            return id;
        } catch { return 'pvp-sp-' + Date.now() + '-' + Math.random().toString(36).slice(2); }
    })();
    const SOLO_OWNER = 'pvp-skillplayer:' + soloTabId;
    let soloQueueBusy = false, soloQueueAttemptAt = 0, soloResultBusy = false;
    function afterMatchHandoff(){
        const grace=waveAutoArmed()?PVP_POST_MATCH_GAP_MS:1500;
        localStorage.setItem(SOLO_NEXT_QUEUE_AT_KEY,String(Date.now()+grace));
        publishSoloReady(false);
        releaseAutoSoloLease();
        setSoloStatus('Match complete; combat lock released for higher priorities');
    }
    let soloStatus = 'Waiting for the PvP lobby';
    let soloStatusAt = 0;
    const autoSoloEnabled = () => false;   // v4.1.5: Auto Solo removed - the guild's other script queues Solo matches

    function setSoloStatus(s) {
        if (s !== soloStatus || Date.now() - soloStatusAt > 30000) {
            soloStatus = s;
            soloStatusAt = Date.now();
            console.log('[SkillPlayer Auto Solo]', s);
        }
        updateAutoSoloPanel();
    }
    function updateAutoSoloPanel() {
        const el = document.getElementById(UI + 'AutoSoloStatus');
        if (el) el.textContent = isEnabled() && autoSoloEnabled() ? soloStatus : 'Auto Solo matchmaking OFF';
        const cb = document.getElementById(UI + 'AutoSoloToggle');
        if (cb) cb.checked = autoSoloEnabled();
    }
    function soloLeaseRead() {
        try { return JSON.parse(localStorage.getItem(SOLO_DUNGEON_LEASE) || 'null'); }
        catch { return null; }
    }
    function soloForeignLeaseActive(row) {
        if (!row || typeof row !== 'object' || row.owner === SOLO_OWNER) return false;
        const now = Date.now();
        const until = Number(row.until || 0);
        const beat = Number(row.heartbeat || row.updated || 0);
        return until > now && beat > 0 && now - beat <= LEASE_STALE_MS;
    }
    function soloCombatLock() {
        const owner = String(localStorage.getItem(SOLO_COMBAT_OWNER) || '');
        const beat = Number(localStorage.getItem(SOLO_COMBAT_HEARTBEAT) || 0);
        return { owner, active: !!owner && beat > 0 && Date.now() - beat <= 60000 };
    }
    function refreshAutoSoloLease() {
        if(onSoloBattle() && pageReady() && soloMatchFinished()){
            // No combat remains to protect after the server confirms the result.
            releaseAutoSoloLease();return;
        }
        if ((!onSoloLobby() && !onSoloBattle()) || !autoSoloEnabled() || !isEnabled()) { releaseAutoSoloLease(); return; }
        const now = Date.now();
        const row = soloLeaseRead();
        if (row && row.owner === SOLO_OWNER) {
            try {
                localStorage.setItem(SOLO_DUNGEON_LEASE, JSON.stringify({
                    ...row, heartbeat: now, until: now + LEASE_MS,
                    label: 'PvP Skill Player Solo match', path: location.pathname + location.search
                }));
            } catch {}
        }
        if (localStorage.getItem(SOLO_COMBAT_OWNER) === SOLO_OWNER)
            localStorage.setItem(SOLO_COMBAT_HEARTBEAT, String(now));
    }
    function releaseAutoSoloLease() {
        try {
            if (soloLeaseRead()?.owner === SOLO_OWNER) localStorage.removeItem(SOLO_DUNGEON_LEASE);
            if (localStorage.getItem(SOLO_COMBAT_OWNER) === SOLO_OWNER) {
                localStorage.removeItem(SOLO_COMBAT_OWNER);
                localStorage.removeItem(SOLO_COMBAT_HEARTBEAT);
            }
        } catch {}
    }
    function acquireAutoSoloLease() {
        const now = Date.now();
        const row = soloLeaseRead();
        if (soloForeignLeaseActive(row)) return { ok: false, reason: 'Dungeon busy: ' + (row.label || 'another automation') };
        const global = soloCombatLock();
        if (global.active && global.owner !== SOLO_OWNER)
            return { ok: false, reason: 'Another combat automation is running: ' + global.owner };
        try {
            localStorage.setItem(SOLO_DUNGEON_LEASE, JSON.stringify({
                owner: SOLO_OWNER, heartbeat: now, until: now + LEASE_MS,
                startedAt: row?.owner === SOLO_OWNER ? Number(row.startedAt || now) : now,
                label: 'PvP Skill Player Solo match', path: location.pathname + location.search
            }));
            localStorage.setItem(SOLO_COMBAT_OWNER, SOLO_OWNER);
            localStorage.setItem(SOLO_COMBAT_HEARTBEAT, String(now));
            const check = soloCombatLock();
            if (soloLeaseRead()?.owner !== SOLO_OWNER || check.owner !== SOLO_OWNER || !check.active) {
                releaseAutoSoloLease();
                return { ok: false, reason: 'Could not secure exclusive combat access' };
            }
            return { ok: true };
        } catch (err) {
            releaseAutoSoloLease();
            return { ok: false, reason: 'Local storage unavailable: ' + (err?.message || err) };
        }
    }
    async function gameAutoFarmRunning() {
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 6000);
            try {
                const res = await fetch(AUTO_FARM_STATUS_URL + '?_=' + Date.now(), {
                    credentials: 'same-origin', cache: 'no-store', signal: controller.signal, redirect: 'error'
                });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const data = await res.json();
                if (data?.success === false || data?.ok === false || data?.status === 'error') throw Error('Status unavailable');
                const value = data?.settings?.IS_ENABLED;
                if ([1,'1',true,'true'].includes(value)) return {ok:true,active:true};
                if ([0,'0',false,'false'].includes(value)) return {ok:true,active:false};
                throw Error('Unknown Auto Farm status');
            } finally { clearTimeout(timer); }
        } catch (e) { return { ok: false, error: String(e?.message || e) }; }
    }
    async function mayStartSoloMatch() {
        const af = await gameAutoFarmRunning();
        if (!af.ok || af.active) {
            releaseAutoSoloLease();
            return { ok: false, reason: af.active ? 'Game Auto Farm is running' : 'Could not verify Auto Farm status' };
        }
        const lock = acquireAutoSoloLease();
        if (!lock.ok) return lock;
        const recheck = await gameAutoFarmRunning();
        if (!recheck.ok || recheck.active) {
            releaseAutoSoloLease();
            return { ok: false, reason: recheck.active ? 'Game Auto Farm started' : 'Auto Farm verification failed' };
        }
        return { ok: true };
    }
    const soloNorm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const soloButtons = () => [...document.querySelectorAll('button,a,input[type="button"],input[type="submit"]')]
        .filter(b => !b.closest('#' + UI + 'Panel'));
    const soloButtonText = (b) => soloNorm(b?.textContent || b?.value || '');
    const soloButtonDisabled = (b) => !b || !!b.disabled || b.getAttribute('aria-disabled') === 'true' || /\bdisabled\b/.test(soloNorm(b.className));
    const findSoloMatchButton = () => soloButtons().find(b => ['find solo match', 'find solo', 'solo match'].includes(soloButtonText(b))) || null;
    const findSoloContinueButton = () => soloButtons().find(b => ['continue', 'close', 'back'].includes(soloButtonText(b))) || null;

    function soloTokensInText(value) {
        const s = String(value || '').replace(/\s+/g, ' ');
        const index = s.search(/\bsolo\s+ladder\b/i);
        if (index < 0) return null;
        let segment = s.slice(index + 'solo ladder'.length, index + 1800);
        const end = segment.search(/\b(?:party\s+ladder|season\s+shop|lifetime\s+pvp\s+achievements)\b/i);
        if (end >= 0) segment = segment.slice(0, end);
        const m = segment.match(/\b(?:solo\s+)?tokens?\s*:?\s*(\d{1,6})(?![\d,.])/i);
        return m ? Number(m[1]) : null;
    }
    function soloTokensVisible() {
        const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,strong,b,span,div')]
            .filter(el => soloNorm(el.textContent) === 'solo ladder');
        for (const h of headings) {
            let el = h;
            for (let d = 0; el && d < 6; d++, el = el.parentElement) {
                const t = String(el.innerText || el.textContent || '');
                if (t.length > 2600) break;
                const n = soloTokensInText(t);
                if (n !== null) return n;
            }
        }
        return soloTokensInText(document.body?.innerText || '');
    }
    function hasSoloTokenExhaustionAlert() {
        const arr = [...document.querySelectorAll('[role="alert"],.alert,.toast,.notification,.error,.flash-message,[aria-live="assertive"]')];
        return arr.some(el => {
            if (el.hidden || el.getAttribute('aria-hidden') === 'true') return false;
            if (typeof el.getClientRects === 'function' && !el.getClientRects().length) return false;
            const txt = soloNorm(el.innerText || el.textContent);
            if (txt.length > 450) return false;
            return /\b(?:not enough|insufficient|no|out of)\s+(?:solo\s+)?tokens?\b/.test(txt)
                || /\b(?:solo\s+)?tokens?\s*:\s*0\b/.test(txt);
        });
    }
    function soloTokenCooldownRemaining() {
        const until = Number(localStorage.getItem(SOLO_COOLDOWN_KEY) || 0);
        return Number.isFinite(until) ? Math.max(0, until - Date.now()) : 0;
    }
    function formatSoloTime(ms) {
        const s = Math.ceil(Math.max(0, ms) / 1000);
        const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
        return h ? h + 'h ' + m + 'm' : m ? m + 'm' : s + 's';
    }
    function checkSoloTokens() {
        const tokens = soloTokensVisible();
        if (tokens !== null && tokens > 0 && soloTokenCooldownRemaining() > 0)
            localStorage.removeItem(SOLO_COOLDOWN_KEY);
        return tokens;
    }
    function pauseSoloForTokens() {
        if (!soloTokenCooldownRemaining())
            localStorage.setItem(SOLO_COOLDOWN_KEY, String(Date.now() + SOLO_TOKEN_BACKOFF_MS));
        releaseAutoSoloLease();
        setSoloStatus('No Solo Tokens. Rechecking for replenishment (up to 3h backoff).');
    }
    function onSoloLobby() { return location.pathname.toLowerCase() === '/pvp.php'; }
    function onSoloBattle() { return location.pathname.toLowerCase() === '/pvp_battle.php'; }

    const soloSleep = (ms) => new Promise((res) => {   // v4.1.1: not slowed down in a background tab
        try {
            const url = URL.createObjectURL(new Blob(['setTimeout(function(){postMessage(0)},' + Math.max(0, ms | 0) + ');'], { type: 'text/javascript' }));
            let w; try { w = new Worker(url); } finally { URL.revokeObjectURL(url); }
            w.onmessage = () => { w.terminate(); res(); }; w.onerror = () => { w.terminate(); setTimeout(res, ms); };
        } catch { setTimeout(res, ms); }
    });
    async function autoSoloLobbyTick() {
        if (!onSoloLobby() || soloQueueBusy) return;
        if (!autoSoloEnabled() || !isEnabled()) { publishSoloReady(false); releaseAutoSoloLease(); return; }
        soloQueueBusy = true;
        try {
            const cooldown=Math.max(0,Number(localStorage.getItem(SOLO_NEXT_QUEUE_AT_KEY)||0)-Date.now());
            if(cooldown>0){
                publishSoloReady(false);releaseAutoSoloLease();
                setSoloStatus('Yielding between matches ('+Math.ceil(cooldown/1000)+'s)');
                return;
            }
            const tokens = checkSoloTokens();
            if (tokens === 0 || (tokens === null && hasSoloTokenExhaustionAlert())) { publishSoloReady(false); pauseSoloForTokens(); return; }
            const rest = soloTokenCooldownRemaining();
            if (rest && (tokens === null || tokens === 0)) {
                publishSoloReady(false);releaseAutoSoloLease();
                setSoloStatus('Solo Tokens cooldown: ' + formatSoloTime(rest));
                return;
            }
            const btn = findSoloMatchButton();
            if (!btn) {publishSoloReady(false);releaseAutoSoloLease();setSoloStatus('Waiting for Find Solo Match');return;}
            if (soloButtonDisabled(btn)) {publishSoloReady(false);releaseAutoSoloLease();setSoloStatus('Find Solo Match unavailable');return;}
            publishSoloReady(true);
            const higher=higherPrioritySoloPending();
            if(higher){releaseAutoSoloLease();setSoloStatus('Yielding queue to '+higher);return;}
            if (Date.now() - soloQueueAttemptAt < QUEUE_RETRY_MS) return;
            const safety = await mayStartSoloMatch();
            if (!safety.ok) {
                if(/auto farm|could not verify/i.test(safety.reason||''))publishSoloReady(false);
                setSoloStatus('Paused: ' + safety.reason); return;
            }
            if (!onSoloLobby() || !isEnabled() || !autoSoloEnabled()) { publishSoloReady(false);releaseAutoSoloLease(); return; }
            const newlyReady=higherPrioritySoloPending();
            if(newlyReady){releaseAutoSoloLease();setSoloStatus('Yielding queue to '+newlyReady);return;}
            // Another tab can take ownership while the second status read is in flight.
            const lock = soloCombatLock(), lease = soloLeaseRead();
            if (!lock.active || lock.owner !== SOLO_OWNER || lease?.owner !== SOLO_OWNER || !(lease.until > Date.now())) {
                publishSoloReady(false); releaseAutoSoloLease(); setSoloStatus('Waiting for combat access'); return;
            }
            const fresh = checkSoloTokens();
            if (fresh === 0 || (fresh === null && hasSoloTokenExhaustionAlert())) { publishSoloReady(false);pauseSoloForTokens(); return; }
            const button = findSoloMatchButton();
            if (!button || soloButtonDisabled(button)) {publishSoloReady(false);releaseAutoSoloLease();setSoloStatus('Solo button changed; retrying');return;}
            soloQueueAttemptAt = Date.now();
            setSoloStatus('Finding Solo match' + (fresh !== null ? ' · ' + fresh + ' Solo Tokens' : '') + '…');
            button.click();
            await soloSleep(1800);
            if (onSoloLobby()) {
                const after = checkSoloTokens();
                if (after === 0 || (after === null && hasSoloTokenExhaustionAlert())) pauseSoloForTokens();
                else setSoloStatus('Match requested · waiting for matchmaking');
            }
        } catch (err) {
            releaseAutoSoloLease();
            setSoloStatus('Queue error; retrying: ' + (err?.message || err));
        } finally { soloQueueBusy = false; }
    }
    function soloMatchFinished() {
        try {
            if (typeof stateData !== 'undefined' && stateData?.match) {
                const m = stateData.match;
                if (m.ended === true || /^(?:ended|finished|complete|completed|victory|defeat)$/i.test(String(m.status || ''))) return true;
            }
        } catch {}
        const text = soloNorm(document.body?.innerText || '');
        return text.includes('victory rewards') || text.includes('defeat rewards')
            || text.includes('you won this solo season battle') || text.includes('you lost this solo season battle');
    }
    async function autoSoloResultTick() {
        if (!onSoloBattle() || soloResultBusy || !autoSoloEnabled() || !isEnabled() || !pageReady()) return;
        if (autoBattleType() !== 'solo' || playSet() !== 'solo' || !soloMatchFinished()) return;
        soloResultBusy = true;
        try {
            afterMatchHandoff(); smart.observe(true); smart.save(); // release BEFORE returning, not after the next match starts
            setSoloStatus('Solo match finished · higher-priority handoff before queue');
            await soloSleep(1800);
            if (!autoSoloEnabled() || !isEnabled() || !soloMatchFinished()) return;
            const btn = findSoloContinueButton();
            if (btn && !soloButtonDisabled(btn)) {
                btn.click();
                await soloSleep(2500);
            }
            if (onSoloBattle() && autoSoloEnabled() && isEnabled()) location.assign('/pvp.php');
        } catch (e) {
            setSoloStatus('Match exit error: ' + (e?.message || e));
            if (onSoloBattle() && autoSoloEnabled() && isEnabled()) location.assign('/pvp.php');
        } finally {
            // Do not repeatedly click while waiting for navigation.
            setTimeout(() => { soloResultBusy = false; }, 5000);
        }
    }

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
        try {   // v4.0.8: per-battle move lists (last 10), so a bug report shows THIS battle's moves
            const all = lsGet(NS + ':movesByMatch', {}) || {};
            all[matchKey()] = { at: Date.now(), moves: actionLog.slice() };
            const ks = Object.keys(all).sort((a, b) => all[a].at - all[b].at);
            while (ks.length > 10) delete all[ks.shift()];
            lsSet(NS + ':movesByMatch', all);
        } catch {}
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
        smart.draw();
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
                last.innerHTML = usesBaseTurns()
                    ? '<span class="tok">🪙 ' + tokensNow() + '</span><span>Base · no advanced bar</span>' + paused
                    : `<span class="tok">🪙 ${tokensNow()}</span><span class="sp-gauge${f >= fm ? ' full' : ''}" title="Bar ${f}/${fm}"><i style="width:${pct}%"></i></span><span>${f >= fm ? '⚡ FULL' : f + '/' + fm}</span>${paused}`;
            } else last.textContent = isLobby() ? 'Setup - applies to your next battle' : 'Waiting for battle data…';
        }
        drawMini();   // 4.1.10.1
    }

    const btnCss = 'background:#2d3154; color:#e6e8ff; border:none; border-radius:5px; padding:3px 6px; cursor:pointer; font-size:11px;';
    const selCss = 'background:#1f2233; color:#e6e8ff; border:1px solid #333a5c; border-radius:5px; padding:2px; font-size:11px; width:100%;';

    // Plan the turns on paper: tokens and bar before/after each turn.
    // The projected +25 bar cycle applies only to advanced classes.
    // On a full-bar turn the hit is boosted (and your full-bar skill unlocks).
    function planTurns(seq) {
        const baseMode = usesBaseTurns();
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
            if (!baseMode) f = nextBar(f);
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

            box.appendChild(drawChart(A, Bt));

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
        function drawChart(A, Bt) {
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
        head.innerHTML = '';
        const ht = document.createElement('span'); ht.className = 'sp-h'; ht.style.margin = '0'; ht.innerHTML = smart.visible() && getEditSet() === 'solo' ? '<b>2</b>Skill damage <span class="sp-sub">· manual</span>' : '<b>2</b>Skill damage <span class="sp-sub">· used to re-plan</span>';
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
        legend.textContent = usesBaseTurns() ? 'Red = unavailable skill or insufficient tokens' : '⚡ = full bar · red = won\'t work';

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
            if (steps && !usesBaseTurns()) {   // a ⚡ skill placed on a turn where the bar isn't full (e.g. a build made for 5, 10, 15)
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
            nextBox.textContent = usesBaseTurns() ? `Next: turn ${next.turn} · 🪙${next.tokens}` : next.boosted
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
            if (!bad && !wasted) lines.push(usesBaseTurns()
                ? `✅ All ${plan.turns.length} turns work.`
                : `✅ All ${plan.turns.length} turns work · ${boosts} full-bar turn${boosts === 1 ? '' : 's'} used well.`);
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
    // Graphite theme from 3.0.
    // =====================================================================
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
/* 4.1.10.1 phones: --vmi-sheet-h = height of the Mobile Interface's bottom bar; without it 60px, the game's round buttons (4.1.10.2). z-index: under that bar (9990), the game's dialogs (9999) and side menu. */
@media ${PHONE}{
#${UI}Panel.sp{bottom:max(calc(var(--vmi-sheet-h,60px) + 6px),8px,env(safe-area-inset-bottom,0px))!important;z-index:9980!important;box-sizing:border-box!important;
  max-height:min(72vh,680px,calc(100vh - var(--vmi-sheet-h,60px) - 70px))!important;max-height:min(72dvh,680px,calc(100dvh - var(--vmi-sheet-h,60px) - 70px))!important}
#${UI}Panel.sp .sp-title{min-height:30px}
#${UI}Panel.sp.sp-mini{width:auto!important;max-width:min(300px,calc(100vw - 16px))!important;padding:4px!important;border-radius:12px!important;-webkit-text-size-adjust:100%}
#${UI}Panel.sp .sp-mini-row{display:flex;gap:4px;justify-content:flex-end}
#${UI}Panel.sp .sp-mini-row button{flex:1 0 auto;width:auto!important;height:44px;padding:0 11px!important;margin:0!important;border-radius:9px!important;font:700 12px/1 var(--font)!important;white-space:nowrap;touch-action:manipulation}
#${UI}Panel.sp #${UI}Mini{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px}
#${UI}Panel.sp #${UI}Mini b{font-size:12px;line-height:1}
#${UI}Panel.sp #${UI}Mini small{font-size:10px;line-height:1;font-weight:500;color:var(--mute)}
#${UI}Panel.sp #${UI}Mini.sp-off small{color:var(--accent);font-weight:700}
#${UI}Panel.sp .sp-mini-row button.sp-stop{background:#6b2b2b!important}
#${UI}Panel.sp.sp-mini #${UI}LoopStat{width:0;min-width:100%;padding:0 4px;margin:4px 0 2px!important}
#${UI}Panel.sp.sp-mini #${UI}LoopStat:empty{display:none}
#${UI}Panel.sp.sp-mini #${UI}Notice{width:0;min-width:100%;margin-top:4px;max-height:60px;overflow:auto}
#${UI}Panel.sp .sp-mini-row button.sp-tuckbtn{flex:none;width:40px!important;padding:0!important;font-size:16px!important}
}
/* 4.1.10.3: dragging, and the side tab */
#${UI}Panel.sp .sp-title{user-select:none;-webkit-user-select:none}
#${UI}Panel.sp.sp-drag .sp-title{touch-action:none;cursor:move!important}
#${UI}Panel.sp .sp-title .sp-tuckbtn{flex:none;width:26px!important;height:22px;margin:0 0 0 4px!important;padding:0!important;font-size:13px!important;line-height:1!important;cursor:pointer}
#${UI}Panel.sp.sp-tuck{width:auto!important;max-width:none!important;max-height:none!important;padding:0!important;overflow:visible!important;border-radius:10px 0 0 10px!important;box-sizing:border-box!important}
#${UI}Panel.sp.sp-tuck.sp-left{border-radius:0 10px 10px 0!important}
#${UI}Panel.sp.sp-tuck button{display:flex;align-items:center;justify-content:center;gap:6px;width:34px!important;min-height:132px;margin:0!important;padding:8px 0!important;border:0!important;border-radius:inherit!important;background:transparent!important;color:var(--text)!important;writing-mode:vertical-rl;white-space:nowrap;font:700 12px/1 var(--font)!important;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
#${UI}Panel.sp.sp-tuck small{font-size:10px;font-weight:600;color:var(--mute)}
#${UI}Panel.sp.sp-tuck .sp-warn small{color:var(--accent)}
#battleLogCard .sp-copylog{margin:0 auto 0 12px;flex:none;white-space:nowrap;min-height:32px;padding:4px 12px;border:1px solid rgba(148,163,184,.4);border-radius:999px;background:#16213a;color:#e5edf7;font:700 12px/1 Arial,sans-serif;cursor:pointer;touch-action:manipulation}
`;
        (document.head || document.documentElement).appendChild(st);
    }

    // 4.1.10.1: the folded panel on phones, one 44px row: [⚔️ Skill Player ▴ / Plays your turns] opens the panel, [🔁 Run solo] / [⏹ Stop] is the solo loop.
    function buildMini(panel) {
        panel.classList.add('sp-mini');
        const row = document.createElement('div');
        row.className = 'sp-mini-row';
        const open = document.createElement('button');
        open.type = 'button'; open.id = UI + 'Mini';
        const name = document.createElement('b'), state = document.createElement('small');   // 4.1.10.2
        name.textContent = '⚔️ Skill Player ▴'; state.id = UI + 'MiniState';
        open.append(name, state);
        open.onclick = () => { lsSet(UI + ':folded', false); refreshPanelIfNeeded(true); };
        const [btn, stat] = buildLoopBox().children;
        btn.setAttribute('aria-label', btn.textContent.replace(/^\S+\s/, ''));
        btn.textContent = loopOn() ? '⏹ Stop' : '🔁 Run solo';
        btn.classList.toggle('sp-stop', loopOn());
        stat.dataset.mini = '1';                    // no explanation line while the loop is idle
        row.append(open, btn, tuckButton());        // 4.1.10.3
        const note = document.createElement('div');
        note.id = UI + 'Notice';
        note.style.cssText = 'display:none; padding:4px 6px; border-radius:6px; background:#2a2440; color:#e6d8ff; font-size:10px;';
        panel.append(row, stat, note);
    }
    function drawMini() {
        const el = document.getElementById(UI + 'MiniState');
        miniRoom();
        drawTab();                                  // 4.1.10.3
        if (!el) return;
        const on = isEnabled(), text = on ? 'Plays your turns' : 'Off: you play';
        if (el.textContent !== text) el.textContent = text;
        el.parentElement.classList.toggle('sp-off', !on);
    }
    // 4.1.10.2: the folded panel's height, for the Mobile Interface: it keeps that much room free at the end of the page.
    var roomNow = '';   // var: may be read while the script is still starting
    function miniRoom() {
        const p = document.querySelector('#' + UI + 'Panel.sp-mini'), h = p ? Math.ceil(p.getBoundingClientRect().height + 6) + 'px' : '';
        if (h === roomNow) return;
        roomNow = h;
        if (h) document.documentElement.style.setProperty('--vmi-float-h', h);
        else document.documentElement.style.removeProperty('--vmi-float-h');
    }
    try { phoneMq.addEventListener('change', () => refreshPanelIfNeeded(true)); } catch {}

    // ---- 4.1.10.3: move the panel, or tuck it into a tab at the side of the screen ----
    var dragging = false;   // var: may be read while the script is still starting
    const clampTo = (v, max) => Math.max(8, Math.min(v, Math.max(8, max)));
    // Press and move: onMove(x, y) from the first 6px on; a press without moving stays a normal click.
    function dragBy(handle, begin, onMove, onDone) {
        handle.addEventListener('pointerdown', e => {
            if (e.button > 0 || !e.isPrimary || e.target.closest('.sp-tuckbtn')) return;
            const x0 = e.clientX, y0 = e.clientY, id = e.pointerId;
            let from = null;
            const move = ev => {
                if (ev.pointerId !== id) return;
                if (!from) {
                    if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
                    from = begin(); if (!from) return stop();
                    dragging = true;
                }
                ev.preventDefault();
                onMove(from.x + ev.clientX - x0, from.y + ev.clientY - y0, ev);
            };
            const stop = ev => {
                if (ev && ev.pointerId !== id) return;
                removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop);
                if (!from) return;
                dragging = false; from = null;
                const eat = c => { c.stopPropagation(); c.preventDefault(); };      // the click that ends a drag is not a press
                addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60);
                onDone();
            };
            addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
        });
    }
    const setPlace = (el, css) => { for (const k of ['left', 'right', 'top', 'bottom']) if (k in css) el.style.setProperty(k, css[k], 'important'); };
    // Computers: put the panel where it was left, always fully on the screen. Phones: the docked place of the style sheet.
    function placePanel() {
        const p = document.getElementById(UI + 'Panel');
        if (!p || dragging) return;
        if (p.classList.contains('sp-tuck')) return placeTab(p);
        const pos = phoneMq.matches ? null : lsGet(UI + ':pos', null);
        p.classList.toggle('sp-drag', !phoneMq.matches);
        if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return;
        const r = p.getBoundingClientRect(), w = document.documentElement.clientWidth;
        const left = clampTo(pos.x, w - r.width - 8) + 'px', top = clampTo(pos.y, innerHeight - r.height - 8) + 'px';
        if (p.style.left !== left || p.style.top !== top) setPlace(p, { left, top, right: 'auto', bottom: 'auto' });
    }
    function placeTab(p) {
        const at = lsGet(UI + ':tab', null) || {}, left = at.side === 'left', h = p.getBoundingClientRect().height;
        const y = Number.isFinite(at.y) ? at.y : .68;                               // a share of the height: fits any window
        const bar = phoneMq.matches ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vmi-sheet-h')) || 60 : 0;
        p.classList.toggle('sp-left', left);
        setPlace(p, { left: left ? '0px' : 'auto', right: left ? 'auto' : '0px', bottom: 'auto', top: clampTo(y * innerHeight, innerHeight - bar - h - 8) + 'px' });
    }
    function tuckButton() {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'sp-tuckbtn'; b.textContent = '⇥';
        b.title = 'Tuck into a tab at the side'; b.setAttribute('aria-label', b.title);
        b.onclick = e => { e.stopPropagation(); lsSet(UI + ':tucked', true); refreshPanelIfNeeded(true); };
        return b;
    }
    function buildTab(panel) {
        panel.classList.add('sp-tuck');
        const b = document.createElement('button');
        b.type = 'button'; b.id = UI + 'Tab'; b.title = 'Open the Skill Player (drag to move the tab)';
        const name = document.createElement('span'), state = document.createElement('small');
        name.textContent = '⚔️ Skill Player'; state.id = UI + 'TabState';
        b.append(name, state);
        b.onclick = () => { lsSet(UI + ':tucked', false); refreshPanelIfNeeded(true); };
        panel.appendChild(b);
        dragBy(b, () => { const r = panel.getBoundingClientRect(); return { x: r.left, y: r.top }; }, (x, y, ev) => {
            lsSet(UI + ':tab', { side: ev.clientX < innerWidth / 2 ? 'left' : 'right', y: Math.max(0, y) / innerHeight });
            placeTab(panel);
        }, () => placeTab(panel));
        document.documentElement.appendChild(panel);
        drawTab();
        placeTab(panel);
        miniRoom();
    }
    // The tab still says what is going on: on / off, the solo loop, or a warning to read.
    function drawTab() {
        const el = document.getElementById(UI + 'TabState');
        if (!el) return;
        const st = loopGet(), text = notice.text ? '⚠️ message' : loopOn() ? `loop ${st.won || 0}/${st.played || 0}` : isEnabled() ? 'on' : 'off';
        if (el.textContent !== text) el.textContent = text;
        el.parentElement.classList.toggle('sp-warn', !!notice.text || !isEnabled());
    }
    addEventListener('resize', () => placePanel());

    // "Copy log" on the game's Battle Logs card: the match and every line on the page, with its time.
    function addCopyLog() {
        const head = document.querySelector('#battleLogCard > .card-h');
        if (!head || head.querySelector('.sp-copylog')) return;
        ensureSkin();
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'sp-copylog'; b.textContent = '📋 Copy log';
        b.onclick = async () => {
            const T = (sel, r = document) => (r.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim();
            const names = side => [...document.querySelectorAll(`#${side}Formation .uname`)].map(n => n.textContent.trim()).join(', ');
            const lines = [...document.querySelectorAll('#logBox .logLine')].map(l => `${T('.logTime', l)}  ${T('.logText', l)}`.trim());
            const text = [`Match #${new URLSearchParams(location.search).get('match_id') || '?'}: ${names('ally')} vs ${names('enemy')} - ${T('#matchStatusBadge')}`, ...lines].join('\n');
            let ok = false;
            try { await navigator.clipboard.writeText(text); ok = true; } catch {
                const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
                document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch {} ta.remove();
            }
            b.textContent = ok ? `✅ ${lines.length} lines copied` : 'Copying was blocked';
            setTimeout(() => { b.textContent = '📋 Copy log'; }, 2500);
        };
        const badge = head.querySelector('.badge');
        if (badge) badge.before(b); else head.append(b);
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

        if (lsGet(UI + ':tucked', false) === true) return buildTab(panel);          // 4.1.10.3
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
        title.append(titleTxt, foldBtn, tuckButton());                              // 4.1.10.3
        dragBy(title, () => { if (phoneMq.matches) return null; const r = panel.getBoundingClientRect(); return { x: r.left, y: r.top }; }, (x, y) => {
            const r = panel.getBoundingClientRect();
            const at = { x: clampTo(x, document.documentElement.clientWidth - r.width - 8), y: clampTo(y, innerHeight - r.height - 8) };
            lsSet(UI + ':pos', at);
            setPlace(panel, { left: at.x + 'px', top: at.y + 'px', right: 'auto', bottom: 'auto' });
        }, placePanel);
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
        toggleLabel.innerHTML = (archer.handlesClass() ? 'Skill Player plays my turns' : 'Play my turns') + ' <span class="sp-sub">' + (isEnabled() ? '· ON' : '· OFF - tick to start') + '</span>';
        toggleWrap.title = 'Untick to play by hand. This is not the game\'s AUTO PLAY button (that one is switched off so your turns count).';
        toggleWrap.appendChild(toggle);
        toggleWrap.appendChild(toggleLabel);

        const autoSoloWrap = document.createElement('label');
        autoSoloWrap.className = 'sp-switch';
        autoSoloWrap.style.cssText = 'display:flex;align-items:flex-start;gap:6px;cursor:pointer;font-size:11px;margin-bottom:6px;';
        const autoSoloToggle = document.createElement('input');
        autoSoloToggle.type = 'checkbox';
        autoSoloToggle.id = UI + 'AutoSoloToggle';
        autoSoloToggle.checked = autoSoloEnabled();
        autoSoloToggle.style.marginTop = '2px';
        autoSoloToggle.onchange = () => {
            lsSet(AUTO_SOLO_KEY, !!autoSoloToggle.checked);
            if (!autoSoloToggle.checked){publishSoloReady(false);releaseAutoSoloLease();}
            setSoloStatus(autoSoloToggle.checked ? 'Auto Solo enabled; waiting for Solo lobby' : 'Auto Solo matchmaking OFF');
            if (autoSoloToggle.checked && onSoloLobby()) void autoSoloLobbyTick();
        };
        const autoSoloText = document.createElement('span');
        autoSoloText.textContent = '🔁 Auto Solo: queue the next Solo match for me (optional)';
        autoSoloText.title = 'Automatically finds Solo matches, plays with your Skill Player settings, and returns to the lobby after the result. Party matchmaking stays manual.';
        autoSoloWrap.append(autoSoloToggle, autoSoloText);
        const autoSoloStatus = document.createElement('div');
        autoSoloStatus.id = UI + 'AutoSoloStatus';
        autoSoloStatus.style.cssText = 'color:#9aa0be;font-size:10px;margin:-2px 0 7px 21px;';
        autoSoloStatus.textContent = isEnabled() && autoSoloEnabled() ? soloStatus : 'Auto Solo matchmaking OFF';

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

        if (folded && phoneMq.matches) {            // 4.1.10.1
            buildMini(panel);
            document.documentElement.appendChild(panel);
            drawNotice();
            updateStatus();
            loopDraw();
            miniRoom();                             // 4.1.10.2: measured with the loop's line in it
            placePanel();                           // 4.1.10.3
            return;
        }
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
            placePanel();                           // 4.1.10.3
            return;
        }
        {   // v4.0.2: just say what was detected - no tabs, no dropdown
            const tl = document.createElement('div');
            tl.className = 'sp-sub'; tl.style.cssText = 'font-size:11px;margin:0 0 8px;';
            tl.textContent = pageReady() ? `This battle: ${autoBattleType() === 'party' ? '👥 Party' : '🗡️ Solo'} (detected automatically)` : 'Solo or Party is detected automatically in each battle';
            panel.appendChild(tl);
        }
        if (archer.supported()) {   // v4.1: choose how your turns are played
            const own = archer.ownMode();
            const row = document.createElement('div');
            row.style.cssText = 'display:flex; gap:4px; margin:0 0 8px;';
            [['auto', '🧠 Adapted autoplay'], ['own', '📝 My own sequence']].forEach(([v, label]) => {
                const b = document.createElement('button');
                b.type = 'button'; b.textContent = label;
                const on = (v === 'own') === own;
                b.className = 'sp-tab' + (on ? ' on' : '');
                b.style.cssText = btnCss + 'flex:1; padding:5px;' + (on ? 'background:#c9a24a; color:#14162a; font-weight:700;' : '');
                b.onclick = () => { lsSet(NS + ':playMode', v); editSet = null; refreshPanelIfNeeded(true); };
                row.appendChild(b);
            });
            panel.appendChild(row);
            if (own) { tabs.style.marginBottom = '8px'; panel.appendChild(tabs); }   // edit your Solo and Party builds
        }
        panel.appendChild(toggleWrap);

        panel.appendChild(last);
        panel.appendChild(buildLoopBox());
        if (playSet() === 'party' || isLobby()) {   // v2.9 (v4.0.2: shown in the lobby too, so it can be set before a party fight): ⚡ Fast party fights (default ON)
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
            fw.textContent = archer.handlesClass() ? 'The game\'s AUTO PLAY stays off, so the Skill Player plays your turns (they count for achievements).' : smart.visible() ? 'Game AUTO PLAY stays off. Smart modes can use any available Grand Mage skill.' : 'AUTO PLAY is kept off, so only your build plays your turns.';
            panel.appendChild(fw);
        }
        if (EDIT === 'solo' && smart.visible() && !archer.handlesClass()) panel.appendChild(smart.section());
        const autoArcher = archer.handlesClass();   // v4.0: auto-planned classes get a stats card instead of builds, damage table and ticked list
        if (autoArcher) panel.appendChild(archer.statsCard());
        else {
        panel.appendChild(buildOpeningSection());
        panel.appendChild(buildDamageSection());
        panel.appendChild(listHead);
        panel.appendChild(list);
        panel.appendChild(hint);
        }

        // warn when this setup has nothing ticked (it would only ever Slash + full-bar skill)
        if (!autoArcher && !loadSelected(EDIT).length && !(EDIT === 'solo' && smart.visible() && lsGet(NS+':gm31:mode','Hybrid') !== 'Classic')) {
            const empty = document.createElement('div');
            empty.style.cssText = 'margin-top:6px; padding:5px; border-radius:6px; background:#4a3a12; color:#ffe7a8; font-size:10px;';
            empty.textContent = usesBaseTurns()
                ? '⚠️ No skills ticked. After the opening, only Slash will be used. Tick Power Slash to keep using it when affordable.'
                : '⚠️ Nothing ticked: only Slash (and your ⚡ skill on a full bar).';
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
        smart.draw();
        loopDraw();
        placePanel();                               // 4.1.10.3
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
            script: { baseMode: usesBaseTurns(), nextStep: openingSeq(playSet())[getProgress().step] || null, enabled: isEnabled(), progress: getProgress(), turns: lsGet(TURNS_KEY, null), build: openingSeq(playSet()).length, ticked: loadSelected(playSet()).length },
            lastMoves: actionLog.length ? actionLog.slice().reverse() : ((lsGet(NS + ':movesByMatch', {}) || {})[matchKey()] || {}).moves ? (lsGet(NS + ':movesByMatch', {})[matchKey()].moves).slice().reverse() : ((lsGet(NS + ':lastBattleMoves', null) || {}).moves || []).slice().reverse(), notice: notice.text,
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
        if (dragging) return;                       // 4.1.10.3: not while it is being moved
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
        const typeSig = (pageReady() ? playSet() : '') + (smart.visible() ? ':gm' : '') + (archer.handlesClass() ? ':ar' : '');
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
    // Solo damage cards. Read the game's battle log independently of the turn
    // loop. A blocked attack (0), overkill and a missing value are distinct.
    function installSoloHitCards() {
        const widget = 'dagSPv2Hit';
        const sides = ['enemy', 'ally'];
        const format = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
        const cards = {}, last = {};
        let battle = '', warned = false;

        function addSkin() {
            if (document.getElementById(widget + 'Style')) return;
            const style = document.createElement('style');
            style.id = widget + 'Style';
            style.textContent = `
.dagSPv2Hit {
    --edge:rgba(255,195,70,.46); --accent:#ffc747; --glow:255,195,70;
    display:flex; flex-direction:column; align-items:center; justify-content:center;
    position:relative; flex:none; box-sizing:border-box; width:fit-content; min-width:min(146px,100%);
    max-width:100%; align-self:center; justify-self:center; grid-column:1/-1;
    gap:8px; padding:16px 19px 18px; margin:16px auto 4px; border:1px solid var(--edge);
    border-radius:17px; background:linear-gradient(155deg,#211f22,#141722 88%);
    box-shadow:0 6px 21px rgba(0,0,0,.24),0 0 17px rgba(var(--glow),.075);
    font:700 15px/1.26 system-ui,sans-serif; text-align:center; color:#e4d9ca;
    overflow-wrap:anywhere; pointer-events:none; font-variant-numeric:tabular-nums;
}
.dagSPv2Hit[data-side="ally"] {
    --edge:rgba(255,112,112,.5); --accent:#ff7373; --glow:255,96,96; margin:4px auto 20px;
    background:linear-gradient(155deg,#1d1b23,#151824 88%);
}
.dagSPv2Hit .sp-hit-label {
    display:flex; align-items:center; gap:5px; padding:8px 13px;
    background:#10121a; border:1px solid rgba(255,215,140,.18); border-radius:99px;
    color:var(--accent); letter-spacing:1.15px; font-size:12px; font-weight:800;
    line-height:1.3; max-width:100%; box-sizing:border-box;
}
.dagSPv2Hit .sp-hit-skill { max-width:100%; }
.dagSPv2Hit .sp-hit-amount {
    max-width:100%; line-height:1.25; font-size:27px; font-weight:900;
    color:#ff696e; text-shadow:0 0 13px rgba(255,85,97,.38);
}
.dagSPv2Hit[data-zero="true"] .sp-hit-amount { color:#5dabff; text-shadow:0 0 13px rgba(72,157,255,.48); }
/* Avoid a duplicate if an older Dagorath UI also draws its own damage box. */
.card-b:has(> .dagSPv2Hit) > .lastHitBox { display:none !important; }
@media (max-width:620px) {
    .dagSPv2Hit { min-width:min(118px,100%); padding:11px 9px; gap:6px; font-size:14px; }
    .dagSPv2Hit .sp-hit-label { padding:6px 8px; font-size:10px; }
    .dagSPv2Hit .sp-hit-amount { font-size:22px; }
}
/* 4.1.10.2 phones: one short line under the fighter (label over the skill, damage on the right) instead of a tall card */
@media ${PHONE} {
    .card-b:has(> .dagSPv2Hit) { display:flex !important; flex-direction:column !important; }
    .dagSPv2Hit, .dagSPv2Hit[data-side] {
        order:1; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:0 6px; align-items:center; align-self:stretch; box-sizing:border-box;
        width:auto; min-width:0; margin:4px; padding:4px 8px; border-radius:10px; text-align:left; font-size:12px; line-height:1.3;
    }
    .dagSPv2Hit .sp-hit-label { padding:0; border:0; background:none; font-size:9px; letter-spacing:.04em; white-space:nowrap; }
    .dagSPv2Hit .sp-hit-skill { grid-row:2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .dagSPv2Hit .sp-hit-amount { grid-column:2; grid-row:1 / span 2; font-size:16px; text-shadow:none; }
}
@media (prefers-reduced-motion:no-preference) {
    .dagSPv2Hit.sp-hit-new { animation:dagSPHitIn .28s ease-out; }
    @keyframes dagSPHitIn { from { opacity:.58; transform:translateY(3px) scale(.97); } }
}`;
            (document.head || document.documentElement).appendChild(style);
        }

        function number(value) {
            if (typeof value === 'string') {
                const s = value.trim();
                if (/^\d{1,3}([.,\s]\d{3})+$/.test(s)) value = Number(s.replace(/\D/g,''));
                else if (/^\d+(?:\.\d+)?$/.test(s)) value = Number(s);
                else return null;
            }
            return Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
        }
        function readHit(e, key) {
            const amount = number(e.formula?.target_damage_dealt) ?? number(e.target?.damage_dealt)
                ?? number(e.target_damage_dealt) ?? number(e.damage);
            const before = number(e.target?.hp_before), after = number(e.target?.hp_after);
            if (amount === null && (before === null || after === null || after > before)) return null;
            const skill = String(e.skill?.name || e.skill_name || (typeof e.skill === 'string' ? e.skill : '') || 'Attack').trim();
            const damage = amount ?? (before - after);
            return { skill, damage, lossOnly: amount === null,
                signature: JSON.stringify([key, e.turn_no, skill, damage, amount === null]) };
        }
        function teamBody(side) {
            const enemy = side === 'enemy';
            const formation = document.getElementById(enemy ? 'enemyFormation' : 'allyFormation');
            return formation?.closest('.card-b') || document.querySelector(enemy ? '#topTeamCard .card-b' : '#bottomTeamCard .card-b')
                || formation?.parentElement;
        }
        function createCard(side) {
            const box = document.createElement('div');
            box.className = widget;
            box.id = widget + (side === 'ally' ? 'Taken' : 'Dealt');
            box.dataset.side = side;
            box.setAttribute('role','status');
            box.setAttribute('aria-atomic','true');
            const badge = document.createElement('span');
            badge.className = 'sp-hit-label';
            badge.textContent = side === 'ally' ? '🛡️ HIT TAKEN' : '💥 LAST HIT';
            const skill = document.createElement('span');
            skill.className = 'sp-hit-skill';
            const amount = document.createElement('span');
            amount.className = 'sp-hit-amount';
            box.append(badge, skill, amount);
            box.addEventListener('animationend', () => box.classList.remove('sp-hit-new'));
            return { box, skill, amount, signature:null };
        }
        function show(side, hit) {
            const host = teamBody(side);
            if (!host) return;
            const card = cards[side] || (cards[side] = createCard(side));
            const { box, skill, amount } = card;
            if (box.parentElement !== host) {
                addSkin();
                const clone = document.getElementById(box.id);
                if (clone && clone !== box && clone.classList.contains(widget)) clone.remove();
                if (side === 'ally') host.prepend(box);
                else host.appendChild(box);
            }
            if (card.signature === hit.signature) return;
            card.signature = hit.signature;
            skill.textContent = hit.skill;
            box.dataset.zero = String(hit.damage === 0);
            amount.textContent = '-' + format.format(hit.damage);
            amount.setAttribute('aria-label', (hit.lossOnly ? 'HP lost ' : 'Damage ') + hit.damage);
            box.classList.add('sp-hit-new');
        }
        function clear() {
            for (const side of sides) {
                cards[side]?.box.remove();
                delete cards[side];
                delete last[side];
            }
        }
        function sync() {
            try {
                if (!onSoloBattle() || typeof stateData === 'undefined' || !stateData) {
                    if (battle) { clear(); battle = ''; }
                    return;
                }
                const m = stateData.match || {};
                const key = String(m.id || m.match_id || m.active_id || m.battle_id || matchKey());
                if (key !== battle) { clear(); battle = key; }
                if (detectBattleType() !== 'solo') { clear(); return; }
                const log = typeof logDetailsMap !== 'undefined' ? logDetailsMap : null;
                if (!log) return;
                const entries = log instanceof Map ? Array.from(log.entries()) : Object.entries(log);
                const hits = {};
                for (let i = entries.length - 1; i >= 0 && !(hits.enemy && hits.ally); i--) {
                    const [id, e] = entries[i];
                    if (e?.kind !== 'attack') continue;
                    const side = e.target?.side;
                    if ((side !== 'enemy' && side !== 'ally') || hits[side]) continue;
                    if (e.match_id != null && String(e.match_id) !== key && 'm' + e.match_id !== key) continue;
                    hits[side] = readHit(e,id);
                }
                // A short log can lose the other side's last attack between polls.
                // Keep its confirmed value in this match only, never in storage.
                for (const side of sides) {
                    if (hits[side]) last[side] = hits[side];
                    if (last[side]) show(side, last[side]);
                }
            } catch (e) {
                if (!warned) { warned = true; console.debug('[SkillPlayer] Last hit unavailable', e); }
            }
        }
        sync();
        setInterval(sync, 333);
    }
    if (onSoloBattle()) installSoloHitCards();


    // v4.0.4: from the PvP lobby, refresh your crit stats from the Stats page in the background (every 6 h)
    (async () => {
        try {
            if (!isLobby()) return;
            const c = lsGet(NS + ':archer33:cfg', {}) || {};
            if (c.critAuto && Date.now() - c.critAuto.at < 6 * 3600000) return;
            const html = await (await fetch('/stats.php', { credentials: 'same-origin', cache: 'no-store' })).text();
            const v = dagReadPvpCrit(new DOMParser().parseFromString(html, 'text/html'));
            if (v) { dagSaveCrit(v, 'background'); refreshPanelIfNeeded(true); }
        } catch {}
    })();
    const safeRefresh = () => { try { refreshPanelIfNeeded(); placePanel(); addCopyLog(); } catch (e) { console.warn('[SkillPlayer] panel failed:', e); showBootError(e); } };
    setInterval(safeRefresh, 1000);
    setTimeout(safeRefresh, 800);
    // Only the Solo ladder is automatically queued. Party fights stay manual.
    // v4.1.5: Auto Solo removed; clear anything an older version left behind
    try { publishSoloReady(false); releaseAutoSoloLease(); } catch {}
    setInterval(refreshAutoSoloLease, 5000);
    window.addEventListener('pagehide',()=>{ publishSoloReady(false); smart.observe(true); smart.save(); });
    window.addEventListener('storage', (e) => {
        if ((e.key === ENABLED_KEY || e.key === AUTO_SOLO_KEY) && e.newValue !== 'true') {
            publishSoloReady(false); releaseAutoSoloLease();
        }
        if (e.key === AUTO_SOLO_KEY || e.key === ENABLED_KEY) updateAutoSoloPanel();
    });
}

// ---------------------------------------------------------------------
// LOADER: the Skill Player must run INSIDE the game page (it presses the game's own skill
// buttons and reads your tokens). GM_addElement lets Tampermonkey put it there even on
// browsers / sites where page security would block it (e.g. Firefox). Runs once per page.
// ---------------------------------------------------------------------
(function () {
    'use strict';
    if (/^\/stats\.php/i.test(location.pathname)) {   // v4.0.4: read your PvP crit stats whenever you open the Stats page
        const tryRead = () => { const v = dagReadPvpCrit(document); if (v) dagSaveCrit(v, 'stats page'); return !!v; };
        let n = 0; const t = setInterval(() => { if (tryRead() || ++n > 20) clearInterval(t); }, 1000);
        return;
    }
    if (!/pvp/i.test(location.pathname)) return;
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
    const code = dagReadPvpCrit.toString() + '\n' + dagSaveCrit.toString() + '\n(' + dagSkillPlayerMain.toString() + ')(' + JSON.stringify(version) + ');\n//# sourceURL=Dagorath-PvP-SkillPlayer.page.js';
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