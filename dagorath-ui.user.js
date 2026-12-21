// ==UserScript==
// @name         Dagorath-UI
// @namespace    http://tampermonkey.net/
// @version      5.2
// @updateURL    https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-ui.user.js
// @downloadURL  https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-ui.user.js
// @description  Guild sorting, auto PvP, PvP manual player skill, battle HUD, settings drawer, strategic attacks, merchant max, navigation, theme engine & more — 21 themes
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


(function() {
    'use strict';

    let matrixRainActive = false;
    let matrixRainIntervals = [];

    function startMatrixRain() {
        if (matrixRainActive) return;
        matrixRainActive = true;

        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*<>/\\|{}[]:;\"'=+-_^~.,?!¦ｦｧｨｩｪｫｬｭｮｯｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ".split("");
        const source = document.createElement("div");
        source.id = "matrix-source";
        source.style.cssText = "position:fixed;top:-1000px;left:-1000px;visibility:hidden;font:16px monospace;white-space:pre;";
        document.body.appendChild(source);

        for (let i = 0; i < 25; i++) {
            const span = document.createElement("span");
            span.textContent = chars[Math.random() * chars.length | 0];
            source.appendChild(span);
            source.appendChild(document.createTextNode("\n"));
        }

        const updateSource = setInterval(() => {
            const spans = source.querySelectorAll("span");
            spans.forEach(s => s.textContent = chars[Math.random() * chars.length | 0]);
        }, 50);
        matrixRainIntervals.push(updateSource);

        function createColumn() {
            const col = document.createElement("div");
            col.style.cssText = `position:fixed;top:-110%;left:${Math.random()*100}%;font:${14+Math.random()*10}px monospace;color:#0f0;pointer-events:none;z-index:99;white-space:pre;`;
            const spans = [];
            for (let i = 0; i < 20; i++) {
                const sp = document.createElement("span");
                sp.textContent = chars[Math.random() * chars.length | 0];
                if (i === 0) { sp.style.color = "#fff"; sp.style.textShadow = "0 0 8px #fff"; }
                col.appendChild(sp);
                col.appendChild(document.createTextNode("\n"));
                spans.push(sp);
            }
            document.body.appendChild(col);
            const updateCol = setInterval(() => spans.forEach(sp => sp.textContent = chars[Math.random() * chars.length | 0]), 80);
            col.animate([
                { top: "-110%", opacity: 1 },
                { top: "110%", opacity: 0 }
            ], {
                duration: 2000 + Math.random() * 4000,
                easing: "linear",
                fill: "forwards"
            }).onfinish = () => {
                clearInterval(updateCol);
                col.remove();
            };
            matrixRainIntervals.push(updateCol);
        }

        const spawnInterval = setInterval(createColumn, 300);
        matrixRainIntervals.push(spawnInterval);
        for (let i = 0; i < 7; i++) setTimeout(createColumn, i * 100);
    }

    function stopMatrixRain() {
        matrixRainActive = false;
        matrixRainIntervals.forEach(clearInterval);
        matrixRainIntervals = [];
        const source = document.getElementById("matrix-source");
        if (source) source.remove();
        document.querySelectorAll('div[style*="pointer-events:none"][style*="z-index:99"]').forEach(el => el.remove());
    }

    let nordActive = false;
    let nordIntervals = [];

    function startNordEffect() {
        if (nordActive) return;
        nordActive = true;

        function createFlake() {
            const flake = document.createElement('div');
            const size = 8 + Math.random() * 14;
            const startX = Math.random() * 100;
            const sway = (Math.random() - 0.5) * 6;
            flake.style.cssText = `position:fixed;top:-5%;left:${startX}%;font-size:${size}px;opacity:${0.3+Math.random()*0.5};pointer-events:none;z-index:99;`;
            flake.textContent = '❄️';
            document.body.appendChild(flake);
            flake.animate([
                { top:'-5%', left:`${startX}%`, transform:'rotate(0deg)' },
                { top:'50%',  left:`${startX + sway}%`, transform:`rotate(${Math.random()*180}deg)` },
                { top:'105%', left:`${startX + sway*2}%`, transform:`rotate(${Math.random()*360}deg)` }
            ], { duration: (6+Math.random()*6)*1000, easing:'ease-in-out', fill:'forwards' }).onfinish = () => flake.remove();
        }

        const spawn = setInterval(createFlake, 2000);
        nordIntervals.push(spawn);
    }

    function stopNordEffect() {
        nordActive = false;
        nordIntervals.forEach(clearInterval);
        nordIntervals = [];
        document.querySelectorAll('div').forEach(el => {
            if (el.textContent === '❄️') el.remove();
        });
    }

    let draculaActive = false;
    let draculaIntervals = [];

    function startDraculaEffect() {
        if (draculaActive) return;
        draculaActive = true;

        function createBat() {
            const bat = document.createElement('div');
            const size = 20 + Math.random() * 20;
            const startY = 5 + Math.random() * 85;
            const amplitude = 5 + Math.random() * 10;

            bat.style.cssText = `position:fixed;top:${startY}%;left:-10%;font-size:${size}px;opacity:${0.5+Math.random()*0.4};pointer-events:none;z-index:99;display:inline-block;`;
            bat.textContent = '🦇';
            document.body.appendChild(bat);

            bat.animate([
                { transform: 'scaleX(-1) scaleY(1)' },
                { transform: 'scaleX(-1) scaleY(0.5)' },
                { transform: 'scaleX(-1) scaleY(1)' }
            ], { duration: 300 + Math.random() * 200, iterations: Infinity, easing: 'ease-in-out' });

            const steps = 10;
            const keyframes = Array.from({length: steps+1}, (_,i) => ({
                left: `${-10 + (120/steps)*i}%`,
                top: `${startY + Math.sin(i/steps * Math.PI * 2) * amplitude}%`
            }));

            bat.animate(keyframes, { duration:(4+Math.random()*5)*1000, easing:'linear', fill:'forwards' }).onfinish = () => bat.remove();
        }

        const spawn = setInterval(createBat, 3000);
        draculaIntervals.push(spawn);
    }

    function stopDraculaEffect() {
        draculaActive = false;
        draculaIntervals.forEach(clearInterval);
        draculaIntervals = [];
        document.querySelectorAll('div').forEach(el => {
            if (el.textContent.trim() === '🦇') el.remove();
        });
    }

    let darkActive = false;
    let darkStars = [];

    function startDarkEffect() {
        if (darkActive) return;
        darkActive = true;

        for (let i = 0; i < 60; i++) {
            const star = document.createElement('div');
            const size = 1 + Math.random() * 2.5;
            star.style.cssText = `position:fixed;top:${Math.random()*100}%;left:${Math.random()*100}%;width:${size}px;height:${size}px;background:white;border-radius:50%;pointer-events:none;z-index:99;opacity:0;`;
            document.body.appendChild(star);
            darkStars.push(star);
            star.animate([{opacity:0},{opacity:0.8+Math.random()*0.2},{opacity:0}], {
                duration: 1500 + Math.random() * 3000,
                delay: Math.random() * 4000,
                iterations: Infinity,
                easing:'ease-in-out'
            });
        }

        function shootingStar() {
            if (!darkActive) return;
            const s = document.createElement('div');
            const top = Math.random() * 60;
            const left = Math.random() * 80;
            s.style.cssText = `position:fixed;top:${top}%;left:${left}%;width:80px;height:1px;background:linear-gradient(90deg,white,transparent);pointer-events:none;z-index:99;opacity:0;transform:rotate(-30deg);`;
            document.body.appendChild(s);
            darkStars.push(s);
            s.animate([
                {opacity:0, transform:'rotate(-30deg) translateX(0)'},
                {opacity:1, transform:'rotate(-30deg) translateX(40px)'},
                {opacity:0, transform:'rotate(-30deg) translateX(100px)'}
            ], {duration:600, easing:'ease-out', fill:'forwards'}).onfinish = () => s.remove();
            setTimeout(shootingStar, 3000 + Math.random() * 7000);
        }
        setTimeout(shootingStar, 2000);
    }

    function stopDarkEffect() {
        darkActive = false;
        darkStars.forEach(star => star.remove());
        darkStars = [];
    }

    const themes = {
        default: {
            gold: '#FFD369', panelBg: 'rgba(20,22,30,0.90)', inputBg: '#1e1e2e', border: 'rgba(255,255,255,0.15)',
            text: '#ffffff', textMuted: '#9aa0be', success: '#7CFFB8', danger: '#ff8aa2', bossAlive: '#4cff91',
            bossDead: '#7fdfff', bossDeadTimer: '#ffa500',
            btnLootBg: 'radial-gradient(circle at 20% 30%, rgba(255,211,0,.35), transparent 28%), linear-gradient(135deg, #b8860b 0%, #ffd700 45%, #fff8dc 100%)',
            btnLootColor: '#1a1a1a',
            btnExtractBg: 'radial-gradient(circle at 20% 30%, rgba(183,148,255,.32), transparent 28%), linear-gradient(135deg, #1a0a2e 0%, #5b21b6 45%, #7c3aed 100%)',
            btnExtractColor: '#f6eeff', tierCommon: '#777', tierRare: '#2196f3', tierEpic: '#9c27b0', tierLegendary: '#ff9800',
            tierLegendaryGlow: '0 0 8px #ff9800', popupBg: '#2a2a3d', popupBorder: '#444', modalBg: '#1a1a2e',
            modalHeaderBg: '#111', monitorBg: 'rgba(10,11,18,0.97)', monitorText: '#c9cfe8', badgeOkBg: 'rgba(76,175,80,.2)',
            badgeOkColor: '#81c784', badgeErrBg: 'rgba(239,83,80,.2)', badgeErrColor: '#ef9a9a', dungeonTabActiveBorder: '#FFD369',
            buttonHoverBg: 'rgba(30,32,40,0.85)', buttonHoverBorder: 'rgba(255,255,255,0.3)', cyan: '#FFD369', violet: '#a855f7',
            blue: '#93c5fd', cardBg: '#24263a', modalBgDgt: '#1a1b25', textDgt: '#e6e8ff'
        },
        light: {
            gold: '#b8860b', panelBg: 'rgba(255,255,255,0.92)', inputBg: '#f0f0f0', border: 'rgba(0,0,0,0.15)',
            text: '#222', textMuted: '#555', success: '#2e7d32', danger: '#c62828', bossAlive: '#2e7d32', bossDead: '#1565c0',
            bossDeadTimer: '#e65100', btnLootBg: 'linear-gradient(135deg, #fdd835, #fbc02d)', btnLootColor: '#000',
            btnExtractBg: 'linear-gradient(135deg, #e1bee7, #8e24aa)', btnExtractColor: '#fff', tierCommon: '#757575',
            tierRare: '#1e88e5', tierEpic: '#8e24aa', tierLegendary: '#ef6c00', tierLegendaryGlow: '0 0 8px #ef6c00',
            popupBg: '#ffffff', popupBorder: '#ccc', modalBg: '#ffffff', modalHeaderBg: '#f5f5f5', monitorBg: 'rgba(255,255,255,0.95)',
            monitorText: '#333', badgeOkBg: '#e8f5e9', badgeOkColor: '#2e7d32', badgeErrBg: '#ffebee', badgeErrColor: '#c62828',
            dungeonTabActiveBorder: '#b8860b', buttonHoverBg: 'rgba(200,200,200,0.85)', buttonHoverBorder: 'rgba(0,0,0,0.3)',
            cyan: '#b8860b', violet: '#7c3aed', blue: '#2563eb', cardBg: '#f8fafc', modalBgDgt: '#ffffff', textDgt: '#1e293b'
        },
        violet: {
            gold: '#e0aaff', panelBg: 'rgba(30,20,40,0.92)', inputBg: '#2a1a3a', border: 'rgba(200,150,255,0.20)',
            text: '#f0e0ff', textMuted: '#b090d0', success: '#a0ffa0', danger: '#ff7070', bossAlive: '#a0ffa0',
            bossDead: '#9090ff', bossDeadTimer: '#ffaa00', btnLootBg: 'linear-gradient(135deg, #4a2060, #9a40d0)',
            btnLootColor: '#fff', btnExtractBg: 'linear-gradient(135deg, #2a1040, #6a20a0)', btnExtractColor: '#f0d0ff',
            tierCommon: '#707070', tierRare: '#60a0ff', tierEpic: '#b060ff', tierLegendary: '#ffa0ff', tierLegendaryGlow: '0 0 8px #ffa0ff',
            popupBg: '#2a1a3a', popupBorder: '#5a3a6a', modalBg: '#1a1025', modalHeaderBg: '#0d0815', monitorBg: 'rgba(20,10,30,0.97)',
            monitorText: '#d0c0e0', badgeOkBg: 'rgba(100,255,100,.2)', badgeOkColor: '#a0ffa0', badgeErrBg: 'rgba(255,100,100,.2)',
            badgeErrColor: '#ff7070', dungeonTabActiveBorder: '#e0aaff', buttonHoverBg: 'rgba(40,30,60,0.85)',
            buttonHoverBorder: 'rgba(200,150,255,0.3)', cyan: '#e0aaff', violet: '#c084fc', blue: '#818cf8', cardBg: '#3b3054',
            modalBgDgt: '#2d1b3a', textDgt: '#f0e0ff'
        },
        Autumn: {
            gold: '#d4a017', panelBg: 'rgba(40,25,15,0.92)', inputBg: '#2f1f10', border: 'rgba(200,150,80,0.25)',
            text: '#ffeedd', textMuted: '#c0a080', success: '#8bc34a', danger: '#e53935', bossAlive: '#8bc34a',
            bossDead: '#ff7043', bossDeadTimer: '#ffb74d', btnLootBg: 'linear-gradient(135deg, #5d3a1a, #b87333)',
            btnLootColor: '#fff', btnExtractBg: 'linear-gradient(135deg, #4a2020, #9e4242)', btnExtractColor: '#ffe0d0',
            tierCommon: '#6b6b6b', tierRare: '#4caf50', tierEpic: '#e040fb', tierLegendary: '#ff8f00',
            tierLegendaryGlow: '0 0 8px #ff8f00', popupBg: '#2a1a0a', popupBorder: '#5a3a2a', modalBg: '#1f1408',
            modalHeaderBg: '#0f0a04', monitorBg: 'rgba(20,12,6,0.97)', monitorText: '#e0c8a0', badgeOkBg: 'rgba(139,195,74,.2)',
            badgeOkColor: '#8bc34a', badgeErrBg: 'rgba(229,57,53,.2)', badgeErrColor: '#e53935', dungeonTabActiveBorder: '#d4a017',
            buttonHoverBg: 'rgba(50,30,20,0.85)', buttonHoverBorder: 'rgba(200,150,80,0.4)', cyan: '#d4a017', violet: '#a78bfa',
            blue: '#60a5fa', cardBg: '#3e2a1a', modalBgDgt: '#2a1a0a', textDgt: '#ffeedd'
        },
        matrix: {
            gold: '#00ff41', panelBg: 'rgba(0,8,0,0.92)', inputBg: '#0a0f0a', border: 'rgba(0,255,65,0.20)',
            text: '#00cc33', textMuted: '#008022', success: '#00ff41', danger: '#ff0040', bossAlive: '#00ff41',
            bossDead: '#006622', bossDeadTimer: '#80ff80', btnLootBg: 'linear-gradient(135deg, #003300, #00cc33)',
            btnLootColor: '#000', btnExtractBg: 'linear-gradient(135deg, #0a0020, #330066)', btnExtractColor: '#aa88ff',
            tierCommon: '#336633', tierRare: '#00cc33', tierEpic: '#9933ff', tierLegendary: '#00ff41', tierLegendaryGlow: '0 0 8px #00ff41',
            popupBg: '#0a0f0a', popupBorder: '#00ff41', modalBg: '#020802', modalHeaderBg: '#010401', monitorBg: 'rgba(0,5,0,0.97)',
            monitorText: '#00cc33', badgeOkBg: 'rgba(0,255,65,.2)', badgeOkColor: '#00ff41', badgeErrBg: 'rgba(255,0,64,.2)',
            badgeErrColor: '#ff0040', dungeonTabActiveBorder: '#00ff41', buttonHoverBg: 'rgba(0,20,0,0.85)',
            buttonHoverBorder: 'rgba(0,255,65,0.4)', cyan: '#00ff41', violet: '#ff00ff', blue: '#00ccff', cardBg: '#0a1a0a',
            modalBgDgt: '#051005', textDgt: '#00ff41'
        },
        neon: {
            gold: '#FF00FF', panelBg: 'rgba(5, 5, 20, 0.92)', inputBg: '#0a0a20', border: 'rgba(0, 255, 255, 0.35)',
            text: '#00FFFF', textMuted: '#FF00FF', success: '#00FF41', danger: '#FF0040', bossAlive: '#00FF41',
            bossDead: '#0080FF', bossDeadTimer: '#FFEA00', btnLootBg: 'linear-gradient(135deg, #FF00FF, #00FFFF)',
            btnLootColor: '#000', btnExtractBg: 'linear-gradient(135deg, #AA00FF, #0080FF)', btnExtractColor: '#fff',
            tierCommon: '#555555', tierRare: '#00FFFF', tierEpic: '#FF00FF', tierLegendary: '#FFFF00',
            tierLegendaryGlow: '0 0 8px #FFFF00', popupBg: '#0a0a20', popupBorder: '#FF00FF', modalBg: '#050510',
            modalHeaderBg: '#000005', monitorBg: 'rgba(0, 0, 15, 0.97)', monitorText: '#00FFFF', badgeOkBg: 'rgba(0,255,65,.25)',
            badgeOkColor: '#00FF41', badgeErrBg: 'rgba(255,0,64,.25)', badgeErrColor: '#FF0040', dungeonTabActiveBorder: '#FF00FF',
            buttonHoverBg: 'rgba(30, 0, 50, 0.85)', buttonHoverBorder: 'rgba(255, 0, 255, 0.6)', cyan: '#FF00FF', violet: '#FF00FF',
            blue: '#0080FF', cardBg: '#0a0a20', modalBgDgt: '#050510', textDgt: '#00FFFF'
        },
        dracula: {
            gold: '#f1fa8c', panelBg: 'rgba(40, 42, 54, 0.94)', inputBg: '#282a36', border: 'rgba(189, 147, 249, 0.25)',
            text: '#f8f8f2', textMuted: '#6272a4', success: '#50fa7b', danger: '#ff5555', bossAlive: '#50fa7b',
            bossDead: '#8be9fd', bossDeadTimer: '#ffb86c', btnLootBg: 'linear-gradient(135deg, #bd93f9, #ff79c6)',
            btnLootColor: '#282a36', btnExtractBg: 'linear-gradient(135deg, #6272a4, #8be9fd)', btnExtractColor: '#f8f8f2',
            tierCommon: '#6272a4', tierRare: '#8be9fd', tierEpic: '#bd93f9', tierLegendary: '#f1fa8c',
            tierLegendaryGlow: '0 0 8px #f1fa8c', popupBg: '#282a36', popupBorder: '#44475a', modalBg: '#1e1f29',
            modalHeaderBg: '#181920', monitorBg: 'rgba(40, 42, 54, 0.97)', monitorText: '#f8f8f2', badgeOkBg: 'rgba(80, 250, 123, 0.2)',
            badgeOkColor: '#50fa7b', badgeErrBg: 'rgba(255, 85, 85, 0.2)', badgeErrColor: '#ff5555', dungeonTabActiveBorder: '#bd93f9',
            buttonHoverBg: 'rgba(68, 71, 90, 0.85)', buttonHoverBorder: 'rgba(189, 147, 249, 0.5)', cyan: '#f1fa8c',
            violet: '#bd93f9', blue: '#6272a4', cardBg: '#44475a', modalBgDgt: '#282a36', textDgt: '#f8f8f2'
        },
        dark: {
            gold: '#ffd769', panelBg: 'rgba(26,26,46,0.90)', inputBg: '#1a1a2e', border: 'rgba(42,47,74,0.8)',
            text: '#e8e8ee', textMuted: '#b8b8cc', success: '#51cf66', danger: '#ff6b6b', bossAlive: '#51cf66',
            bossDead: '#9bd3ff', bossDeadTimer: '#ffc078',
            btnLootBg: 'linear-gradient(135deg, #ffd769, #ffb300)', btnLootColor: '#1a1a2e',
            btnExtractBg: 'linear-gradient(135deg, #2a2f4a, #74c0fc)', btnExtractColor: '#e8e8ee',
            tierCommon: '#777', tierRare: '#74c0fc', tierEpic: '#9b59b6', tierLegendary: '#ffd769',
            tierLegendaryGlow: '0 0 8px #ffd769', popupBg: '#1a1a2e', popupBorder: '#2a2f4a', modalBg: '#16213e',
            modalHeaderBg: '#0f0f1e', monitorBg: 'rgba(15,15,30,0.97)', monitorText: '#e8e8ee',
            badgeOkBg: 'rgba(81,207,102,.2)', badgeOkColor: '#51cf66', badgeErrBg: 'rgba(255,107,107,.2)',
            badgeErrColor: '#ff6b6b', dungeonTabActiveBorder: '#ffd769', buttonHoverBg: 'rgba(26,26,46,0.85)',
            buttonHoverBorder: 'rgba(116,192,252,0.3)', cyan: '#9bd3ff', violet: '#74c0fc', blue: '#4dabf7',
            cardBg: '#16213e', modalBgDgt: '#1a1a2e', textDgt: '#e8e8ee'
        },
        midnight: {
            gold: '#82b1ff', panelBg: 'rgba(15,20,25,0.92)', inputBg: '#0f1419', border: 'rgba(31,41,55,0.9)',
            text: '#e3e8f0', textMuted: '#a8b4c8', success: '#26c6da', danger: '#ef5350', bossAlive: '#26c6da',
            bossDead: '#40c4ff', bossDeadTimer: '#ffb74d',
            btnLootBg: 'linear-gradient(135deg, #1a2332, #82b1ff)', btnLootColor: '#0f1419',
            btnExtractBg: 'linear-gradient(135deg, #0a0d12, #5c6bc0)', btnExtractColor: '#e3e8f0',
            tierCommon: '#607d8b', tierRare: '#40c4ff', tierEpic: '#5c6bc0', tierLegendary: '#82b1ff',
            tierLegendaryGlow: '0 0 8px #82b1ff', popupBg: '#0f1419', popupBorder: '#1f2937', modalBg: '#1a2332',
            modalHeaderBg: '#0a0d12', monitorBg: 'rgba(10,13,18,0.97)', monitorText: '#e3e8f0',
            badgeOkBg: 'rgba(38,198,218,.2)', badgeOkColor: '#26c6da', badgeErrBg: 'rgba(239,83,80,.2)',
            badgeErrColor: '#ef5350', dungeonTabActiveBorder: '#82b1ff', buttonHoverBg: 'rgba(15,20,25,0.85)',
            buttonHoverBorder: 'rgba(64,196,255,0.3)', cyan: '#40c4ff', violet: '#5c6bc0', blue: '#29b6f6',
            cardBg: '#1a2332', modalBgDgt: '#0f1419', textDgt: '#e3e8f0'
        },
        ocean: {
            gold: '#26c6da', panelBg: 'rgba(13,31,45,0.88)', inputBg: '#0d1f2d', border: 'rgba(30,77,95,0.9)',
            text: '#e0f7ff', textMuted: '#84d8f5', success: '#1de9b6', danger: '#ff5252', bossAlive: '#1de9b6',
            bossDead: '#4dd0e1', bossDeadTimer: '#ffab40',
            btnLootBg: 'linear-gradient(135deg, #1a3547, #26c6da)', btnLootColor: '#071820',
            btnExtractBg: 'linear-gradient(135deg, #071820, #00acc1)', btnExtractColor: '#e0f7ff',
            tierCommon: '#607d8b', tierRare: '#4dd0e1', tierEpic: '#00acc1', tierLegendary: '#26c6da',
            tierLegendaryGlow: '0 0 8px #26c6da', popupBg: '#0d1f2d', popupBorder: '#1e4d5f', modalBg: '#1a3547',
            modalHeaderBg: '#071820', monitorBg: 'rgba(7,24,32,0.97)', monitorText: '#e0f7ff',
            badgeOkBg: 'rgba(29,233,182,.2)', badgeOkColor: '#1de9b6', badgeErrBg: 'rgba(255,82,82,.2)',
            badgeErrColor: '#ff5252', dungeonTabActiveBorder: '#26c6da', buttonHoverBg: 'rgba(13,31,45,0.85)',
            buttonHoverBorder: 'rgba(77,208,225,0.3)', cyan: '#18ffff', violet: '#00acc1', blue: '#4dd0e1',
            cardBg: '#1a3547', modalBgDgt: '#0d1f2d', textDgt: '#e0f7ff'
        },
        forest: {
            gold: '#69f0ae', panelBg: 'rgba(15,30,21,0.90)', inputBg: '#0f1e15', border: 'rgba(45,74,55,0.9)',
            text: '#e8f5ec', textMuted: '#a5d6b1', success: '#00c853', danger: '#ff7043', bossAlive: '#00c853',
            bossDead: '#66bb6a', bossDeadTimer: '#ffca28',
            btnLootBg: 'linear-gradient(135deg, #1a3526, #69f0ae)', btnLootColor: '#0a140d',
            btnExtractBg: 'linear-gradient(135deg, #0a140d, #00e676)', btnExtractColor: '#e8f5ec',
            tierCommon: '#558b2f', tierRare: '#66bb6a', tierEpic: '#00e676', tierLegendary: '#69f0ae',
            tierLegendaryGlow: '0 0 8px #69f0ae', popupBg: '#0f1e15', popupBorder: '#2d4a37', modalBg: '#1a3526',
            modalHeaderBg: '#0a140d', monitorBg: 'rgba(10,20,13,0.97)', monitorText: '#e8f5ec',
            badgeOkBg: 'rgba(0,200,83,.2)', badgeOkColor: '#00c853', badgeErrBg: 'rgba(255,112,67,.2)',
            badgeErrColor: '#ff7043', dungeonTabActiveBorder: '#69f0ae', buttonHoverBg: 'rgba(15,30,21,0.85)',
            buttonHoverBorder: 'rgba(105,240,174,0.3)', cyan: '#64b5f6', violet: '#00e676', blue: '#69f0ae',
            cardBg: '#1a3526', modalBgDgt: '#0f1e15', textDgt: '#e8f5ec'
        },
        gold: {
            gold: '#ffd740', panelBg: 'rgba(31,24,16,0.90)', inputBg: '#1f1810', border: 'rgba(74,61,32,0.9)',
            text: '#fff9e6', textMuted: '#ffe082', success: '#aed581', danger: '#ff6f00', bossAlive: '#aed581',
            bossDead: '#ffc107', bossDeadTimer: '#ff9800',
            btnLootBg: 'linear-gradient(135deg, #332a1a, #ffd740)', btnLootColor: '#14100a',
            btnExtractBg: 'linear-gradient(135deg, #14100a, #ffb300)', btnExtractColor: '#fff9e6',
            tierCommon: '#8d6e63', tierRare: '#ffc107', tierEpic: '#ffb300', tierLegendary: '#ffd740',
            tierLegendaryGlow: '0 0 8px #ffd740', popupBg: '#1f1810', popupBorder: '#4a3d20', modalBg: '#332a1a',
            modalHeaderBg: '#14100a', monitorBg: 'rgba(20,16,10,0.97)', monitorText: '#fff9e6',
            badgeOkBg: 'rgba(174,213,129,.2)', badgeOkColor: '#aed581', badgeErrBg: 'rgba(255,111,0,.2)',
            badgeErrColor: '#ff6f00', dungeonTabActiveBorder: '#ffd740', buttonHoverBg: 'rgba(31,24,16,0.85)',
            buttonHoverBorder: 'rgba(255,215,64,0.4)', cyan: '#90caf9', violet: '#ffb300', blue: '#ffc107',
            cardBg: '#332a1a', modalBgDgt: '#1f1810', textDgt: '#fff9e6'
        },
        tokyo: {
            gold: '#7aa2f7', panelBg: 'rgba(26,27,38,0.92)', inputBg: '#1a1b26', border: 'rgba(41,46,66,0.9)',
            text: '#c0caf5', textMuted: '#9aa5ce', success: '#9ece6a', danger: '#f7768e', bossAlive: '#9ece6a',
            bossDead: '#2ac3de', bossDeadTimer: '#e0af68',
            btnLootBg: 'linear-gradient(135deg, #24283b, #7aa2f7)', btnLootColor: '#1a1b26',
            btnExtractBg: 'linear-gradient(135deg, #16161e, #bb9af7)', btnExtractColor: '#c0caf5',
            tierCommon: '#565f89', tierRare: '#2ac3de', tierEpic: '#bb9af7', tierLegendary: '#7aa2f7',
            tierLegendaryGlow: '0 0 8px #7aa2f7', popupBg: '#1a1b26', popupBorder: '#292e42', modalBg: '#24283b',
            modalHeaderBg: '#16161e', monitorBg: 'rgba(22,22,30,0.97)', monitorText: '#c0caf5',
            badgeOkBg: 'rgba(158,206,106,.2)', badgeOkColor: '#9ece6a', badgeErrBg: 'rgba(247,118,142,.2)',
            badgeErrColor: '#f7768e', dungeonTabActiveBorder: '#7aa2f7', buttonHoverBg: 'rgba(26,27,38,0.85)',
            buttonHoverBorder: 'rgba(122,162,247,0.3)', cyan: '#7dcfff', violet: '#bb9af7', blue: '#2ac3de',
            cardBg: '#24283b', modalBgDgt: '#1a1b26', textDgt: '#c0caf5'
        },
        monokai: {
            gold: '#ffd866', panelBg: 'rgba(30,30,30,0.92)', inputBg: '#1e1e1e', border: 'rgba(66,63,66,0.9)',
            text: '#fcfcfa', textMuted: '#939293', success: '#a9dc76', danger: '#ff6188', bossAlive: '#a9dc76',
            bossDead: '#78dce8', bossDeadTimer: '#fc9867',
            btnLootBg: 'linear-gradient(135deg, #2d2a2e, #ffd866)', btnLootColor: '#1e1e1e',
            btnExtractBg: 'linear-gradient(135deg, #151515, #ff6188)', btnExtractColor: '#fcfcfa',
            tierCommon: '#727072', tierRare: '#78dce8', tierEpic: '#ab9df2', tierLegendary: '#ffd866',
            tierLegendaryGlow: '0 0 8px #ffd866', popupBg: '#1e1e1e', popupBorder: '#423f42', modalBg: '#2d2a2e',
            modalHeaderBg: '#151515', monitorBg: 'rgba(21,21,21,0.97)', monitorText: '#fcfcfa',
            badgeOkBg: 'rgba(169,220,118,.2)', badgeOkColor: '#a9dc76', badgeErrBg: 'rgba(255,97,136,.2)',
            badgeErrColor: '#ff6188', dungeonTabActiveBorder: '#ffd866', buttonHoverBg: 'rgba(30,30,30,0.85)',
            buttonHoverBorder: 'rgba(255,216,102,0.3)', cyan: '#78dce8', violet: '#ab9df2', blue: '#78dce8',
            cardBg: '#2d2a2e', modalBgDgt: '#1e1e1e', textDgt: '#fcfcfa'
        },
        nord: {
            gold: '#88c0d0', panelBg: 'rgba(46,52,64,0.90)', inputBg: '#2e3440', border: 'rgba(76,86,106,0.9)',
            text: '#eceff4', textMuted: '#d8dee9', success: '#a3be8c', danger: '#bf616a', bossAlive: '#a3be8c',
            bossDead: '#8fbcbb', bossDeadTimer: '#ebcb8b',
            btnLootBg: 'linear-gradient(135deg, #3b4252, #88c0d0)', btnLootColor: '#2e3440',
            btnExtractBg: 'linear-gradient(135deg, #242933, #5e81ac)', btnExtractColor: '#eceff4',
            tierCommon: '#4c566a', tierRare: '#81a1c1', tierEpic: '#5e81ac', tierLegendary: '#88c0d0',
            tierLegendaryGlow: '0 0 8px #88c0d0', popupBg: '#2e3440', popupBorder: '#4c566a', modalBg: '#3b4252',
            modalHeaderBg: '#242933', monitorBg: 'rgba(36,41,51,0.97)', monitorText: '#eceff4',
            badgeOkBg: 'rgba(163,190,140,.2)', badgeOkColor: '#a3be8c', badgeErrBg: 'rgba(191,97,106,.2)',
            badgeErrColor: '#bf616a', dungeonTabActiveBorder: '#88c0d0', buttonHoverBg: 'rgba(59,66,82,0.85)',
            buttonHoverBorder: 'rgba(136,192,208,0.3)', cyan: '#8fbcbb', violet: '#b48ead', blue: '#81a1c1',
            cardBg: '#3b4252', modalBgDgt: '#2e3440', textDgt: '#eceff4'
        },
        catppuccin: {
            gold: '#cba6f7', panelBg: 'rgba(30,30,46,0.92)', inputBg: '#1e1e2e', border: 'rgba(49,50,68,0.9)',
            text: '#cdd6f4', textMuted: '#a6adc8', success: '#a6e3a1', danger: '#f38ba8', bossAlive: '#a6e3a1',
            bossDead: '#89dceb', bossDeadTimer: '#fab387',
            btnLootBg: 'linear-gradient(135deg, #313244, #cba6f7)', btnLootColor: '#1e1e2e',
            btnExtractBg: 'linear-gradient(135deg, #181825, #89b4fa)', btnExtractColor: '#cdd6f4',
            tierCommon: '#585b70', tierRare: '#89b4fa', tierEpic: '#cba6f7', tierLegendary: '#f9e2af',
            tierLegendaryGlow: '0 0 8px #f9e2af', popupBg: '#1e1e2e', popupBorder: '#313244', modalBg: '#181825',
            modalHeaderBg: '#11111b', monitorBg: 'rgba(17,17,27,0.97)', monitorText: '#cdd6f4',
            badgeOkBg: 'rgba(166,227,161,.2)', badgeOkColor: '#a6e3a1', badgeErrBg: 'rgba(243,139,168,.2)',
            badgeErrColor: '#f38ba8', dungeonTabActiveBorder: '#cba6f7', buttonHoverBg: 'rgba(49,50,68,0.85)',
            buttonHoverBorder: 'rgba(203,166,247,0.3)', cyan: '#89dceb', violet: '#cba6f7', blue: '#89b4fa',
            cardBg: '#313244', modalBgDgt: '#1e1e2e', textDgt: '#cdd6f4'
        },
        gruvbox: {
            gold: '#fabd2f', panelBg: 'rgba(40,40,40,0.92)', inputBg: '#282828', border: 'rgba(80,73,69,0.9)',
            text: '#ebdbb2', textMuted: '#a89984', success: '#b8bb26', danger: '#fb4934', bossAlive: '#b8bb26',
            bossDead: '#83a598', bossDeadTimer: '#fe8019',
            btnLootBg: 'linear-gradient(135deg, #3c3836, #fabd2f)', btnLootColor: '#282828',
            btnExtractBg: 'linear-gradient(135deg, #1d2021, #458588)', btnExtractColor: '#ebdbb2',
            tierCommon: '#928374', tierRare: '#83a598', tierEpic: '#d3869b', tierLegendary: '#fabd2f',
            tierLegendaryGlow: '0 0 8px #fabd2f', popupBg: '#282828', popupBorder: '#504945', modalBg: '#3c3836',
            modalHeaderBg: '#1d2021', monitorBg: 'rgba(29,32,33,0.97)', monitorText: '#ebdbb2',
            badgeOkBg: 'rgba(184,187,38,.2)', badgeOkColor: '#b8bb26', badgeErrBg: 'rgba(251,73,52,.2)',
            badgeErrColor: '#fb4934', dungeonTabActiveBorder: '#fabd2f', buttonHoverBg: 'rgba(60,56,54,0.85)',
            buttonHoverBorder: 'rgba(250,189,47,0.4)', cyan: '#8ec07c', violet: '#d3869b', blue: '#83a598',
            cardBg: '#3c3836', modalBgDgt: '#282828', textDgt: '#ebdbb2'
        },
        rosepine: {
            gold: '#ebbcba', panelBg: 'rgba(25,23,36,0.92)', inputBg: '#191724', border: 'rgba(38,35,58,0.9)',
            text: '#e0def4', textMuted: '#908caa', success: '#31748f', danger: '#eb6f92', bossAlive: '#9ccfd8',
            bossDead: '#c4a7e7', bossDeadTimer: '#f6c177',
            btnLootBg: 'linear-gradient(135deg, #26233a, #ebbcba)', btnLootColor: '#191724',
            btnExtractBg: 'linear-gradient(135deg, #1f1d2e, #c4a7e7)', btnExtractColor: '#e0def4',
            tierCommon: '#6e6a86', tierRare: '#9ccfd8', tierEpic: '#c4a7e7', tierLegendary: '#ebbcba',
            tierLegendaryGlow: '0 0 8px #ebbcba', popupBg: '#191724', popupBorder: '#26233a', modalBg: '#1f1d2e',
            modalHeaderBg: '#16141f', monitorBg: 'rgba(22,20,31,0.97)', monitorText: '#e0def4',
            badgeOkBg: 'rgba(49,116,143,.2)', badgeOkColor: '#9ccfd8', badgeErrBg: 'rgba(235,111,146,.2)',
            badgeErrColor: '#eb6f92', dungeonTabActiveBorder: '#ebbcba', buttonHoverBg: 'rgba(38,35,58,0.85)',
            buttonHoverBorder: 'rgba(235,188,186,0.3)', cyan: '#9ccfd8', violet: '#c4a7e7', blue: '#31748f',
            cardBg: '#26233a', modalBgDgt: '#191724', textDgt: '#e0def4'
        },
        solarized: {
            gold: '#b58900', panelBg: 'rgba(0,43,54,0.92)', inputBg: '#002b36', border: 'rgba(7,54,66,0.9)',
            text: '#839496', textMuted: '#586e75', success: '#859900', danger: '#dc322f', bossAlive: '#859900',
            bossDead: '#2aa198', bossDeadTimer: '#cb4b16',
            btnLootBg: 'linear-gradient(135deg, #073642, #b58900)', btnLootColor: '#002b36',
            btnExtractBg: 'linear-gradient(135deg, #002b36, #268bd2)', btnExtractColor: '#fdf6e3',
            tierCommon: '#586e75', tierRare: '#268bd2', tierEpic: '#6c71c4', tierLegendary: '#b58900',
            tierLegendaryGlow: '0 0 8px #b58900', popupBg: '#002b36', popupBorder: '#073642', modalBg: '#073642',
            modalHeaderBg: '#001e26', monitorBg: 'rgba(0,30,38,0.97)', monitorText: '#839496',
            badgeOkBg: 'rgba(133,153,0,.2)', badgeOkColor: '#859900', badgeErrBg: 'rgba(220,50,47,.2)',
            badgeErrColor: '#dc322f', dungeonTabActiveBorder: '#b58900', buttonHoverBg: 'rgba(7,54,66,0.85)',
            buttonHoverBorder: 'rgba(181,137,0,0.4)', cyan: '#2aa198', violet: '#6c71c4', blue: '#268bd2',
            cardBg: '#073642', modalBgDgt: '#002b36', textDgt: '#839496'
        },
        everforest: {
            gold: '#dbbc7f', panelBg: 'rgba(35,43,43,0.92)', inputBg: '#232b2b', border: 'rgba(52,65,65,0.9)',
            text: '#d3c6aa', textMuted: '#9da9a0', success: '#a7c080', danger: '#e67e80', bossAlive: '#a7c080',
            bossDead: '#7fbbb3', bossDeadTimer: '#e69875',
            btnLootBg: 'linear-gradient(135deg, #344141, #dbbc7f)', btnLootColor: '#232b2b',
            btnExtractBg: 'linear-gradient(135deg, #1e2626, #7fbbb3)', btnExtractColor: '#d3c6aa',
            tierCommon: '#5c6a72', tierRare: '#7fbbb3', tierEpic: '#d699b6', tierLegendary: '#dbbc7f',
            tierLegendaryGlow: '0 0 8px #dbbc7f', popupBg: '#232b2b', popupBorder: '#344141', modalBg: '#2d383a',
            modalHeaderBg: '#1e2626', monitorBg: 'rgba(30,38,38,0.97)', monitorText: '#d3c6aa',
            badgeOkBg: 'rgba(167,192,128,.2)', badgeOkColor: '#a7c080', badgeErrBg: 'rgba(230,126,128,.2)',
            badgeErrColor: '#e67e80', dungeonTabActiveBorder: '#dbbc7f', buttonHoverBg: 'rgba(52,65,65,0.85)',
            buttonHoverBorder: 'rgba(219,188,127,0.3)', cyan: '#83c092', violet: '#d699b6', blue: '#7fbbb3',
            cardBg: '#2d383a', modalBgDgt: '#232b2b', textDgt: '#d3c6aa'
        },
        onedark: {
            gold: '#e5c07b', panelBg: 'rgba(40,44,52,0.92)', inputBg: '#282c34', border: 'rgba(62,68,81,0.9)',
            text: '#abb2bf', textMuted: '#5c6370', success: '#98c379', danger: '#e06c75', bossAlive: '#98c379',
            bossDead: '#56b6c2', bossDeadTimer: '#d19a66',
            btnLootBg: 'linear-gradient(135deg, #3e4451, #e5c07b)', btnLootColor: '#282c34',
            btnExtractBg: 'linear-gradient(135deg, #21252b, #61afef)', btnExtractColor: '#abb2bf',
            tierCommon: '#5c6370', tierRare: '#61afef', tierEpic: '#c678dd', tierLegendary: '#e5c07b',
            tierLegendaryGlow: '0 0 8px #e5c07b', popupBg: '#282c34', popupBorder: '#3e4451', modalBg: '#21252b',
            modalHeaderBg: '#181a1f', monitorBg: 'rgba(24,26,31,0.97)', monitorText: '#abb2bf',
            badgeOkBg: 'rgba(152,195,121,.2)', badgeOkColor: '#98c379', badgeErrBg: 'rgba(224,108,117,.2)',
            badgeErrColor: '#e06c75', dungeonTabActiveBorder: '#e5c07b', buttonHoverBg: 'rgba(62,68,81,0.85)',
            buttonHoverBorder: 'rgba(229,192,123,0.3)', cyan: '#56b6c2', violet: '#c678dd', blue: '#61afef',
            cardBg: '#3e4451', modalBgDgt: '#282c34', textDgt: '#abb2bf'
        }
    };

    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    let currentStamina = 0;
    let potionsStaminaUsed = 0;
	let potionsHpUsed = 0;
    let fullStaminaPotionId = 1;
	let largeStaminaPotionId = 2;
	let fullHpPotionId = null;
    let staminaRefillsUsed = 0;
    let maxStaminaRefills = 0;
    let safeStaminaThreshold = 5;
    let useLargeStaminaPotion = true;
    let useFullStaminaPotion = true;

    async function autoUpdatePotionIds() {
        try {
            const resp = await fetch('/inventory.php', { credentials: 'same-origin' });
            const html = await resp.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');
            doc.querySelectorAll('.potion-card').forEach(card => {
                const name = card.querySelector('.potion-name span')?.textContent.trim();
                const invId = parseInt(card.dataset.invId, 10);
                if (!invId || isNaN(invId)) return;
                if (name === 'Full Stamina Potion') fullStaminaPotionId = invId;
                else if (name === 'Large Stamina Potion') largeStaminaPotionId = invId;
                else if (name === 'Full Hp Potion') fullHpPotionId = invId;
            });
        } catch (e) {}
    }
	async function reviveWithHpPotion() {
    	if (!fullHpPotionId) {
        	console.warn('[Dagorath UI] Full HP Potion ID unknown, resurrection impossible.');
        	return false;
    	}
    	console.log('[Dagorath UI] ☠️ Death detected, using Full HP Potion...');
    	try {
        	const fd = new FormData();
        	fd.append('inv_id', fullHpPotionId);
        	const resp = await fetch('/user_heal_potion.php', {
            	method: 'POST',
            	body: fd,
            	credentials: 'same-origin'
        	});
        	const text = await resp.text();
        	if (text.includes('Item not found')) {
            	console.warn('[Dagorath UI] Full HP Potion depleted or not found.');
            	return false;
        	}
            try {
            	const data = JSON.parse(text);
            	if (data && data.status === 'error') {
                console.warn('[Dagorath UI] Error using the potion:', data.message || text);
                	return false;
            	}
        	} catch (e) {}
        	console.log('[Dagorath UI] ✅ Full HP Potion used, waiting 2s...');
            potionsHpUsed++;
        	await sleep(2000);
        	return true;
    	} catch (e) {
        	console.error('[Dagorath UI] Error during resurrection:', e);
        	return false;
    	}
	}

    async function getPlayerStamina() {
        const el = document.getElementById('stamina_span');
        if (el) {
            const val = parseInt(el.textContent.replace(/\D/g, ''), 10);
            if (val > 0) return val;
        }
        try {
            const resp = await fetch('/active_wave.php?gate=3&wave=3', { credentials: 'same-origin' });
            const html = await resp.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const stamEl = doc.getElementById('stamina_span');
            return stamEl ? parseInt(stamEl.textContent.replace(/\D/g, ''), 10) : 0;
        } catch {
            return 0;
        }
    }

    async function useStaminaPotion(invId, label) {
    try {
        const fd = new FormData();
        fd.append('inv_id', invId);
        const resp = await fetch('/use_item.php', { method: 'POST', body: fd, credentials: 'same-origin' });
        const text = await resp.text();
        if (text.includes('Item not found')) {
            console.warn(`[Dagorath UI] ${label} stamina potion not found or exhausted.`);
            return false;
        }
        try {
            const data = JSON.parse(text);
            if (data && typeof data.stamina === 'number') {
                console.log(`[Dagorath UI] ✅ ${label} stamina potion used, new stamina: ${data.stamina}`);
                return data.stamina;
            }
        } catch (e) {}
        console.log(`[Dagorath UI] ✅ ${label} stamina potion used successfully.`);
        return true;
    } catch {
        console.error(`[Dagorath UI] Network error while using ${label} stamina potion.`);
        return false;
    }
}

    async function refillStaminaIfNeeded() {
    if (!useLargeStaminaPotion && !useFullStaminaPotion) return false;
    if (maxStaminaRefills > 0 && staminaRefillsUsed >= maxStaminaRefills) return false;

    let staminaAfter = false;
    if (useLargeStaminaPotion) {
        staminaAfter = await useStaminaPotion(largeStaminaPotionId, 'Large');
    }
    if (!staminaAfter && useFullStaminaPotion) {
        staminaAfter = await useStaminaPotion(fullStaminaPotionId, 'Full');
    }

    if (staminaAfter) {
        staminaRefillsUsed++;
        potionsStaminaUsed++;
        if (typeof staminaAfter === 'number') {
            currentStamina = staminaAfter;
        } else {
            currentStamina = await getPlayerStamina();
        }
        return true;
    }
    return false;
}

    function waitForElement(selector, timeout = 15000) {
        return new Promise((resolve, reject) => {
            const interval = 300;
            let time = 0;
            const timer = setInterval(() => {
                const el = document.querySelector(selector);
                if (el) { clearInterval(timer); resolve(el); }
                time += interval;
                if (time >= timeout) { clearInterval(timer); reject('Timeout: ' + selector); }
            }, interval);
        });
    }

    function waitForElCb(selector, callback, timeout = 10000) {
        const start = Date.now();
        const check = () => {
            const el = document.querySelector(selector);
            if (el) { callback(el); return; }
            if (Date.now() - start > timeout) return;
            requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
    }

    function addGlobalStyle(css, styleId) {
        if (styleId && document.getElementById(styleId)) return;
        const style = document.createElement('style');
        if (styleId) style.id = styleId;
        style.textContent = css;
        document.head.appendChild(style);
    }

    const Storage = {
        get(key, fallback = null) {
            try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fallback; }
            catch { return fallback; }
        },
        set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
    };

    let currentTheme = Storage.get('dagorath_theme', 'default');

    function applyTheme(themeName) {
        const theme = themes[themeName] || themes.default;
        currentTheme = themeName;
        Storage.set('dagorath_theme', themeName);

        let varStyle = document.getElementById('dagorath-theme-vars');
        if (!varStyle) {
            varStyle = document.createElement('style');
            varStyle.id = 'dagorath-theme-vars';
            document.head.appendChild(varStyle);
        }
        varStyle.textContent = `:root {
            --dag-gold: ${theme.gold}; --dag-panel-bg: ${theme.panelBg}; --dag-input-bg: ${theme.inputBg};
            --dag-border: ${theme.border}; --dag-text: ${theme.text}; --dag-text-muted: ${theme.textMuted};
            --dag-success: ${theme.success}; --dag-danger: ${theme.danger}; --dag-boss-alive: ${theme.bossAlive};
            --dag-boss-dead: ${theme.bossDead}; --dag-boss-dead-timer: ${theme.bossDeadTimer};
            --dag-btn-loot-bg: ${theme.btnLootBg}; --dag-btn-loot-color: ${theme.btnLootColor};
            --dag-btn-extract-bg: ${theme.btnExtractBg}; --dag-btn-extract-color: ${theme.btnExtractColor};
            --dag-tier-common: ${theme.tierCommon}; --dag-tier-rare: ${theme.tierRare}; --dag-tier-epic: ${theme.tierEpic};
            --dag-tier-legendary: ${theme.tierLegendary}; --dag-tier-legendary-glow: ${theme.tierLegendaryGlow};
            --dag-popup-bg: ${theme.popupBg}; --dag-popup-border: ${theme.popupBorder}; --dag-modal-bg: ${theme.modalBg};
            --dag-modal-header-bg: ${theme.modalHeaderBg}; --dag-monitor-bg: ${theme.monitorBg};
            --dag-monitor-text: ${theme.monitorText}; --dag-badge-ok-bg: ${theme.badgeOkBg};
            --dag-badge-ok-color: ${theme.badgeOkColor}; --dag-badge-err-bg: ${theme.badgeErrBg};
            --dag-badge-err-color: ${theme.badgeErrColor}; --dag-tab-active-border: ${theme.dungeonTabActiveBorder};
            --dag-btn-hover-bg: ${theme.buttonHoverBg}; --dag-btn-hover-border: ${theme.buttonHoverBorder};
            --dag-cyan: ${theme.cyan}; --dag-violet: ${theme.violet}; --dag-blue: ${theme.blue};
            --dag-card-bg: ${theme.cardBg}; --dag-modal-bg-dgt: ${theme.modalBgDgt}; --dag-text-dgt: ${theme.textDgt};
        }`;

        let ovrStyle = document.getElementById('dagorath-theme-overrides');
        if (!ovrStyle) {
            ovrStyle = document.createElement('style');
            ovrStyle.id = 'dagorath-theme-overrides';
            document.head.appendChild(ovrStyle);
        }
        ovrStyle.textContent = `
            #lootShadowBtn, #autoPvpBtn, #Dungeon-menu-btn, #dag-monitor-btn, #boss-stats-btn, #boss-drop-btn, #dag-theme-btn {
                color: var(--dag-gold) !important; background: var(--dag-panel-bg) !important;
                border-color: var(--dag-border) !important;
            }
            #lootShadowBtn:hover, #autoPvpBtn:hover, #Dungeon-menu-btn:hover, #dag-monitor-btn:hover,
            #boss-stats-btn:hover, #boss-drop-btn:hover, #dag-theme-btn:hover {
                background: var(--dag-btn-hover-bg) !important; border-color: var(--dag-btn-hover-border) !important;
            }
            #lootShadowBtn.pressing { box-shadow: 0 0 12px rgba(255,211,105,0.5), inset 0 1px 0 rgba(255,255,255,0.1) !important; }
            #lootShadowBtn.guild-active { border-color: var(--dag-boss-alive) !important; box-shadow: 0 0 6px var(--dag-boss-alive) !important; }
            #boss-stats-btn.has-points { box-shadow: 0 0 6px var(--dag-boss-alive) !important; }
            #dag-monitor-btn.has-error { box-shadow: 0 0 8px var(--dag-danger) !important; }
            .ls-panel { background: var(--dag-panel-bg) !important; border-color: var(--dag-border) !important; color: var(--dag-text) !important; }
            .ls-tabs button, .dm-tab { background: transparent !important; color: var(--dag-text-muted) !important; }
            .ls-tabs button.active { color: var(--dag-gold) !important; border-bottom-color: var(--dag-gold) !important; }
            .dm-tab.active { color: var(--dag-gold) !important; }
            .ls-select, .ls-input { background: var(--dag-input-bg) !important; border-color: var(--dag-border) !important; color: var(--dag-text-muted) !important; }
            .ls-select:focus, .ls-input:focus { border-color: var(--dag-gold) !important; }
            .ls-info { background: var(--dag-input-bg) !important; border-color: var(--dag-border) !important; color: var(--dag-text-muted) !important; }
            .ls-status { color: var(--dag-text-muted) !important; }
            .ls-action-btn.loot {
                color: var(--dag-btn-loot-color) !important; background: var(--dag-btn-loot-bg) !important;
                box-shadow: 0 0 0 1px rgba(255,215,0,.25), 0 0 22px rgba(255,215,0,0.35), 0 18px 36px rgba(139,101,8,.35), inset 0 1px 0 rgba(255,255,255,.5) !important;
            }
            .ls-action-btn.extract {
                color: var(--dag-btn-extract-color) !important; background: var(--dag-btn-extract-bg) !important;
                box-shadow: 0 0 0 1px rgba(183,148,255,.22), 0 0 22px rgba(124,58,237,.30), 0 18px 36px rgba(43,17,74,.50), inset 0 1px 0 rgba(255,255,255,.10) !important;
            }
            .boss-row:hover { background: rgba(255,255,255,0.08) !important; }
            .boss-name { color: var(--dag-text-muted) !important; }
            .boss-img { border-color: var(--dag-border) !important; }
            .boss-links-badge { background: #333 !important; border-color: var(--dag-gold) !important; color: var(--dag-gold) !important; }
            .dag-empty { color: #666 !important; }
            .ls-popup, .dag-modal-overlay { background: rgba(0,0,0,0.82) !important; }
            .dag-modal-box { background: var(--dag-modal-bg) !important; border-color: var(--dag-gold) !important; }
            .dag-modal-header { background: var(--dag-modal-header-bg) !important; border-bottom-color: #333 !important; color: var(--dag-gold) !important; }
            .dag-modal-close { color: #aaa !important; }
            .dag-boss-links-popup { background: var(--dag-panel-bg) !important; border-color: var(--dag-border) !important; color: var(--dag-text) !important; }
            #lootShadowPopup > div { background: var(--dag-popup-bg) !important; border-color: var(--dag-popup-border) !important; }
            #lootShadowPopup h2 { color: var(--dag-gold) !important; }
            #lootShadowPopup [style*="background:#1e1e2f"] { background: var(--dag-input-bg) !important; }
            #lootShadowPopup [style*="color:#ce93d8"] { color: var(--dag-tier-epic) !important; }
            #lootShadowPopup [style*="color:#FFD369" i] { color: var(--dag-gold) !important; }
            #lootShadowCloseBtn { background: var(--dag-input-bg) !important; border-color: var(--dag-border) !important; color: var(--dag-text) !important; }
            img[style*="border:2px solid #777"] { border-color: var(--dag-tier-common) !important; }
            img[style*="border:2px solid #2196f3"] { border-color: var(--dag-tier-rare) !important; }
            img[style*="border:2px solid #9c27b0"] { border-color: var(--dag-tier-epic) !important; }
            img[style*="border:2px solid #ff9800"] { border-color: var(--dag-tier-legendary) !important; box-shadow: var(--dag-tier-legendary-glow) !important; }
            #boss-top-bar { background: var(--dag-panel-bg) !important; border-color: var(--dag-border) !important; }
            .boss-clickable img[style*="border:1px solid #55ff55" i],
            .boss-clickable img[style*="border:1px solid #4cff91" i] { border-color: var(--dag-boss-alive) !important; }
            .boss-clickable img[style*="border:1px solid #7fdfff" i] { border-color: var(--dag-boss-dead) !important; }
            .boss-clickable + div div[style*="color:#55ff55"],
            .boss-clickable + div div[style*="color:#4cff91"] { color: var(--dag-boss-alive) !important; }
            .boss-clickable + div div[style*="color:#ffa500"] { color: var(--dag-boss-dead-timer) !important; }
            .boss-clickable + div div[style*="color:#7fdfff"] { color: var(--dag-boss-dead) !important; }
            #Dungeon-dropdown-content { background: var(--dag-panel-bg) !important; border-color: var(--dag-border) !important; }
            #autoPvpBtn.pvp-running { border-color: var(--dag-boss-alive) !important; }
            #autoPvpBtn.pvp-empty { border-color: var(--dag-danger) !important; }
            #dag-monitor-panel { background: var(--dag-monitor-bg) !important; border-color: var(--dag-border) !important; color: var(--dag-monitor-text) !important; }
            .dag-row .dag-ts { color: #555 !important; }
            .dag-row .dag-body { color: #778 !important; }
            .dag-row .dag-ms { color: #556 !important; }
            .dag-badge.ok { background: var(--dag-badge-ok-bg) !important; color: var(--dag-badge-ok-color) !important; }
            .dag-badge.err { background: var(--dag-badge-err-bg) !important; color: var(--dag-badge-err-color) !important; }
            #dag-monitor-header span { color: var(--dag-gold) !important; }
            .dag-stat.tot { background: rgba(255,255,255,.07) !important; color: #aaa !important; }
            .dag-stat.ok { background: rgba(76,175,80,.18) !important; color: #81c784 !important; }
            .dag-stat.err { background: rgba(239,83,80,.18) !important; color: #ef9a9a !important; }
            .dag-tab.active { color: var(--dag-gold) !important; border-bottom-color: var(--dag-gold) !important; }
            .dag-filter-chip.active { background: var(--dag-gold) !important; color: #111 !important; border-color: var(--dag-gold) !important; }
            #dag-footer button { border-color: var(--dag-border) !important; color: #666 !important; }
            #dag-footer button:hover { color: #fff !important; border-color: rgba(255,255,255,.3) !important; }
            #dag-pause-btn.paused { color: var(--dag-gold) !important; border-color: var(--dag-gold) !important; }
            #dag-detail-area { background: rgba(0,0,0,0.4) !important; border-top-color: rgba(255,255,255,0.1) !important; color: #ccc !important; }
            #dag-monitor-close-btn { color: #aaa !important; }
            #dag-monitor-close-btn:hover { color: #fff !important; }
            .ls-info[style*="color:#ff8aa2"] { color: var(--dag-danger) !important; }
            .ls-info[style*="color:#7CFFB8"] { color: var(--dag-success) !important; }
            [style*="background:#12131a"] { background: var(--dag-input-bg) !important; }
            [style*="background:#1e1e2f"] { background: var(--dag-input-bg) !important; }
            [style*="background:#2a2a3d"] { background: var(--dag-popup-bg) !important; }
            #boss-dropdown-content, #stats-dropdown-content, #Dungeon-dropdown-content,
            .ls-panel, #dag-monitor-panel, .dag-boss-links-popup { color: var(--dag-text) !important; }
            .ls-info, .ls-status, .dag-empty, .dag-row .dag-body, .dag-row .dag-ms,
            .dag-stat.tot, .dag-stat.ok, .dag-stat.err { color: var(--dag-text-muted) !important; }
            #lootShadowPopup h2, .dag-modal-header span, #dag-monitor-header span,
            .dm-tab, .dm-tab.active, .ls-tabs button, .ls-tabs button.active { color: var(--dag-gold) !important; }
            .boss-clickable + div div[style*="color:#ccc"] { color: var(--dag-text-muted) !important; }
            .dag-tab { color: var(--dag-text-muted) !important; }
            .dag-tab.active { color: var(--dag-gold) !important; }
            .dag-filter-chip:not(.active) { color: var(--dag-text-muted) !important; }
            #dag-footer button { color: var(--dag-text-muted) !important; }
            #dag-footer button:hover { color: var(--dag-text) !important; }
            .dag-modal-box, .dag-modal-header { color: var(--dag-text) !important; }
            .boss-name { color: var(--dag-text-muted) !important; }
            [style*="color:#fff" i], [style*="color:white" i], [style*="color:#ffffff" i] { color: var(--dag-text) !important; }
            [style*="color:#ccc" i] { color: var(--dag-text-muted) !important; }
            .boss-links-badge { color: var(--dag-gold) !important; }
            #stats-dropdown-content span { color: var(--dag-text) !important; }
            #stats-dropdown-content small { color: var(--dag-success) !important; }
            [style*="color:#ffd369" i], [style*="color:#FFD369" i] { color: var(--dag-gold) !important; }
            #Dungeon-dropdown-content a { color: var(--dag-gold) !important; }
            .cube-timer span[style*="color:#ffcc00" i] { color: var(--dag-gold) !important; }
            .cube-timer span[style*="color:#00ffcc" i] { color: var(--dag-success) !important; }
            #lootShadowPopup [style*="background:rgba(0,0,0,0.78)"],
            #dm-bosses-body [style*="background:rgba(0,0,0,0.78)"],
            #dm-livebosses-body [style*="background:rgba(0,0,0,0.78)"],
            #dm-mobs-body [style*="background:rgba(0,0,0,0.78)"] { color: white !important; background: rgba(0,0,0,0.78) !important; }
        `;

        applyInlineFixes(theme);
        startThemeObserver();

        stopMatrixRain();
        stopNordEffect();
        stopDraculaEffect();
        stopDarkEffect();

        if (themeName === 'matrix') {
            startMatrixRain();
        } else if (themeName === 'nord') {
            startNordEffect();
        } else if (themeName === 'dracula') {
            startDraculaEffect();
        } else if (themeName === 'dark') {
            startDarkEffect();
        }

        const themeSelect = document.getElementById('dagorath_theme');
        if (themeSelect && themeSelect.value !== themeName) {
            themeSelect.value = themeName;
        }
    }

    function applyInlineFixes(theme) {
        const btnIds = ['Dungeon-menu-btn', 'boss-stats-btn', 'boss-drop-btn', 'autoPvpBtn', 'lootShadowBtn'];
        btnIds.forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.style.setProperty('background', theme.panelBg, 'important');
                btn.style.setProperty('color', theme.gold, 'important');
                btn.style.setProperty('border-color', theme.border, 'important');
            }
        });
        ['stats-dropdown-content', 'boss-dropdown-content'].forEach(id => {
            const panel = document.getElementById(id);
            if (panel) {
                panel.style.setProperty('background', theme.panelBg, 'important');
                panel.style.setProperty('border-color', theme.border, 'important');
                panel.style.setProperty('color', theme.text, 'important');
            }
        });
        document.querySelectorAll('.dm-tab').forEach(tab => {
            const bc = tab.style.borderBottomColor;
            if (bc && bc !== 'transparent' && bc !== theme.gold) {
                tab.style.setProperty('border-bottom-color', theme.gold, 'important');
            }
        });
        document.querySelectorAll('.ls-tabs button').forEach(tab => {
            const bc = tab.style.borderBottomColor;
            if (bc && bc !== 'transparent' && bc !== theme.gold) {
                tab.style.setProperty('border-bottom-color', theme.gold, 'important');
            }
        });
    }

    function startThemeObserver() {
        if (window.__themeObserver) window.__themeObserver.disconnect();
        applyInlineFixes(themes[currentTheme] || themes.default);
        window.__themeObserver = new MutationObserver(() => {
            applyInlineFixes(themes[currentTheme] || themes.default);
        });
        window.__themeObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    }

    function enableGuildSorting() {
        if (!location.pathname.startsWith('/guild_members.php')) return;
        const table = document.querySelector('table');
        if (!table) return;
        const tbody = table.querySelector('tbody');
        const headers = Array.from(table.querySelectorAll('th'));
        addGlobalStyle(`
            th.sortable-header {
                cursor: pointer;
                user-select: none;
                position: relative;
                padding-right: 22px;
            }
            th.sortable-header::after {
                content: '';
                position: absolute;
                right: 6px;
                top: 50%;
                transform: translateY(-50%);
                border: 5px solid transparent;
                border-top-color: rgba(255,211,105,0.3);
                opacity: 1;
                transition: border-top-color 0.2s, transform 0.2s;
            }
            th.sortable-header.asc::after {
                border-top-color: #FFD369;
                transform: translateY(-50%) rotate(180deg);
            }
            th.sortable-header.desc::after {
                border-top-color: #FFD369;
            }
            tbody tr.sortable-row:active {
                background: rgba(255,255,255,0.03);
            }
        `, 'guild-sorting-styles');
        const roleOrder = { leader: 1, vice: 2, member: 3 };
        function getCellValue(tr, idx) { return tr.children[idx]?.innerText.trim() || ''; }
        function parseValue(value, colIndex) {
            if (colIndex === 1) return roleOrder[value.toLowerCase()] ?? 99;
            const num = value.replace(/,/g, '');
            if (!isNaN(num) && num !== '') return Number(num);
            const date = Date.parse(value);
            if (!isNaN(date)) return new Date(date);
            return value.toLowerCase();
        }
        function sortTable(colIndex, asc) {
            const rows = Array.from(tbody.querySelectorAll('tr'));
            rows.sort((a, b) => {
                const A = parseValue(getCellValue(a, colIndex), colIndex);
                const B = parseValue(getCellValue(b, colIndex), colIndex);
                if (A > B) return asc ? 1 : -1;
                if (A < B) return asc ? -1 : 1;
                return 0;
            });
            rows.forEach(tr => tbody.appendChild(tr));
        }
        function updateSortIndicators(sortedIdx, asc) {
            headers.forEach((th, idx) => th.classList.remove('asc', 'desc'));
            if (sortedIdx !== null) headers[sortedIdx].classList.add(asc ? 'asc' : 'desc');
        }
        headers.forEach((th, idx) => {
            th.classList.add('sortable-header');
            let asc = true;
            th.addEventListener('click', () => {
                sortTable(idx, asc);
                updateSortIndicators(idx, asc);
                asc = !asc;
            });
        });
        tbody.querySelectorAll('tr').forEach(tr => tr.classList.add('sortable-row'));
        sortTable(1, true);
        updateSortIndicators(1, true);
    }

    function getTokensFromPage() {
        const rows = document.querySelectorAll('.section-stat-row');
        for (const row of rows) {
            const match = row.innerText.match(/Tokens:\s*(\d+)/);
            if (match) return parseInt(match[1]);
        }
        return null;
    }
    async function fetchTokens() {
        try {
            const resp = await fetch('/pvp.php');
            const html = await resp.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const rows = doc.querySelectorAll('.section-stat-row');
            for (const row of rows) {
                const match = row.innerText.match(/Tokens:\s*(\d+)/);
                if (match) return parseInt(match[1]);
            }
        } catch {}
        return null;
    }
    async function getTokens() {
        const local = getTokensFromPage();
        if (local !== null) return local;
        return await fetchTokens();
    }

    async function waitBattleEnd() {
        while (true) {
            await sleep(2000);
            const logs = document.querySelectorAll('.logText');
            for (const log of logs) {
                const t = log.textContent.toLowerCase();
                if (t.includes('allied trial team wins the room'))     return;
                if (t.includes('enemy simulation team wins the room')) return;
                if (t.includes('the defending side claims the match')) return;
                if (t.includes('claims the match'))                    return;
            }
        }
    }

    function injectPvpStyle() {
        if (document.getElementById('pvp-enhanced-styles')) return;
        const s = document.createElement('style');
        s.id = 'pvp-enhanced-styles';
        s.textContent = `
            #autoPvpBtn {
                background: rgba(20,22,30,0.90) !important;
                backdrop-filter: blur(12px) saturate(180%) !important;
                -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
                border: 1px solid rgba(255,255,255,0.15) !important;
                border-radius: 8px !important;
                box-shadow: 0 4px 16px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1) !important;
                color: #FFD369 !important;
                padding: 8px !important;
                cursor: pointer !important;
                transition: all 0.2s ease !important;
                user-select: none;
                -webkit-user-select: none;
                white-space: nowrap !important;
            }
            #autoPvpBtn:hover {
                background: rgba(30,32,40,0.85) !important;
                border-color: rgba(255,255,255,0.3) !important;
            }
            #autoPvpBtn.pvp-running {
                border-color: rgba(74, 222, 128, 0.8) !important;
            }
            #autoPvpBtn.pvp-empty {
                border-color: rgba(248, 113, 113, 0.8) !important;
            }
            .lastHitBox.animate { animation: hitPop 400ms ease; }
            @keyframes hitPop { 0% { transform: scale(0.9); opacity: 0; } 50% { transform: scale(1.05); opacity: 1; } 100% { transform: scale(1); } }
        `;
        document.head.appendChild(s);
    }

    let autoPvpEnabled = Storage.get('ui-improvements:autoPvp', true);
    function updateButton(tokens) {
        const btn = document.getElementById('autoPvpBtn');
        if (!btn) return;
        const isRunning = localStorage.getItem('pvpAutoRun') === 'true';
        btn.classList.remove('pvp-running', 'pvp-empty');
        if (isRunning) btn.classList.add('pvp-running');
        else if (tokens === 0) btn.classList.add('pvp-empty');
        let btnText = '⚔️';
        if (tokens !== null) btnText += ' ' + tokens;
        btn.textContent = btnText;
        let title = 'PvP Auto';
        if (tokens !== null) title += ' — ' + tokens + ' token' + (tokens > 1 ? 's' : '');
        if (isRunning) title += ' (active)';
        else if (tokens === 0) title += ' (no tokens)';
        btn.title = title;
    }

    function buildButton() {
        if (document.getElementById('autoPvpBtn')) return null;
        const btn = document.createElement('button');
        btn.id = 'autoPvpBtn';
        btn.textContent = '⚔️';
        btn.onclick = () => {
            if (!autoPvpEnabled) {
                if (!location.href.includes('pvp.php') && !location.href.includes('pvp_battle.php')) {
                    window.location.href = '/pvp.php';
                }
                return;
            }
            const isRunning = localStorage.getItem('pvpAutoRun') === 'true';
            if (isRunning) {
                localStorage.setItem('pvpAutoRun', 'false');
                getTokens().then(t => updateButton(t));
            } else {
                localStorage.setItem('pvpAutoRun', 'true');
                getTokens().then(t => updateButton(t));
                if (!location.href.includes('pvp.php') && !location.href.includes('pvp_battle.php')) {
                    window.location.href = '/pvp.php';
                } else {
                    startLoop();
                }
            }
        };
        return btn;
    }

    function attachBtn() {
        if (document.getElementById('autoPvpBtn')) return;
        const lootWrapper = document.getElementById('loot-shadow-wrapper');
        if (!lootWrapper || !lootWrapper.parentNode) {
            return setTimeout(attachBtn, 20);
        }
        const btn = buildButton();
        if (!btn) return;
        const wrapper = document.createElement('div');
        wrapper.id = 'pvp-btn-wrapper';
        wrapper.style.cssText = 'position:relative;display:inline-block;margin-left:2px;';
        wrapper.appendChild(btn);
        lootWrapper.parentNode.insertBefore(wrapper, lootWrapper.nextSibling);
        getTokens().then(t => updateButton(t));
    }

    function createButton() {
        if (document.getElementById('autoPvpBtn')) return;
        if (document.getElementById('loot-shadow-wrapper')) {
            attachBtn();
        } else {
            const observer = new MutationObserver(() => {
                if (document.getElementById('loot-shadow-wrapper')) {
                    observer.disconnect();
                    attachBtn();
                }
            });
            observer.observe(document.body, { childList: true, subtree: true });
        }
    }

    async function startLoop() {
        if (!autoPvpEnabled) return;
        if (window.__pvpLoopRunning) return;
        window.__pvpLoopRunning = true;
        while (localStorage.getItem('pvpAutoRun') === 'true' && autoPvpEnabled) {
            if (location.href.includes('pvp_battle.php')) {
                const skillPlayerOn = Storage.get('ui-improvements:pvpSkillPlayer', true);
                if (!skillPlayerOn) {
                    try {
                        const autoBtn = await waitForElement('#autoPlayBtn', 5000);
                        autoBtn.click();
                    } catch {}
                } else {
                    initPvpSkillPlayer();
                }
                await waitBattleEnd();
                await sleep(2500);
                window.location.href = '/pvp.php';
                return;
            }
            if (location.href.includes('pvp.php')) {
                await sleep(1500);
                const tokens = await getTokens();
                updateButton(tokens);
                if (tokens !== null && tokens <= 0) {
                    localStorage.setItem('pvpAutoRun', 'false');
                    updateButton(0);
                    window.__pvpLoopRunning = false;
                    return;
                }
                try {
                    const matchBtn = await waitForElement(".js-matchmake[data-ladder='solo']");
                    matchBtn.click();
                    await sleep(10000);
                } catch {
                    await sleep(3000);
                }
            }
            await sleep(1000);
        }
        window.__pvpLoopRunning = false;
    }

    async function initPvpHUD() {
    if (!location.href.includes('pvp_battle.php')) return;
    try {
        const ladderVal = [...document.querySelectorAll(".pill")].find(p => 
            p.querySelector(".lbl")?.textContent.trim() === "Ladder"
        )?.querySelector(".val")?.textContent.trim();
        if (ladderVal?.toLowerCase() !== "solo") return;

        const esc = s => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

        const logReady = () => { try { return typeof logDetailsMap !== 'undefined'; } catch (_) { return false; } };
        const start = Date.now();
        while (!logReady()) {
            if (Date.now() - start > 10000) return;
            await new Promise(r => setTimeout(r, 200));
        }

        let lastEnemyHitId = null, lastAllyHitId = null;

        if (!document.getElementById('dagorath-last-hit-style')) {
            const style = document.createElement('style');
            style.id = 'dagorath-last-hit-style';
            style.textContent = `
                .dag-last-hit {
                    margin: 14px 12px;
                    padding: 14px 16px;
                    border-radius: 14px;
                    background: linear-gradient(145deg, rgba(25,27,38,0.94), rgba(20,22,32,0.94));
                    border: 1px solid rgba(244,201,106,0.5);
                    box-shadow: 0 6px 18px rgba(0,0,0,0.35);
                    text-align: center;
                    font-weight: 700;
                    color: #f0e6d2;
                    backdrop-filter: blur(2px);
                }
                .dag-last-hit.ally-hit {
                    border-color: rgba(248,113,113,0.55);
                    box-shadow: 0 6px 18px rgba(248,113,113,0.2);
                }
                .dag-last-hit .badge {
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1px;
                    text-transform: uppercase;
                    color: #fbbf24;
                    margin-bottom: 6px;
                }
                .dag-last-hit.ally-hit .badge {
                    color: #f87171;
                }
                .dag-last-hit .skill {
                    font-size: 13px;
                    opacity: 0.9;
                }
                .dag-last-hit .dmg {
                    font-size: 22px;
                    font-weight: 900;
                    margin-top: 6px;
                }
                .dag-last-hit .dmg.enemy {
                    color: #ff6b6b;
                    text-shadow: 0 0 10px rgba(255,100,100,0.4);
                }
                .dag-last-hit .dmg.ally {
                    color: #60a5fa;
                    text-shadow: 0 0 10px rgba(96,165,250,0.4);
                }
            `;
            document.head.appendChild(style);
        }

        function renderBox(cardSelector, entries, side, lastIdRef, prepend = false) {
            const entriesArr = Object.entries(entries || {});
            for (let i = entriesArr.length - 1; i >= 0; i--) {
                const [id, e] = entriesArr[i];
                if (e?.kind === "attack" && e.target?.side === side) {
                    if (id === lastIdRef.value) return;
                    lastIdRef.value = id;
                    const actualDamage = e.formula?.target_damage_dealt || 0;
                    const card = document.querySelector(cardSelector + ' .card-b');
                    if (!card) return;

                    let box = card.querySelector('.dag-last-hit');
                    if (!box) {
                        box = document.createElement('div');
                        box.className = 'dag-last-hit';
                        if (side === 'ally') box.classList.add('ally-hit');
                        if (prepend) card.prepend(box);
                        else card.appendChild(box);
                    }

                    const badgeText = side === 'enemy' ? '💥 LAST HIT' : '🛡️ HIT TAKEN';
                    const dmgClass = side === 'enemy' ? 'enemy' : 'ally';

                    box.innerHTML = `
                        <div class="badge">${badgeText}</div>
                        <div class="skill">${esc(e.skill?.name || 'ATK')}</div>
                        <div class="dmg ${dmgClass}">-${actualDamage.toLocaleString()}</div>
                    `;
                    return;
                }
            }
        }

        setInterval(() => {
            renderBox('#topTeamCard',    logDetailsMap, 'enemy', { value: lastEnemyHitId }, false);
            renderBox('#bottomTeamCard', logDetailsMap, 'ally',  { value: lastAllyHitId }, true);
        }, 350);

    } catch (e) {
        console.error("PvP HUD Error:", e);
    }
}

    let pvpSkillPlayerStarted = false;
    function initPvpSkillPlayer() {
        if (pvpSkillPlayerStarted) return;
        if (!location.href.includes('pvp_battle.php')) return;
        pvpSkillPlayerStarted = true;

        const NS = 'dagPvpSkillPlayer';
        const SELECTED_KEY = NS + ':selectedSkills';
        const ENABLED_KEY = NS + ':enabled';
        const ACTION_DELAY_MS = 1000;
        
        function loadSelected() {
            try { return JSON.parse(localStorage.getItem(SELECTED_KEY)) || []; }
            catch { return []; }
        }
        function saveSelected(arr) {
            localStorage.setItem(SELECTED_KEY, JSON.stringify(arr));
        }
        function isSkillPlayerEnabled() {
            return localStorage.getItem(ENABLED_KEY) === 'true';
        }
        function setSkillPlayerEnabled(v) {
            localStorage.setItem(ENABLED_KEY, v ? 'true' : 'false');
            renderToggleState();
        }

        const HEAL_THRESHOLD_KEY = NS + ':healThreshold';
        function getHealThreshold() {
            const v = Number(localStorage.getItem(HEAL_THRESHOLD_KEY));
            return Number.isFinite(v) && v > 0 && v <= 100 ? v : 50;
        }
        function setHealThreshold(v) {
            let n = Number(v);
            if (!Number.isFinite(n)) n = 50;
            n = Math.min(100, Math.max(1, n));
            localStorage.setItem(HEAL_THRESHOLD_KEY, String(n));
        }

        function pageReady() {
            return typeof stateData !== 'undefined' && stateData && typeof useSkill === 'function'
            && typeof useHealSkill === 'function';
        }
        function getBattleSkills() {
            if (typeof mySkills !== 'undefined' && Array.isArray(mySkills)) return mySkills;
            return [];
        }
        function usableSkills(skills) {
            return skills.filter(s => {
                const t = String(s.target || 'enemy');
                return t === 'enemy' || t === 'self' || t === 'ally_alive';
        });
        }

        function canAfford(skill) {
            const me = stateData.me || {};
            const cost = Number(skill.cost || 0);
            const tokens = Number(me.tokens || 0);
            if (cost > tokens) return false;

            const resourceCost = Number(skill.resource_cost || 0);
            if (resourceCost > 0) {
                const requiresFull = Number(skill.requires_full_resource || 0) > 0;
                const resource = Number(me.advanced_resource || 0);
                const resourceMax = Math.max(1, Number(me.advanced_resource_max || 100));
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
            } catch { }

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
        
        function lowestHpAlly() {
            const myTeam = stateData.teams && stateData.teams.ally;
            if (!myTeam || !myTeam.players_by_num) return null;

            const allies = Object.values(myTeam.players_by_num).filter(u => u && u.alive && u.key);
            if (!allies.length) return null;

            allies.sort((a, b) => {
                const hpPctA = (Number(a.hp) || 0) / (Number(a.hp_max) || 1);
                const hpPctB = (Number(b.hp) || 0) / (Number(b.hp_max) || 1);
                return hpPctA - hpPctB;
            });

            return allies[0];
        }

        function allyNeedsHeal() {
            const target = lowestHpAlly();
            if (!target) return false;
            const hpPct = ((Number(target.hp) || 0) / (Number(target.hp_max) || 1)) * 100;
            return hpPct < getHealThreshold();
        }

        function pickAllyTarget() {
            try {
                const targetAlly = lowestHpAlly();
                if (!targetAlly) return false;

                const hpPct = ((Number(targetAlly.hp) || 0) / (Number(targetAlly.hp_max) || 1)) * 100;
                if (hpPct >= getHealThreshold()) return false;

                window.healTargetKey = String(targetAlly.key);
                window.healTargetName = targetAlly.username || targetAlly.name || 'Ally';

                if (typeof renderFormations === 'function') renderFormations();
                if (typeof renderStatus === 'function') renderStatus();

                const healTargetNameEl = document.getElementById('healTargetName');
                if (healTargetNameEl) healTargetNameEl.textContent = window.healTargetName;

                return true;
            } catch (e) {
                console.warn('[SkillPlayer] Ally targeting failed:', e);
                return false;
            }
        }
        let sequenceIndex = 0;
        function pickSkillToUse() {
            const allSkills = usableSkills(getBattleSkills());
            const healOk = allyNeedsHeal();
            const skills = healOk ? allSkills : allSkills.filter(s => String(s.target || 'enemy') !== 'ally_alive');
            const selected = loadSelected();

            if (selected.length > 0) {
                for (let i = 0; i < selected.length; i++) {
                    const targetIdx = (sequenceIndex + i) % selected.length;
                    const id = selected[targetIdx];
                    const skill = skills.find(s => String(s.id) === id);
                    if (skill && canAfford(skill)) {
                        sequenceIndex = (targetIdx + 1) % selected.length;
                        return skill;
                    }
                }
            }

            const attackSkills = skills.filter(s => String(s.target || 'enemy') === 'enemy');
            attackSkills.sort((a, b) => Number(a.cost || 0) - Number(b.cost || 0));
            return attackSkills.find(canAfford) || null;
        }

        async function ensureFastMode() {
            if (typeof currentSoloControlMode !== 'function' || typeof setSoloControlMode !== 'function') return;
            try {
                const autoOn = typeof currentAutoPlayEnabled === 'function' && currentAutoPlayEnabled();
                if (autoOn || currentSoloControlMode() !== 'fast_enemy') {
                    await setSoloControlMode('fast_enemy');
                }
            } catch { }
        }

        let acting = false;
        async function skillPlayerTick() {
            if (!isSkillPlayerEnabled() || !pageReady()) return;
            if (stateData.match && stateData.match.ended) return;
            if (acting) return;

            await ensureFastMode();

            const myTurn = typeof isMyTurn !== 'undefined' && isMyTurn;
            const alive = typeof myAlive === 'undefined' || myAlive;
            if (!myTurn || !alive) return;

            acting = true;
            try {
                const skill = pickSkillToUse();
                if (!skill) return;
                const target = String(skill.target || 'enemy');
                if (target === 'enemy' && !pickEnemyTarget()) return;
                if (target === 'ally_alive' && !pickAllyTarget()) return;
                if (target === 'ally_alive') {
                await useHealSkill(String(skill.id));
            } else {
                await useSkill(String(skill.id), target);
                }
            } catch (e) {
                console.warn('[SkillPlayer] action failed:', e);
            } finally {
                setTimeout(() => { acting = false; }, ACTION_DELAY_MS);
            }
        }
        setInterval(skillPlayerTick, ACTION_DELAY_MS);

        let lastSkillSignature = '';
        function skillSignature(skills) {
            return skills.map(s => s.id).join(',');
        }

        function renderToggleState() {
            const toggle = document.getElementById(NS + 'Toggle');
            if (toggle) toggle.checked = isSkillPlayerEnabled();
        }

		function targetLabel(target) {
        	const t = String(target || 'enemy');
        	if (t === 'ally_alive') return 'Heal';
        	if (t === 'ally_dead') return 'Revive';
        	if (t === 'self') return 'Self';
        	return 'ATK';
    	}
        
        function buildSkillPlayerPanel(skills) {
    const panelId = NS + 'Panel';
    let panel = document.getElementById(panelId);
    if (panel) panel.remove();
    const COLLAPSED_KEY = NS + ':panelCollapsed';
    const isCollapsed = () => localStorage.getItem(COLLAPSED_KEY) === 'true';
    const setCollapsed = (v) => localStorage.setItem(COLLAPSED_KEY, v ? 'true' : 'false');
    const styleId = NS + 'PanelStyles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            #${panelId} * { box-sizing: border-box; }
            #${panelId} ::-webkit-scrollbar { width: 5px; }
            #${panelId} ::-webkit-scrollbar-track { background: #0f0f1a; border-radius: 4px; }
            #${panelId} ::-webkit-scrollbar-thumb { background: #2a2a3d; border-radius: 4px; border: 1px solid rgba(255, 211, 105, 0.15); }
            #${panelId} ::-webkit-scrollbar-thumb:hover { background: #FFD369; }
            .${NS}-row { transition: all 0.2s ease; border: 1px solid rgba(255, 255, 255, 0.03) !important; }
            .${NS}-row:hover { border-color: rgba(255, 211, 105, 0.3) !important; background: rgba(42, 42, 61, 0.7) !important; }
            .${NS}-btn-priority { transition: all 0.15s ease; }
            .${NS}-btn-priority:hover { background: #FFD369 !important; color: #121214 !important; box-shadow: 0 0 6px rgba(255, 211, 105, 0.6); }
            .${NS}-checkbox { cursor: pointer; accent-color: #00ffcc; }
            .${NS}-toggle-input { cursor: pointer; accent-color: #4caf50; }
        `;
        document.head.appendChild(style);
    }

    panel = document.createElement('div');
    panel.id = panelId;
    panel.style.cssText = `
        position: fixed; right: 12px; z-index: 99999;
        background: rgba(18, 18, 24, 0.90); backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px);
        border: 1px solid rgba(255, 211, 105, 0.35); border-radius: 10px;
        color: #e2e8f0; font: 12px/1.4 'Segoe UI', Arial, sans-serif;
        box-shadow: 0 10px 32px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.05);
        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    `;

    const header = document.createElement('div');
    header.style.cssText = 'display: flex; align-items: center; justify-content: space-between; user-select: none; border-bottom: 1px solid rgba(255, 255, 255, 0.06); padding-bottom: 6px;';

    const title = document.createElement('span');
    title.textContent = '⚔️ Player Skill';
    title.style.cssText = 'font-weight: 700; font-size: 13px; color: #FFD369; text-shadow: 0 0 6px rgba(255, 211, 105, 0.2); letter-spacing: 0.3px;';

    const collapseBtn = document.createElement('button');
    collapseBtn.type = 'button';
    collapseBtn.style.cssText = `
        background: none; border: none; cursor: pointer;
        font-size: 11px; color: #FFD369; padding: 0 4px; line-height: 1;
        opacity: 0.8; transition: opacity 0.2s;
    `;
    collapseBtn.onmouseenter = () => collapseBtn.style.opacity = '1';
    collapseBtn.onmouseleave = () => collapseBtn.style.opacity = '0.8';

    header.appendChild(title);
    header.appendChild(collapseBtn);

    const body = document.createElement('div');
    body.id = panelId + '-body';
    body.style.marginTop = '8px';

    function applyCollapseState(collapsed) {
        body.style.display = collapsed ? 'none' : 'block';
        collapseBtn.textContent = collapsed ? '▶' : '▼';
        collapseBtn.title = collapsed ? 'Expand' : 'Collapse';

        if (collapsed) {
            panel.style.top = '200px';
            panel.style.bottom = 'auto';
            panel.style.width = 'auto';
            panel.style.padding = '6px 12px';
            header.style.borderBottom = 'none';
            header.style.paddingBottom = '0';
        } else {
            panel.style.top = 'auto';
            panel.style.bottom = '12px';
            panel.style.width = '250px';
            panel.style.padding = '12px';
            header.style.borderBottom = '1px solid rgba(255, 255, 255, 0.06)';
            header.style.paddingBottom = '6px';
        }
    }

    collapseBtn.onclick = () => {
        const willCollapse = body.style.display !== 'none';
        setCollapsed(willCollapse);
        applyCollapseState(willCollapse);
    };
    applyCollapseState(isCollapsed());

    const toggleWrap = document.createElement('label');
    toggleWrap.style.cssText = 'display: flex; align-items: center; gap: 6px; cursor: pointer; font-weight: 600; margin-bottom: 10px;';
    
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.id = NS + 'Toggle';
    toggle.className = NS + '-toggle-input';
    toggle.checked = isSkillPlayerEnabled();
    toggle.onchange = () => setSkillPlayerEnabled(toggle.checked);
    
    const toggleLabel = document.createElement('span');
    toggleLabel.textContent = 'Auto-play checked skills (1s)';
    toggleLabel.style.cssText = 'color: #cfd8dc; font-size: 11px; font-weight: 600;';
    
    toggleWrap.appendChild(toggle);
    toggleWrap.appendChild(toggleLabel);

    const thresholdWrap = document.createElement('label');
    thresholdWrap.style.cssText = 'display: flex; align-items: center; gap: 6px; margin-bottom: 10px; font-size: 11px; color: #cfd8dc;';

    const thresholdLabel = document.createElement('span');
    thresholdLabel.textContent = 'Heal if HP <';

    const thresholdInput = document.createElement('input');
    thresholdInput.type = 'number';
    thresholdInput.min = '1';
    thresholdInput.max = '100';
    thresholdInput.value = String(getHealThreshold());
    thresholdInput.style.cssText = 'width: 46px; background: #1f2233; color: #e2e8f0; border: 1px solid rgba(255,255,255,.12); border-radius: 4px; padding: 2px 4px; text-align: center;';
    thresholdInput.onchange = () => {
        setHealThreshold(thresholdInput.value);
        thresholdInput.value = String(getHealThreshold());
    };

    const thresholdSuffix = document.createElement('span');
    thresholdSuffix.textContent = '% HP';

    thresholdWrap.appendChild(thresholdLabel);
    thresholdWrap.appendChild(thresholdInput);
    thresholdWrap.appendChild(thresholdSuffix);

    const list = document.createElement('div');
    list.style.cssText = 'display: flex; flex-direction: column; gap: 5px; max-height: 220px; overflow-y: auto; padding-right: 2px;';

    const attackable = usableSkills(skills);
    const selected = loadSelected();

    attackable.sort((a, b) => {
        const idxA = selected.indexOf(String(a.id));
        const idxB = selected.indexOf(String(b.id));
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return 0;
    });

    if (!attackable.length) {
        const empty = document.createElement('div');
        empty.style.cssText = 'color: #78909c; text-align: center; padding: 10px; font-style: italic;';
        empty.textContent = 'Waiting for skill data…';
        list.appendChild(empty);
    }

    attackable.forEach(skill => {
        const id = String(skill.id);
        const row = document.createElement('div');
        row.className = NS + '-row';
        row.style.cssText = 'display: flex; align-items: center; gap: 6px; background: rgba(30, 30, 47, 0.55); padding: 5px 8px; border-radius: 6px;';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = NS + '-checkbox';
        cb.checked = selected.includes(id);
        cb.onchange = () => {
            let cur = loadSelected();
            if (cb.checked) {
                if (!cur.includes(id)) cur.push(id);
            } else {
                cur = cur.filter(x => x !== id);
            }
            saveSelected(cur);
        };

        const label = document.createElement('span');
        label.style.cssText = 'flex: 1; text-transform: capitalize; color: #e2e8f0; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;';
        label.textContent = `${skill.name || 'Skill'} (${skill.cost || 0} sta) [${targetLabel(skill.target)}]`;

        const up = document.createElement('button');
        up.type = 'button';
        up.textContent = '↑';
        up.title = 'Higher priority';
        up.className = NS + '-btn-priority';
        up.style.cssText = 'background: #2a2a3d; color: #FFD369; border: 1px solid rgba(255, 211, 105, 0.15); border-radius: 4px; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 10px; font-weight: bold;';
        up.onclick = () => reorderSkill(id, -1);

        const down = document.createElement('button');
        down.type = 'button';
        down.textContent = '↓';
        down.title = 'Lower priority';
        down.className = NS + '-btn-priority';
        down.style.cssText = up.style.cssText;
        down.onclick = () => reorderSkill(id, 1);

        row.appendChild(cb);
        row.appendChild(label);
        row.appendChild(up);
        row.appendChild(down);
        list.appendChild(row);
    });

    const hint = document.createElement('div');
    hint.style.cssText = 'margin-top: 10px; font-size: 10px; color: #78909c; font-style: italic; text-align: center; line-height: 1.3;';
    hint.textContent = 'Checked = tried in order (↑/↓ to reorder). Fallback to cheapest attack.';

    body.appendChild(toggleWrap);
    const hasHealSkill = Array.isArray(skills) && skills.some(s => String(s.target || 'enemy') === 'ally_alive');
    if (hasHealSkill) body.appendChild(thresholdWrap);
    body.appendChild(list);
    body.appendChild(hint);

    panel.appendChild(header);
    panel.appendChild(body);
    document.body.appendChild(panel);
}

        function reorderSkill(id, dir) {
            const cur = loadSelected();
            const idx = cur.indexOf(id);
            if (idx === -1) return;
            const newIdx = idx + dir;
            if (newIdx < 0 || newIdx >= cur.length) return;
            [cur[idx], cur[newIdx]] = [cur[newIdx], cur[idx]];
            saveSelected(cur);
            refreshSkillPlayerPanel(true);
        }

        function refreshSkillPlayerPanel(force = false) {
            const skills = getBattleSkills();
            if (!skills.length) return;
            const sig = skillSignature(skills);
            if (force || sig !== lastSkillSignature) {
                lastSkillSignature = sig;
                buildSkillPlayerPanel(skills);
            }
        }

        setInterval(refreshSkillPlayerPanel, 1500);
        setTimeout(refreshSkillPlayerPanel, 800);
    }

    function enablePvpPageEnhancements() {
        if (!location.href.includes('pvp.php') || location.href.includes('pvp_battle.php')) return;
        function linkRecentBattles() {
            document.querySelectorAll(".leader-card").forEach(card => {
                if (card.dataset.linkBound) return;
                const matchEl = card.querySelector(".info-pill span");
                if (!matchEl) return;
                const matchId = matchEl.textContent.replace("#", "").trim();
                if (!matchId) return;
                card.style.cursor = "pointer";
                card.addEventListener("click", () => { if (!window.getSelection().toString()) location.href = `/pvp_battle.php?match_id=${matchId}`; });
                card.addEventListener("auxclick", e => { if (e.button === 1) window.open(`/pvp_battle.php?match_id=${matchId}`, "_blank"); });
                card.dataset.linkBound = "true";
            });
        }
        function moveRecentBattles() {
            const mainCol = document.querySelector(".grid-col--main");
            if (mainCol) {
                document.querySelectorAll(".section").forEach(sec => {
                    if (sec.querySelector(".section-title")?.textContent.includes("Recent")) {
                        sec.style.order = "6";
                        mainCol.appendChild(sec);
                    }
                });
            }
        }
        const startEnhancements = () => {
            const recentSection = [...document.querySelectorAll(".section")].find(s => s.querySelector(".section-title")?.textContent.includes("Recent"));
            if (recentSection || document.querySelector(".grid-col--main")) {
                linkRecentBattles();
                moveRecentBattles();
                return true;
            }
            return false;
        };
        if (!startEnhancements()) {
            const observer = new MutationObserver(() => {
                if (startEnhancements()) observer.disconnect();
            });
            observer.observe(document.body, { childList: true, subtree: true });
        }
    }

    function enableBattlePassEnhancements() {
        if (!location.href.includes('/battle_pass.php')) return;
        function autoScrollToCurrentLevel() {
            const allCards = [...document.querySelectorAll('.level-card')];
            if (allCards.length === 0) return false;
            const nextCard = allCards.find(card => {
                const badge = card.querySelector('.lvl-badge.lvl-need');
                return badge && !card.querySelector('.claimed-tag');
            });
            if (!nextCard) return true;
            const scrollContainer = nextCard.closest('.bp-scroll');
            if (!scrollContainer) return true;
            const targetLeft = nextCard.offsetLeft - scrollContainer.clientWidth / 2 + nextCard.clientWidth / 2;
            document.querySelectorAll('.bp-scroll').forEach(c => { c.scrollLeft = targetLeft; });
            return true;
        }
        function syncScrollbars() {
            const scrollContainers = document.querySelectorAll('.bp-scroll');
            if (!scrollContainers.length) return false;
            let syncing = false;
            scrollContainers.forEach(cont => {
                if (cont.dataset.scrollSynced) return;
                cont.dataset.scrollSynced = 'true';
                cont.addEventListener('scroll', () => {
                    if (syncing) return;
                    syncing = true;
                    const x = cont.scrollLeft;
                    requestAnimationFrame(() => {
                        scrollContainers.forEach(o => {
                            if (o !== cont && Math.abs(o.scrollLeft - x) > 1) o.scrollLeft = x;
                        });
                        syncing = false;
                    });
                });
            });
            return true;
        }
        function waitForElements(callback, timeout = 8000) {
            const start = Date.now();
            const check = () => {
                if (callback()) return;
                if (Date.now() - start > timeout) return;
                requestAnimationFrame(check);
            };
            requestAnimationFrame(check);
        }
        waitForElements(() => {
            let ready = true;
            if (!syncScrollbars()) ready = false;
            if (!autoScrollToCurrentLevel()) ready = false;
            return ready;
        });
    }

    const Network = {
        async postForm(url, payload, retries = 2) {
            const fd = new FormData();
            Object.entries(payload || {}).forEach(([k, v]) => fd.append(k, v));
            for (let i = 0; i < retries; i++) {
                try {
                    const res = await fetch(url, { method: 'POST', body: fd, credentials: 'same-origin' });
                    const txt = await res.text();
                    try { return { ok: res.ok, data: JSON.parse(txt), raw: txt }; }
                    catch (_) { return { ok: res.ok, data: null, raw: txt }; }
                } catch (err) {
                    if (i === retries - 1) throw err;
                    await sleep(1000 * (i + 1));
                }
            }
        }
    };

    const User = {
        async getUserId() {
            let id = (typeof USER_ID !== "undefined" && USER_ID) || null;
            if (id) return id;
            const img = document.querySelector('.small-ava img[src*="user_"]');
            if (img) {
                const m = img.src.match(/user_(\d+)_/);
                if (m) return Number(m[1]);
            }
            return null;
        }
    };

    function initSettingsDrawer() {
        const bodyEl = document.body;
        if (!document.getElementById("settingsDrawer")) {
            const original = document.getElementById("qsDrawer");
            if (!original) return;
            const drawer = original.cloneNode(true);
            drawer.id = "settingsDrawer";
            const titleEl = drawer.querySelector(".title");
            const subtitleEl = drawer.querySelector(".subtitle");
            if (titleEl) titleEl.textContent = "Dagorath Alliance";
            if (subtitleEl) subtitleEl.textContent = " ";
            const closeBtn = drawer.querySelector(".qs-drawer-close");
            if (closeBtn) closeBtn.id = "closeSettingsDrawerBtn";
            const listEl = drawer.querySelector(".qs-list");
            if (listEl) listEl.innerHTML = `<div id="settingsDrawerContainer"></div>`;
            original.insertAdjacentElement("afterend", drawer);
        }
        if (!document.getElementById("openSettingsDrawerBtn")) {
            const originalBtn = document.getElementById("openQuickSetDrawerBtn");
            if (!originalBtn) return;
            const btn = originalBtn.cloneNode(true);
            btn.id = "openSettingsDrawerBtn";
            btn.className = "settings-drawer-trigger";
            btn.title = "Dagorath Alliance";
            btn.textContent = "⚙️";
            originalBtn.insertAdjacentElement("afterend", btn);
        }
        const openBtn = document.getElementById("openSettingsDrawerBtn");
        const closeBtn = document.getElementById("closeSettingsDrawerBtn");
        const backdrop = document.getElementById("battleDrawerBackdrop");
        if (!openBtn || !closeBtn || !backdrop) return;
        openBtn.addEventListener("click", () => bodyEl.classList.add("settingsdrawer-open"));
        closeBtn.addEventListener("click", () => { bodyEl.classList.remove("settingsdrawer-open"); });
        backdrop.addEventListener("click", () => { bodyEl.classList.remove("settingsdrawer-open"); });
    }

    function addSettingsGroup(groupId, title, elements) {
        const container = document.getElementById("settingsDrawerContainer");
        if (!container || document.getElementById(groupId)) return;
        if (!Array.isArray(elements)) elements = [elements];
        const group = document.createElement("div");
        group.className = "settings-group"; group.id = groupId;
        group.style.cssText = "display:flex;flex-direction:column;gap:4px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.1)";
        const titleEl = document.createElement("div"); titleEl.textContent = title; titleEl.style.cssText = "font-weight:700;font-size:12px";
        group.appendChild(titleEl);
        elements.forEach(el => group.appendChild(el));
        container.appendChild(group);
    }

    function createSettingsInput({ key, label, type = "checkbox", defaultValue = null, onChange = null }) {
    const storedValue = Storage.get(key, defaultValue);
    const container = document.createElement("label");
    container.className = "settings-input";
    container.style.cssText = "display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:6px";
    let input;
    if (type === "select") {
        input = document.createElement("select");
        input.style.cssText = "background:#fff;color:#1e1e2e;border:1px solid #ccc;border-radius:3px;padding:2px 4px;font-size:12px;width:auto;min-width:100px;";
        const options = [
            { value: 'default',    text: '⚔️ Default' },
            { value: 'light',      text: '☀️ Light' },
            { value: 'dark',       text: '🌙 Dark' },
            { value: 'midnight',   text: '🌌 Midnight Blue' },
            { value: 'ocean',      text: '🌊 Ocean' },
            { value: 'forest',     text: '🌲 Forest Green' },
            { value: 'gold',       text: '✨ Golden Luxury' },
            { value: 'tokyo',      text: '🗼 Tokyo Night' },
            { value: 'monokai',    text: '🎸 Monokai Pro' },
            { value: 'nord',       text: '❄️ Nord Arctic' },
            { value: 'dracula',    text: '🧛 Dracula' },
            { value: 'violet',     text: '💜 Purple Dream' },
            { value: 'matrix',     text: '🟢 Matrix' },
            { value: 'neon',       text: '💡 Neon' },
            { value: 'Autumn',    text: '🍂 Autumn' },
            { value: 'catppuccin', text: '🐱 Catppuccin Mocha' },
            { value: 'gruvbox',    text: '🪵 Gruvbox Dark' },
            { value: 'rosepine',   text: '🌸 Rosé Pine' },
            { value: 'solarized',  text: '🌞 Solarized Dark' },
            { value: 'everforest', text: '🌿 Everforest' },
            { value: 'onedark',    text: '🔵 One Dark' }
        ];
        options.forEach(opt => {
            const o = document.createElement('option');
            o.value = opt.value;
            o.textContent = opt.text;
            if (opt.value === storedValue) o.selected = true;
            input.appendChild(o);
        });
    } else {
        input = document.createElement("input");
        input.type = type;
        if (type === "checkbox") input.checked = Boolean(storedValue);
        else if (storedValue !== null) input.value = storedValue;

        if (type === "number") {
            input.style.width = "60px";
        }
    }
    input.dataset.settingKey = key;
    input.id = key.replace(/[^a-zA-Z0-9_-]/g, '_');
    const getValue = () => type === "checkbox" ? input.checked : type === "number" ? Number(input.value) : input.value;
    input.addEventListener("change", () => { Storage.set(key, getValue()); if (onChange) onChange(getValue(), input); });
    if (key === 'dagorath_theme') {
        input.disabled = !Storage.get('ui-improvements:enableCustomTheme', true);
    }
    if (type === "checkbox") {
        container.classList.add("switch-label");
        const slider = document.createElement("span"); slider.className = "slider";
        const labelText = document.createElement("span"); labelText.textContent = label;
        container.append(input, slider, labelText);
    } else {
        const textEl = document.createElement("span"); textEl.textContent = label; textEl.style.cssText = "margin:0 5px;font-size:12px";
        container.append(textEl, input);
    }
    return { container, input };
}

    let sideNavObserver;
    function removeCustomLinks() {
        document.querySelectorAll(".side-nav-item[data-veyra-link]").forEach(el => el.remove());
        if (sideNavObserver) { sideNavObserver.disconnect(); sideNavObserver = null; }
    }
    function injectFullNav() {
        removeCustomLinks();
        const addLink = (afterLabel, url, title, icon = "✨") => {
            const target = [...document.querySelectorAll(".side-nav-item")].find(el => el.querySelector(".side-label")?.textContent.trim() === afterLabel);
            if (!target) return;
            const link = document.createElement("a"); link.className = "side-nav-item"; link.href = url;
            if (location.pathname.includes(url)) link.classList.add("active");
            link.innerHTML = `<span class="side-icon">${icon}</span><span class="side-label">${title}</span>`;
            link.setAttribute("data-veyra-link", "true");
            target.insertAdjacentElement("afterend", link);
            return link;
        };
        addLink("Home", "/olympus.php", "Olympus", "🏛️");
        addLink("Merchant", "/black_merchant.php", "Black Merchant", "🕯️");
        addLink("Home", "/legendary_forge.php", "Legendary Forge", "✨");
        addLink("Battle Pass", "/weekly.php", "Weekly Leaderboard", "🏆");
        addLink("Home", "/shadow_army.php", "Shadow Army", "☠");
        addLink("Guild", "/guild_dungeon.php", "Guild Dungeons", "🏰");
        const sideNav = document.querySelector(".side-nav");
        if (sideNav && Storage.get("ui-improvements:useCustomNavigation", true)) {
            if (sideNavObserver) sideNavObserver.disconnect();
            sideNavObserver = new MutationObserver(() => {
                if (!Storage.get("ui-improvements:useCustomNavigation", true)) return;
                if (!document.querySelector(".side-nav-item[data-veyra-link]")) injectFullNav();
            });
            sideNavObserver.observe(sideNav, { childList: true, subtree: true });
        }
    }
	function parseDmgLimit(raw) {
    if (typeof raw === 'number') return raw;
    const s = String(raw ?? '').trim().toUpperCase().replace(/[,_\s]/g, '');
    if (!s) return 0;
    const m = s.match(/^(\d+(?:\.\d+)?)([KMB])?$/);
    if (!m) { const n = parseFloat(s); return isFinite(n) ? n : 0; }
    const base = parseFloat(m[1]);
    const mult = m[2] === 'K' ? 1e3 : m[2] === 'M' ? 1e6 : m[2] === 'B' ? 1e9 : 1;
    return Math.round(base * mult);
}
    const Skills = Object.freeze({
    slash: { id: "-0", cost: 1 },
    "power slash": { id: "-1", cost: 10 },
    "heroic slash": { id: "-2", cost: 50 },
    "ultimate slash": { id: "-3", cost: 100 },
    "legendary slash": { id: "-4", cost: 200 },
    "world breaker slash": { id: "-5", cost: 1000 }
});

    let attackStrategy = Storage.get("ui-improvements:attackStrategy", []);

    function normalizeOk(r) {
        const raw = String(r?.raw || "");
        const d = r?.data || {};
        const ok =
            d.status === "success" ||
            d.ok === true ||
            d.success === true ||
            /^\s*success\s*$/i.test(raw) ||
            /joined|already joined/i.test(raw);
        const msg =
            typeof d.message === "string" && d.message.trim() ? d.message :
            typeof d.error === "string" && d.error.trim() ? d.error :
            raw || (ok ? "OK" : "Failed");
        return { ok, msg, data: d, raw };
    }

    function buildResult(skill, ok, msg, damage = 0) {
        return { skill, ok, msg, damage };
    }

    function isAttackRateLimited(res) {
        if (res?.status === 429 || res?.status === 503) return true;
        const d = res?.data;
        if (d && typeof d === "object" && d.status === "error") {
            const m = String(d.message || "").toLowerCase();
            if (/slow down|too quickly|too fast|attacking too quickly|rate[\s_-]?limit|throttl/i.test(m)) return true;
        }
        const blob = `${res?.msg || ""} ${res?.raw || ""} ${typeof res?.data === "object" && res.data ? JSON.stringify(res.data) : ""}`.toLowerCase();
        return /rate[\s_-]?limit|too fast|too many requests|throttl|slow down|too quickly|attacking too quickly|wait (?:\d+|a few)|try again in|cooling down|not ready|please wait/i.test(blob);
    }

    function backoffMsForAttackRateLimit(res, attemptIndex) {
        if (res?.retryAfterMs != null && res.retryAfterMs > 0) return Math.min(res.retryAfterMs, 120000);
        const base = 800;
        const cap = 20000;
        return Math.min(cap, base * 2 ** attemptIndex);
    }

    function getAttackStrategyCost(s = []) {
        return s.reduce((t, x) => { const sk = Skills[x]; let c = sk?.cost || 0; return t + c; }, 0);
    }

    let stratSettingsBtn = null;
    let stratActionBtn = null;
    let attackObserver = null;

    function protectAttackButtons() {
        if (attackObserver) attackObserver.disconnect();
        attackObserver = new MutationObserver(() => {
            const enabled = Storage.get("ui-improvements:enableCustomAttackStrategy", true);
            if (!enabled) return;
            const selectBtn = document.getElementById("btnSelectVisible");
            if (!selectBtn) return;
            const settingsBtn = document.getElementById("btnAttackSettings");
            const stratBtn = document.getElementById("btnAttackStrat");
            if (!settingsBtn || !stratBtn) {
                if (stratSettingsBtn) stratSettingsBtn.remove();
                if (stratActionBtn) stratActionBtn.remove();
                createStrategicAttackUI(selectBtn);
            }
        });
        attackObserver.observe(document.querySelector(".qol-select-actions") || document.body, { childList: true, subtree: true });
    }

    function removeStrategicAttackUI() {
        if (stratSettingsBtn) { stratSettingsBtn.remove(); stratSettingsBtn = null; }
        if (stratActionBtn) { stratActionBtn.remove(); stratActionBtn = null; }
        const existingModal = document.getElementById("attackStratModal");
        if (existingModal) existingModal.remove();
        if (attackObserver) { attackObserver.disconnect(); attackObserver = null; }
    }

    function createStrategicAttackUI(selectBtn) {
        if (!selectBtn) return;
        let clearBtn = selectBtn.nextElementSibling;
        while (clearBtn && clearBtn.tagName !== 'BUTTON' && !clearBtn.textContent.toLowerCase().includes('clear')) {
            clearBtn = clearBtn.nextElementSibling;
        }
        const insertTarget = (clearBtn && clearBtn.tagName === 'BUTTON') ? clearBtn : selectBtn;
        const JOIN_URL = (typeof ENDPOINTS !== "undefined" && ENDPOINTS.JOIN) || "";
        const ATTACK_URL = (typeof ENDPOINTS !== "undefined" && ENDPOINTS.ATTACK) || "";

        if (!document.querySelector("#btnAttackSettings")) {
            stratSettingsBtn = document.createElement("button");
            stratSettingsBtn.id = "btnAttackSettings";
            stratSettingsBtn.type = "button";
            stratSettingsBtn.className = "btn btnAttackSettings";
            stratSettingsBtn.textContent = "⚡ Custom Settings";
            stratSettingsBtn.addEventListener("click", () => {
                if (document.getElementById("attackStratModal")) return;
                const overlay = document.createElement("div"); overlay.id = "attackStratModal"; overlay.className = "attack-strat-overlay";
                const modal = document.createElement("div"); modal.className = "attack-strat-modal";
                modal.innerHTML = `
                    <h3 class="attack-strat-title">⚡ Custom Strategy Builder</h3>
                    <div id="skillPicker" class="attack-strat-picker"></div>
                    <div class="attack-strat-label">Strategy order:</div>
                    <div id="strategyChips" class="attack-strat-chips"></div>
                    <div id="strategyMeta" class="attack-strat-meta"></div>
                    <div class="attack-strat-footer"><button class="btn attack-strat-close" id="attackStratClose">Close</button></div>
                `;
                overlay.appendChild(modal); document.body.appendChild(overlay);
                overlay.addEventListener("click", e => { if (e.target === overlay) overlay.remove(); });
                modal.querySelector("#attackStratClose").addEventListener("click", () => {
                    overlay.remove();
                    location.reload();
                });

                const picker = modal.querySelector("#skillPicker");
                const chipsWrap = modal.querySelector("#strategyChips");
                const meta = modal.querySelector("#strategyMeta");
                let useDamageLimit = Storage.get("ui-improvements:useDamageLimit", false);
                let damageLimitValue = Storage.get("ui-improvements:damageLimitValue", 0) || '';

                function save() {
                    Storage.set("ui-improvements:attackStrategy", attackStrategy);
                    Storage.set("ui-improvements:useDamageLimit", useDamageLimit);
                    Storage.set("ui-improvements:damageLimitValue", damageLimitValue);
                    let btnText = `⚡ Custom Join & Attack (${getAttackStrategyCost(attackStrategy)})`;
                    if (useDamageLimit) btnText += ` (limit ${damageLimitValue})`;
                    if (stratActionBtn) stratActionBtn.textContent = btnText;
                    updateAttackButtons();
                    renderMeta();
                }

                function renderMeta() {
                    const total = getAttackStrategyCost(attackStrategy);
                    meta.innerHTML = `Total stamina cost: <span class="total-stam-cost">${total}</span>`;
                    let dmgCont = document.getElementById("damageLimitContainer");
                    if (!dmgCont) {
                        dmgCont = document.createElement("div"); dmgCont.id = "damageLimitContainer"; dmgCont.className = "attack-strat-asterion";
                        const cb = document.createElement("input"); cb.type = "checkbox"; cb.id = "useDamageLimitCheckbox"; cb.checked = useDamageLimit; cb.className = "attack-strat-checkbox";
                        const lbl = document.createElement("label"); lbl.htmlFor = "useDamageLimitCheckbox"; lbl.className = "attack-strat-label"; lbl.textContent = "Use Damage Limit (useful for crits)";
                        const inp = document.createElement("input"); inp.type = "text"; inp.value = damageLimitValue; inp.id = "damageLimitInput"; inp.className = "attack-strat-damage-limit-input"; inp.style.display = useDamageLimit ? "inline-block" : "none";
                        cb.addEventListener("change", () => { useDamageLimit = cb.checked; inp.style.display = useDamageLimit ? "inline-block" : "none"; save(); });
                        inp.addEventListener("change", () => {
    const parsed = parseDmgLimit(inp.value);
    if (parsed <= 0) { inp.value = damageLimitValue || '1'; return; }
    damageLimitValue = inp.value.trim().toUpperCase();
    save();
});
                        dmgCont.append(cb, lbl, inp); meta.appendChild(dmgCont);
                    }
                }

                function renderStrategy() {
                    chipsWrap.innerHTML = "";
                    attackStrategy.forEach((skill, idx) => {
                        const chip = document.createElement("div"); chip.className = "attack-strat-chip";
                        const lbl = document.createElement("span"); lbl.className = "attack-strat-chip-label"; lbl.textContent = skill;
                        const controls = document.createElement("div"); controls.className = "attack-strat-chip-controls";
                        const up = document.createElement("button"); up.className = "attack-strat-chip-btn attack-strat-chip-up"; up.textContent = "↑"; up.title = "Move up";
                        const down = document.createElement("button"); down.className = "attack-strat-chip-btn attack-strat-chip-down"; down.textContent = "↓"; down.title = "Move down";
                        const del = document.createElement("button"); del.className = "attack-strat-chip-btn attack-strat-chip-remove"; del.textContent = "✕"; del.title = "Remove";
                        if (idx === 0) up.classList.add("is-disabled");
                        if (idx === attackStrategy.length - 1) down.classList.add("is-disabled");
                        up.onclick = () => { if (idx > 0) { [attackStrategy[idx-1], attackStrategy[idx]] = [attackStrategy[idx], attackStrategy[idx-1]]; save(); renderStrategy(); } };
                        down.onclick = () => { if (idx < attackStrategy.length-1) { [attackStrategy[idx+1], attackStrategy[idx]] = [attackStrategy[idx], attackStrategy[idx+1]]; save(); renderStrategy(); } };
                        del.onclick = () => { attackStrategy.splice(idx, 1); save(); renderStrategy(); };
                        controls.append(up, down, del);
                        chip.append(lbl, controls);
                        chipsWrap.appendChild(chip);
                    });
                    renderMeta();
                }

                Object.keys(Skills).forEach(skillName => {
                    const btn = document.createElement("button"); btn.className = "btn attack-strat-skill-btn"; btn.textContent = skillName;
                    btn.onclick = () => { attackStrategy.push(skillName); save(); renderStrategy(); };
                    picker.appendChild(btn);
                });

                renderStrategy();
            });
            insertTarget.insertAdjacentElement("afterend", stratSettingsBtn);
        }

        if (stratSettingsBtn && !document.querySelector("#btnAttackStrat")) {
            stratActionBtn = document.createElement("button");
            stratActionBtn.id = "btnAttackStrat";
            stratActionBtn.type = "button";
            stratActionBtn.className = "btn btnAttackStrat";
            const savedUseLimit = Storage.get("ui-improvements:useDamageLimit", false);
const savedLimitRaw = Storage.get("ui-improvements:damageLimitValue", 0);
let initBtnText = `⚡ Custom Join & Attack (${getAttackStrategyCost(attackStrategy)})`;
if (savedUseLimit && parseDmgLimit(savedLimitRaw) > 0) initBtnText += ` (limit ${savedLimitRaw})`;
stratActionBtn.textContent = initBtnText;
            stratSettingsBtn.insertAdjacentElement("afterend", stratActionBtn);

            stratActionBtn.addEventListener("click", async () => {
                const ids = [...document.querySelectorAll(".pickMonster:checked")].map(cb => parseInt(cb.dataset.mid || "0")).filter(Boolean);
                if (!ids.length) { alert("No monster selected."); return; }
                if (!JOIN_URL || !ATTACK_URL) { alert("JOIN/ATTACK endpoints not available."); return; }
                stratActionBtn.disabled = true;
                const originalText = stratActionBtn.textContent;
                stratActionBtn.textContent = "⏳ Strategy in progress...";
                document.querySelectorAll(".btnQuickJoinAttack").forEach(b => b.disabled = true);
                let completed = 0;
                const total = ids.length;
                potionsStaminaUsed = 0;
				potionsHpUsed = 0;
                const allResults = [];
                const statusEl = document.getElementById("lootStatus");
                if (statusEl) statusEl.textContent = `Strategic Attack: 0/${total}`;
                try {
                    for (const id of ids) {
                        const card = document.querySelector(`.monster-card[data-monster-id="${id}"]`);
                        if (!(card && card.dataset.joined === "1")) {
                            const joinRes = await doJoin(id);
                            if (!joinRes.ok) {
                                completed++;
                                allResults.push({ monsterId: id, joinMsg: joinRes.msg || "Join failed", attacks: [{ ok: false, msg: "Skipped (join failed)", damage: 0 }] });
                                if (statusEl) statusEl.textContent = `Strategic Attack: ${completed}/${total} (join failed)`;
                                continue;
                            }
                            if (card) { card.dataset.joined = "1"; card.dataset.unjoined = "0"; }
                        }
                        const stratResults = await performAttackStrat(id, attackStrategy, ({ totalDamage, results }) => {
    if (!statusEl) return;
    const dmgNow = results.reduce((s, r) => s + (r.damage || 0), 0);
    statusEl.textContent = `Strategic Attack: ${completed}/${total} | #${id} | Dmg: ${dmgNow.toLocaleString()} | Potions | Stamina = ${potionsStaminaUsed} | Full HP = ${potionsHpUsed}`;
});
                        allResults.push({ monsterId: id, joinMsg: '', attacks: stratResults });
                        completed++;
                        if (statusEl) statusEl.textContent = `Strategic Attack: ${completed}/${total} | Potions | Stamina = ${potionsStaminaUsed} | Full HP = ${potionsHpUsed}`;
                        await sleep(1100);
                    }
                } catch (e) {
                    alert("An error occurred.");
                } finally {
                    document.querySelectorAll(".btnQuickJoinAttack").forEach(b => b.disabled = false);
                    stratActionBtn.disabled = false;
                    stratActionBtn.textContent = originalText;
                    if (statusEl) statusEl.textContent = `Strategy finished. ${completed}/${total} monsters processed. Potions | Stamina = ${potionsStaminaUsed} | Full HP = ${potionsHpUsed}`;
                    if (allResults.length > 0) {
                        const sum = document.getElementById('bamSummary');
                        const list = document.getElementById('bamList');
                        const modal = document.getElementById('batchAttackModal');
                        if (sum && list && modal) {
                            const ok = allResults.filter(r => r.attacks.every(a => a.ok)).length;
                            const fail = allResults.length - ok;
                            sum.textContent = `Monsters: ${allResults.length} | Success: ${ok} | Failed: ${fail}`;
                            list.innerHTML = allResults.map(r => {
                                const monsterOk = r.attacks.every(a => a.ok);
                                const color = monsterOk ? '#7CFFB8' : '#ff6b6b';
                                const border = monsterOk ? 'rgba(0,255,140,.25)' : 'rgba(255,0,80,.25)';
                                const totalMonsterDamage = r.attacks.reduce((sumDmg, a) => sumDmg + (a.damage || 0), 0);
                                const attacksHtml = r.attacks.map(a => a.msg).join('<br>');
                                return `
                                    <div style="background:#1e1e2f;border:1px solid ${border};border-radius:10px;padding:10px 12px;margin-bottom:8px;">
                                        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.05);padding-bottom:6px;gap:8px;">
                                            <div style="font-weight:700;color:#e6e9ff;flex:0 0 auto;">#${r.monsterId}</div>
                                            <div style="font-size:13px;font-weight:700;color:#FFD369;flex:1 1 auto;text-align:center;">💥 Total Damage: ${totalMonsterDamage.toLocaleString()}</div>
                                            <div style="font-weight:800;color:${color};flex:0 0 auto;">${monsterOk ? '✅ OK' : '❌ FAIL'}</div>
                                        </div>
                                        <div style="margin-top:6px;color:#9aa0be;font-size:12px;line-height:1.45;">
                                            ${r.joinMsg ? `Join: ${r.joinMsg}<br>` : ''}
                                            ${attacksHtml}
                                        </div>
                                    </div>
                                `;
                            }).join('');
                            modal.style.display = 'flex';
                        }
                    }
                }
            });
        }
        updateAttackButtons();
        protectAttackButtons();
    }

    async function doJoin(monsterId) {
        const userId = await User.getUserId();
        if (!userId) return { ok: false, msg: "Missing userId" };
        const r = await Network.postForm((typeof ENDPOINTS !== "undefined" && ENDPOINTS.JOIN) || "", { monster_id: monsterId, user_id: userId });
        const n = normalizeOk(r);
        return { ok: n.ok, msg: n.msg, data: n.data, raw: n.raw };
    }

    async function doAttack(monsterId, skillId, stam) {
        const attackUrl = (typeof ENDPOINTS !== "undefined" && ENDPOINTS.ATTACK) || "";
        if (!attackUrl) return { ok: false, msg: "Attack endpoint not set", status: 0, retryAfterMs: null };
        const r = await Network.postForm(attackUrl, { monster_id: monsterId, skill_id: skillId, stamina_cost: stam });
        const n = normalizeOk(r);
        return { ok: n.ok, msg: n.msg, data: n.data, raw: n.raw, status: r.status, retryAfterMs: r.retryAfterMs };
    }

    async function performAttackStrat(monsterId, attackStrat, onProgress) {
    const useDamageLimit = Storage.get("ui-improvements:useDamageLimit", false);
    const damageLimitValue = parseDmgLimit(Storage.get("ui-improvements:damageLimitValue", 0));
    const results = [];
    let totalDamage = 0;

    const notify = () => { if (onProgress) onProgress({ totalDamage, results }); };
    notify();

    if (currentStamina <= 0) {
        currentStamina = await getPlayerStamina();
    }

    const limitActive = useDamageLimit && damageLimitValue > 0;
    const maxLoops = limitActive ? 1000 : 1;

    stratLoop: for (let loop = 0; loop < maxLoops; loop++) {
        if (limitActive && totalDamage >= damageLimitValue) break;

        for (const skillName of attackStrat) {
            const skill = Skills[skillName.toLowerCase()];
            if (!skill) {
                results.push(buildResult(skillName, false, `Unknown skill: ${skillName}`));
                notify();
                continue;
            }
            if (limitActive && totalDamage >= damageLimitValue) break stratLoop;

            if (currentStamina < safeStaminaThreshold) {
                if (!(await refillStaminaIfNeeded())) {
                    results.push(buildResult(skillName, false, `Stamina too low (${currentStamina}) and refill failed`));
                    notify();
                    break stratLoop;
                }
                notify();
            }

            if (currentStamina < skill.cost) {
                const refilled = await refillStaminaIfNeeded();
                notify();
                if (!refilled) {
                    results.push(buildResult(skillName, false, `Not enough stamina (need ${skill.cost}, have ${currentStamina}) and refill failed`));
                    break stratLoop;
                }
                if (currentStamina < skill.cost) {
                    results.push(buildResult(skillName, false, `Still not enough stamina after refill (need ${skill.cost}, have ${currentStamina})`));
                    break stratLoop;
                }
            }

            const maxRateLimitRetries = 8;
            let attackSuccess = false;
            let staminaRetry = false;

            for (let rateAttempt = 0; rateAttempt < maxRateLimitRetries; rateAttempt++) {
                const res = await doAttack(monsterId, parseInt(skill.id, 10), skill.cost);

                if (!res.ok && /you are dead/i.test(res.msg || '')) {
                    if (Storage.get('ui-improvements:autoReviveOnWave', true)) {
                        const revived = await reviveWithHpPotion();
                        notify();
                        if (revived) { rateAttempt--; continue; }
                        results.push(buildResult(skillName, false, `Dead and HP potion failed: ${res.msg}`));
                        notify();
                        break stratLoop;
                    } else {
                        results.push(buildResult(skillName, false, `Dead (auto-revive disabled): ${res.msg}`));
                        notify();
                        break stratLoop;
                    }
                }

                if (!res.ok && isAttackRateLimited(res) && rateAttempt < maxRateLimitRetries - 1) {
                    const waitMs = backoffMsForAttackRateLimit(res, rateAttempt);
                    await sleep(waitMs);
                    continue;
                }

                if (!res.ok && /not enough stamina/i.test(res.msg || '')) {
                    if (!staminaRetry) {
                        staminaRetry = true;
                        const refilled = await refillStaminaIfNeeded();
                        notify();
                        if (refilled) {
                            if (res.data && typeof res.data.stamina !== 'undefined') {
                                currentStamina = parseInt(res.data.stamina, 10);
                            } else {
                                currentStamina = await getPlayerStamina();
                            }
                            rateAttempt--; continue;
                        }
                    }
                    results.push(buildResult(skillName, false, `Not enough stamina, refill failed: ${res.msg}`));
                    notify();
                    break stratLoop;
                }

                const msg = res.msg || (res.ok ? `Attacked with ${skillName}` : `Attack failed with ${skillName}`);
				const serverTotal = Number(res.data?.totaldmgdealt);
				let damage = 0;
				if (Number.isFinite(serverTotal)) {
    				damage = serverTotal - totalDamage;
    				if (damage < 0) damage = 0;
    				totalDamage = serverTotal;
				} else {
    				const match = msg.match(/<strong>([\d,]+)<\/strong>/);
    				damage = match ? Number(match[1].replace(/,/g, "")) : 0;
    				totalDamage += damage;
				}
                
                results.push(buildResult(skillName, !!res.ok, msg, damage));

                notify();

                attackSuccess = !!res.ok;

                if (res.data && typeof res.data.stamina !== 'undefined') {
                    currentStamina = parseInt(res.data.stamina, 10);
                } else {
                    currentStamina = Math.max(0, currentStamina - skill.cost);
                }

                if (!attackSuccess) break stratLoop;
                break;
            }
        }

        if (!limitActive) break;
    }
    return results;
}

    function updateAttackButtons() {
        document.querySelectorAll(".btnQuickJoinAttack").forEach(btn => {
            const stam = parseInt(btn.dataset.stam) || 0;
            btn.textContent = `⚡ Quick Join & Attack (${stam})`;
        });
    }

    function toggleStrategicAttack(enabled) {
        if (enabled) {
            waitForElCb('#btnSelectVisible', (selectBtn) => { createStrategicAttackUI(selectBtn); });
        } else {
            removeStrategicAttackUI();
        }
    }

    function enableUnlockSelectLimit() {
        const btnSel = document.getElementById("btnSelectVisible");
        if (!btnSel) return;
        btnSel.textContent = "∞ Select Visible";
        btnSel.classList.add("btn-select-visible-enhanced");
        if (!btnSel.dataset.unlockEnhanced) {
            btnSel.dataset.unlockEnhanced = "true";
            btnSel.addEventListener("click", () => {
                let picked = 0;
                document.querySelectorAll(".monster-card").forEach(card => {
                    if (card.dataset.dead === "1" || card.style.display === "none") return;
                    const cb = card.querySelector(".pickMonster");
                    if (cb) { cb.checked = true; picked++; }
                });
                const statusEl = document.getElementById("batchAttackStatus");
                if (statusEl) statusEl.innerHTML = `Selected: <b>${picked}</b>`;
            });
        }
    }

    function disableUnlockSelectLimit() {
        const btnSel = document.getElementById("btnSelectVisible");
        if (btnSel) {
            const newBtn = btnSel.cloneNode(true);
            newBtn.classList.remove("btn-select-visible-enhanced");
            newBtn.textContent = "Select Visible";
            btnSel.parentNode.replaceChild(newBtn, btnSel);
        }
    }

    function toggleUnlockSelect(enabled) {
        if (enabled) {
            waitForElCb('#btnSelectVisible', () => enableUnlockSelectLimit());
        } else {
            disableUnlockSelectLimit();
        }
    }

    function applyGateInfo(disabled) {
        const gateInfo = document.querySelector(".gate-info-scroll");
        if (!gateInfo) return;
        if (disabled) {
            gateInfo.innerHTML = `<div class="gate-desc">Gate info hidden by Dagorath Alliance</div>`;
        } else {
            location.reload();
        }
    }

    function toggleMerchantBuyMax(enabled) {
        if (enabled) {
            injectMerchantBuyMax();
        } else {
            document.querySelectorAll('.buy-x-btn').forEach(btn => btn.remove());
        }
    }

    function injectMerchantBuyMax() {
        if (!(location.href.includes("merchant") || location.href.includes("black_merchant"))) return;
        if (!Storage.get("ui-improvements:enableBuyAllButtons", true)) return;
        function getGoldBalance() {
            const el = document.getElementById("goldBalance");
            return el ? parseInt(el.textContent.replace(/[^\d]/g, ""), 10) || 0 : 0;
        }
        function injectBuyX() {
            const goldBalance = getGoldBalance();
            document.querySelectorAll(".card").forEach(card => {
                if ((card.dataset.currency || "").toLowerCase() !== "gold") return;
                const price = parseInt(card.dataset.price || "0", 10);
                const maxQ = parseInt(card.dataset.maxq || "0", 10);
                const bought = parseInt(card.dataset.bought || "0", 10);
                const merchId = parseInt(card.dataset.merchId, 10);
                const remaining = maxQ - bought;
                if (!price || !maxQ || remaining <= 1) return;
                const affordable = Math.floor(goldBalance / price);
                const buyX = Math.min(remaining, affordable);
                const actions = card.querySelector(".actions");
                const buyBtn = actions?.querySelector(".buy-btn");
                if (!actions || !buyBtn) return;
                if (actions.querySelector(".buy-x-btn")) return;
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "btn buy-x-btn";
                btn.textContent = `Buy ${buyX}`;
                btn.disabled = buyX <= 0;
                btn.addEventListener("click", async () => {
                    if (btn.disabled) return;
                    const itemName = card.querySelector(".name")?.textContent?.trim() || "this item";
                    const totalCost = price * buyX;
                    if (!window.confirm(`Confirm Purchase\n\nBuy ${buyX} × ${itemName}\nCost: ${totalCost.toLocaleString()} Gold`)) return;
                    btn.disabled = true;
                    try {
                        const params = new URLSearchParams();
                        params.set("merch_id", merchId.toString());
                        params.set("qty", buyX.toString());
                        const res = await fetch("merchant_buy.php", {
                            method: "POST",
                            headers: { "Content-Type": "application/x-www-form-urlencoded" },
                            body: params.toString()
                        });
                        const data = await res.json().catch(() => ({}));
                        if ((data.status || "").trim() === "success") {
                            if (typeof adjustTopbarCurrency === "function") adjustTopbarCurrency("gold", -(price * buyX));
                            const infoRow = card.querySelector(".muted");
                            if (typeof data.remaining === "number") {
                                const newBought = maxQ - data.remaining;
                                if (infoRow) infoRow.textContent = `Bought: ${newBought} / ${maxQ}`;
                                card.dataset.bought = String(newBought);
                                btn.disabled = data.remaining <= 0;
                            } else {
                                const newBought = Math.min(maxQ, bought + buyX);
                                if (infoRow) infoRow.textContent = `Bought: ${newBought} / ${maxQ}`;
                                card.dataset.bought = String(newBought);
                                btn.disabled = newBought >= maxQ;
                            }
                        } else {
                            btn.disabled = false;
                        }
                    } catch { btn.disabled = false; }
                });
                actions.appendChild(btn);
            });
        }
        injectBuyX();
    }

    function buildSettingsUI() {
        if (!document.getElementById("settingsDrawerContainer")) return;
        
        addSettingsGroup("engine", "🔧 Dagorath Engine", [
            createSettingsInput({
                key: "ui-improvements:dagEngineEnabled",
                label: "📡 Monitor & Network",
                defaultValue: localStorage.getItem('dagorath_engine_disabled') !== 'true',
					onChange: (enabled) => {
    			localStorage.setItem("dagorath_engine_disabled", String(!enabled));
    			location.reload();
			}
            }).container,
            createSettingsInput({
                key: "ui-improvements:enableCustomTheme",
                label: "🌓 Custom Theme",
                defaultValue: currentTheme !== 'default',
                onChange: (enabled) => {
                    const themeSelect = document.getElementById('dagorath_theme');
                    if (enabled) {
                        if (themeSelect) themeSelect.disabled = false;
                    } else {
                        Storage.set('dagorath_theme', 'default');
                    }
                    location.reload();
                }
            }).container,
            createSettingsInput({
                key: "dagorath_theme",
                label: "Theme",
                type: "select",
                defaultValue: currentTheme,
                onChange: (val) => {
                    if (Storage.get("ui-improvements:enableCustomTheme", true)) {
                        applyTheme(val);
                    }
                }
            }).container
        ]);
        
        addSettingsGroup("global", "🌐 Global Settings", [
            createSettingsInput({
                key: "ui-improvements:useCustomNavigation",
                label: "≡ Custom Navigation",
                defaultValue: true,
                onChange: (v) => { if (v) injectFullNav(); else removeCustomLinks(); }
            }).container,
            createSettingsInput({
                key: "ui-improvements:enableBuyAllButtons",
                label: "🛒 Merchant Buy Max",
                defaultValue: true,
                onChange: toggleMerchantBuyMax
            }).container,
            createSettingsInput({
                key: "ui-improvements:barCollapsed",
                label: "👁️ Hide Top Bar",
                defaultValue: false,
                onChange: (v) => {
                    if (window.dagBarCollapse) window.dagBarCollapse.setCollapsed(v);
                }
            }).container,
            createSettingsInput({
                key: "ui-improvements:guildSorting",
                label: "👥 Members Sorting",
                defaultValue: true,
                onChange: (v) => { if (v) enableGuildSorting(); else location.reload(); }
            }).container,
            createSettingsInput({
                key: "ui-improvements:battlePassEnhance",
                label: "🎟️ Battle Pass Auto-Scroll",
                defaultValue: true,
                onChange: (v) => { if (v) enableBattlePassEnhancements(); else location.reload(); }
            }).container,
            createSettingsInput({
                key: "dagorath_toggle_mana",
                label: "💠 Auto Mana Potion",
                defaultValue: true,
                onChange: (v) => {}
            }).container,
            createSettingsInput({
                key: "dagorath_toggle_hp",
                label: "🧪 Auto Full HP Potion",
                defaultValue: true,
                onChange: (v) => {}
            }).container,
            createSettingsInput({
                key: "dagorath_toggle_worldbreaker",
                label: "💥 World Breaker Slash",
                defaultValue: true,
                onChange: (v) => {
                    if (location.href.includes('battle.php')) {
                        location.reload();
                    }
                }
            }).container
        ]);

        addSettingsGroup("wave-page", "🌊 Wave", [
            createSettingsInput({
                key: "ui-improvements:unlockSelectLimit",
                label: "♾️ Unlock Select Limit",
                defaultValue: true,
                onChange: (v) => toggleUnlockSelect(v)
            }).container,
            createSettingsInput({
                key: "ui-improvements:enableCustomAttackStrategy",
                label: "⚡ Strategic Attack",
                defaultValue: true,
                onChange: (v) => toggleStrategicAttack(v)
            }).container,
            createSettingsInput({
                key: "ui-improvements:enableStaminaManagement",
                label: "⚡ Strategic Stamina Refill",
                defaultValue: true,
                onChange: (v) => {}
            }).container,
            createSettingsInput({
                key: "ui-improvements:staminaUseLargePotion",
                label: "⚡ Large Stamina Potion",
                defaultValue: useLargeStaminaPotion,
                onChange: (val) => { useLargeStaminaPotion = val; }
            }).container,
            createSettingsInput({
                key: "ui-improvements:staminaUseFullPotion",
                label: "⚡ Full Stamina Potion",
                defaultValue: useFullStaminaPotion,
                onChange: (val) => { useFullStaminaPotion = val; }
            }).container,
            createSettingsInput({
                key: "ui-improvements:staminaMaxRefills",
                label: "⚡ Refills (0 = ♾️)",
                type: "number",
                defaultValue: maxStaminaRefills,
                onChange: (val) => { maxStaminaRefills = val; }
            }).container,
            createSettingsInput({
                key: "ui-improvements:staminaSafeThreshold",
                label: "⚡ Safe Threshold",
                type: "number",
                defaultValue: safeStaminaThreshold,
                onChange: (val) => { safeStaminaThreshold = val; }
            }).container,
			createSettingsInput({
    			key: "ui-improvements:autoReviveOnWave",
    			label: "⚡ Auto-Revive (Full HP)",
    			defaultValue: true,
    			onChange: (v) => {}
    		}).container,
            createSettingsInput({
                key: "ui-improvements:disableGateInfoToggle",
                label: "🚪 Disable Gate Info",
                defaultValue: true,
                onChange: applyGateInfo
            }).container
        ]);
        
        addSettingsGroup("pvp", "⚔️ PvP", [
            createSettingsInput({
                key: "ui-improvements:autoPvp",
                label: "⚔️ Auto PvP Loop",
                defaultValue: true,
                onChange: (v) => {
                    autoPvpEnabled = v;
                    if (!v) {
                        localStorage.setItem('pvpAutoRun', 'false');
                        window.__pvpLoopRunning = false;
                    } else if (localStorage.getItem('pvpAutoRun') === 'true') {
                        startLoop();
                    }
                }
            }).container,
            createSettingsInput({
                key: "ui-improvements:pvpHUD",
                label: "⚔️ PvP Battle HUD",
                defaultValue: true,
                onChange: (v) => { if (v) initPvpHUD(); else location.reload(); }
            }).container,
            createSettingsInput({
                key: "ui-improvements:pvpPageEnhance",
                label: "⚔️ PvP Recents Links",
                defaultValue: true,
                onChange: (v) => { if (v) enablePvpPageEnhancements(); else location.reload(); }
            }).container,
            createSettingsInput({
                key: "ui-improvements:pvpSkillPlayer",
                label: "🎯 Manual Player Skill",
                defaultValue: true,
                onChange: (v) => { if (v) initPvpSkillPlayer(); else location.reload(); }
            }).container
        ]);     
    }

    function applyInitialStates() {
        if (Storage.get('ui-improvements:guildSorting', true) && location.pathname.startsWith('/guild_members.php')) {
            enableGuildSorting();
        }

        injectPvpStyle();
        autoPvpEnabled = Storage.get('ui-improvements:autoPvp', true);
        if (autoPvpEnabled && localStorage.getItem('pvpAutoRun') === 'true') {
            startLoop();
        }

        if (Storage.get('ui-improvements:pvpHUD', true) && location.href.includes('pvp_battle.php')) {
            initPvpHUD();
        }
        if (Storage.get('ui-improvements:pvpSkillPlayer', true) && location.href.includes('pvp_battle.php')) {
            initPvpSkillPlayer();
        }
        if (Storage.get('ui-improvements:pvpPageEnhance', true) && location.href.includes('pvp.php') && !location.href.includes('pvp_battle.php')) {
            enablePvpPageEnhancements();
        }
        if (Storage.get('ui-improvements:battlePassEnhance', true) && location.href.includes('/battle_pass.php')) {
            enableBattlePassEnhancements();
        }

        if (Storage.get("ui-improvements:useCustomNavigation", true)) {
            injectFullNav();
        }
        if (Storage.get("ui-improvements:enableBuyAllButtons", true)) {
            injectMerchantBuyMax();
        }
        if (window.dagBarCollapse) {
            const realState = window.dagBarCollapse.isCollapsed();
            Storage.set("ui-improvements:barCollapsed", realState);
            const cb = document.getElementById('ui-improvements_barCollapsed');
            if (cb) cb.checked = realState;
        }
        if (location.href.includes('/active_wave.php')) {
            if (Storage.get("ui-improvements:enableCustomAttackStrategy", true)) {
                waitForElCb('#btnSelectVisible', (btn) => createStrategicAttackUI(btn));
            }
            if (Storage.get("ui-improvements:unlockSelectLimit", true)) {
                waitForElCb('#btnSelectVisible', () => enableUnlockSelectLimit());
            }
            if (Storage.get("ui-improvements:disableGateInfoToggle", true)) {
                waitForElCb('.gate-info-scroll', () => applyGateInfo(true));
            }
        }

        autoUpdatePotionIds();

        const savedTheme = Storage.get('dagorath_theme', 'default');
        const themeEnabled = Storage.get('ui-improvements:enableCustomTheme', true);
        if (themeEnabled) {
            applyTheme(savedTheme);
            const themeSelect = document.getElementById('dagorath_theme');
            if (themeSelect) themeSelect.value = savedTheme;
        }
    }

    addGlobalStyle(`
        .switch-label { position: relative; display: inline-flex; align-items: center; font-size: 12px; user-select: none; }
        .switch-label input[type="checkbox"] { display: none; }
        .switch-label .slider { position: relative; width: 28px; height: 16px; background-color: #ccc; border-radius: 20px; transition: background-color 0.3s; }
        .switch-label .slider::before { content: ""; position: absolute; width: 12px; height: 12px; left: 2px; top: 2px; background: white; border-radius: 50%; transition: transform 0.3s; }
        .switch-label input[type="checkbox"]:checked + .slider { background-color: #4caf50; }
        .switch-label input[type="checkbox"]:checked + .slider::before { transform: translateX(12px); }
        .settings-drawer-trigger {
            position: fixed; right: 175px; bottom: 17px; z-index: 10001;
            background: #24263a; border: 1px solid #2f324d; box-shadow: 0 10px 24px rgba(0,0,0,.6);
            border-radius: 12px; color: #fff; display: flex; align-items: center; justify-content: center;
            line-height: 1; cursor: pointer; font-weight: 700; font-size: 14px; padding: 10px 12px; gap: 6px;
        }
        #settingsDrawer {
            position: fixed; top: 0; right: -280px; width: 260px; max-width: 80vw; height: 100vh;
            background: #1a1b25; border-left: 1px solid #2f324d; box-shadow: 0 0 30px rgba(0,0,0,.8);
            z-index: 10002; padding: 16px; display: flex; flex-direction: column; gap: 12px;
            transition: right .25s ease; color: #fff; font-family: Arial, sans-serif;
        }
        #settingsDrawerContainer { display: flex; flex-direction: column; gap: 8px; margin-bottom: 135px; }
        body.settingsdrawer-open #battleDrawerBackdrop { display: block; }
        body.settingsdrawer-open #settingsDrawer { right: 0; }
        .custom-loot-btn { background: #333; border: none; border-radius: 8px; padding: 8px 12px; font-size: 13px; line-height: 1.2; color: #fff; cursor: pointer; box-shadow: 0 6px 18px rgba(0,0,0,.6); border: 1px solid #2b2d44; white-space: nowrap; }
        .attack-strat-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.6); z-index: 9999; display: flex; align-items: center; justify-content: center; }
        .attack-strat-modal { background: #1f2233; padding: 16px; border-radius: 8px; width: 470px; margin: 5px; color: #e6e8ff; box-shadow: 0 10px 30px rgba(0,0,0,.4); max-height: 70%; overflow: auto; }
        .attack-strat-title { margin: 0 0 10px; }
        .attack-strat-picker { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
        .attack-strat-label { font-size: 12px; color: #9aa0be; margin-bottom: 6px; }
        .attack-strat-chips { display: flex; flex-direction: column; gap: 6px; }
        .attack-strat-meta { margin-top: 10px; font-size: 12px; color: #9aa0be; }
        .attack-strat-footer { margin-top: 14px; text-align: right; }
        .attack-strat-chip { display: flex; align-items: center; background: #2d3154; padding: 6px 10px; border-radius: 8px; font-size: 12px; width: 100%; box-sizing: border-box; }
        .attack-strat-chip-label { flex: 1; text-transform: capitalize; }
        .capitalize { text-transform: capitalize; }
        .attack-strat-chip-controls { display: flex; align-items: center; gap: 5px; }
        .attack-strat-chip-btn { background: none; border: none; cursor: pointer; color: #9aa0be; font-size: 12px; padding: 5px 15px; background-color: #1f2233; border-radius:5px }
        .attack-strat-chip-remove { color: #ef4444; }
        .attack-strat-chip-btn.is-disabled { opacity: 0.3; pointer-events: none; }
        .attack-strat-skill-btn { font-size: 12px; padding: 4px 8px; background: #151728; border-color: #2d3154; text-transform: capitalize; }
        .total-stam-cost { color: #FFD369; font-weight: 700; text-shadow: 0 0 6px rgba(255,211,105,.6); }
        .attack-strat-checkbox { width: 16px; height: 16px; padding-right: 10px }
        .attack-strat-label { cursor: pointer; }
        .attack-strat-damage-limit-input { width: 120px; padding: 2px 4px; border-radius: 4px; border: 1px solid #2d3154; background: #2d3154; color: #e6e8ff; }

        #btnAttackSettings, #btnAttackStrat {
            display: inline-block !important; vertical-align: top !important; margin: 0 0 0 6px !important;
            padding: 0 14px !important; line-height: 28px !important; height: 30px !important;
            box-sizing: border-box !important; font-size: 14px !important; font-weight: 600 !important;
            visibility: visible !important; opacity: 1 !important; position: relative !important;
            z-index: 1 !important; pointer-events: auto !important;
            background: #4a1010 !important; color: #f0c0a0 !important;
            border: 1px solid #8b3a3a !important;
            box-shadow: 0 0 10px rgba(255,140,0,0.7), 0 0 20px rgba(255,100,0,0.4) !important;
            transition: box-shadow 0.2s ease !important;
            top: 4px !important;
        }
        #btnAttackSettings:hover, #btnAttackStrat:hover {
            box-shadow: 0 0 14px rgba(255,140,0,0.9), 0 0 28px rgba(255,80,0,0.6) !important;
        }
        .btn-select-visible-enhanced {
            display: inline-block !important; vertical-align: top !important; margin: 0 6 0 0px !important;
            padding: 0 14px !important; line-height: 28px !important; height: 30px !important;
            box-sizing: border-box !important; font-size: 14px !important; font-weight: 600 !important;
            visibility: visible !important; opacity: 1 !important; position: relative !important;
            z-index: 1 !important; pointer-events: auto !important;
            background: #4a1010 !important; color: #f0c0a0 !important;
            border: 1px solid #8b3a3a !important;
            box-shadow: 0 0 10px rgba(255,140,0,0.7), 0 0 20px rgba(255,100,0,0.4) !important;
            transition: box-shadow 0.2s ease !important;
            top: 4px !important;
        }
        .btn-select-visible-enhanced:hover {
            box-shadow: 0 0 14px rgba(255,140,0,0.9), 0 0 28px rgba(255,80,0,0.6) !important;
        }
    `);

    injectPvpStyle();
    createButton();

    setTimeout(() => {
        initSettingsDrawer();
        buildSettingsUI();
        const themeEnabled = Storage.get('ui-improvements:enableCustomTheme', true);
        const themeSelect = document.getElementById('dagorath_theme');
        if (themeSelect) {
            themeSelect.disabled = !themeEnabled;
            if (!themeEnabled) themeSelect.value = 'default';
        }
        applyInitialStates();
    }, 400);

})();