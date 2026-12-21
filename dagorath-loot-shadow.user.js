// ==UserScript==
// @name         Dagorath-Loot-Shadow-Links + Quest Timer & AutoQuest
// @version      5.2
// @updateURL    https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-loot-shadow.user.js
// @downloadURL  https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-loot-shadow.user.js
// @description  Unified Loot, Shadow Extraction, Boss Links, Quest Timer & AutoQuestLoot
// @author       Dagorath Alliance
// @match        https://demonicscans.org/*
// @match        https://www.demonicscans.org/*
// @match        https://veyragame.com/*
// @match        https://www.veyragame.com/*
// @exclude      https://demonicscans.org/title/*
// @exclude      https://www.demonicscans.org/title/*
// @exclude      https://veyragame.com/title/*
// @exclude      https://www.veyragame.com/title/*
// @grant        none
// @run-at       document-end
// ==/UserScript==


(function () {
    'use strict';
    if (document.getElementById('lootShadowBtn')) return;

    const ORIGIN = window.location.origin;
    const WAVE_URLS = [
        '/active_wave.php?gate=3&wave=3',
        '/active_wave.php?gate=3&wave=5',
        '/active_wave.php?gate=3&wave=8',
        '/active_wave.php?gate=5&wave=9',
        '/active_wave.php?gate=5&wave=10',
        '/active_wave.php?gate=5&wave=11',
        '/active_wave.php?gate=5&wave=12',
        '/active_wave.php?gate=5&wave=13',
        '/active_wave.php?gate=5&wave=14',
        '/active_wave.php?gate=5&wave=15',
        '/active_wave.php?gate=5&wave=16',
        '/active_wave.php?gate=5&wave=17',
        '/active_wave.php?event=11&wave=115'
    ];

    const BOSS_NAMES = [
        "general skarn the radiant bastion",
        "general vessir the sunfang duelist",
        "general hrazz the dawnflame oathkeeper",
        "drakzareth the tyrant lizard king",
        "oceanus the water titan",
        "poseidon, the sea emperor",
        "pan, wild herald of hermes",
        "hermes, divine herald of the endless road",
        "hermes, ascended herald of the endless road",
        "hermes, fleet duelist of the crossroads",
        "orion, eternal hunter of artemis",
        "artemis, divine huntress of the moonlit wilds",
        "artemis, ascended sovereign of the moonlit wilds",
        "artemis, lunar duelist of the sacred hunt",
        "triton, herald of the deep crown",
        "poseidon, sovereign of the drowned steps",
        "poseidon, ascended sovereign of the endless sea",
        "poseidon, duelist of the crushing tide",
        "deimos, herald of panic",
        "ares, sovereign of the red bastion",
        "ares, ascended god of unending war",
        "ares, duelist of the blood oath",
        "asclepius, herald of golden mercy",
        "apollo, sovereign of the sun basilica",
        "apollo, ascended god of the living sun",
        "apollo, duelist of the sun court",
        "nike, herald of unbroken victory",
        "athena, sovereign of the ivory war library",
        "athena, ascended sovereign of the ivory war library",
        "athena, duelist of the ivory war library",
        "nemesis, herald of reckoning",
        "hera, sovereign of the crown court",
        "hera, ascended sovereign of the crown court",
        "hera, duelist of the crown court",
        "aeolus, herald of bound winds",
        "zeus, sovereign of the storm throne",
        "zeus, ascended sovereign of the storm throne",
        "zeus, duelist of the storm throne"
    ];
    const isBoss = name => BOSS_NAMES.includes((name || '').trim().toLowerCase());

    const TIER_STYLES = {
        COMMON:    { border: '#777',     glow: 'none' },
        RARE:      { border: '#2196f3',  glow: 'none' },
        EPIC:      { border: '#9c27b0',  glow: 'none' },
        LEGENDARY: { border: '#ff9800',  glow: '0 0 8px #ff9800' }
    };

    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const setCookie = (n, v) => { document.cookie = `${n}=${v}; Path=/; SameSite=Lax`; };
    const getCookie = n => {
        const m = document.cookie.match(`(^|;)\\s*${n}\\s*=\\s*([^;]+)`);
        return m ? decodeURIComponent(m.pop()) : null;
    };

    const getHTML = async (url) => {
        const res = await fetch(url, {
            credentials: 'same-origin',
            cache: 'no-store'
        });
        return res.ok ? res.text() : '';
    };

    const postForm = async (url, data) => {
        const body = new URLSearchParams(data).toString();
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
            body,
            credentials: 'same-origin'
        });
        return res;
    };

    const postFormJson = async (url, data) => {
        try {
            const res = await postForm(url, data);
            return await res.json();
        } catch (e) {
            return null;
        }
    };

    let toastContainer = null;
const MAX_TOASTS = 2;

function showToast(msg, type = 'info') {

    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            z-index: 999999;
            pointer-events: none;
        `;
        document.body.appendChild(toastContainer);
    }

    const colors = {
        info:    { bg: '#1e293b', border: '#3b82f6', color: '#bfdbfe' },
        success: { bg: '#14532d', border: '#22c55e', color: '#bbf7d0' },
        error:   { bg: '#450a0a', border: '#ef4444', color: '#fecaca' },
    };
    const c = colors[type] || colors.info;

    const toast = document.createElement('div');
    toast.textContent = msg;
    toast.style.cssText = `
        background: ${c.bg};
        border: 1px solid ${c.border};
        color: ${c.color};
        padding: 8px 16px;
        border-radius: 8px;
        font: 12px 'Segoe UI', sans-serif;
        font-weight: 600;
        box-shadow: 0 4px 12px rgba(0,0,0,0.5);
        pointer-events: none;
        transition: opacity 0.3s ease;
    `;

    toastContainer.appendChild(toast);

    const toasts = toastContainer.children;
    while (toasts.length > MAX_TOASTS) {
        toasts[0].remove();
    }

    setTimeout(() => {
        if (toast.parentNode) {
            toast.remove();
        }
    }, 3000);
}

    function waitForElement(selector, timeout = 10000) {
        return new Promise((resolve, reject) => {
            const start = Date.now();
            const check = () => {
                const el = document.querySelector(selector);
                if (el) return resolve(el);
                if (Date.now() - start > timeout) return reject(new Error('Timeout waiting for ' + selector));
                requestAnimationFrame(check);
            };
            check();
        });
    }

    function disableDeadMonsterFilters() {
        const orig = {
            hide: getCookie('hide_dead_monsters'),
            boss: getCookie('show_dead_bosses_only')
        };
        setCookie('hide_dead_monsters', '0');
        setCookie('show_dead_bosses_only', '0');
        return orig;
    }

    function restoreDeadMonsterFilters(orig) {
        if (orig.hide !== null) setCookie('hide_dead_monsters', orig.hide);
        else document.cookie = 'hide_dead_monsters=; Path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax';
        if (orig.boss !== null) setCookie('show_dead_bosses_only', orig.boss);
        else document.cookie = 'show_dead_bosses_only=; Path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax';
    }

    const sessionItems = {};
    let lootScanDone = false;

    const style = document.createElement('style');
    style.textContent = `
        #lootShadowBtn {
            background: rgba(20,22,30,0.90)!important; backdrop-filter: blur(12px) saturate(180%)!important;
            -webkit-backdrop-filter: blur(12px) saturate(180%)!important;
            border:1px solid rgba(255,255,255,0.15)!important; border-radius:8px!important;
            box-shadow:0 4px 16px rgba(0,0,0,0.4),inset 0 1px 0 rgba(255,255,255,0.1)!important;
            color:#FFD369!important; padding:8px!important; cursor:pointer!important;
            transition:all 0.2s ease!important;
-webkit-user-select: none;
        }
        #lootShadowBtn:hover {
            background:rgba(30,32,40,0.85)!important; border-color:rgba(255,255,255,0.3)!important;
        }

        #lootShadowBtn.guild-active {
            border-color:#4cff91!important; box-shadow:0 0 6px rgba(76,255,145,0.5),inset 0 1px 0 rgba(255,255,255,0.1)!important;
        }

        .ls-panel {
            position: absolute;
            top:calc(100% + 15px);
            right: 0;
            z-index: 10061;
            width: 300px;
            max-width: 90vw;
            min-height: 250px;
            background:
                radial-gradient(circle at 12% 0%, rgba(255, 211, 105, .18), transparent 34%),
                linear-gradient(145deg, rgba(26, 27, 37, .98), rgba(14, 17, 28, .98));
            backdrop-filter: blur(12px) saturate(180%);
            -webkit-backdrop-filter: blur(12px) saturate(180%);
            border: 1px solid rgba(255, 211, 105, .32);
            border-radius: 18px;
            box-shadow:
                0 14px 34px rgba(0,0,0,.38),
                inset 0 0 24px rgba(255, 211, 105, .06);
            padding: 15px;
            font-family: "Segoe UI", sans-serif;
            font-size: 13px;
            color: #fff;
            display: none;
            flex-direction: column;
            gap: 8px;
            pointer-events: auto;
        }

        .ls-tabs { display:flex; border-bottom:1px solid #333; margin-bottom:5px; }
        .ls-tabs button {
            flex:1; background:transparent; border:none; color:#888; padding:8px 0;
            cursor:pointer; font-weight:700; font-size:12px; border-bottom:2px solid transparent;
            transition:all 0.2s;
        }
        .ls-tabs button.active { color:#FFD369; border-bottom-color:#FFD369; }

        .ls-tab-pane { display:none; flex-direction:column; gap:8px; }
        .ls-tab-pane.active { display:flex; }

        .ls-select, .ls-input {
            width:100%; padding:7px; border-radius:8px; border:1px solid #2b2d44;
            background:#1e1e2e; color:#e6e9ff; font-size:13px; outline:none;
        }
        .ls-select, .ls-input {
    height: 34px;
    line-height: normal;
    padding: 6px 8px;
    box-sizing: border-box;
}
        .ls-select:focus, .ls-input:focus { border-color:#FFD369; }

        .ls-info {
            background:#12131a; border:1px solid #232437; border-radius:8px;
            padding:6px 8px; color:#9aa0be; font-size:12px;
        }
        .ls-status { color:#9aa0be; font-size:12px; min-height:16px; }

        .ls-action-btn {
            position:relative; width:100%; margin-top:6px; padding:10px 14px; border:none;
            border-radius:12px; font-weight:900; font-size:15px; letter-spacing:.04em;
            cursor:pointer; overflow:hidden; isolation:isolate;
            transition:transform 0.2s, filter 0.2s;
        }
        .ls-action-btn::before {
            content:""; position:absolute; inset:-30% -10%;
            background:radial-gradient(circle, currentColor 0%, transparent 70%);
            filter:blur(18px); z-index:-1; animation:actionPulse 2.4s ease-in-out infinite;
        }
        .ls-action-btn::after {
            content:""; position:absolute; inset:0;
            background:linear-gradient(120deg, transparent 20%, rgba(255,255,255,0.3) 50%, transparent 80%);
            transform:translateX(-120%); animation:actionSweep 2.8s linear infinite; z-index:-1;
        }
        .ls-action-btn:hover { transform:translateY(-2px) scale(1.01); filter:brightness(1.08); }
        .ls-action-btn:disabled { opacity:.55; cursor:not-allowed; transform:none; filter:none; box-shadow:none; }
        @keyframes actionPulse {
            0%,100%{ transform:scale(1); opacity:.75; }
            50%{ transform:scale(1.08); opacity:1; }
        }
        @keyframes actionSweep { to{ transform:translateX(120%); } }

        .ls-action-btn.loot {
            color:#1a1a1a; background:radial-gradient(circle at 20% 30%, rgba(255,211,0,.35), transparent 28%),
                        linear-gradient(135deg, #b8860b 0%, #ffd700 45%, #fff8dc 100%);
            box-shadow:0 0 0 1px rgba(255,215,0,.25),0 0 22px rgba(255,215,0,0.35),0 18px 36px rgba(139,101,8,.35),inset 0 1px 0 rgba(255,255,255,.5);
        }
        .ls-action-btn.loot::before {
            background:
                radial-gradient(circle, rgba(255,215,0,.30), transparent 45%),
                radial-gradient(circle at 70% 60%, rgba(218,165,32,.40), transparent 38%) !important;
        }
        .ls-action-btn.loot::after {
            background: linear-gradient(120deg, transparent 20%, rgba(255,255,255,.5) 50%, transparent 80%) !important;
        }
        .ls-action-btn.loot:hover {
            transform: translateY(-2px) scale(1.01);
            filter: brightness(1.08);
            box-shadow:
                0 0 0 1px rgba(255,215,0,.40),
                0 0 28px rgba(255,215,0,.50),
                0 22px 42px rgba(139,101,8,.60),
                inset 0 1px 0 rgba(255,255,255,.6) !important;
        }
        .ls-action-btn.extract {
            color:#f6eeff; background:radial-gradient(circle at 20% 30%, rgba(183,148,255,.32), transparent 28%),
                        linear-gradient(135deg, #1a0a2e 0%, #5b21b6 45%, #7c3aed 100%);
            box-shadow:0 0 0 1px rgba(183,148,255,.22),0 0 22px rgba(124,58,237,.30),0 18px 36px rgba(43,17,74,.50),inset 0 1px 0 rgba(255,255,255,.10) !important;
        }
        .ls-action-btn.extract::before {
            background:
                radial-gradient(circle, rgba(167,139,250,.18), transparent 45%),
                radial-gradient(circle at 70% 60%, rgba(76,29,149,.25), transparent 38%) !important;
        }
        .ls-action-btn.extract::after {
            background: linear-gradient(120deg, transparent 20%, rgba(255,255,255,.12) 50%, transparent 80%) !important;
        }
        .ls-action-btn.extract:hover {
            transform: translateY(-2px) scale(1.01);
            filter: brightness(1.08);
            box-shadow:
                0 0 0 1px rgba(196,181,253,.32),
                0 0 28px rgba(139,92,246,.42),
                0 22px 42px rgba(43,17,74,.60),
                inset 0 1px 0 rgba(255,255,255,.14) !important;
        }
        .ls-popup {
            display:flex; position:fixed; top:0; left:0; width:100%; height:100%;
            background:rgba(0,0,0,0.82); z-index:99999; align-items:center; justify-content:center;
        }

        #pane-bosslinks .boss-list-container {
            max-height: 350px; overflow-y: auto; margin-top: 4px;
        }
        .boss-row { display:grid; grid-template-columns:40px 1fr 90px 70px; gap:6px; align-items:center; padding:3px 4px; border-radius:4px; cursor:pointer; font-size:11px; }
        .boss-row:hover { background:rgba(255,255,255,.08); }
        .boss-name { color:#ccc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .boss-img { width:30px; height:30px; border-radius:4px; border:1px solid #444; object-fit:cover; }
        .boss-links-badge {
            font-size:9px; padding:2px 6px; background:#333; color:#FFD369; border:1px solid #FFD369; border-radius:4px; cursor:pointer; display:inline-block;
        }
        .dag-empty { padding:16px; text-align:center; color:#666; font-size:11px; }

        .dag-modal-overlay { position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:100000; display:flex; align-items:center; justify-content:center; }
        .dag-modal-box { background:#1a1a2e; border:1px solid #FFD369; border-radius:12px; width:90vw; max-width:800px; height:80vh; display:flex; flex-direction:column; overflow:hidden; }
        .dag-modal-header { display:flex; justify-content:space-between; padding:8px 12px; background:#111; border-bottom:1px solid #333; color:#FFD369; font-weight:bold; }
        .dag-modal-close { background:none; border:none; color:#aaa; font-size:18px; cursor:pointer; }
        .dag-modal-iframe { flex:1; width:100%; border:none; }

        #custom_quest_timer_container {
            position: absolute;
            top: calc(100% + 5px);
            right: 0;
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 12px;
            color: #FFD369;
            background:
                radial-gradient(circle at 12% 0%, rgba(255, 211, 105, .18), transparent 34%),
                linear-gradient(145deg, rgba(26, 27, 37, .98), rgba(14, 17, 28, .98));
            border: 1px solid rgba(255, 211, 105, .32);
            border-radius: 18px;
            padding: 4px 8px;
            z-index: 999;
            box-shadow:
                0 14px 34px rgba(0,0,0,.38),
                inset 0 0 24px rgba(255, 211, 105, .06);
            text-decoration: none;
            cursor: pointer;
            pointer-events: auto;
        }
    `;
    document.head.appendChild(style);

    const getLootTargets = (filter = '') =>
        [...document.querySelectorAll('.monster-card[data-dead="1"][data-eligible="1"]')]
            .filter(c => !isBoss(c.dataset.name) && (!filter || (c.dataset.name || '').trim() === filter));

    const getExtractTargets = (filter = '') =>
        [...document.querySelectorAll('.monster-card')]
            .filter(c => c.dataset.dead === '1' && c.dataset.eligible === '1' &&
                         c.dataset.extracted !== 'true' &&
                         (!filter || (c.dataset.name || '').trim() === filter));

    async function runWaveScan(statusEl, btnEl, infoRefreshFn) {
        btnEl.disabled = true;
        statusEl.textContent = 'Scan of waves in progress...';
        const origFilters = disableDeadMonsterFilters();
        let added = 0;
        try {
            for (const url of WAVE_URLS) {
                statusEl.textContent = `Scan: ${url.split('?')[1]}...`;
                try {
                    const res = await fetch(ORIGIN + url, { credentials: 'same-origin' });
                    const html = await res.text();
                    const doc = new DOMParser().parseFromString(html, 'text/html');
                    doc.querySelectorAll('.monster-card[data-dead="1"][data-eligible="1"]').forEach(card => {
                        const id = card.dataset.monsterId;
                        const name = (card.dataset.name || '').trim();
                        if (id && !isBoss(name) && !document.querySelector(`[data-monster-id="${id}"]`)) {
                            const ghost = document.createElement('div');
                            ghost.className = 'monster-card loot-ghost';
                            ghost.dataset.monsterId = id;
                            ghost.dataset.name = name;
                            ghost.setAttribute('data-dead', '1');
                            ghost.setAttribute('data-eligible', '1');
                            ghost.style.display = 'none';
                            document.body.appendChild(ghost);
                            added++;
                        }
                    });
                } catch (e) {}
            }
            statusEl.textContent = `Scan OK — ${added} target(s) found.`;
        } finally {
            restoreDeadMonsterFilters(origFilters);
            btnEl.disabled = false;
            lootScanDone = true;
            infoRefreshFn();
        }
    }

    function populateSelect(sel, targets) {
        const map = new Map();
        targets.forEach(c => {
            const name = (c.dataset.name || '').trim();
            map.set(name, (map.get(name) || 0) + 1);
        });
        const entries = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        sel.innerHTML = `<option value="">All (${targets.length})</option>`;
        entries.forEach(([name, cnt]) => {
            sel.innerHTML += `<option value="${name}">${name.replace(/\b\w/g, l => l.toUpperCase())} (${cnt})</option>`;
        });
    }

    function updateInfo(infoEl, filter, targets, maxAllowed) {
        const filtered = filter ? targets.filter(c => (c.dataset.name || '').trim() === filter) : targets;
        const limit = Math.min(filtered.length, Math.max(1, maxAllowed));
        if (filtered.length === 0) {
            infoEl.style.color = '#ff8aa2';
            infoEl.textContent = 'No eligible targets found.';
        } else {
            infoEl.style.color = '#7CFFB8';
            infoEl.textContent = `${filtered.length} eligible(s) — will process ${limit}.`;
        }
        return filtered.slice(0, limit);
    }

    async function lootOne(id) {
        const d = await postFormJson(ORIGIN + '/loot.php', { monster_id: id });
        return { ok: d?.status === 'success', exp: d?.rewards?.exp || 0, gold: d?.rewards?.gold || 0, items: d?.items || [] };
    }

    function processLootItems(items) {
        if (!Array.isArray(items)) return;
        items.forEach(item => {
            const id = item.ITEM_ID || item.id;
            if (!id) return;
            const qty = Math.max(1, Number(item.QUANTITY ?? item.quantity ?? 1));
            if (!sessionItems[id]) {
                sessionItems[id] = {
                    count: 0,
                    name: item.NAME || item.name || 'Unknown',
                    img: item.IMAGE_URL || item.image || '',
                    tier: item.TIER || item.tier || 'COMMON'
                };
            }
            sessionItems[id].count += qty;
        });
    }

    function showLootPopup(exp, gold) {
        const old = document.getElementById('lootShadowPopup');
        if (old) old.remove();
        const popup = document.createElement('div');
        popup.id = 'lootShadowPopup';
        popup.className = 'ls-popup';
        const items = Object.values(sessionItems);
        let itemsHtml = '<div style="color:#888;font-size:11px;">No items</div>';
        if (items.length) {
            const order = { LEGENDARY: 0, EPIC: 1, RARE: 2, COMMON: 3 };
            items.sort((a, b) => (order[a.tier] ?? 4) - (order[b.tier] ?? 4) || a.name.localeCompare(b.name));
            itemsHtml = items.map(item => {
                const s = TIER_STYLES[item.tier] || TIER_STYLES.COMMON;
                return `<div title="${item.name} (x${item.count})" style="width:60px;text-align:center;">
                    <div style="position:relative;display:inline-block;">
                        <img src="${item.img}" style="width:52px;height:52px;border-radius:8px;border:2px solid ${s.border};box-shadow:${s.glow};object-fit:cover;display:block;">
                        <div style="position:absolute;bottom:2px;right:2px;background:rgba(0,0,0,0.78);color:white;font-size:9px;font-weight:bold;padding:1px 4px;border-radius:3px;">${item.count}</div>
                    </div>
                    <div style="font-size:9px;color:${s.border};max-width:60px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:1.3;word-break:break-word;margin-top:4px;">${item.name}</div>
                </div>`;
            }).join('');
        }
        popup.innerHTML = `
            <div style="background:#2a2a3d;border-radius:14px;padding:18px;max-width:85vw;width:340px;text-align:center;color:white;overflow-y:auto;max-height:75vh;box-shadow:0 10px 35px rgba(0,0,0,0.7);border:1px solid #444;">
                <h2 style="margin:0 0 12px;font-size:16px;color:#FFD369;">🎁 Loot</h2>
                <div style="display:flex;justify-content:center;gap:16px;margin-bottom:12px;">
                    <div style="background:#1e1e2f;border:1px solid #9c27b0;border-radius:8px;padding:6px 14px;">
                        <div style="font-size:9px;color:#888;text-transform:uppercase;">EXP</div>
                        <div style="font-size:14px;font-weight:bold;color:#ce93d8;">+${exp.toLocaleString()}</div>
                    </div>
                    <div style="background:#1e1e2f;border:1px solid #f9a825;border-radius:8px;padding:6px 14px;">
                        <div style="font-size:9px;color:#888;text-transform:uppercase;">Gold</div>
                        <div style="font-size:14px;font-weight:bold;color:#FFD369;">+${gold.toLocaleString()}</div>
                    </div>
                </div>
                <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;">${itemsHtml}</div>
                <button id="lootShadowCloseBtn" style="margin-top:14px;padding:8px 20px;background:#333;border:1px solid #555;color:#fff;border-radius:8px;cursor:pointer;font-size:13px;">Close</button>
            </div>`;
        document.body.appendChild(popup);
        popup.querySelector('#lootShadowCloseBtn').addEventListener('click', () => {
            popup.remove();
            window.location.reload();
        });
        popup.addEventListener('click', e => { if (e.target === popup) popup.remove(); });
    }

    async function extractOne(card) {
        const id = card.dataset.monsterId;
        const d = await postFormJson(`${ORIGIN}/battle.php?id=${id}`, { action: 'extract_shadow', monster_id: id });
        if (!d) return false;
        if (d.status === 'error' || !d.ok) {
            const msg = (d.message || '').toLowerCase();
            if (/daily limit|extraction limit|max extractions|all your extraction attempts|extraction attempts for today/.test(msg)) {
                return 'STOP_CRITICAL';
            }
            return false;
        }
        return true;
    }

    function formatSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        else return (bytes / 1048576).toFixed(1) + ' MB';
    }

    function getBossStorageSize() {
        const data = localStorage.getItem('boss_history') || '{}';
        return new Blob([data]).size;
    }

    function updateBossHistory() {
        const sync = JSON.parse(localStorage.getItem('boss_precise_sync') || '{}');
        let history = JSON.parse(localStorage.getItem('boss_history') || '{}');
        let changed = false;
        for (const [name, data] of Object.entries(sync)) {
            if (!history[name]) {
                history[name] = {
                    img: data.img || '',
                    battleUrls: data.battleUrl ? [data.battleUrl] : [],
                    firstSeen: Date.now()
                };
                changed = true;
            } else {
                if (!history[name].img && data.img) {
                    history[name].img = data.img;
                    changed = true;
                }
                if (data.battleUrl) {
                    if (!Array.isArray(history[name].battleUrls)) {
                        history[name].battleUrls = [];
                        changed = true;
                    }
                    if (!history[name].battleUrls.includes(data.battleUrl)) {
                        history[name].battleUrls.push(data.battleUrl);
                        changed = true;
                    }
                }
            }
        }
        if (changed) localStorage.setItem('boss_history', JSON.stringify(history));
    }

    function getMergedBossData() {
        const sync = JSON.parse(localStorage.getItem('boss_precise_sync') || '{}');
        const history = JSON.parse(localStorage.getItem('boss_history') || '{}');
        const allNames = new Set([...Object.keys(sync), ...Object.keys(history)]);
        return Array.from(allNames).map(name => {
            const s = sync[name] || {};
            const h = history[name] || {};
            return {
                name,
                img: s.img || h.img || '',
                battleUrls: [...(h.battleUrls || []), ...(s.battleUrl && !(h.battleUrls || []).includes(s.battleUrl) ? [s.battleUrl] : [])],
                death: s.death || 0,
                target: s.target || 0,
                alive: s.alive || false
            };
        });
    }

    function removeBossUrl(bossName, urlToRemove) {
        let history = JSON.parse(localStorage.getItem('boss_history') || '{}');
        if (!history[bossName]) return false;
        const urls = history[bossName].battleUrls || [];
        const index = urls.indexOf(urlToRemove);
        if (index === -1) return false;
        urls.splice(index, 1);
        if (urls.length === 0) {
            delete history[bossName];
        } else {
            history[bossName].battleUrls = urls;
        }
        localStorage.setItem('boss_history', JSON.stringify(history));
        return true;
    }

    window._dagOpenBossModal = function(url) {
        const old = document.querySelector('.dag-modal-overlay');
        if (old) old.remove();

        const overlay = document.createElement('div');
        overlay.className = 'dag-modal-overlay';
        overlay.innerHTML = `
            <div class="dag-modal-box">
                <div class="dag-modal-header">
                    <span>Boss Battle</span>
                    <button class="dag-modal-close">&times;</button>
                </div>
                <iframe class="dag-modal-iframe" src="${url}" sandbox="allow-same-origin allow-scripts allow-forms allow-popups"></iframe>
            </div>
        `;
        document.body.appendChild(overlay);

        const closeBtn = overlay.querySelector('.dag-modal-close');
        closeBtn.addEventListener('click', () => overlay.remove());
        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

        const iframe = overlay.querySelector('.dag-modal-iframe');
        iframe.addEventListener('load', () => {
            try {
                const doc = iframe.contentDocument || iframe.contentWindow.document;
                if (!doc) return;
                const bodyText = doc.body ? doc.body.innerText : '';
                if (/monster not found/i.test(bodyText)) {
                    const bossName = findBossByUrl(url);
                    if (bossName) {
                        const removed = removeBossUrl(bossName, url);
                        if (removed) {
                            showToast(`Dead link removed: ${bossName}`);
                            if (document.getElementById('lootShadowPanel').style.display === 'flex' &&
                                document.getElementById('pane-bosslinks').classList.contains('active')) {
                                renderBossList();
                            }
                        }
                    }
                    overlay.remove();
                }
            } catch (e) {}
        });

        function findBossByUrl(url) {
            const history = JSON.parse(localStorage.getItem('boss_history') || '{}');
            for (const [name, data] of Object.entries(history)) {
                if (data.battleUrls && data.battleUrls.includes(url)) {
                    return name;
                }
            }
            return null;
        }
    };

    window._dagShowBossLinks = function (bossName, badgeEl) {
        const history = JSON.parse(localStorage.getItem('boss_history') || '{}');
        const data = history[bossName];
        if (!data || !data.battleUrls || data.battleUrls.length === 0) return;

        const old = document.querySelector('.dag-boss-links-popup');
        if (old) old.remove();

        const popup = document.createElement('div');
        popup.className = 'dag-boss-links-popup';
        popup.style.cssText = `
            position:fixed; z-index:100000; background: rgba(20,22,30,0.97);
            backdrop-filter: blur(12px) saturate(180%);
            -webkit-backdrop-filter: blur(12px) saturate(180%);
            border: 1px solid rgba(255,255,255,0.15);
            border-radius: 8px; padding:6px 0; min-width:140px;
            box-shadow: 0 4px 16px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1);
            font-size:10px; color:#ccc;
        `;
        let listHtml = '';
        data.battleUrls.forEach((url, idx) => {
            listHtml += `<div style="padding:4px 12px;cursor:pointer;white-space:nowrap;"
                onclick="window._dagOpenBossModal('${url}'); document.querySelector('.dag-boss-links-popup')?.remove();">
                Link #${idx + 1}
            </div>`;
        });
        popup.innerHTML = listHtml;
        document.body.appendChild(popup);

        const rect = badgeEl.getBoundingClientRect();
        popup.style.left = rect.left + 'px';
        popup.style.top = (rect.bottom + 2) + 'px';

        const closePopup = (e) => {
            if (!popup.contains(e.target)) {
                popup.remove();
                document.removeEventListener('click', closePopup);
            }
        };
        setTimeout(() => document.addEventListener('click', closePopup), 10);
    };

    let renderBossList;

    const btn = document.createElement('button');
    btn.id = 'lootShadowBtn';
    btn.textContent = '💀';

    const panel = document.createElement('div');
    panel.className = 'ls-panel';
    panel.id = 'lootShadowPanel';
    panel.innerHTML = `
        <div class="ls-tabs">
            <button class="active" data-tab="loot">💰 Loot</button>
            <button data-tab="extract">☠ Arise</button>
            <button data-tab="bosslinks">📝 Bosses</button>
        </div>
        <div class="ls-tab-pane active" id="pane-loot">
            <select class="ls-select" id="selLoot"></select>
            <input class="ls-input" type="number" min="1" value="10" id="inpLoot">
            <div class="ls-info" id="infoLoot"></div>
            <button class="ls-action-btn loot" id="btnLoot">🎁 CLAIM LOOT</button>
            <div class="ls-status" id="statusLoot"></div>
        </div>
        <div class="ls-tab-pane" id="pane-extract">
            <select class="ls-select" id="selExtract"></select>
            <input class="ls-input" type="number" min="1" max="5" value="5" id="inpExtract">
            <div class="ls-info" id="infoExtract"></div>
            <button class="ls-action-btn extract" id="btnExtract">☠ START EXTRACTION</button>
            <div class="ls-status" id="statusExtract"></div>
        </div>
        <div class="ls-tab-pane" id="pane-bosslinks">
            <div class="boss-list-container" id="boss-list-container"></div>
        </div>
    `;

    const selLoot = panel.querySelector('#selLoot');
    const inpLoot = panel.querySelector('#inpLoot');
    const infoLoot = panel.querySelector('#infoLoot');
    const btnLoot = panel.querySelector('#btnLoot');
    const statusLoot = panel.querySelector('#statusLoot');
    const selExtract = panel.querySelector('#selExtract');
    const inpExtract = panel.querySelector('#inpExtract');
    const infoExtract = panel.querySelector('#infoExtract');
    const btnExtract = panel.querySelector('#btnExtract');
    const statusExtract = panel.querySelector('#statusExtract');
    const tabBtns = panel.querySelectorAll('.ls-tabs button');
    const panes = panel.querySelectorAll('.ls-tab-pane');
    const bossContainer = panel.querySelector('#boss-list-container');

    const refreshLoot = () => {
        const all = getLootTargets();
        btn.classList.toggle('guild-active', all.length > 0);
        populateSelect(selLoot, all);
        updateInfo(infoLoot, selLoot.value.trim(), all, parseInt(inpLoot.value) || 10);
    };

    const refreshExtract = () => {
        const all = getExtractTargets();
        populateSelect(selExtract, all);
        updateInfo(infoExtract, selExtract.value.trim(), all, Math.min(5, parseInt(inpExtract.value) || 5));
    };

    selLoot.addEventListener('change', () => {
        const all = getLootTargets();
        updateInfo(infoLoot, selLoot.value.trim(), all, parseInt(inpLoot.value) || 10);
    });
    inpLoot.addEventListener('input', () => {
        const all = getLootTargets();
        updateInfo(infoLoot, selLoot.value.trim(), all, parseInt(inpLoot.value) || 10);
    });
    selExtract.addEventListener('change', () => {
        const all = getExtractTargets();
        updateInfo(infoExtract, selExtract.value.trim(), all, Math.min(5, parseInt(inpExtract.value) || 5));
    });
    inpExtract.addEventListener('input', () => {
        const all = getExtractTargets();
        updateInfo(infoExtract, selExtract.value.trim(), all, Math.min(5, parseInt(inpExtract.value) || 5));
    });

    btnLoot.addEventListener('click', async () => {
        const filter = selLoot.value.trim();
        const limit = parseInt(inpLoot.value) || 10;
        const targets = getLootTargets(filter).slice(0, limit);
        if (!targets.length) return;
        btnLoot.disabled = true;
        for (const k of Object.keys(sessionItems)) delete sessionItems[k];
        let ok = 0, totalExp = 0, totalGold = 0;
        for (let i = 0; i < targets.length; i++) {
            statusLoot.textContent = `(${i + 1}/${targets.length}) Processing...`;
            const res = await lootOne(targets[i].dataset.monsterId);
            if (res.ok) {
                ok++;
                totalExp += res.exp;
                totalGold += res.gold;
                processLootItems(res.items);
                targets[i].setAttribute('data-eligible', '0');
            }
            await sleep(500);
        }
        statusLoot.textContent = `Done: ${ok} ok.`;
        btnLoot.disabled = false;
        refreshLoot();
        if (ok > 0) showLootPopup(totalExp, totalGold);
    });

    btnExtract.addEventListener('click', async () => {
        const filter = selExtract.value.trim();
        const limit = Math.min(5, parseInt(inpExtract.value) || 5);
        let targets = getExtractTargets(filter);
        if (!targets.length) { statusExtract.textContent = 'No monsters found!'; return; }
        btnExtract.disabled = true;
        let done = 0;
        for (let i = 0; i < targets.length && done < limit; i++) {
            statusExtract.textContent = `(${done + 1}/${limit}) ${(targets[i].dataset.name || 'Monster').replace(/\b\w/g, l => l.toUpperCase())}...`;
            const result = await extractOne(targets[i]);
            if (result === 'STOP_CRITICAL') {
                statusExtract.textContent = '🛑 Daily limit reached!';
                break;
            }
            if (result === true) {
                done++;
                targets[i].dataset.eligible = '0';
                targets[i].dataset.extracted = 'true';
            } else {
                targets[i].dataset.extracted = 'true';
            }
            await sleep(500);
        }
        if (!statusExtract.textContent.includes('🛑')) {
            statusExtract.textContent = `Done: ${done} extracted.`;
        }
        btnExtract.disabled = false;
        refreshExtract();
    });

    async function cleanDeadLinks(statusEl) {
        const history = JSON.parse(localStorage.getItem('boss_history') || '{}');
        let removed = 0;
        for (const [bossName, data] of Object.entries(history)) {
            const urls = [...(data.battleUrls || [])];
            for (const url of urls) {
                try {
                    const res = await fetch(ORIGIN + url, { credentials: 'same-origin' });
                    const html = await res.text();
                    if (/monster not found/i.test(html)) {
                        removeBossUrl(bossName, url);
                        removed++;
                        if (statusEl) statusEl.textContent = `🧹 ${removed} removed...`;
                    }
                } catch (e) {}
            }
        }
        return removed;
    }

    renderBossList = function() {
        updateBossHistory();
        const bosses = getMergedBossData();
        const sizeStr = formatSize(getBossStorageSize());

        let html = `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 8px;background:rgba(255,255,255,0.03);border-radius:4px;margin-bottom:4px;font-size:10px;color:#aaa;">
            <span id="boss-list-info">${bosses.length} bosses · ${sizeStr}</span>
            <div style="display:flex;gap:4px;">
                <button id="btn-clean-links" style="background:#222;color:#ffa500;border:1px solid #ffa500;border-radius:4px;padding:2px 7px;font-size:9px;cursor:pointer;">🧹 Clean</button>
                <button id="btn-copy-all-links" style="background:#222;color:#4cff91;border:1px solid #4cff91;border-radius:4px;padding:2px 7px;font-size:9px;cursor:pointer;">📋 Copy all</button>
            </div>
        </div>
        <div id="clean-links-status" style="font-size:10px;color:#aaa;text-align:center;min-height:14px;"></div>`;

        if (bosses.length === 0) {
            html += '<div class="dag-empty">No bosses found.</div>';
        } else {
            html += bosses.map(b => {
                const img = b.img;
                const urls = b.battleUrls;
                const count = urls.length;
                let actionHtml = '';
                if (count === 0) {
                    actionHtml = '<span style="color:#666;">No ID</span>';
                } else if (count === 1) {
                    actionHtml = `<span class="boss-links-badge" onclick="window._dagOpenBossModal('${urls[0]}')">Links (1)</span>`;
                } else {
                    actionHtml = `<span class="boss-links-badge" data-boss-name="${encodeURIComponent(b.name)}">Links (${count})</span>`;
                }
                const deathDate = b.death ? new Date(b.death * 1000).toLocaleString('fr-FR', {
                    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
                }) : '--';
                const deathColor = b.alive ? '#55ff55' : '#7fdfff';
                return `<div class="boss-row">
                    ${img ? `<img src="${img}" class="boss-img">` : '<span style="width:30px;display:inline-block;"></span>'}
                    <span class="boss-name" title="${b.name}">${b.name}</span>
                    <span style="font-size:9px;color:${deathColor};white-space:nowrap;" title="${b.alive ? 'Meurt le' : 'Mort le'}">${deathDate}</span>
                    <span>${actionHtml}</span>
                </div>`;
            }).join('');
        }
        bossContainer.innerHTML = html;

        bossContainer.querySelectorAll('.boss-links-badge[data-boss-name]').forEach(badge => {
            badge.addEventListener('click', (e) => {
                e.stopPropagation();
                const bossName = decodeURIComponent(badge.dataset.bossName);
                window._dagShowBossLinks(bossName, badge);
            });
        });

        const btnCopyAll = bossContainer.querySelector('#btn-copy-all-links');
        if (btnCopyAll) {
            btnCopyAll.addEventListener('click', async (e) => {
                e.stopPropagation();
                const statusEl = bossContainer.querySelector('#clean-links-status');
                const history = JSON.parse(localStorage.getItem('boss_history') || '{}');
                const sync = JSON.parse(localStorage.getItem('boss_precise_sync') || '{}');
                const lines = [];
                for (const [name, data] of Object.entries(history)) {
                    const death = sync[name]?.death || 0;
                    const deathDate = death ? new Date(death * 1000).toLocaleString('fr-FR', {
                        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true
                    }) : '--';
                    (data.battleUrls || []).forEach(url => lines.push(`${name} | ${deathDate} | ${ORIGIN + url}`));
                }
                if (lines.length === 0) {
                    if (statusEl) statusEl.textContent = '⚠️ No links found';
                    return;
                }
                await navigator.clipboard.writeText(lines.join('\n'));
                if (statusEl) statusEl.textContent = `📋 ${lines.length} link(s) copied`;
            });
        }
        const btnClean = bossContainer.querySelector('#btn-clean-links');
        if (btnClean) {
            btnClean.addEventListener('click', async (e) => {
                e.stopPropagation();
                const statusEl = bossContainer.querySelector('#clean-links-status');
                btnClean.disabled = true;
                btnClean.textContent = '⏳';
                if (statusEl) statusEl.textContent = 'Checking in progress...';
                const removed = await cleanDeadLinks(statusEl);
                if (statusEl) statusEl.textContent = removed > 0 ? `✅ ${removed} link(s) removed` : '✅ No dead links found';
                btnClean.disabled = false;
                btnClean.textContent = '🧹 Clean';
                renderBossList();
            });
        }
    };

    tabBtns.forEach(tab => {
        tab.addEventListener('click', () => {
            tabBtns.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            panes.forEach(p => p.classList.remove('active'));
            const targetPane = document.getElementById(`pane-${tab.dataset.tab}`);
            if (targetPane) targetPane.classList.add('active');

            if (tab.dataset.tab === 'loot') {
                if (!lootScanDone && getLootTargets().length === 0) {
                    runWaveScan(statusLoot, btnLoot, refreshLoot);
                } else {
                    refreshLoot();
                }
            } else if (tab.dataset.tab === 'extract') {
                refreshExtract();
            } else if (tab.dataset.tab === 'bosslinks') {
                renderBossList();
            }
        });
    });

    function attachBtn() {
        var DungeonWrapper = document.getElementById('Dungeon-dropdown-wrapper');
        if (!DungeonWrapper || !DungeonWrapper.parentNode) return setTimeout(attachBtn, 50);
        var wrapper = document.createElement('div');
        wrapper.id = 'loot-shadow-wrapper';
        wrapper.style.cssText = 'position:relative;display:inline-block;margin-left:2px;';
        wrapper.appendChild(btn);
        wrapper.appendChild(panel);
        DungeonWrapper.parentNode.insertBefore(wrapper, DungeonWrapper.nextSibling);
    }

    waitForElement('#Dungeon-dropdown-wrapper').then(attachBtn).catch(console.error);

    btn.addEventListener('click', e => {
        e.stopPropagation();
        const dungeon = document.getElementById('Dungeon-dropdown-content');
        if (dungeon) dungeon.style.display = 'none';
        const bossMenu = document.getElementById('boss-dropdown-content');
        if (bossMenu) bossMenu.style.display = 'none';
        const statsMenu = document.getElementById('stats-dropdown-content');
        if (statsMenu) statsMenu.style.display = 'none';
        const isOpen = panel.style.display === 'flex';
        panel.style.display = isOpen ? 'none' : 'flex';
        if (!isOpen) {
            const activeTab = panel.querySelector('.ls-tabs button.active');
            if (activeTab) {
                if (activeTab.dataset.tab === 'loot') {
                    if (!lootScanDone && getLootTargets().length === 0) runWaveScan(statusLoot, btnLoot, refreshLoot);
                    else refreshLoot();
                } else if (activeTab.dataset.tab === 'extract') {
                    refreshExtract();
                } else if (activeTab.dataset.tab === 'bosslinks') {
                    renderBossList();
                }
            }
        }
    });

    document.addEventListener('click', e => {
        if (panel.style.display === 'flex' && !panel.contains(e.target) && !btn.contains(e.target)) {
            panel.style.display = 'none';
        }
    });
    setInterval(() => {
        updateBossHistory();
        console.log('[Loot-Shadow] Boss history link synchronized');
    }, 300000);

    let questTimerLink = null;
    let displaySpan = null;
    let autoQuestRunning = false;
	let autoQuestPaused = false;

    const GUILD_URL = ORIGIN + '/adventurers_guild.php';
    const WAVE_URL = ORIGIN + '/active_wave.php?gate=5&wave=9';
    const LOOT_URL = ORIGIN + '/loot.php';
    const ACCEPT_URL = ORIGIN + '/adventurers_accept_quest.php';
    const FINISH_URL = ORIGIN + '/adventurers_finish_quest.php';
    const INVENTORY_URL = ORIGIN + '/inventory.php';
    const DONATE_URL = ORIGIN + '/adventurers_donate_gather.php';

    function questMonsterKey(row) {
        const req = row.querySelector('.quest-req-text')?.textContent || '';
        let m = req.match(/Monster:\s*([^·\n]+?)\s*(?:·|$)/i);
        if (m) {
            const full = m[1].trim();
            const firstPart = full.split(',')[0].trim().toLowerCase();
            const words = firstPart.split(/\s+/);
            const cleaned = words.filter(w => !['the','a','an'].includes(w)).join(' ');
            return cleaned;
        }
        const desc = row.querySelector('.quest-main-desc')?.textContent || '';
        m = desc.match(/(?:Kill|Slay|Defeat|Hunt|Destroy|Slaughter|Eliminate|Vanquish|Cull|Purge)\s+[\d,]+\s+(.+?)(?:\s+(?:while|before|that|so|and|near|in|along|to|for|who)\b|[.,!]|$)/i);
        if (m) {
            const firstPart = m[1].split(',')[0].trim().toLowerCase();
            return firstPart.replace(/^(the|a|an)\s+/, '');
        }
        return null;
    }

    async function acceptQuestIfNeeded() {
        const html = await getHTML(GUILD_URL);
        if (!html) return false;
        const doc = new DOMParser().parseFromString(html, 'text/html');

        const hasActive = [...doc.querySelectorAll('.quest-row')].some(row =>
            row.querySelector('[onclick*="finishQuest"]') || row.querySelector('[onclick*="giveUpQuest"]')
        );
        if (hasActive) return true;

        const now = Math.floor(Date.now() / 1000);
        const availableQuest = [...doc.querySelectorAll('.quest-row')].find(row => {
            const acceptBtn = row.querySelector('[onclick*="acceptQuest"]');
            if (!acceptBtn) return false;
            const cooldownEl = row.querySelector('[data-cooldown-ts]');
            if (cooldownEl) {
                const cd = parseInt(cooldownEl.getAttribute('data-cooldown-ts'), 10);
                if (cd > now) return false;
            }
            return true;
        });
        if (!availableQuest) return false;

        const acceptBtn = availableQuest.querySelector('[onclick*="acceptQuest"]');
        const match = acceptBtn.getAttribute('onclick').match(/\((\d+)/);
        if (!match) return false;
        const questId = match[1];

        const data = await postFormJson(ACCEPT_URL, { quest_id: questId });
        if (data && (data.status === 'ok' || data.status === 'success')) {
            console.log(`[AutoQuest] Quest accepted (ID ${questId})`);
            showToast('Quest accepted', 'success');
            return true;
        } else {
            console.log('[AutoQuest] Accept failed');
            showToast('Accept failed', 'error');
            return false;
        }
    }

    async function getActiveQuestInfo() {
        const html = await getHTML(GUILD_URL);
        if (!html) return null;
        const doc = new DOMParser().parseFromString(html, 'text/html');

        const activeRow = [...doc.querySelectorAll('.quest-row')].find(row =>
            row.querySelector('[onclick*="finishQuest"]') || row.querySelector('[onclick*="giveUpQuest"]')
        );
        if (!activeRow) return null;

        const progressEl = activeRow.querySelector('.quest-progress');
        const prog = progressEl?.textContent.match(/(\d+)\s*\/\s*(\d+)/);
        const have = prog ? parseInt(prog[1]) : 0;
        const need = prog ? parseInt(prog[2]) : 10;

        const donateBtn = activeRow.querySelector('[onclick*="donateGatherItem"]');
        if (donateBtn) return { type: 'gather', row: activeRow, have, need };

        const key = questMonsterKey(activeRow);
        if (key) return { type: 'kill', key, row: activeRow, have, need };
        return { type: 'other', row: activeRow, have, need };
    }

    async function lootMatchingMonsters(key, maxLoot) {
        const origFilters = disableDeadMonsterFilters();

        let html;
        try {
            html = await getHTML(WAVE_URL);
        } finally {
            restoreDeadMonsterFilters(origFilters);
        }

        if (!html) return;
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const cards = doc.querySelectorAll('.monster-card[data-dead="1"][data-eligible="1"]');
        console.log(`[AutoQuest] ${cards.length} dead eligible monsters found on g5w9`);

        let lootedCount = 0;
        for (const card of cards) {
            if (maxLoot !== undefined && lootedCount >= maxLoot) {
                console.log(`[AutoQuest] Loot limit reached (${maxLoot}), stopping.`);
                break;
            }

            const name = (card.dataset.name || '').trim().toLowerCase();
            if (key && !name.includes(key)) continue;

            const monsterId = card.dataset.monsterId;
            if (!monsterId) continue;

            const data = await postFormJson(LOOT_URL, { monster_id: monsterId });
            if (data?.status === 'success') {
                lootedCount++;
                console.log(`[AutoQuest] Looted: ${name} (${lootedCount}/${maxLoot})`);
            } else {
                console.log(`[AutoQuest] Loot failed for ${name}`);
            }
            await sleep(500);
        }

        if (lootedCount > 0) {
            showToast(`${lootedCount} monster(s) looted`, 'success');
        }
    }

    async function deliverGatherItemsIfNeeded(activeRow) {
        const donateBtn = activeRow.querySelector('[onclick*="donateGatherItem"]');
        if (!donateBtn) return;
        const onclick = donateBtn.getAttribute('onclick');
        const ids = onclick.match(/donateGatherItem\(\s*(\d+)\s*,\s*(\d+)/);
        if (!ids) return;
        const questId = ids[1];
        const itemId = ids[2];

        const progressEl = activeRow.querySelector('.quest-progress');
        const prog = progressEl?.textContent.match(/(\d+)\s*\/\s*(\d+)/);
        if (!prog) return;
        const have = parseInt(prog[1]);
        const need = parseInt(prog[2]);
        const remaining = need - have;
        if (remaining <= 0) return;

        const invHtml = await getHTML(INVENTORY_URL);
        if (!invHtml) return;
        const invDoc = new DOMParser().parseFromString(invHtml, 'text/html');
        const itemCard = invDoc.querySelector(`[data-item-id="${itemId}"]`);
        if (!itemCard) return;

        const qtyEl = itemCard.querySelector('.potion-qty-left, .item-qty, [class*="qty"]');
        let owned = 1;
        if (qtyEl) {
            const qtyText = qtyEl.textContent.replace(/[^\d]/g, '');
            owned = parseInt(qtyText, 10) || 1;
        }

        const toDonate = Math.min(owned, remaining);
        let delivered = 0;
        for (let i = 0; i < toDonate; i++) {
            const data = await postFormJson(DONATE_URL, { quest_id: questId, item_id: itemId });
            if (data && (data.status === 'ok' || data.status === 'success')) {
                delivered++;
                console.log(`[AutoQuest] Item delivered (${i+1}/${toDonate})`);
            }
            await sleep(400);
        }
        if (delivered > 0) {
            showToast(`${delivered} item(s) delivered`, 'success');
        }
    }

    async function finishQuestIfComplete() {
        const html = await getHTML(GUILD_URL);
        if (!html) return;
        const doc = new DOMParser().parseFromString(html, 'text/html');

        const activeRow = [...doc.querySelectorAll('.quest-row')].find(row =>
            row.querySelector('[onclick*="finishQuest"]') || row.querySelector('[onclick*="giveUpQuest"]')
        );
        if (!activeRow) return;

        const progressEl = activeRow.querySelector('.quest-progress');
        const prog = progressEl?.textContent.match(/(\d+)\s*\/\s*(\d+)/);
        if (!prog) return;
        const have = parseInt(prog[1]);
        const need = parseInt(prog[2]);

        if (have >= need) {
            const finishBtn = activeRow.querySelector('[onclick*="finishQuest"]');
            const match = finishBtn?.getAttribute('onclick').match(/\((\d+)/);
            if (!match) return;
            const questId = match[1];
            const data = await postFormJson(FINISH_URL, { quest_id: questId });
            if (data && (data.status === 'ok' || data.status === 'success')) {
                console.log('[AutoQuest] Quest completed!');
                showToast('Quest completed!', 'success');
            } else {
                showToast('Completion failed', 'error');
            }
        }
    }

    async function runAutoQuestOnce() {
        console.log('[AutoQuest] Triggered');
        let maxLoops = 10;
        while (maxLoops-- > 0) {
            try {
                const accepted = await acceptQuestIfNeeded();
                if (!accepted) {
                    console.log('[AutoQuest] No quest to accept, stopping.');
                    break;
                }

                const info = await getActiveQuestInfo();
                if (!info) {
                    console.log('[AutoQuest] No active quest after acceptance');
                    break;
                }

                if (info.type === 'kill') {
                    const remaining = Math.max(0, info.need - info.have);
                    console.log(`[AutoQuest] Kill quest: ${info.key}, progress ${info.have}/${info.need}, remaining to loot: ${remaining}`);
                    if (remaining > 0) {
                        await lootMatchingMonsters(info.key, remaining);
                    }
                } else if (info.type === 'gather') {
                    await deliverGatherItemsIfNeeded(info.row);
                    await lootMatchingMonsters(null, 999);
                } else {
                    await lootMatchingMonsters(null, 999);
                }

                await finishQuestIfComplete();

                await sleep(2000);

                await fetchTimersFromServer();
                const savedTs = localStorage.getItem('next_quest_ts');
                const now = Math.floor(Date.now() / 1000);
                if (savedTs === null || savedTs === undefined || savedTs === '' || parseInt(savedTs, 10) > now) {
                    console.log('[AutoQuest] Timer no longer ready, stopping chain.');
                    break;
                }
            } catch (e) {
                console.error('[AutoQuest] Error:', e);
                showToast('AutoQuest Error', 'error');
                break;
            }
        }
        await fetchTimersFromServer();
        autoQuestRunning = false;
    }

    function extractMinTimestamp(doc) {
    const now = Math.floor(Date.now() / 1000);
    const questRows = doc.querySelectorAll('.quest-row');

    let hasReady = false;
    let hasActive = false;
    let minTs = Infinity;

    questRows.forEach(row => {
        // Quête active en cours ?
        const activeBtn = row.querySelector('[onclick*="finishQuest"]')
                       || row.querySelector('[onclick*="giveUpQuest"]');
        if (activeBtn) { hasActive = true; return; }

        const acceptBtn = row.querySelector('[onclick*="acceptQuest"]');
        const cooldownEl = row.querySelector('[data-cooldown-ts]');
        const unlockEl = row.querySelector('[data-unlock-ts]');

        const cd = cooldownEl ? parseInt(cooldownEl.getAttribute('data-cooldown-ts'), 10) : NaN;
        const ul = unlockEl ? parseInt(unlockEl.getAttribute('data-unlock-ts'), 10) : NaN;

        if (acceptBtn) {
            const cooldownReady = isNaN(cd) || cd <= now;
            const unlockReady = isNaN(ul) || ul <= now;
            if (cooldownReady && unlockReady) {
                hasReady = true;
                return;
            }
        }

        const futureCooldown = !isNaN(cd) && cd > now ? cd : Infinity;
        const futureUnlock = !isNaN(ul) && ul > now ? ul : Infinity;
        const future = Math.min(futureCooldown, futureUnlock);
        if (future < minTs) minTs = future;
    });

    if (hasReady) return 0;
    if (hasActive) return 'ACTIVE';
    return minTs === Infinity ? null : minTs;
}

    async function fetchTimersFromServer() {
    try {
        const html = await getHTML(GUILD_URL);
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const ts = extractMinTimestamp(doc);

        if (ts !== null && ts !== undefined) {
            localStorage.setItem('next_quest_ts', ts);
        } else {
            localStorage.removeItem('next_quest_ts');
        }
    } catch (e) {
        console.error('Quest timer fetch error:', e);
    }
}

    function formatTime(s) {
        if (s <= 0) return '0s';
        const h = Math.floor(s / 3600),
            m = Math.floor((s % 3600) / 60),
            sec = s % 60;
        return h > 0 ? `${h}h${m}m` : (m > 0 ? `${m}m${sec}s` : `${sec}s`);
    }

    function updateExternalQuestTimer() {
    	if (!questTimerLink || !displaySpan) return;
    	const savedTs = localStorage.getItem('next_quest_ts');

    	if (savedTs === 'ACTIVE') {
        displaySpan.textContent = 'GO FARM';
        displaySpan.style.color = '#fbbf24';
        questTimerLink.style.boxShadow = '0 0 12px #fbbf24, inset 0 0 24px rgba(251,191,36,0.15)';
        questTimerLink.style.borderColor = '#fbbf24';
        return;
    	}

    	if (savedTs === null || savedTs === undefined || savedTs === '') {
        displaySpan.textContent = 'Loading...';
        displaySpan.style.color = '';
        questTimerLink.style.boxShadow = '0 4px 16px rgba(0,0,0,0.4)';
        questTimerLink.style.borderColor = 'rgba(255,255,255,0.15)';
        return;
    	}

    	const minTs = parseInt(savedTs, 10);
        const now = Math.floor(Date.now() / 1000);
        const remaining = minTs - now;
        const isReady = remaining <= 0;

        if (isReady) {
            displaySpan.textContent = 'Ready!';
            displaySpan.style.color = '#4cff91';
            questTimerLink.style.boxShadow = '0 0 12px #4cff91, 0 0 24px #4cff91, 0 0 36px rgba(76,255,145,0.6)';
            questTimerLink.style.borderColor = '#4cff91';

            if (!autoQuestPaused && !autoQuestRunning) {
        autoQuestRunning = true;
        runAutoQuestOnce().finally(() => {
            autoQuestRunning = false;
                });
            }
        } else {
            displaySpan.textContent = formatTime(remaining);
            displaySpan.style.color = '';
            questTimerLink.style.boxShadow = '0 14px 34px rgba(0,0,0,.38), inset 0 0 24px rgba(255, 211, 105, .06)';
            questTimerLink.style.borderColor = 'rgba(255, 211, 105, .32)';
        }
    }

    function initTimer() {
        fetchTimersFromServer();
        setInterval(updateExternalQuestTimer, 1000);
        updateExternalQuestTimer();
    }

    function attachQuestTimer() {
    const topBar = document.getElementById('boss-top-bar');
    if (!document.getElementById('custom_quest_timer_container')) {
        questTimerLink = document.createElement('a');
        questTimerLink.id = 'custom_quest_timer_container';
        questTimerLink.href = GUILD_URL;
        questTimerLink.innerHTML = `<span class="gtb-icon">📜</span><span id="custom_quest_timer">--:--:--</span>`;
        topBar.appendChild(questTimerLink);
    } else {
        questTimerLink = document.getElementById('custom_quest_timer_container');
    }

    displaySpan = document.getElementById('custom_quest_timer');

    const pauseBtn = document.createElement('span');
    pauseBtn.id = 'custom_quest_pause_btn';
    pauseBtn.textContent = '⏸️';
    pauseBtn.style.cursor = 'pointer';
    pauseBtn.style.marginLeft = '6px';
    pauseBtn.title = 'Pause/Resume AutoQuest';
    pauseBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();
    autoQuestPaused = !autoQuestPaused;
    pauseBtn.textContent = autoQuestPaused ? '▶️' : '⏸️';

    if (autoQuestPaused) {
        showToast('AutoQuest paused', 'info');
    } else {
        showToast('AutoQuest resumed', 'success');

        if (!autoQuestRunning) {
            autoQuestRunning = true;
            try {
                const info = await getActiveQuestInfo();
                if (info) {
                    showToast(`Quest progress: ${info.have}/${info.need}`, 'info');
                }
            } catch (err) {
                console.error('Error retrieving progress:', err);
            }
            runAutoQuestOnce().finally(() => {
                autoQuestRunning = false;
            });
        }
    }
});
    questTimerLink.appendChild(pauseBtn);

    initTimer();
}

    waitForElement('#boss-top-bar').then(attachQuestTimer).catch(console.error);

})();