// ==UserScript==
// @name         Dagorath-Dungeon + Gribble Farmer + Auto-Join Cube + Auto Shadow Army Progression
// @namespace    urn:dagorath:local
// @version      5.1.4.5
// @updateURL    https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-dungeon.user.js
// @downloadURL  https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-dungeon.user.js
// @description  Cooperative AUTO order: Shadowbridge collection > Wave mini-bosses > Solo PvP > Cube PvE > Castle > optional Shadowbridge final 7B. No waiting lock. Large Stamina Potions only; corpses first.
// @author       Dagorath Alliance
// @match        https://demonicscans.org/*
// @match        https://www.demonicscans.org/*
// @match        https://veyragame.com/*
// @match        https://www.veyragame.com/*
// @exclude      https://demonicscans.org/title/*
// @exclude      https://www.demonicscans.org/title/*
// @exclude      https://veyragame.com/title/*
// @exclude      https://www.veyragame.com/title/*
// @exclude      https://demonicscans.org/*paypal*
// @exclude      https://www.demonicscans.org/*paypal*
// @exclude      https://veyragame.com/*paypal*
// @exclude      https://www.veyragame.com/*paypal*
// @exclude      https://demonicscans.org/*checkout*
// @exclude      https://www.demonicscans.org/*checkout*
// @exclude      https://veyragame.com/*checkout*
// @exclude      https://www.veyragame.com/*checkout*
// @exclude      https://demonicscans.org/*payment*
// @exclude      https://www.demonicscans.org/*payment*
// @exclude      https://veyragame.com/*payment*
// @exclude      https://www.veyragame.com/*payment*
// @exclude      https://demonicscans.org/*purchase*
// @exclude      https://www.demonicscans.org/*purchase*
// @exclude      https://veyragame.com/*purchase*
// @exclude      https://www.veyragame.com/*purchase*
// @exclude      https://demonicscans.org/*login*
// @exclude      https://www.demonicscans.org/*login*
// @exclude      https://veyragame.com/*login*
// @exclude      https://www.veyragame.com/*login*
// @exclude      https://demonicscans.org/*register*
// @exclude      https://www.demonicscans.org/*register*
// @exclude      https://veyragame.com/*register*
// @exclude      https://www.veyragame.com/*register*
// @exclude      https://demonicscans.org/*logout*
// @exclude      https://www.demonicscans.org/*logout*
// @exclude      https://veyragame.com/*logout*
// @exclude      https://www.veyragame.com/*logout*
// @grant        none
// @run-at       document-end
// @noframes
// ==/UserScript==
// 5.1.4.5 (2026-12-27, not by Dagorath): the ⚙️ DMG tab is now ⚙️ Settings, marked "5.1.4.5": per dungeon its settings and its
//   monsters together, also when no dungeon is open. Changes save at once and reach other open tabs. The Large pots limit is
//   no longer lowered to the number of potions owned at that moment.
// 5.1.4.4 (2026-12-27, not by Dagorath): Dragon Realm Wilderness loot counts as wave loot for the level-up refill, marked "5.1.4.4";
//   EXP per damage and the EXP cap are read from one battle page per monster type.
// 5.1.4.3 (2026-12-26, not by Dagorath): finisher for Shadowbridge mobs and Gribble, marked "5.1.4.3": damage beyond a mob's
//   last HP counts for loot, so a mob with too little HP left gets one big enough last swing instead of being skipped.
//   Options A and C no longer stop at Gribble; one mob that can't be joined no longer stops the run.
// 5.1.4.2 (2026-12-26, not by Dagorath): Shadowbridge fixes, marked "5.1.4.2" in the code: option C hits ordinary mobs too;
//   the boss starts sooner and tops up stamina before joining; ⚙️ DMG targets raise treat mobs and the boss; no double names.
// 5.1.4.1 (2026-12-26, not by Dagorath): doesn't run in frames, so no menu button in the game's pop-up windows (expeditions etc.).

(function () {
    'use strict';
    // Never run on checkout / payment / account pages (they don't load the game's styles,
    // and no farming should ever touch them). Backup for the @exclude lines above.
    if (/paypal|checkout|payment|purchase|billing|stripe|login|register|logout|signup|signin/i.test(location.pathname + location.search)) return;

    // Any iframe (the game's expedition pop-ups, our internal heal iframe): the page around it
    // already runs this script, so no second menu button and no second copy of the automation.
    // Backup for @noframes above.
    if (window.top !== window.self) return;

    const O = window.location.origin;
    const URLS = {
        dungeons: O + '/guild_dungeon.php',
        loc: O + '/guild_dungeon_location.php',
        loot: O + '/dungeon_loot.php',
        joinBattle: O + '/dungeon_join_battle.php',
        damage: O + '/damage.php',
        shadowAct: O + '/guild_dungeon_cube_army_action.php',
        shadowEnter: O + '/guild_dungeon_cube_army_enter.php',
        battle: O + '/battle.php',
        inventory: O + '/inventory.php',
        useItem: O + '/use_item.php',
    };
    const FORM_HDR = { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' };
    const LOOT_DELAY = 300;
    const GRIBBLE_NAME = 'gribble junk-magus';
    const GRIBBLE_SKILL = { id: 0, cost: 1 };
    const GRIBBLE_LOCS = [2, 4];
    const GRIBBLE_CAPS = { '1M': 1_000_000, '10M': 10_000_000 };
    // v4.10.85: Gribble target is a choice — 1M (Full Stamina Potion) or 10M (+ large treat, default).
    // Applies everywhere: every Shadowbridge mode, the AUTO sequence, PROGRESS and the counters.
    function dmGribbleCap(){try{return GRIBBLE_CAPS[localStorage.getItem('dagorath_gribble_cap')]||10_000_000}catch{return 10_000_000}}
    function dmGribbleLabel(){return dmGribbleCap()>=10_000_000?'10M':'1M'}
    // Gribble's actual target: a value typed in ⚙️ DMG wins, else the 1M/10M dropdown.
    function dmGribbleTarget(){try{return dmCustomCap('Gribble Junk-Magus')||dmGribbleCap()}catch{return dmGribbleCap()}}
    const GRIBBLE_ATK_DELAY = 220;
    // Gribble calibrates its OWN damage baseline; Priority Farm estimates may
    // come from another monster and must not dictate this target's skill size.
    let gribbleDamagePerSta=null;
    /* v5.0.7: per-monster MAX ATTACK (⚙️ DMG tab). The script still picks the biggest attack that
       fits the remaining gap (no overkill), but never above this one. AUTO = unchanged behaviour.
       Base stamina costs; the Asterion multiplier is applied by the game itself. */
    const DM_ATTACK_KEY='dagorath_dm_attack_v1';
    const DM_ATTACK_TYPES=[
        {k:'SLASH',label:'Slash',cost:1},
        {k:'POWER',label:'Power',cost:10},
        {k:'HEROIC',label:'Heroic',cost:50},
        {k:'ULTIMATE',label:'Ultimate',cost:100},
        {k:'LEGENDARY',label:'Legendary',cost:200},
        {k:'WORLD_BREAKER',label:'World Breaker',cost:1000}
    ];
    const DM_WORLD_BREAKER={k:'WORLD_BREAKER',label:'World Breaker Slash',name:'World Breaker Slash',id:-5,cost:1000,m:1000};
    function dmLoadAttacks(){try{const x=JSON.parse(localStorage.getItem(DM_ATTACK_KEY)||'{}');return x&&typeof x==='object'?x:{}}catch{return {}}}
    function dmAttackChoice(name){
        try{
            const all=dmLoadAttacks(),k=dmNormName(name);
            if(all[k])return all[k];
            const ck=dmCanon(name),alt=Object.keys(all).find(x=>dmCanon(x)===ck);
            return alt?all[alt]:'AUTO';
        }catch{return 'AUTO';}
    }
    // Filter an attack list (largest first) to the monster's max attack.
    function dmAttackList(name,list){
        const ch=dmAttackChoice(name);
        if(!ch||ch==='AUTO')return list;
        if(ch==='WORLD_BREAKER')return [DM_WORLD_BREAKER,...list.filter(s=>s.id!==-5)];
        const t=DM_ATTACK_TYPES.find(x=>x.k===ch);
        if(!t)return list;
        const out=list.filter(s=>s.k!=='FIREBALL'&&s.id!==4&&Number(s.cost)<=t.cost);
        return out.length?out:list;
    }
    const GRIBBLE_ATTACKS=[
        {id:-4,cost:200,name:'Legendary Slash'},
        {id:-3,cost:100,name:'Ultimate Slash'},
        {id:-2,cost:50,name:'Heroic Slash'},
        {id:-1,cost:10,name:'Power Slash'},
        {id:0,cost:1,name:'Slash'}
    ];
    function gribbleChooseAttack(remaining,stamina){
        const available=dmAttackList('Gribble Junk-Magus',GRIBBLE_ATTACKS).filter(s=>stamina>=s.cost);
        if(!available.length)return null;
        // One Slash calibrates each run before using a large-cost skill.
        if(!(gribbleDamagePerSta>0))return available[available.length-1];
        // Prefer the largest affordable attack whose NORMAL estimated damage
        // does not exceed the remaining target; do not intentionally overkill.
        return available.find(s=>gribbleDamagePerSta*s.cost<=remaining)
            ||available[available.length-1];
    }
    function gribbleRecordAttack(skill,delta){
        if(!(delta>0)||!(skill?.cost>0))return;
        const observed=delta/skill.cost;
        // Critical hits must not inflate the baseline for subsequent attacks.
        gribbleDamagePerSta=gribbleDamagePerSta==null
            ? observed : Math.min(gribbleDamagePerSta,observed);
    }


    /* Shadowbridge Priority Farmer: A/B/C fixed; D dynamic; collection queue includes Gribble separately */
    const PF_KEY='dagorath_shadowbridge_priority_farmer';
    const PF_GRIBBLE='gribble junk-magus';
    const PF_SHADOW_BOSS_CAP=7_000_000_000;
    // v4.10.90: Shadowbridge boss (Prince Grixkar) target is a choice: 2B, 3B or 7B (default 7B).
    const SB_BOSS_CAPS={'2B':2_000_000_000,'3B':3_000_000_000,'7B':7_000_000_000};
    function dmShadowBossCap(){try{return SB_BOSS_CAPS[localStorage.getItem('dagorath_sb_boss_cap')]||PF_SHADOW_BOSS_CAP}catch{return PF_SHADOW_BOSS_CAP}}
    function dmShadowBossLabel(){const v=dmShadowBossCap();return v>=1e9?(v/1e9)+'B':String(v);}
    const PF_SHADOW_BOSS_LOC=5;
    const PF_SKILLS=[
      {k:'LEGENDARY',label:'Legendary Slash',id:-4,cost:200,m:200},
      {k:'ULTIMATE',label:'Ultimate Slash',id:-3,cost:100,m:100},
      {k:'HEROIC',label:'Heroic Slash',id:-2,cost:50,m:50},
      {k:'POWER',label:'Power Slash',id:-1,cost:10,m:10},
      {k:'SLASH',label:'Slash',id:0,cost:1,m:1}
    ];
    const PF_SLASH=PF_SKILLS[4],PF_DELAY=120;
    const PF_FIREBALL={k:'FIREBALL',label:'Fireball',id:4,cost:200,manaCost:30};
    const PF_PIP='pip tanglefoot';
    const PF_PIP_CAP=10_000_000;
    const PF_NIB='nib wickfingers';
    const PF_NIB_CAP=6_000_000;

    // Evidence: Shadowbridge Possible Loot screenshots (October 2026), updated 2026-10-21.
    // Screenshots: Talla supplies guaranteed Treat S again at 6M.
    // Skrit Gear drops Goblin Essence/ordinary equipment in the provided battle;
    // it is NOT an Arcane Treat M target. Shagra 4M = guaranteed Treat S;
    // Gorvash 10M = 15% Treat M. Names/targets are explicitly evidence-based.
    // Only these explicit names are collection targets. Orc/Goblin Essence alone
    // is not considered pet food; common unrelated gear is not a collection target.
    // A mob with both feed and potions occurs once, at its highest relevant cap.
    const PF_COLLECTION_TARGETS=Object.freeze({
      'nib wickfingers':      {group:0,cap:6_000_000,tiers:[3_000_000,6_000_000],hp:20_000_000,loot:'Arcane Treat S'},
      'pip tanglefoot':       {group:0,cap:10_000_000,  hp:20_000_000,loot:'Arcane Treat M'},
      'talla flint-stem':    {group:0,cap:9_000_000,tiers:[3_000_000,4_000_000,6_000_000,9_000_000],hp:25_000_000,loot:'Arcane Treat S/M + Small Stamina Potion'},
      'droknar night-blade': {group:0,cap:4_000_000,   hp:25_000_000,loot:'Arcane Treat S'},
      'vorga ash-shaman':    {group:0,cap:4_000_000,   hp:38_000_000,loot:'Arcane Treat S'},
      'shagra bone-singer':  {group:0,cap:4_000_000,   hp:35_000_000,loot:'Arcane Treat S (100% at 4M)'},
      'gorvash the stone-ram': {group:0,cap:10_000_000,hp:100_000_000,loot:'Arcane Treat M (15% at 10M)'},
      'rukka the wolf raider':{group:0,cap:10_000_000,hp:50_000_000,loot:'Arcane Treat M'},
    });
    // Tie-break: group 0 Pet Feed (Talla also supplies potions), 1 potion-only,
    // 2 Gribble. No equipment-only targets. LIVE CURRENT HP is primary.
    // Gribble always participates in the collection queue with live HP priority.
    const PF_COLLECTION_GRIBBLE_ALWAYS_ON=true;
    function pfCollectionMeta(m){
        return PF_COLLECTION_TARGETS[pfNorm(m?.name)] || null;
    }
    // 5.1.4.3: overkill DOES count (see dmFinisherPlan). Only server-read LIVE current HP may
    // establish eligibility; max HP is NEVER a substitute for this check.
    function pfCollectionStrictHp(m){
        const hp=Number(m?.currentHp),max=Number(m?.maxHp);
        return Number.isFinite(hp)&&hp>0&&Number.isFinite(max)&&max>=hp?hp:null;
    }
    function pfCollectionTiers(m,gribble=false){
        // Boss is never a normal loot target; only the explicit post-clear
        // Shadowbridge boss stage is allowed to use this 7B tier.
        if(Number(m?.locId)===PF_SHADOW_BOSS_LOC)return [dmCustomCap(m?.name)||dmShadowBossCap()]; // 5.1.4.2: the boss's own ⚙️ DMG target counts here too
        if(gribble||pfNorm(m?.name)===PF_GRIBBLE)return [dmGribbleTarget()];
        const custom=dmCustomCap(m?.name);
        if(custom>0)return [custom];
        const info=pfCollectionMeta(m);
        if(info)return [...(info.tiers||[info.cap])].sort((a,b)=>a-b);
        // v5.0.1: non-treat mobs (full-loot mode) use their roster default instead of "no tier".
        const def=dmDefaultCap(m?.name);
        return def>0?[def]:[];
    }
    /* 5.1.4.3 FINISHER. The swing that kills a mob is credited in full, also beyond its last HP, so a loot
       target stays reachable as long as (1) the swings before the last can't kill it, even with a critical,
       and (2) the last one covers what is still missing, even on a low roll. The range (damage per stamina,
       lowest / highest) comes from this player's own recent hits. Not for the boss: billions are missing there. */
    const DM_HITS_KEY='dagorath_pf_hit_samples_v1',DM_HITS_MAX=80,DM_HITS_AGE=3*86400000;
    function dmHitSamples(){try{const x=JSON.parse(localStorage.getItem(DM_HITS_KEY)||'[]');return Array.isArray(x)?x.filter(h=>h&&h.v>0&&Date.now()-h.at<DM_HITS_AGE):[]}catch{return []}}
    function dmHitSample(name,skill,damage){
        if(!(damage>0)||!(skill?.cost>0)||skill.k==='FIREBALL'||skill.id===4)return;
        try{localStorage.setItem(DM_HITS_KEY,JSON.stringify([...dmHitSamples(),{n:dmCanon(name),v:damage/skill.cost,at:Date.now()}].slice(-DM_HITS_MAX)))}catch{}
    }
    function dmHitRange(name){
        const all=dmHitSamples();if(!all.length)return null;
        const own=all.filter(h=>h.n===dmCanon(name)),pool=own.length>=4?own:all,few=pool.length<10;
        const lo=Math.min(...pool.map(h=>h.v))*(few?0.9:0.97);
        // Few hits seen: allow for a critical that hasn't shown up yet.
        return {lo,hi:Math.max(Math.max(...all.map(h=>h.v))*1.1,few?lo*2:0)};
    }
    // Cheapest safe way to deal 'need' to a mob with 'hp' left (hp < need), or null. Only .first is swung;
    // the plan is made again with the HP left after it. rivals: others are hitting it too, prefer one swing.
    function dmFinisherPlan(m,need,hp,rivals=false){
        if(!(need>0)||!(hp>0)||Number(m?.locId)===PF_SHADOW_BOSS_LOC)return null;
        const skills=dmAttackList(m.name,PF_SKILLS).filter(k=>k.cost<=(pfMaxSta>0?pfMaxSta:Infinity));
        const range=dmHitRange(m.name);
        if(!range){ // nothing measured yet: one Legendary (or Ultimate) at once, a test Slash could kill it
            const big=skills.filter(k=>k.cost<=200).sort((a,b)=>b.cost-a.cost)[0];
            return big?.cost>=100?{first:big,cost:big.cost,swings:1}:null;
        }
        const openers=skills.filter(k=>k.cost>=10).sort((a,b)=>b.cost-a.cost);
        let best=null,single=null;
        const offer=p=>{if(!best||p.cost<best.cost||(p.cost===best.cost&&p.swings<best.swings))best=p};
        for(const last of skills){
            const missing=Math.ceil(need/range.lo-last.cost);
            if(missing<=0){const p={first:last,cost:last.cost,swings:1};if(!single||p.cost<single.cost)single=p;offer(p);continue;}
            for(let open=Math.ceil(missing/10)*10;open*range.hi<hp;open+=10){
                const parts=[];let left=open;
                for(const o of openers)while(left>=o.cost&&parts.length<4){parts.push(o);left-=o.cost;}
                if(left||parts.length>3)continue;
                offer({first:parts[0],cost:open+last.cost,swings:parts.length+1});break;
            }
        }
        return rivals&&single?single:best;
    }
    function pfCollectionReachableCap(m,personalDamage,liveHp,ceiling=Infinity,gribble=false){
        const damage=Number(personalDamage);
        if(!Number.isFinite(damage)||damage<0||!Number.isFinite(liveHp)||liveHp<0)return 0;
        let tiers=pfCollectionTiers(m,gribble).filter(t=>t<=ceiling);
        // v5.0.1: a mob with no known tier (e.g. full-loot target read from the game) uses its planned cap.
        if(!tiers.length&&Number.isFinite(ceiling)&&ceiling>0)tiers=[ceiling];
        // Higher still-available reward tier preferred; an already achieved
        // smaller tier is returned to signal 'no additional attainable loot'.
        const possible=tiers.filter(t=>t<=damage+liveHp||!!dmFinisherPlan(m,t-damage,liveHp)); // 5.1.4.3: or with a finisher
        return possible.length?possible[possible.length-1]:0;
    }
    async function pfCollectionReadCurrentMob(m){
        const html=await getHTML(`${URLS.loc}?instance_id=${m.instanceId}&location_id=${m.locId}`);
        if(typeof html!=='string'||!html.trim())throw Error(`Unknown HP for ${m.name}: empty location reply`);
        const found=parseMonstersFromLocationDoc(parseDoc(html),m.instanceId,m.locId)
          .find(x=>String(x.dgmid)===String(m.dgmid));
        if(!found||found.isDead)return null;
        if(pfCollectionStrictHp(found)===null)throw Error(`Unknown live HP for ${m.name} #${m.dgmid}: no overkill safety`);
        return found;
    }
    function pfCollectionResponseHp(data){
        const raw=data?.hp?.value;
        if(raw===null||raw===undefined)return null;
        const n=Number(String(raw).replace(/,/g,''));
        return Number.isFinite(n)&&n>=0?n:null;
    }
    function pfCollectionPlanFromMobs(mobs){
        return mobs.filter(m=>!m.isDead&&m.dgmid&&!dmMonsterDisabled(m.name,'Shadowbridge'))
           .map(m=>({mob:m,info:pfCollectionMeta(m)}))
           .filter(x=>x.info)
           // v4.10.82: a ⚙️ DMG target for this monster replaces its built-in collection target.
           .map(x=>({mob:x.mob,cap:dmCustomCap(x.mob.name)||x.info.cap,group:x.info.group,loot:x.info.loot}));
    }
    const PF_PROFILES={
      LOOT:{label:'Collection: Lowest HP → Feed/Potions → Gribble',caps:{}},
      // Boss final is its own runtime profile: needed when pfUpdate() renders
      // the Priority panel after the first confirmed calibration attack.
      SB_BOSS:{label:'Shadowbridge final boss — personal 7B',caps:{}},
      A:{label:'A — Efficiency',caps:{'2|talla flint-stem':6000000,'3|pip tanglefoot':10000000,'3|rukka the wolf raider':10000000,'4|rukka the wolf raider':10000000,'4|gorvash the stone-ram':10000000,'1|vorga ash-shaman':4000000,'2|shagra bone-singer':4000000,'3|droknar night-blade':4000000}},
      B:{label:'B — Useful Max',caps:{'2|talla flint-stem':9000000,'3|pip tanglefoot':10000000,'3|rukka the wolf raider':10000000,'4|rukka the wolf raider':10000000,'4|gorvash the stone-ram':10000000,'1|vorga ash-shaman':4000000,'2|shagra bone-singer':4000000,'3|droknar night-blade':4000000}},
    };
    // v4.10.84: plain-language description of each Shadowbridge mode.
    // v4.10.87: on screen the modes are AUTO, A, B, C. Internal codes stay AUTO, A, C, D
    // (old B and C were the same, merged into internal 'C' = shown as B; full loot 'D' = shown as C).
    const PF_MODE_LETTER={AUTO:'AUTO',A:'A',C:'B',D:'C'};
    const PF_STRATEGY_HELP={
        AUTO:'Gribble only, at the Gribble amount chosen beside it (1M or 10M).',
        A:'Cheapest treat amounts (Talla 6M) + Gribble. Least stamina.',
        C:'Treat + potion mobs at their full drop amounts (Talla 9M, Pip/Rukka/Gorvash 10M), plus Gribble. Weakest first.',
        D:'Every normal mob to its top loot amount + Gribble. Clears fast, most stamina.'
    };
    // v4.10.86: one-time move — the old AUTO (treats + potions + Gribble) is now C.
    try{if(localStorage.getItem('dagorath_pf_mode_c_migr_v1')!=='1'){const k=PF_KEY,raw=localStorage.getItem(k);
        // old AUTO → C (same behaviour); a very old saved 'C' used to be read as B, keep it B.
        if(raw){const x=JSON.parse(raw);if(x&&(x.strategy==='AUTO'||x.strategy==='C')){x.strategy=x.strategy==='AUTO'?'C':'B';localStorage.setItem(k,JSON.stringify(x));}}
        localStorage.setItem('dagorath_pf_mode_c_migr_v1','1');}}catch{}
    const PF_LOG_KEY='dagorath_pf_log_v47';
    const PF_AUTO_SEEN_KEY='dagorath_pf_auto_seen_instance_v47'; // legacy: means started/observed, NOT complete
    // New marker forces a safe boss-stage check for instances previously marked
    // complete by v4.10.61 (which only finished loot targets).
    const PF_AUTO_COMPLETE_KEY='dagorath_pf_auto_complete_instance_v464_boss7b';
    // Collection-only completion is NOT a completed boss. Re-enabling the boss
    // must resume stage 3 for the same instance, without replaying collection.
    const PF_AUTO_COLLECTION_ONLY_KEY='dagorath_pf_collection_only_v478';
    function pfCollectionOnlyId(){
        try{return String(localStorage.getItem(PF_AUTO_COLLECTION_ONLY_KEY)||'')}catch{return''}
    }
    function pfShadowBossEnabled(){
        try{const x=JSON.parse(localStorage.getItem(PF_KEY)||'{}');return x.finalBossEnabled!==false;}
        catch{return pfCfg.finalBossEnabled!==false;}
    }
    function pfBossDisabledForMob(m){
        return pfProfile==='SB_BOSS' && Number(m?.locId)===PF_SHADOW_BOSS_LOC && !pfShadowBossEnabled();
    }
    function pfFinishWithoutBoss(instanceId){
        const id=String(instanceId);
        if(!/^\d+$/.test(id))throw Error('Invalid collection-only instance');
        localStorage.setItem(PF_AUTO_COLLECTION_ONLY_KEY,id);
        if(pfCollectionOnlyId()!==id)throw Error('Collection-only marker not persisted');
        pfClearResourceRetry(id);
        pfClearShadowPreempt(id,'final boss disabled');
        pfPublishShadowReady(id,false);
        pfLog('AUTO Shadowbridge collection complete — boss OFF',`#${id} | room 5 skipped; boss can be re-enabled for this instance`);
        pfUiSet('complete',id,2,'Collection complete; final boss OFF');
    }
    const PF_AUTO_RETRY_KEY='dagorath_pf_auto_preflight_retry_v424';
    const PF_AUTO_RETRY_LIMIT=5;
    const PF_AUTO_RETRY_DELAYS=[5000,10000,20000,40000,60000];

    // Resource exhaustion is different from a startup/read failure. If AUTO is
    // still enabled, the same Shadowbridge instance must remain eligible for a
    // future retry because natural stamina, a new level-up corpse, or a changed
    // authorised potion budget can make progress possible later.
    const PF_AUTO_RESOURCE_RETRY_KEY='dagorath_pf_auto_resource_retry_v439';
    const PF_AUTO_RESOURCE_RETRY_DELAYS=[30000,60000,120000];
    let pfWatcherBusy=false,pfManualStartupBusy=false;
    function pfCompletedShadowbridgeId(){
        try{return String(localStorage.getItem(PF_AUTO_COMPLETE_KEY)||'')}catch{return''}
    }
    function pfMarkShadowbridgeComplete(id){
        const sid=String(id||'');
        if(!/^\d+$/.test(sid))return;
        try{localStorage.setItem(PF_AUTO_COMPLETE_KEY,sid);if(pfCollectionOnlyId()===sid)localStorage.removeItem(PF_AUTO_COLLECTION_ONLY_KEY)}catch{}
        pfLog('Shadowbridge completion committed',`#${sid} | lower-priority dungeons may resume`);
    }
    function pfGetStartupRetry(){
        try{
            const x=JSON.parse(localStorage.getItem(PF_AUTO_RETRY_KEY)||'null');
            return x&&/^\d+$/.test(String(x.id||''))&&Number.isInteger(x.attempts)&&x.attempts>0?x:null;
        }catch{return null;}
    }
    function pfClearStartupRetry(){try{localStorage.removeItem(PF_AUTO_RETRY_KEY)}catch{}}
    function pfRecordStartupRetry(id,reason){
        const previous=pfGetStartupRetry(),attempts=previous?.id===String(id)?previous.attempts+1:1;
        const nextAt=Date.now()+PF_AUTO_RETRY_DELAYS[Math.min(attempts-1,PF_AUTO_RETRY_DELAYS.length-1)];
        try{localStorage.setItem(PF_AUTO_RETRY_KEY,JSON.stringify({id:String(id),attempts,nextAt,reason,at:Date.now()}))}catch{}
        pfLog('AUTO startup retry',`#${id} | no mutation; attempt ${attempts}/${PF_AUTO_RETRY_LIMIT}; ${reason}`);
        if(attempts>=PF_AUTO_RETRY_LIMIT){
            pfUiSet('error',id,1,'startup without verified stamina; use RUN ACTIVE after verifying the game');
        }else{
            pfUiSet('stopped',id,1,`stamina verification; retry in ${Math.ceil((nextAt-Date.now())/1000)}s (${attempts}/${PF_AUTO_RETRY_LIMIT})`);
        }
    }

    function pfGetResourceRetry(){
        try{
            const x=JSON.parse(localStorage.getItem(PF_AUTO_RESOURCE_RETRY_KEY)||'null');
            return x&&/^\d+$/.test(String(x.id||''))&&Number.isInteger(x.attempts)&&x.attempts>0?x:null;
        }catch{return null}
    }
    function pfClearResourceRetry(id=null){
        const x=pfGetResourceRetry();
        if(!x)return;
        if(id!=null&&String(x.id)!==String(id))return;
        try{localStorage.removeItem(PF_AUTO_RESOURCE_RETRY_KEY)}catch{}
    }
    function pfRecordResourceRetry(id,stage,reason){
        const sid=String(id);
        const previous=pfGetResourceRetry();
        const attempts=previous?.id===sid?previous.attempts+1:1;
        const delay=PF_AUTO_RESOURCE_RETRY_DELAYS[Math.min(attempts-1,PF_AUTO_RESOURCE_RETRY_DELAYS.length-1)];
        const nextAt=Date.now()+delay;
        const row={id:sid,stage:Number(stage)||1,attempts,nextAt,reason:String(reason||'stamina unavailable'),at:Date.now()};
        try{localStorage.setItem(PF_AUTO_RESOURCE_RETRY_KEY,JSON.stringify(row))}catch{}
        pfLog('AUTO resource retry scheduled',`#${sid} | stage ${row.stage} | attempt ${attempts} | retry ~${Math.round(delay/1000)}s | ${row.reason}`);
        pfUiSet('stopped',sid,row.stage,`stamina/resources unavailable; automatic retry in ~${Math.round(delay/1000)}s`);
        return row;
    }
    // Runtime errors are different from resource exhaustion, but neither should
    // trigger an immediate five-second retry loop. Keep the same retry journal
    // and the Shadowbridge priority hold while waiting. No mutation is retried
    // blindly; each retry starts with fresh authoritative server checks.
    function pfRecordRuntimeRetry(id,stage,error){
        const sid=String(id),previous=pfGetResourceRetry();
        const attempts=previous?.id===sid?previous.attempts+1:1;
        const delay=PF_AUTO_RESOURCE_RETRY_DELAYS[Math.min(attempts-1,PF_AUTO_RESOURCE_RETRY_DELAYS.length-1)];
        const reason=`run error: ${String(error?.message||error||'unknown').slice(0,180)}`;
        const row={id:sid,stage:Number(stage)||1,attempts,nextAt:Date.now()+delay,reason,at:Date.now()};
        try{localStorage.setItem(PF_AUTO_RESOURCE_RETRY_KEY,JSON.stringify(row))}catch{}
        pfLog('AUTO runtime retry scheduled',`#${sid} | stage ${row.stage} | next in ${Math.round(delay/1000)}s | ${reason}`);
        pfUiSet('error',sid,row.stage,`${reason} | next check in ${Math.round(delay/1000)}s`);
        return row;
    }
    // One mutation-owning dungeon farmer across tabs (not a lock on passive UI/scan).
    // Shadowbridge is the highest-priority mutation owner. Cube PvE / Castle
    // cooperatively yield between mutations as soon as a new Shadowbridge is seen.
    // The owner is per-document, not sessionStorage (duplicated tabs can clone it).
    const PF_RUN_LEASE_KEY='dagorath_dungeon_mutation_owner_v422';
    const PF_RUN_OWNER=(typeof crypto!=='undefined' && typeof crypto.randomUUID==='function')?crypto.randomUUID():`pf-${Date.now()}-${Math.random()}`;
    const PF_RUN_LEASE_MS=180000;
    const PF_RUN_LEASE_STALE_MS=30000;
    const PF_REFRESH_RESUME_KEY='dagorath_dungeon_refresh_resume_v437';
    const PF_REFRESH_RESUME_MAX_AGE=10*60*1000;
    let pfPageUnloading=false,pfStartupResumeBusy=false;
    let pfRunLeaseDepth=0;
    let pfStaminaDeniedFloor=null;
    let pfCorpseScanUncertain=false;

    // Cooperative priority protocol v1. Only actively actionable tasks may publish
    // short-lived intent. A waiting timer, missing stamina or an unavailable boss
    // MUST NOT keep other automations blocked. The combat mutation lease still
    // protects every actual POST; intent is never treated as a physical lease.
    const PF_PRIORITY_SHADOW_KEY='dagorath_priority_shadow_collect_v1';
    const PF_PRIORITY_WAVE_KEY='dagorath_priority_wave_due_v1';
    const PF_PRIORITY_PVP_KEY='dagorath_priority_pvp_ready_v1';
    const PF_PRIORITY_INTENT_MS=20000;
    let pfCubeActivityAt=0,pfCastleActivityAt=0,pfCubeWatchCheckedAt=0;
    const PF_BOOT_GRACE_UNTIL=Date.now()+15000; // first allow higher-priority watchers to initialize
    function pfIntentRead(key){
        try{
            const row=JSON.parse(localStorage.getItem(key)||'null');
            return row&&row.ready===true&&Number(row.until)>Date.now()?row:null;
        }catch{return null;}
    }
    function pfPublishShadowReady(id,ready,reason=''){
        try{
            if(ready)localStorage.setItem(PF_PRIORITY_SHADOW_KEY,JSON.stringify({ready:true,id:String(id),owner:PF_RUN_OWNER,until:Date.now()+PF_PRIORITY_INTENT_MS,reason}));
            else {const previous=JSON.parse(localStorage.getItem(PF_PRIORITY_SHADOW_KEY)||'null');if(!previous?.owner||previous.owner===PF_RUN_OWNER||Number(previous.until)<Date.now())localStorage.removeItem(PF_PRIORITY_SHADOW_KEY);}
        }catch{}
    }
    function pfHigherPriorityReady(forTask){
        // v5.0.5: no dungeon outranks another any more (fair turns, see dmMayStart).
        // Only live activities that really can't overlap still make dungeons wait.
        const wave=pfIntentRead(PF_PRIORITY_WAVE_KEY);
        const pvp=pfIntentRead(PF_PRIORITY_PVP_KEY);
        if(!['shadow-collection','wave'].includes(forTask) && wave)return 'Wave mini-bosses';
        if(!['shadow-collection','wave','pvp'].includes(forTask) && pvp)return 'Solo PvP';
        if(['castle','cube','shadow-boss'].includes(forTask) && Object.values(shadowCycleActive).some(Boolean))return 'Cube PvP / Shadow Army';
        return null;
    }
    // New Shadowbridge detection can preempt lower-priority Castle/Cube PvE work.
    let pfShadowPreempt={instanceId:null,requestedAt:0,reason:''};

    function pfLeaseHeartbeatAt(x){
        if(!x)return 0;
        const direct=Number(x.heartbeat||x.updated||0);
        if(direct>0)return direct;
        // Backward compatible with pre-v4.10.31 leases: their "until" was renewed
        // every 10s, so until - lease duration is a reliable last-heartbeat estimate.
        const until=Number(x.until||0);
        return until>0?Math.max(0,until-PF_RUN_LEASE_MS):0;
    }
    function pfLeaseIsLive(x){
        if(!x||typeof x!=='object')return false;
        const now=Date.now(),until=Number(x.until||0),beat=pfLeaseHeartbeatAt(x);
        return until>now && beat>0 && (now-beat)<=PF_RUN_LEASE_STALE_MS;
    }
    function pfLeaseShortOwner(owner){return String(owner||'?').slice(0,8)}
    function pfLeaseDescribe(x){
        if(!x)return 'none';
        const now=Date.now(),beat=pfLeaseHeartbeatAt(x),age=beat?Math.max(0,now-beat):null;
        return `owner=${pfLeaseShortOwner(x.owner)}${x.owner===PF_RUN_OWNER?'(this)':'(other)'} label="${x.label||''}" live=${pfLeaseIsLive(x)} heartbeatAge=${age==null?'?':age+'ms'} expiresIn=${Math.round((Number(x.until||0)-now)/1000)}s path="${x.path||''}"`;
    }
    function pfReadRunLease(){
        try {const x=JSON.parse(localStorage.getItem(PF_RUN_LEASE_KEY)||'null');return x&&typeof x==='object'?x:null}
        catch{return null}
    }
    function pfRunLeaseOwned(){
        const x=pfReadRunLease();
        return pfRunLeaseDepth>0 && x?.owner===PF_RUN_OWNER && Number(x.until)>Date.now();
    }
    function pfRunLeaseAvailable(){
        const x=pfReadRunLease();
        return !x || x.owner===PF_RUN_OWNER || !pfLeaseIsLive(x);
    }
    function pfActiveWaveLeaseLive(){
        // Active Wave v1.5.27 holds this separate lease while making attack
        // mutations. Guild Dungeon must not POST concurrently with World Boss.
        // The key is used by both standalone Wave and DagNet globalLock.
        try{
            const owner=String(localStorage.getItem('dagorath_global_attack_owner')||'');
            const heartbeat=Number(localStorage.getItem('dagorath_global_attack_heartbeat')||0);
            // v4.10.81: the hr408 World Boss finisher uses owner "worldboss" on the same lock.
            return (owner==='wave'||owner==='worldboss')&&heartbeat>0&&Date.now()-heartbeat<=60000;
        }catch(_){return false;}
    }
    function pfAcquireRunLease(label){
        if(pfActiveWaveLeaseLive()){
            pfLog('Dungeon lease waits for Wave',`${label} | World Boss/Wave owns shared attack lock; deferring dungeon mutation`);
            return false;
        }
        const x=pfReadRunLease();
        if(x && x.owner!==PF_RUN_OWNER && pfLeaseIsLive(x)){
            pfLog('Dungeon lease blocked',`${label} | ${pfLeaseDescribe(x)}`);
            return false;
        }
        if(x && x.owner!==PF_RUN_OWNER && !pfLeaseIsLive(x)){
            pfLog('Dungeon stale lease reclaimed',`${label} | previous ${pfLeaseDescribe(x)}`);
        }
        if(pfRunLeaseDepth>0 && !pfRunLeaseOwned()){
            pfLog('Dungeon lease lost',`${label} | current ${pfLeaseDescribe(pfReadRunLease())} | stopping to avoid concurrent attacks`);
            pfStopFlag=true;gribbleActive=false;
            return false;
        }
        const now=Date.now();
        const oldOwn=x?.owner===PF_RUN_OWNER?x:null;
        const row={
            owner:PF_RUN_OWNER,
            until:now+PF_RUN_LEASE_MS,
            heartbeat:now,
            startedAt:Number(oldOwn?.startedAt)||now,
            label,
            path:location.pathname+location.search
        };
        try{localStorage.setItem(PF_RUN_LEASE_KEY,JSON.stringify(row))}catch(e){
            pfLog('Dungeon lease write failed',`${label} | ${e?.message||e}`);
            return false;
        }
        const verify=pfReadRunLease();
        if(verify?.owner!==PF_RUN_OWNER){
            pfLog('Dungeon lease verify failed',`${label} | after write ${pfLeaseDescribe(verify)}`);
            return false;
        }
        pfRunLeaseDepth++;
        pfLog('Dungeon lease acquired',`${label} | owner=${pfLeaseShortOwner(PF_RUN_OWNER)} depth=${pfRunLeaseDepth}`);
        return true;
    }
    function pfReleaseRunLease(){
        if(pfRunLeaseDepth<=0)return;
        pfRunLeaseDepth--;
        if(pfRunLeaseDepth!==0){
            pfLog('Dungeon lease nested release',`owner=${pfLeaseShortOwner(PF_RUN_OWNER)} depth=${pfRunLeaseDepth}`);
            return;
        }
        const row=pfReadRunLease();
        if(row?.owner===PF_RUN_OWNER){
            try{localStorage.removeItem(PF_RUN_LEASE_KEY)}catch{}
            pfLog('Dungeon lease released',`${row.label||''} | owner=${pfLeaseShortOwner(PF_RUN_OWNER)}`);
        }
    }
    function pfRequestShadowPreempt(instanceId,reason=''){
        const id=String(instanceId||'');
        if(!id)return;
        const changed=pfShadowPreempt.instanceId!==id;
        pfShadowPreempt={instanceId:id,requestedAt:Date.now(),reason:String(reason||'')};
        if(changed)pfLog('SHADOWBRIDGE PRIORITY REQUEST',`#${id} | ${reason||'lower-priority mutation owner must yield'}`);
    }
    function pfClearShadowPreempt(instanceId,reason=''){
        if(!pfShadowPreempt.instanceId)return;
        if(instanceId && String(instanceId)!==String(pfShadowPreempt.instanceId))return;
        pfLog('Shadowbridge priority cleared',`#${pfShadowPreempt.instanceId}${reason?' | '+reason:''}`);
        pfShadowPreempt={instanceId:null,requestedAt:0,reason:''};
    }
    // Waiting for OTHER players to clear the normal rooms is a passive phase,
    // not a resource or combat reservation. Do not lock out Castle/Cube while
    // the boss has not unlocked and no Shadowbridge POST can be performed.
    function pfIsPassiveShadowBossWait(instanceId,resource=pfGetResourceRetry()){
        return !!(resource && resource.kind==='boss-gate-wait' &&
            String(resource.id)===String(instanceId) && Number(resource.stage)===3 &&
            Number(resource.nextAt)>Date.now());
    }
    function pfShadowPriorityWaiting(){
        return false; // v5.0.5: Shadowbridge no longer has priority — fair turns instead.
        if(!pfCfg?.autoOpen||!pfShadowPreempt.instanceId)return false;
        const id=String(pfShadowPreempt.instanceId);
        const resource=pfGetResourceRetry(),startup=pfGetStartupRetry();
        if(resource?.id===id && (Number(resource.stage)===3 || Date.now()<Number(resource.nextAt||0)))return false;
        if(startup?.id===id && (startup.attempts>=PF_AUTO_RETRY_LIMIT || Date.now()<Number(startup.nextAt||0)))return false;
        return true;
    }
    /* v5.0.5 FAIR TURNS: Shadowbridge, Castle and Cube PvE share one stamina pool, so only one
       attacks at a time — but none has absolute priority any more (Shadowbridge, with 261 mobs,
       used to starve the Castle and the Cube). A dungeon may start unless another one has been
       waiting longer than its own last turn. Nobody is interrupted mid-run. */
    const DM_TURNS_KEY='dagorath_dm_turns_v1';
    function dmTurnsRead(){try{const x=JSON.parse(localStorage.getItem(DM_TURNS_KEY)||'{}');return {last:x.last||{},wait:x.wait||{},idle:x.idle||{}}}catch{return {last:{},wait:{},idle:{}}}}
    function dmTurnsWrite(t){try{localStorage.setItem(DM_TURNS_KEY,JSON.stringify(t))}catch{}}
    // v5.1.2: a dungeon that just found nothing to do (all capped / boss still locked) or that can't run
    // for a reason unrelated to the others (game Auto Farm left on) must not hold the queue.
    const DM_IDLE_MS=5*60000;
    function dmNoteWaiting(family){const t=dmTurnsRead();if(Number((t.idle||{})[family]||0)>Date.now())return;if(!t.wait[family])t.wait[family]=Date.now();dmTurnsWrite(t);}
    function dmNoteIdle(family){const t=dmTurnsRead();t.idle=t.idle||{};t.idle[family]=Date.now()+DM_IDLE_MS;delete t.wait[family];dmTurnsWrite(t);}
    function dmNoteBusyWork(family){const t=dmTurnsRead();if(t.idle&&t.idle[family]){delete t.idle[family];dmTurnsWrite(t);}}
    function dmNoteStart(family){const t=dmTurnsRead();t.last[family]=Date.now();delete t.wait[family];dmTurnsWrite(t);}
    function dmClearWait(family){const t=dmTurnsRead();if(t.wait[family]){delete t.wait[family];dmTurnsWrite(t);}}
    // Last known open instances per type (kept by fetchDungeonIds) — a dungeon type with nothing
    // open must never hold the others up.
    let dmLastIds=null;
    function dmHasOpen(kind){return !!(dmLastIds&&(dmLastIds.active?.[kind]||[]).length);}
    function dmMayStart(family){
        const t=dmTurnsRead(),now=Date.now(),mine=Number(t.last[family]||0);
        for(const f of ['shadow','castle','cube']){
            if(f===family)continue;
            const w=Number(t.wait[f]||0);
            if(!w||now-w>120000)continue;                // not waiting (or a stale wait)
            if(Number((t.idle||{})[f]||0)>now)continue;  // v5.1.2: it has nothing to do right now
            if(Number(t.last[f]||0)<mine)return f;        // it waited and had its turn longer ago
        }
        return null;
    }
    function pfYieldToShadowbridge(context='lower-priority automation'){
        return false; // v5.0.5: no mid-run preemption — runs finish, then turns rotate.
        if(!pfShadowPriorityWaiting())return false;
        pfLog('Lower-priority yield',`${context} → Shadowbridge #${pfShadowPreempt.instanceId} | ${pfShadowPreempt.reason||'priority request'}`);
        return true;
    }
    window.pfLogLeaseDebug=function(event){
        event?.stopPropagation?.();
        const row=pfReadRunLease();
        const flags=`depth=${pfRunLeaseDepth} castleBusy=${castleBusy} cubePveBusy=${polyPveBusy} shadowAuto=${pfAutoBusy} priority=${pfActive||pfPriorityRunning} gribble=${gribbleActive||gribbleRunning} shadowPending=${pfShadowPreempt.instanceId||'-'} castleBackoff=${castleIdleRounds}/${Math.max(0,Math.ceil((castleNextWatchAt-Date.now())/1000))}s pveBackoff=${polyPveIdleRounds}/${Math.max(0,Math.ceil((polyPveNextWatchAt-Date.now())/1000))}s`;
        pfLog('LEASE DEBUG',`${pfLeaseDescribe(row)} | thisOwner=${pfLeaseShortOwner(PF_RUN_OWNER)} | ${flags}`);
        try{toastMobs(`🔐 Lease: ${row?pfLeaseDescribe(row):'none'} | Shadow pending ${pfShadowPreempt.instanceId||'-'}`,'#90caf9','#1565c0')}catch{}
    };

    function pfReadRefreshResume(){
        try{
            const x=JSON.parse(localStorage.getItem(PF_REFRESH_RESUME_KEY)||'null');
            if(!x||!['cube-pve','castle'].includes(x.type)||!/^\d+$/.test(String(x.instanceId||'')))return null;
            if(Date.now()-Number(x.at||0)>PF_REFRESH_RESUME_MAX_AGE){
                localStorage.removeItem(PF_REFRESH_RESUME_KEY);
                return null;
            }
            return x;
        }catch{return null;}
    }
    function pfSetRefreshResume(type,instanceId){
        try{
            localStorage.setItem(PF_REFRESH_RESUME_KEY,JSON.stringify({
                type:String(type),
                instanceId:String(instanceId),
                at:Date.now(),
                path:location.pathname+location.search
            }));
        }catch{}
    }
    function pfClearRefreshResume(type,instanceId){
        const x=pfReadRefreshResume();
        if(!x)return;
        if(type&&x.type!==String(type))return;
        if(instanceId&&x.instanceId!==String(instanceId))return;
        try{localStorage.removeItem(PF_REFRESH_RESUME_KEY)}catch{}
    }
    function pfCurrentResumeHint(){
        try{
            const u=new URL(location.href);
            const instanceId=String(u.searchParams.get('instance_id')||'');
            const loc=Number(u.searchParams.get('location_id'));
            if(!/^\d+$/.test(instanceId))return null;
            if(loc>=11&&loc<=14)return{type:'cube-pve',instanceId,at:Date.now(),source:'current-page'};
            if(loc>=6&&loc<=10)return{type:'castle',instanceId,at:Date.now(),source:'current-page'};
        }catch{}
        return null;
    }

    // A storage event is generated only in a different document. If this appears
    // in the log, another tab/window really did modify the lease.
    window.addEventListener('storage',e=>{
        if(e.key!==PF_RUN_LEASE_KEY)return;
        let next=null;
        try{next=e.newValue?JSON.parse(e.newValue):null}catch{}
        pfLog('LEASE STORAGE EVENT (other document)',`new=${pfLeaseDescribe(next)}`);
    });

    // Keep the lock alive during slow GETs, long level-up scans and waiting periods.
    setInterval(()=>{
        if(pfPageUnloading||pfRunLeaseDepth<=0)return;
        const row=pfReadRunLease();
        if(row?.owner!==PF_RUN_OWNER){
            pfLog('Dungeon lease lost',`Another document took ownership | ${pfLeaseDescribe(row)} | stopping before another mutation`);
            pfStopFlag=true;gribbleActive=false;
            return;
        }
        const now=Date.now();
        try{localStorage.setItem(PF_RUN_LEASE_KEY,JSON.stringify({...row,heartbeat:now,until:now+PF_RUN_LEASE_MS,path:location.pathname+location.search}))}catch{}
    },10000);

    // Reload/close should not leave a 3-minute orphan lock behind.
    const pfReleaseLeaseOnUnload=()=>{
        pfPageUnloading=true;
        const row=pfReadRunLease();
        if(row?.owner===PF_RUN_OWNER){
            try{localStorage.removeItem(PF_RUN_LEASE_KEY)}catch{}
        }
    };
    window.addEventListener('pagehide',pfReleaseLeaseOnUnload);
    window.addEventListener('beforeunload',pfReleaseLeaseOnUnload);

    const pfLoad=()=>{try{const x=JSON.parse(localStorage.getItem(PF_KEY)||'{}');return{
        strategy:x.strategy==='B'?'C':['AUTO','A','C','D'].includes(x.strategy)?x.strategy:'AUTO',
        maxPots:Math.max(0,parseInt(x.maxPots)||0),
        useSmall:false,
        maxSmall:Math.max(0,Math.min(100,parseInt(x.maxSmall)||0)),
        maxManaPots:Math.max(0,parseInt(x.maxManaPots)||0),
        useFireball:x.useFireball===true&&localStorage.getItem('dagorath_fireball_optin_v1')==='1', // v5.0.3: Mage-only, off unless ticked
        autoHealMode:(['off','dead','10','25'].includes(x.autoHealMode)?x.autoHealMode:(x.autoHeal===true?'dead':'off')),
        autoOpen:x.autoOpen!==false,
        finalGribble10M:x.finalGribble10M!==false,finalBossEnabled:x.finalBossEnabled!==false
    }}catch{return{strategy:'AUTO',maxPots:0,useSmall:false,maxSmall:0,maxManaPots:0,useFireball:false,autoHealMode:'off',autoOpen:true,finalGribble10M:true,finalBossEnabled:true}}};
    let pfCfg=pfLoad(),pfActive=false,pfInst=null,pfStopFlag=false,pfPots=0,pfHeals=0,pfManaPots=0,pfSta=null,pfMaxSta=null,pfMana=null,pfMaxMana=null,pfSlash=null,pfFireballPerSta=null,pfProfile=null,pfTarget='',pfObs={},pfCapCache=new Map();
    let pfLargePotsAvail=null,pfHpPotsAvail=null,pfManaPotsAvail=null,pfInvStamp=0,pfManaSafetyBlocked=false,pfFspSafetyBlocked=false,pfFspBlockMeta=null,pfCorpseDiscoveryUnavailable=false,pfCorpseYieldedToShadow=false,pfStats={total:0,current:0,capped:0,deadEarly:0,errors:0,joinFail:0,hits:0,fireballs:0};
    const PF_LEDGER_KEY='dagorath_pf_resource_ledger_v490';
    let pfLastRun='No Priority run yet',pfAutoBusy=false,pfAutoArmed=false,pfPriorityRunning=false,gribbleRunning=false;
    // The AUTO HP scheduler launches one Priority run per victim. Do not forget a
    // verified damage baseline every time it moves to the next mob. Cache exists
    // ONLY for the active AUTO sequence and is never written to persistent storage.
    // Periodically refresh it to account for buffs / levelling / skill changes.
    const PF_AUTO_CALIB_MAX_TARGETS=20;
    const PF_AUTO_CALIB_TTL_MS=10*60*1000;
    let pfAutoCalibration=null;
    function pfAutoCalibrationUsable(instanceId){
        const c=pfAutoCalibration;
        return !!(pfAutoBusy && c && c.instanceId===String(instanceId) &&
            Number.isFinite(c.slash) && c.slash>0 &&
            c.targetsSinceCalibration<PF_AUTO_CALIB_MAX_TARGETS &&
            c.at>0 && Date.now()-c.at<PF_AUTO_CALIB_TTL_MS);
    }
    function pfAutoCalibrationRestore(instanceId,target){
        if(!pfAutoCalibrationUsable(instanceId))return false;
        pfSlash=pfAutoCalibration.slash;
        pfObs={...pfAutoCalibration.obs};
        pfLog('Calibration reused',`#${instanceId} | ${target||'next mob'} | base Slash ${pfFmt(pfSlash)} | ${pfAutoCalibration.targetsSinceCalibration}/${PF_AUTO_CALIB_MAX_TARGETS} targets since live calibration`);
        return true;
    }
    function pfAutoCalibrationSave(instanceId,fresh){
        const c=pfAutoCalibration;
        if(!pfAutoBusy||!c||c.instanceId!==String(instanceId)||
           !Number.isFinite(pfSlash)||pfSlash<=0)return;
        if(fresh){
            c.at=Date.now();
            c.targetsSinceCalibration=0;
        }else{
            c.targetsSinceCalibration++;
        }
        // pfRecord() continuously refines these estimates using verified hits;
        // preserving minima avoids using crit-based damage as the safe baseline.
        c.slash=pfSlash;
        c.obs={...pfObs};
    }

    // UI-only state. It never authorises attacks, looting, or item consumption.
    let pfUiStage=0,pfUiInstance=null,pfUiNotice=null,pfUiRecovery=false;
    const PF_UI_STAGE_NAMES={1:'Reading current HP',2:'Lowest HP → loot tie-break',3:'Shadowbridge boss'};
    function pfUiSet(kind,instanceId=null,stage=0,detail=''){
        pfUiStage=stage;pfUiInstance=instanceId==null?null:String(instanceId);
        pfUiNotice={kind,instanceId:pfUiInstance,stage,detail};
        pfUpdate();
    }
    // Pure presentation helper: game states/authorisations are read, never modified.
    function pfUiPresentation(o){
        const ref=o.instanceId?` #${o.instanceId}`:'';
        const stage=o.stage?` · ${o.stage}/3 ${PF_UI_STAGE_NAMES[o.stage]||'stage'}`:'';
        if(o.recovery)return{color:'#fbc02d',label:`RECOVERING STAMINA${ref}${stage} · looting corpses before using Large potions`,mode:'recovery'};
        if(o.autoBusy)return{color:'#42a5f5',label:`AUTO RUNNING${ref}${stage}`,mode:'running'};
        if(o.priority||o.gribble)return{color:'#42a5f5',label:`MANUAL RUNNING${ref} · ${o.gribble?'Gribble':'Priority'}`,mode:'running'};
        if(o.notice?.kind==='complete'&&o.notice.detail==='Collection complete; final boss OFF')return{color:'#66bb6a',label:`AUTO COLLECTION COMPLETE${ref} · final boss OFF`,mode:'armed'};
        if(o.notice?.kind==='error'||o.notice?.kind==='stopped'){
            const isError=o.notice.kind==='error';
            return{color:'#ef5350',label:`AUTO ${isError?'ERROR':'STOPPED'}${ref}${stage}${o.notice.detail?' · '+o.notice.detail:''}`,mode:o.notice.kind};
        }
        if(o.otherTab)return{color:'#9e9e9e',label:'DUNGEON RUNNING IN ANOTHER TAB · no new starts here',mode:'other-tab'};
        if(!o.autoOpen)return{color:'#9e9e9e',label:'AUTO OFF',mode:'off'};
        return{color:'#66bb6a',label:o.notice?.kind==='complete'?`AUTO COMPLETE${ref} · armed for next Shadowbridge`:'AUTO ARMED · active Shadowbridge has absolute priority',mode:'armed'};
    }
    function pfUiRender(){
        const lease=pfReadRunLease();
        const otherTab=!!(lease&&lease.owner!==PF_RUN_OWNER&&pfLeaseIsLive(lease));
        const manualInstance=pfActive?pfInst:gribbleActive?gribbleCurrentInst:null;
        const o={autoOpen:pfCfg.autoOpen,autoBusy:pfAutoBusy,recovery:pfUiRecovery,
            priority:pfActive,gribble:gribbleActive,instanceId:pfAutoBusy||pfUiRecovery?pfUiInstance:(manualInstance||pfUiNotice?.instanceId||null),
            stage:pfAutoBusy||pfUiRecovery?pfUiStage:(pfUiNotice?.stage||0),notice:pfUiNotice,otherTab};
        const status=pfUiPresentation(o);
        const banner=document.getElementById('dm-auto-status');
        if(banner){banner.textContent=`● ${status.label}`;banner.style.color=status.color;
            banner.style.borderBottomColor=status.color;banner.dataset.mode=status.mode;banner.title=status.label;}
        const menuButton=document.getElementById('Dungeon-menu-btn');
        if(menuButton){menuButton.style.setProperty('border-color',status.color,'important');menuButton.title=status.label;}
        document.querySelectorAll('.auto-dungeon-state').forEach(el=>{
            const mine=o.instanceId&&el.dataset.instanceId===String(o.instanceId);
            el.textContent=mine?status.label:(pfAutoBusy?`AUTO #${o.instanceId} active · please wait`:status.label);
            el.style.color=mine||!pfAutoBusy?status.color:'#9e9e9e';
        });
    }
    let pfLogBuffer=[];
    try{pfLogBuffer=JSON.parse(localStorage.getItem(PF_LOG_KEY)||'[]');if(!Array.isArray(pfLogBuffer))pfLogBuffer=[]}catch{pfLogBuffer=[]}
    const pfSave=()=>{pfCfg.finalBossEnabled=pfShadowBossEnabled();localStorage.setItem(PF_KEY,JSON.stringify(pfCfg));};
    function pfLedgerAll(){try{const x=JSON.parse(localStorage.getItem(PF_LEDGER_KEY)||'{}');return x&&typeof x==='object'?x:{}}catch{return{}}}
    function pfLedger(id){
        const all=pfLedgerAll(),k=String(id||pfInst||'');
        const row=all[k]||{};
        return {priorityFsp:Math.max(0,+row.priorityFsp||0),prioritySmall:Math.max(0,+row.prioritySmall||0),smallBlocked:row.smallBlocked===true,gribbleFsp:Math.max(0,+row.gribbleFsp||0),manaPots:Math.max(0,+row.manaPots||0),updated:+row.updated||0};
    }
    function pfLedgerSet(id,patch){
        const all=pfLedgerAll(),k=String(id||pfInst||'');if(!k)return;
        const cur=pfLedger(k);
        all[k]={...cur,...patch,updated:Date.now()};
        // Keep only the 12 most recently touched instances.
        const entries=Object.entries(all).sort((a,b)=>(b[1]?.updated||0)-(a[1]?.updated||0)).slice(0,12);
        try{localStorage.setItem(PF_LEDGER_KEY,JSON.stringify(Object.fromEntries(entries)))}catch{}
    }
    function pfLog(msg,meta=''){
        const row={t:new Date().toISOString(),msg:String(msg),meta:String(meta||'')};
        pfLogBuffer.push(row);if(pfLogBuffer.length>350)pfLogBuffer=pfLogBuffer.slice(-350);
        try{localStorage.setItem(PF_LOG_KEY,JSON.stringify(pfLogBuffer))}catch{}
        console.log('[Dagorath v5.1.1]',row.msg,row.meta);
    }

    function pfAutomationBusyDetail(){
        const flags=[
            ['Priority',pfActive||pfPriorityRunning],
            ['Gribble',gribbleActive||gribbleRunning],
            ['ShadowAuto',pfAutoBusy],
            ['Castle',castleBusy],
            ['CubePvE',polyPveBusy],
            ['ShadowArmy',Object.values(shadowCycleActive||{}).some(Boolean)]
        ].filter(x=>x[1]).map(x=>x[0]);
        const lease=pfReadRunLease();
        return `busy=[${flags.join(',')||'none'}] lease={${pfLeaseDescribe(lease)}} shadowPending=${pfShadowPreempt.instanceId||'-'}`;
    }

    const SB_LOCS = [1, 2, 3, 4];
    const CASTLE_LOCS = [6, 7, 8, 9, 10];
    const POLY_LOCS = [11, 12, 13, 14];
    const CUBE_NODES = [7, 8, 9];
    const CUBE_NAMES = { 7: "Ring Ward", 8: "Duel Heart", 9: "Tyrant Conclave" };
    const SHADOW_NODES = ['5', '6', '11'];
    const SHADOW_LABELS = { '5': 'Veil Post', '6': 'Captain Spine', '11': 'Abyssal Muster' };

    const LOC_NAMES = {
        1: "Brood Pits", 2: "Plunder Warrens", 3: "Shattered Stone Causeways", 4: "Territory Center",
        5: "Boss Room", 6: "The Vizier's Conspiracy Hall", 7: "Hall of the Bloodbound",
        8: "Room of Beasts", 9: "Room of the Dead Crown", 10: "The True Heir Throne",
        11: "Gate Prism", 12: "Ash Lane", 13: "Crown Lens", 14: "Zenith Lock"
    };

    const WORLD_BOSSES = {
        "General Skarn the Radiant Bastion": "/active_wave.php?gate=3&wave=8",
        "General Vessir the Sunfang Duelist": "/active_wave.php?gate=3&wave=8",
        "General Hrazz the Dawnflame Oathkeeper": "/active_wave.php?gate=3&wave=8",
        "Drakzareth The Tyrant Lizard King": "/active_wave.php?gate=3&wave=8",
        "Oceanus The Water Titan": "/active_wave.php?gate=5&wave=9",
        "Poseidon, The Sea Emperor": "/active_wave.php?gate=5&wave=9",
        "Pan, Wild Herald of Hermes": "/active_wave.php?gate=5&wave=10",
        "Hermes, Divine Herald of the Endless Road": "/active_wave.php?gate=5&wave=10",
        "Hermes, Ascended Herald of the Endless Road": "/active_wave.php?gate=5&wave=10",
        "Hermes, Fleet Duelist of the Crossroads": "/active_wave.php?gate=5&wave=10",
        "Orion, Eternal Hunter of Artemis": "/active_wave.php?gate=5&wave=11",
        "Artemis, Divine Huntress of the Moonlit Wilds": "/active_wave.php?gate=5&wave=11",
        "Artemis, Ascended Sovereign of the Moonlit Wilds": "/active_wave.php?gate=5&wave=11",
        "Artemis, Lunar Duelist of the Sacred Hunt": "/active_wave.php?gate=5&wave=11",
        "Triton, Herald of the Deep Crown": "/active_wave.php?gate=5&wave=12",
        "Poseidon, Sovereign of the Drowned Steps": "/active_wave.php?gate=5&wave=12",
        "Poseidon, Ascended Sovereign of the Endless Sea": "/active_wave.php?gate=5&wave=12",
        "Poseidon, Duelist of the Crushing Tide": "/active_wave.php?gate=5&wave=12",
        "Deimos, Herald of Panic": "/active_wave.php?gate=5&wave=13",
        "Ares, Sovereign of the Red Bastion": "/active_wave.php?gate=5&wave=13",
        "Ares, Ascended God of Unending War": "/active_wave.php?gate=5&wave=13",
        "Ares, Duelist of the Blood Oath": "/active_wave.php?gate=5&wave=13",
        "Asclepius, Herald of Golden Mercy": "/active_wave.php?gate=5&wave=14",
        "Apollo, Sovereign of the Sun Basilica": "/active_wave.php?gate=5&wave=14",
        "Apollo, Ascended God of the Living Sun": "/active_wave.php?gate=5&wave=14",
        "Apollo, Duelist of the Sun Court": "/active_wave.php?gate=5&wave=14",
        "Nike, Herald of Unbroken Victory": "/active_wave.php?gate=5&wave=15",
        "Athena, Sovereign of the Ivory War Library": "/active_wave.php?gate=5&wave=15",
        "Athena, Ascended Sovereign of the Ivory War Library": "/active_wave.php?gate=5&wave=15",
        "Athena, Duelist of the Ivory War Library": "/active_wave.php?gate=5&wave=15",
        "Nemesis, Herald of Reckoning": "/active_wave.php?gate=5&wave=16",
        "Hera, Sovereign of the Crown Court": "/active_wave.php?gate=5&wave=16",
        "Hera, Ascended Sovereign of the Crown Court": "/active_wave.php?gate=5&wave=16",
        "Hera, Duelist of the Crown Court": "/active_wave.php?gate=5&wave=16",
        "Aeolus, Herald of Bound Winds": "/active_wave.php?gate=5&wave=17",
        "Zeus, Sovereign of the Storm Throne": "/active_wave.php?gate=5&wave=17",
        "Zeus, Ascended Sovereign of the Storm Throne": "/active_wave.php?gate=5&wave=17",
        "Zeus, Duelist of the Storm Throne": "/active_wave.php?gate=5&wave=17",
        // v5.1.0: lizard generals die in their PHASE 2 form (that is when the HR finisher hits them).
        "Skarn, The Molten General": "/active_wave.php?gate=3&wave=8",
        "Vessir, The Solar Inferna Empress": "/active_wave.php?gate=3&wave=8",
        "Hrazz The Dawnflame Seraph": "/active_wave.php?gate=3&wave=8",
        "Drakzareth The Cataclysmic Half Dragon King": "/active_wave.php?gate=3&wave=8"
    };
    const WORLD_BOSS_NAMES = Object.keys(WORLD_BOSSES).map(n => n.toLowerCase());

    const TIER_STYLES = {
        COMMON: { border: '#777', glow: 'none' },
        RARE: { border: '#2196f3', glow: 'none' },
        EPIC: { border: '#9c27b0', glow: 'none' },
        LEGENDARY: { border: '#ff9800', glow: '0 0 8px #ff9800' }
    };

    // One-time migration: the requested default is now 10M, including existing
    // installations which saved the old 1M default. Afterwards, user toggles persist.
    const GRIBBLE_CAP_MIGRATION_KEY='dagorath_gribble_default_10m_v41019';
    if(localStorage.getItem(GRIBBLE_CAP_MIGRATION_KEY)!=='1'){
        try{
            localStorage.setItem('dagorath_gribble_cap','10M');
            localStorage.setItem(GRIBBLE_CAP_MIGRATION_KEY,'1');
        }catch(_){ /* storage can be unavailable; runtime still defaults to 10M */ }
    }
    const _savedCap = localStorage.getItem('dagorath_gribble_cap');
    let gribbleCap = dmGribbleCap();
    let gribbleActive = false, gribbleCurrentInst = null, gribbleUserStop = false, gribbleMsgVisible = false;
    let dmLootCache = {}, lootTracker = {}, sessionExp = 0, sessionGold = 0, manualLootContext = '';

    const AUTOJOIN_KEY = 'dagorath_autojoin_cube_instances';
    const AUTOSHADOW_KEY = 'dagorath_autoshadow_instances';
    const loadJSON = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
    let autoJoinInst = loadJSON(AUTOJOIN_KEY);
    let autoShadowInst = loadJSON(AUTOSHADOW_KEY);

    // Castle of the Fallen Prince automation is intentionally opt-in and shares
    // the same mutation lease as Shadowbridge/Gribble/Priority. Auto Join and
    // Auto Attack are separate permissions: Attack never silently enables Join.
    const CASTLE_CFG_KEY='dagorath_castle_maxloot_cfg_v1';
    const CASTLE_LEDGER_KEY='dagorath_castle_maxloot_ledger_v1';
    const CASTLE_FALLBACK_CAP=5_000_000_000;
    // Optional, uniform PERSONAL cumulative damage target across all Castle mobs,
    // including the final boss. 0 preserves the original live DMG-req / 5B rule.
    // This does not change Shadowbridge, Cube, or monster HP / server loot rules.
    const CASTLE_DAMAGE_LIMIT_MAX=1_000_000_000_000;
    const CASTLE_DAMAGE_CRIT_RESERVE=2; // Conservative calibration margin; crits cannot be guaranteed.
    function castleParseDamageCap(value){
        const str=String(value??'').trim().toUpperCase().replace(/\s+/g,'');
        if(!str||str==='AUTO'||str==='DEFAULT')return 0;
        let amount;
        const scaled=str.match(/^(\d+(?:[.,]\d{1,3})?)([KMB])$/);
        if(scaled){
            const factor={K:1_000,M:1_000_000,B:1_000_000_000}[scaled[2]];
            amount=Number(scaled[1].replace(',','.'))*factor;
        }else if(/^\d+$/.test(str)){
            amount=Number(str);
        }else if(/^\d{1,3}(?:[.,]\d{3})+$/.test(str)){
            amount=Number(str.replace(/[.,]/g,''));
        }else return null;
        const rounded=Math.round(amount);
        return Number.isSafeInteger(rounded)&&rounded>=1&&rounded<=CASTLE_DAMAGE_LIMIT_MAX
            ? rounded : null;
    }
    function castleDamageCapLabel(value){
        const n=Number(value)||0;
        if(!n)return 'AUTO';
        if(n>=1_000_000_000 && n%1_000_000===0)return `${Number((n/1_000_000_000).toFixed(3))}B`;
        if(n>=1_000_000 && n%1_000===0)return `${Number((n/1_000_000).toFixed(3))}M`;
        return String(n);
    }
    /* v4.10.81 PER-MONSTER DAMAGE TARGETS
       Every dungeon monster the script meets is remembered with its game "DMG req".
       In the ⚙️ DMG tab you can set your own personal damage target per monster
       (e.g. 500M, 2B, 5,000,000). Blank = AUTO (game requirement / built-in default).
       Used by Shadowbridge, Castle and Cube PvE. */
    const DM_CUSTOM_CAPS_KEY='dagorath_dm_custom_caps_v1';
    const DM_SEEN_MONSTERS_KEY='dagorath_dm_seen_monsters_v1';
    function dmNormName(n){return String(n||'').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/[\u2010-\u2015\u2212]/g,'-').trim().toLowerCase().replace(/\s+/g,' ')}
    // Looser key used only to merge duplicates in the ⚙️ DMG list (ignores spaces/punctuation/"the").
    function dmDupKey(n){return dmNormName(n).replace(/^the /,'').replace(/[^a-z0-9]/g,'')}
    function dmLoadCustomCaps(){try{const x=JSON.parse(localStorage.getItem(DM_CUSTOM_CAPS_KEY)||'{}');return x&&typeof x==='object'?x:{}}catch{return{}}}
    function dmLoadSeen(){try{const x=JSON.parse(localStorage.getItem(DM_SEEN_MONSTERS_KEY)||'{}');return x&&typeof x==='object'?x:{}}catch{return{}}}
    // Custom personal damage target for this monster name, or 0 for AUTO.
    function dmCustomCap(name){
        const caps=dmLoadCustomCaps(),k=dmNormName(name),dk=dmDupKey(name);
        let v=Number(caps[k]||0);
        if(!(v>0)){const ck=dmCanon(name);const alt=Object.keys(caps).find(x=>dmDupKey(x)===dk||dmCanon(x)===ck);if(alt)v=Number(caps[alt]||0);}
        return Number.isFinite(v)&&v>0?v:0;
    }
    // v4.10.84: per-monster active/inactive tick. Unticked monsters are never joined or attacked.
    const DM_DISABLED_MONSTERS_KEY='dagorath_dm_disabled_monsters_v1';
    function dmLoadDisabled(){try{const x=JSON.parse(localStorage.getItem(DM_DISABLED_MONSTERS_KEY)||'[]');return new Set(Array.isArray(x)?x:[])}catch{return new Set()}}
    function dmSaveDisabled(set){try{localStorage.setItem(DM_DISABLED_MONSTERS_KEY,JSON.stringify([...set]))}catch{}}
    const dmDisabledLogged=new Set();
    function dmMonsterDisabled(name,where=''){
        const k=dmNormName(name);if(!k)return false;
        const dis=dmLoadDisabled(),dk=dmDupKey(name);
        const ck=dmCanon(name);
        if(!dis.has(k)&&![...dis].some(x=>dmDupKey(x)===dk||dmCanon(x)===ck))return false;
        const tag=`${where}|${k}`;
        if(!dmDisabledLogged.has(tag)){dmDisabledLogged.add(tag);try{pfLog('Monster inactive – skipped',`${name}${where?` (${where})`:''} – unticked in ⚙️ Settings`)}catch{}}
        return true;
    }
    // v4.10.88: full roster with DEFAULT targets (Neil, 2026-12-09). A ticked monster whose
    // ⚙️ DMG box says AUTO uses this default. Treat mobs use their treat amount, others full loot.
    // Listed in dungeon order (room, then left→right / top→bottom). Spellings of names not yet
    // read from the game are best guesses; the game's own spelling replaces them once seen.
    const DM_KNOWN_MONSTERS=(()=>{
        const k={};let ord=0;
        const add=(name,family,req=0,loc=0)=>{k[dmNormName(name)]={name,family,req,seen:0,ord:ord++,dloc:loc}};
        const M=1_000_000,B=1_000_000_000;
        // Shadowbridge Warrens — Shattered Stone Causeways (3, top-left)
        add('Droknar Night-blade','shadowbridge',4*M,3);   // treat 4M (max 6M)
        add('Pip Tanglefoot','shadowbridge',10*M,3);
        add('Rukka the Wolf Raider','shadowbridge',10*M,3);
        add('Hruk Forge-Eater','shadowbridge',6*M,3);
        add('Zorgra Frost-Vein','shadowbridge',6*M,3);
        // Plunder Warrens (2)
        add('Gribble Junk-Magus','shadowbridge',0,2);       // follows the Gribble 1M/10M setting
        add('Makra the Mireborn','shadowbridge',6*M,2);
        add('Shagra Bone-singer','shadowbridge',4*M,2);    // treat 4M (max 6M)
        add('Talla Flint-stem','shadowbridge',9*M,2);
        add('Urzul Iron-Tusks','shadowbridge',6*M,2);
        // Brood Pits (1)
        add('Krak One-Horn','shadowbridge',6*M,1);
        add('Nib Wickfingers','shadowbridge',6*M,1);       // 2 small treats at 6M
        add('Urg Stonerend','shadowbridge',6*M,1);
        add('Skrit Gear','shadowbridge',6*M,1);
        add('Vorga Ash-shaman','shadowbridge',4*M,1);      // treat 4M (max 6M)
        // Territory Center (4)
        add('Rugskull','shadowbridge',6*M,4);
        add('Gorvash the Stone-ram','shadowbridge',10*M,4);
        add('Tharka Blood-Howl','shadowbridge',6*M,4);
        // Boss Room (5)
        add('Prince Grixkar The Hybrid','shadowbridge',0,5);   // follows the Boss 2B/3B/7B setting
        // Castle of the Fallen Prince — normal mobs 5B, the Prince 6B
        add('The Goblin Royal Vizier','castle',5*B,6);
        add('Vorrak the Bloodbound Berserker','castle',5*B,7);
        add('Grimgrowl the Chimera','castle',5*B,8);
        add('Drazhul The Broken Crown','castle',5*B,9);
        add('Khaal The Abomination Prince','castle',6*B,10);
        // The Polyhedral Crucible — Gate Prism (11)
        add('Prismblade Reaver','cube',10*M,11);
        add('Mireglass Stalker','cube',11.2*M,11);
        add('Siege-Root Howler','cube',9.6*M,11);
        // Ash Lane (12)
        add('Bastion Itinerant','cube',22.4*M,12);
        add('Calibration Warden','cube',15.6*M,12);
        add('Null Choir Adept','cube',80*M,12);
        add('Polyhedral Devourer','cube',41.4*M,12);
        // Crown Lens (13)
        add("Creator's Chosen Executor",'cube',110*M,13);
        add('Crown Resonator','cube',36*M,13);
        add('War-Form of the Creator','cube',81*M,13);
        add('Zenith Lancer','cube',38.7*M,13);
        // Zenith Lock (14) — boss
        add('Polyhedral Apex','cube',240*M,14);
        return k;
    })();
    // Room order as seen on the dungeon map (top-left first): Shadowbridge 3 → 2 → 1 → 4 → boss 5.
    const DM_ROOM_RANK={3:1,2:2,1:3,4:4,5:5};
    function dmRoomRank(loc){loc=Number(loc)||0;return DM_ROOM_RANK[loc]??loc;}
    // Loose name matching: the game's spelling ↔ this roster (spacing, dashes, small typos).
    function dmLev(a,b){
        if(a===b)return 0;const m=a.length,n=b.length;if(!m||!n)return m||n;
        let prev=Array.from({length:n+1},(_,i)=>i);
        for(let i=1;i<=m;i++){const cur=[i];for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur;}
        return prev[n];
    }
    // 5.1.4.2: guessed names from Dagorath's list → the game's, so targets saved under the old ones still count.
    const DM_OLD_NAMES={'uzrul':'urzul iron-tusks','makra the marble':'makra the mireborn','zogra frostbane':'zorgra frost-vein','thalka bloodhowl':'tharka blood-howl'};
    const dmCanonCache=new Map();
    const dmFirstTok=n=>dmNormName(n).replace(/^the /,'').split(/[\s-]+/)[0]||'';
    function dmCanon(name){
        const k=dmNormName(name);if(!k)return '';
        if(DM_KNOWN_MONSTERS[k])return k;
        if(DM_OLD_NAMES[k])return DM_OLD_NAMES[k];
        if(dmCanonCache.has(k))return dmCanonCache.get(k);
        const dk=dmDupKey(name),keys=Object.keys(DM_KNOWN_MONSTERS);
        let hit=keys.find(x=>dmDupKey(DM_KNOWN_MONSTERS[x].name)===dk);
        if(!hit){
            let best=null,bd=99;
            for(const x of keys){const d=dmLev(dk,dmDupKey(DM_KNOWN_MONSTERS[x].name));if(d<bd){bd=d;best=x;}}
            if(best&&bd<=Math.max(2,Math.floor(dk.length*0.2)))hit=best;
        }
        if(!hit){ // same distinctive first name (only if no other roster monster shares it)
            const t=dmFirstTok(name);
            const same=t.length>=3?keys.filter(x=>dmFirstTok(DM_KNOWN_MONSTERS[x].name)===t):[];
            if(same.length===1)hit=same[0];
        }
        const out=hit||k;dmCanonCache.set(k,out);return out;
    }
    // Default target for this monster (0 = none: use the game's DMG req).
    function dmDefaultCap(name){const r=DM_KNOWN_MONSTERS[dmCanon(name)];return r&&r.req>0?r.req:0;}
    let dmSeenCache=null;
    function dmRecordSeen(name,family,gameReq,loc=null,pos=null){
        const k=dmNormName(name);if(!k)return;
        try{
            if(!dmSeenCache)dmSeenCache=dmLoadSeen();
            const row=dmSeenCache[k],req=Number(gameReq)||0;
            // v4.10.86: remember where it first appears in the dungeon (room, then card position).
            loc=Number(loc);pos=Number(pos);
            const hasPlace=loc>0&&pos>=0;
            const better=hasPlace&&(!(row?.loc>0)||loc<row.loc||(loc===row.loc&&pos<row.pos));
            // Only write when something new is learned (scans call this for every card).
            if(row&&(row.family||!family)&&(!(req>0)||row.req===req)&&!better)return;
            dmSeenCache[k]={name:String(name).trim(),family:family||row?.family||'',req:req>0?req:(row?.req||0),seen:Date.now(),
                loc:better?loc:(row?.loc||0),pos:better?pos:(row?.pos??0)};
            localStorage.setItem(DM_SEEN_MONSTERS_KEY,JSON.stringify(dmSeenCache));
        }catch{}
    }
    // 5.1.4.5: ⚙️ Settings tab. The same setting can be on screen twice (this tab and the dungeon's row) and in other
    // browser tabs; every copy is filled from the saved values here.
    const DM_SET_OPEN_KEY='dagorath_dm_settings_open_v1',dmDefCells=new Map();
    function dmSetOpen(){try{const x=JSON.parse(localStorage.getItem(DM_SET_OPEN_KEY)||'{}');return x&&typeof x==='object'?x:{}}catch{return{}}}
    function dmSyncControls(){
        const get={dmSetAfMode:()=>dmAfMode(),dmSetGribbleCap:()=>dmGribbleLabel(),castleSetDamageCap:()=>castleDamageCapLabel(castleCfg.damageCap)};
        for(const [pre,cfg] of [['castle',castleCfg],['polyPve',polyPveCfg]])
            for(const [fn,key] of [['AutoJoin','autoJoin'],['AutoAttack','autoAttack'],['UseLarge','useLarge'],['MaxLarge','maxLarge'],['AutoReset','autoResetPots'],['Heal','autoHealMode'],['MaxHealth','maxHealth']])get[pre+'Set'+fn]=()=>cfg[key];
        for(const [fn,val] of Object.entries(get))document.querySelectorAll(`#Dungeon-dropdown-content [onchange="window.${fn}(event)"],#Dungeon-dropdown-content [onclick="window.${fn}(event)"]`).forEach(e=>{
            if(e.type==='checkbox')e.checked=!!val();else if(document.activeElement!==e||e.tagName==='SELECT')e.value=String(val());
        });
        document.querySelectorAll('#dm-dmg-body [data-dm-def]').forEach(e=>{const f=dmDefCells.get(e.dataset.dmDef);if(f)e.textContent=f();});
    }
    // Any settings change in the window: fill the other copy once the setter has run.
    for(const type of ['change','click'])document.addEventListener(type,e=>{
        if(e.target?.closest?.('#Dungeon-dropdown-content')&&/^window\.\w+Set/.test(e.target.getAttribute('on'+type)||''))setTimeout(dmSyncControls,0);
    },true);
    // Another browser tab changed a setting: take it over (each tab used to keep what it loaded with).
    // finalBossEnabled and the Castle damageCap have their own listeners.
    window.addEventListener('storage',e=>{
        const cfg=e.key===PF_KEY?pfCfg:e.key===CASTLE_CFG_KEY?castleCfg:e.key===POLY_PVE_CFG_KEY?polyPveCfg:null;
        if(e.key==='dagorath_gribble_cap')gribbleCap=dmGribbleCap();
        else if(!cfg&&e.key!==DM_AF_MODE_KEY)return;
        if(cfg)try{
            const x=JSON.parse(e.newValue||'null');if(!x)return;
            for(const k of Object.keys(cfg))if(!['finalBossEnabled','damageCap'].includes(k)&&typeof x[k]===typeof cfg[k])cfg[k]=x[k];
            if(cfg===pfCfg&&!pfAutoBusy)pfAutoArmed=pfCfg.autoOpen;
        }catch{return}
        pfUpdate();dmSyncControls();
    });
    function dmRenderDmgSettings(){
        const el=document.getElementById('dm-dmg-body');if(!el)return;
        const caps=dmLoadCustomCaps(),disabled=dmLoadDisabled(),seenRaw=dmLoadSeen(),atk=dmLoadAttacks();dmSeenCache=null;
        // v4.10.88: roster rows first; monsters read from the game merge into them by loose name
        // match (their real spelling then replaces the roster's), others get their own row.
        const seen={};
        for(const [k,r] of Object.entries(DM_KNOWN_MONSTERS))seen[k]={name:r.name,family:r.family,def:r.req,game:0,loc:0,pos:0,ord:r.ord,dloc:r.dloc};
        const absorb=(k,r)=>{
            const ck=dmCanon(r.name||k);
            if(!seen[ck])seen[ck]={name:r.name||k,family:r.family||'',def:0,game:0,loc:0,pos:0,ord:999,dloc:0};
            const t=seen[ck];
            if(r.name&&r.seen)t.name=r.name;
            if(!t.family&&r.family)t.family=r.family;
            t.game=Math.max(t.game||0,Number(r.req)||0);
            if(r.loc>0&&(!(t.loc>0)||r.loc<t.loc||(r.loc===t.loc&&r.pos<t.pos))){t.loc=r.loc;t.pos=r.pos;}
            if(ck!==k){if(caps[k]&&!caps[ck])caps[ck]=caps[k];if(disabled.has(k))disabled.add(ck);if(atk[k]&&!atk[ck])atk[ck]=atk[k];}
        };
        for(const [k,r] of Object.entries(seenRaw))absorb(k,r);
        for(const k of Object.keys(caps))if(!seen[dmCanon(k)])absorb(k,{name:k,family:'',req:0});
        for(const k of Object.keys(DM_OLD_NAMES)){ // 5.1.4.2: show values saved under an old name
            const ck=DM_OLD_NAMES[k];
            if(caps[k]&&!caps[ck])caps[ck]=caps[k];if(disabled.has(k))disabled.add(ck);if(atk[k]&&!atk[ck])atk[ck]=atk[k];
        }
        const order={shadowbridge:0,castle:1,cube:2};
        const knownOrd=x=>seen[x]?.ord??999;
        const place=r=>r.loc>0?dmRoomRank(r.loc)*1000+(Number(r.pos)||0):r.dloc>0?dmRoomRank(r.dloc)*1000+500:99999;
        const rows=Object.entries(seen).sort((a,b)=>(order[a[1].family]??9)-(order[b[1].family]??9)||place(a[1])-place(b[1])||knownOrd(a[0])-knownOrd(b[0])||a[1].name.localeCompare(b[1].name));
        const defLabel=(k,r)=>/grixkar/i.test(r.name)?`${dmShadowBossLabel()} (Boss setting)`:pfNorm(r.name)===PF_GRIBBLE||k===dmNormName('Gribble Junk-Magus')?`${dmGribbleLabel()} (Gribble setting)`:r.family==='castle'&&castleCfg.damageCap>0?`${castleDamageCapLabel(castleCfg.damageCap)} (Castle setting)`:r.def>0?castleDamageCapLabel(r.def):r.game>0?`${castleDamageCapLabel(r.game)} (game)`:'game req';
        // v4.10.89: room sub-headings inside each dungeon (Cube: 3 nodes, then the boss room).
        const BOSS_ROOMS=new Set([5,10,14]);
        const roomOf=r=>Number(r.loc||r.dloc)||0;
        const roomLabel=r=>{const l=roomOf(r);return l?`${LOC_NAMES[l]||('Room '+l)}${BOSS_ROOMS.has(l)?' · boss':''}`:'Other';};
        const esc=t=>String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
        // 5.1.4.5: one block per dungeon: its settings, then its monsters.
        dmDefCells.clear();
        const box='background:#171722;color:#fff;border:1px solid #555;border-radius:4px;padding:3px;font-size:11px;';
        const table=list=>list.length?`<table><thead><tr><th title="Ticked = active. Unticked = the script never joins or hits it.">Active</th><th>Monster</th><th title="Used when the box says AUTO">Default</th><th title="Largest attack the script may use on this monster. It still picks the biggest one that fits the remaining gap (no overkill). AUTO = script decides.">Max attack</th><th title="Your damage target. Blank = AUTO (the Default column). Accepts 500M, 2.5B, 5,000,000.">Your target</th></tr></thead><tbody>`
            +list.map(([k,r],i)=>{
                dmDefCells.set(k,()=>defLabel(k,r));
                return (i===0||roomOf(list[i-1][1])!==roomOf(r)?`<tr><td colspan="5" class="dm-set-room">${esc(roomLabel(r))}</td></tr>`:'')
                +`<tr style="${disabled.has(k)?'opacity:.45;':''}"><td style="text-align:center;"><input type="checkbox" data-dm-active="${esc(k)}" ${disabled.has(k)?'':'checked'} style="cursor:pointer;"></td><td style="color:#eee;">${esc(r.name)}</td><td data-dm-def="${esc(k)}" style="color:#999;">${esc(defLabel(k,r))}</td><td><select data-dm-attack="${esc(k)}" style="${box}color:${atk[k]&&atk[k]!=='AUTO'?'#FFD369':'#bbb'};">${['AUTO',...DM_ATTACK_TYPES.map(t=>t.k)].map(v=>`<option value="${v}" ${(atk[k]||'AUTO')===v?'selected':''}>${v==='AUTO'?'AUTO':DM_ATTACK_TYPES.find(t=>t.k===v).label+' /'+DM_ATTACK_TYPES.find(t=>t.k===v).cost}</option>`).join('')}</select></td><td>${capBox(k)}</td></tr>`;
            }).join('')+'</tbody></table>':'<div style="color:#666;padding:8px;">No monsters seen yet.</div>';
        const capBox=(k,attr='data-dm-cap')=>`<input ${attr}="${esc(k)}" value="${caps[k]?castleDamageCapLabel(caps[k]):''}" placeholder="AUTO" style="${box}width:76px;">`;
        const row=(label,html)=>`<div class="dm-set-row"><b>${label}</b><div>${html}</div></div>`;
        const tick=(fn,label,tip,cls='',ev='onchange')=>`<label title="${tip}"><input type="checkbox" class="${cls}" ${ev}="window.${fn}(event)"> ${label}</label>`;
        const num=(fn,label,tip,after='',cls='')=>`<label title="${tip}">${label} <input type="number" min="0" class="${cls}" onchange="window.${fn}(event)" style="${box}width:52px;">${after}</label>`;
        const pick=(fn,label,tip,opts,cls='')=>`<label title="${tip}">${label} <select class="${cls}" onchange="window.${fn}(event)" style="${box}">${opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`;
        const HEAL=[['off','OFF'],['dead','Dead only'],['10','≤10%'],['25','≤25%']];
        const large=pre=>tick(pre+'SetUseLarge','Use Large potions','Current stamina is always spent first.')+num(pre+'SetMaxLarge','up to','Large Stamina Potions one dungeon may use.',' per dungeon')
            +tick(pre+'SetAutoReset','Auto-reset','When the limit is reached, start counting again instead of stopping. Leave off for a hard limit.','','onclick');
        const heal=pre=>pick(pre+'SetHeal','Heal','When to use a Health Potion.',HEAL)+num(pre+'SetMaxHealth','Health Potions up to','Health Potions one dungeon may use (at most 100).');
        const bossKey=(f,loc)=>rows.find(([,r])=>r.family===f&&roomOf(r)===loc);
        const bossRow=(f,loc)=>{const x=bossKey(f,loc);return x?row('Boss damage',`<label title="Same as the boss's target in the list. Blank = AUTO.">${esc(x[1].name)} ${capBox(x[0],'data-dm-boss-cap')}</label><span class="dm-set-note">AUTO = <span data-dm-def="${esc(x[0])}"></span></span>`):'';};
        const sections=[
            ['shadowbridge','🌉 Shadowbridge Warrens','#b39ddb',
                row('Attack style',pick('pfSetStrategy','','What to farm in each Shadowbridge.',[['AUTO','AUTO — Gribble only'],['A','A — Cheapest treats + Gribble'],['C','B — Treats + potions + Gribble'],['D','C — Full loot, every mob + Gribble']],'priority-strategy')
                    +pick('dmSetGribbleCap','Gribble','Gribble always drops a Full Stamina Potion at 1M; 10M also gives a large treat.',[['10M','10M'],['1M','1M']],'dm-gribble-cap')
                    +tick('pfSetAutoOpen','Start by itself','Farm new Shadowbridge dungeons automatically when they open (Auto in the Mobs tab).','priority-autoopen')
                    +'<div class="priority-strategy-help dm-set-note" style="flex-basis:100%;"></div>')
                +row('Stamina potions',num('pfSetPots','Large potions up to','Large Stamina Potions one dungeon may use. Current stamina is always spent first. 0 = none.',' per dungeon','priority-pots'))
                +row('Healing, mana',pick('pfSetAutoHealMode','Heal','When to use a Health Potion.',HEAL,'priority-autoheal-mode')
                    +tick('pfSetFireball','Fireball (mage)','Mage only: use Fireball on 10M+ targets when stamina and mana allow.','priority-fireball')
                    +num('pfSetManaPots','Mana Potions up to','Mage only: Mana Potions one dungeon may use for Fireball. 0 = natural mana only.','','priority-manapots'))
                +row('Boss damage',pick('dmSetShadowBoss','Prince Grixkar','After rooms 1-4 are cleared, hit the boss up to this damage. Off = skip him.',[['off','Off'],['2B','2B'],['3B','3B'],['7B','7B']],'priority-final-boss-cap')
                    +'<span class="dm-set-note">For another amount, type a target in his row below.</span>')],
            ['cube','🧊 Polyhedral (Cube)','#80cbc4',
                row('Attack style',tick('polyPveSetAutoJoin','Auto Join PvE','Join every living monster in the open PvE phase.')+tick('polyPveSetAutoAttack','Auto Attack PvE','Attack joined monsters up to their target.')
                    +'<span class="dm-set-note">PvP and Shadow Army are switched per dungeon, in the Mobs tab.</span>')
                +row('Stamina potions',large('polyPve'))+row('Healing',heal('polyPve'))+bossRow('cube',14)],
            ['castle','🏰 Castle of the Fallen Prince','#90caf9',
                row('Attack style',tick('castleSetAutoJoin','Auto Join','Join every living Castle monster.')+tick('castleSetAutoAttack','Auto Attack','Attack joined monsters up to their target.')
                    +`<label title="One damage target for every Castle monster without its own target below. AUTO = the Default column.">Damage per monster <input type="text" class="castle-damage-cap" maxlength="18" spellcheck="false" onchange="window.castleSetDamageCap(event)" style="${box}width:76px;"></label>`)
                +row('Stamina potions',large('castle'))+row('Healing',heal('castle'))+bossRow('castle',10)]
        ];
        const open=dmSetOpen(),known=new Set(sections.map(x=>x[0])),others=rows.filter(([,r])=>!known.has(r.family));
        if(others.length)sections.push(['other','❔ Other monsters','#bbb','']);
        el.innerHTML=`<style>
#dm-dmg-body{text-align:left}
#dm-dmg-body details{border:1px solid #333;border-radius:8px;margin-bottom:8px;background:rgba(255,255,255,.02)}
#dm-dmg-body summary{cursor:pointer;padding:9px 12px;font-size:13px;font-weight:800}
#dm-dmg-body details>div{padding:0 12px 10px}
#dm-dmg-body .dm-set-row{display:flex;gap:10px;padding:7px 0;border-top:1px solid #222;align-items:baseline}
#dm-dmg-body .dm-set-row>b{flex:0 0 104px;color:#ccc;font-size:11px}
#dm-dmg-body .dm-set-row>div{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;color:#bbb;font-size:11px}
#dm-dmg-body .dm-set-row label{display:inline-flex;align-items:center;gap:4px}
#dm-dmg-body .dm-set-row select{max-width:250px}
#dm-dmg-body .dm-set-note{color:#999;font-size:10px}
#dm-dmg-body table{font-size:11px;margin-top:4px}
#dm-dmg-body th,#dm-dmg-body td{padding:4px 5px!important;text-align:left}
#dm-dmg-body th{color:#888}
#dm-dmg-body td.dm-set-room{padding-top:8px!important;color:#9fa8da;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
@media(max-width:560px){#dm-dmg-body .dm-set-row{display:block}#dm-dmg-body .dm-set-row>b{display:block;margin-bottom:5px}#dm-dmg-body table select{max-width:104px}}
</style>
<div style="display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;color:#bbb;margin-bottom:8px;"><span>Used for the next dungeon and any that is open now. Changes save at once.</span>${pick('dmSetAfMode',"Game's Auto Farm",'All dungeons. Leave on: dungeon runs wait while the game\'s Auto Farm runs. Pause: it is switched off right before a dungeon hit and back on 15 s after.',[['leave','Leave on'],['pause','Pause for hits']],'dm-af-mode')}<span id="dm-dmg-msg" role="status" style="color:#66bb6a;"></span></div>`
        +sections.map(([f,title,color,html])=>`<details data-dm-set="${f}" ${(open[f]??f==='shadowbridge')?'open':''}><summary style="color:${color};">${title}</summary><div>${html}${table(f==='other'?others:rows.filter(([,r])=>r.family===f))}</div></details>`).join('')
        +`<div style="display:flex;gap:8px;justify-content:center;"><button id="dm-dmg-clear" style="background:#333;color:#bbb;border:1px solid #555;border-radius:4px;padding:5px 12px;cursor:pointer;">Reset all targets to AUTO</button><button id="dm-dmg-all-on" style="background:#333;color:#bbb;border:1px solid #555;border-radius:4px;padding:5px 12px;cursor:pointer;">☑ All monsters active</button></div>`;
        el.querySelectorAll('details[data-dm-set]').forEach(d=>d.addEventListener('toggle',()=>{try{localStorage.setItem(DM_SET_OPEN_KEY,JSON.stringify({...dmSetOpen(),[d.dataset.dmSet]:d.open}))}catch{}}));
        el.querySelectorAll('input[data-dm-cap],input[data-dm-boss-cap]').forEach(inp=>inp.addEventListener('change',()=>{
            const k=inp.dataset.dmCap||inp.dataset.dmBossCap,raw=inp.value.trim(),auto=!raw||/^auto$/i.test(raw),v=auto?0:castleParseDamageCap(raw),msg=el.querySelector('#dm-dmg-msg');
            inp.style.borderColor=auto||v>0?'#555':'#e53935';
            if(!auto&&!(v>0)){msg.style.color='#ef5350';msg.textContent=`⚠️ Not understood: ${raw}. Nothing changed.`;return;}
            // Only this monster changes; every spelling of it goes, so an old one can't come back.
            const all=dmLoadCustomCaps();
            for(const x of Object.keys(all))if(x===k||dmCanon(x)===k)delete all[x];
            if(v>0)all[k]=v;
            try{localStorage.setItem(DM_CUSTOM_CAPS_KEY,JSON.stringify(all))}catch{}
            el.querySelectorAll('input[data-dm-cap],input[data-dm-boss-cap]').forEach(x=>{if((x.dataset.dmCap||x.dataset.dmBossCap)===k){x.value=v>0?castleDamageCapLabel(v):'';x.style.borderColor='#555';}});
            msg.style.color='#66bb6a';msg.textContent=`✅ ${seen[k]?.name||k}: ${v>0?castleDamageCapLabel(v):'AUTO'}`;
            pfLog('Damage target saved',`${k}=${v>0?castleDamageCapLabel(v):'AUTO'}`);
        }));
        pfUpdate();dmSyncControls();
        el.querySelectorAll('select[data-dm-attack]').forEach(sel=>sel.addEventListener('change',e=>{
            e.stopPropagation();
            const all=dmLoadAttacks(),k=sel.dataset.dmAttack;
            if(sel.value==='AUTO')delete all[k];else all[k]=sel.value;
            try{localStorage.setItem(DM_ATTACK_KEY,JSON.stringify(all))}catch{}
            sel.style.color=sel.value==='AUTO'?'#bbb':'#FFD369';
            pfLog('Max attack',`${seen[k]?.name||k} → ${sel.value==='AUTO'?'AUTO':DM_ATTACK_TYPES.find(t=>t.k===sel.value)?.label}`);
        }));
        el.querySelectorAll('input[data-dm-active]').forEach(cb=>cb.addEventListener('change',e=>{
            e.stopPropagation();
            const set=dmLoadDisabled(),k=cb.dataset.dmActive;
            if(cb.checked){for(const x of [...set])if(x===k||dmCanon(x)===k)set.delete(x);}else set.add(k); // 5.1.4.2: every spelling
            dmSaveDisabled(set);dmDisabledLogged.clear();
            cb.closest('tr').style.opacity=cb.checked?'':'.45';
            pfLog(cb.checked?'Monster active':'Monster inactive',seen[k]?.name||k);
        }));
        el.querySelector('#dm-dmg-all-on')?.addEventListener('click',e=>{
            e.stopPropagation();dmSaveDisabled(new Set());dmDisabledLogged.clear();
            pfLog('Monsters','all active');dmRenderDmgSettings();
        });
        el.querySelector('#dm-dmg-clear')?.addEventListener('click',e=>{
            e.stopPropagation();
            try{localStorage.removeItem(DM_CUSTOM_CAPS_KEY)}catch{}
            pfLog('Damage targets reset','all monsters back to AUTO');
            dmRenderDmgSettings();
        });
    }

    function castlePanelTitle(){
        return castleCfg.damageCap>0
            ? `🏰 Castle — Uniform personal damage ${castleDamageCapLabel(castleCfg.damageCap)} / monster`
            : '🏰 Castle — Max Loot: highest visible DMG req (fallback 5B)';
    }
    const CASTLE_FAST_SCAN_INTERVAL=12000;
    const CASTLE_WATCH_TICK=5000;
    const CASTLE_IDLE_BACKOFF=[30000,60000,120000];
    let castleIdleRounds=0,castleNextWatchAt=0;
    let castleCfg=(()=>{
        const x=loadJSON(CASTLE_CFG_KEY);
        return{
            autoJoin:x.autoJoin===true,
            autoAttack:x.autoAttack===true,
            autoLoot:false,
            damageCap:Number.isSafeInteger(Number(x.damageCap)) && Number(x.damageCap)>0
                && Number(x.damageCap)<=CASTLE_DAMAGE_LIMIT_MAX ? Number(x.damageCap) : 0,
            useSmall:false,
            maxSmall:Number.isInteger(Number(x.maxSmall))?Math.max(0,Math.min(100,Number(x.maxSmall))):0,
            useLarge:x.useLarge!==false,
            maxLarge:Number.isInteger(Number(x.maxLarge))?Math.max(0,Math.min(100,Number(x.maxLarge))):10,
            autoResetPots:x.autoResetPots===true,   // v5.1.4: start a new Large batch when the budget is used up
            useFull:false,
            maxFull:Number.isInteger(Number(x.maxFull))?Math.max(0,Math.min(100,Number(x.maxFull))):10,
            maxHealth:Number.isInteger(Number(x.maxHealth))?Math.max(0,Math.min(100,Number(x.maxHealth))):10,
            autoHealMode:['off','dead','10','25'].includes(x.autoHealMode)?x.autoHealMode:'off'
        };
    })();
    let castleBusy=false,castleCurrentInst=null,castleTarget='',castleLast='Castle idle';
    let castleObs={},castleSlash=null;
    const castleSaveCfg=()=>{try{localStorage.setItem(CASTLE_CFG_KEY,JSON.stringify(castleCfg))}catch{}};
    function castleLedgerAll(){try{const x=JSON.parse(localStorage.getItem(CASTLE_LEDGER_KEY)||'{}');return x&&typeof x==='object'?x:{}}catch{return{}}}
    function castleLedger(id){
        const all=castleLedgerAll(),row=all[String(id||'')]||{};
        return{small:Math.max(0,+row.small||0),large:Math.max(0,+row.large||0),full:Math.max(0,+row.full||0),health:Math.max(0,+row.health||0),mana:Math.max(0,+row.mana||0),manaBlocked:row.manaBlocked===true,blocked:row.blocked===true,blockedAt:+row.blockedAt||+row.updated||0,updated:+row.updated||0};
    }
    function castleLedgerSet(id,patch){
        const all=castleLedgerAll(),k=String(id||'');if(!k)return;
        const cur=castleLedger(k);
        all[k]={...cur,...patch,updated:Date.now()};
        const entries=Object.entries(all).sort((a,b)=>(b[1]?.updated||0)-(a[1]?.updated||0)).slice(0,12);
        try{localStorage.setItem(CASTLE_LEDGER_KEY,JSON.stringify(Object.fromEntries(entries)))}catch{}
    }

    function castleResetWatchBackoff(reason='',logIt=false){
        const was=castleIdleRounds;
        castleIdleRounds=0;
        castleNextWatchAt=0;
        if(logIt||was>0)pfLog('Castle watcher fast mode',`${reason||'activity detected'} | next normal scan ${Math.round(CASTLE_FAST_SCAN_INTERVAL/1000)}s`);
    }
    function castleScheduleWatcher(outcome){
        const now=Date.now();
        if(outcome==='idle'){
            const old=castleIdleRounds;
            castleIdleRounds=Math.min(castleIdleRounds+1,CASTLE_IDLE_BACKOFF.length);
            const delay=CASTLE_IDLE_BACKOFF[Math.max(0,castleIdleRounds-1)];
            castleNextWatchAt=now+delay;
            if(castleIdleRounds!==old){
                pfLog('Castle watcher backoff',`no attackable mobs | idle round ${castleIdleRounds} | next scan ~${Math.round(delay/1000)}s`);
            }
            return;
        }
        if(outcome==='activity'){
            const was=castleIdleRounds;
            castleIdleRounds=0;
            castleNextWatchAt=now+CASTLE_FAST_SCAN_INTERVAL;
            if(was>0)pfLog('Castle watcher backoff reset',`new/unfinished mob detected | fast ${Math.round(CASTLE_FAST_SCAN_INTERVAL/1000)}s`);
            return;
        }
        // Resource errors, lock contention and unreadable states are not "finished".
        // Retry at the normal fast cadence instead of escalating the idle backoff.
        castleNextWatchAt=now+CASTLE_FAST_SCAN_INTERVAL;
    }
    // Polyhedral Crucible PvE automation. The PvE path is discovered from the
    // live cube STATE; no monster names or fixed number of phases are required.
    // Each battle page is authoritative for its highest visible DMG req.
    const POLY_PVE_CFG_KEY='dagorath_poly_pve_maxloot_cfg_v1';
    const POLY_PVE_LEDGER_KEY='dagorath_poly_pve_maxloot_ledger_v1';
    const POLY_PVE_FAST_SCAN_INTERVAL=10000;
    const POLY_PVE_WATCH_TICK=5000;
    const POLY_PVE_IDLE_BACKOFF=[30000,60000,120000];
    let polyPveIdleRounds=0,polyPveNextWatchAt=0;
    let polyPveCfg=(()=>{
        const x=loadJSON(POLY_PVE_CFG_KEY);
        return{
            autoJoin:x.autoJoin===true,
            autoAttack:x.autoAttack===true,
            autoLoot:false,
            useSmall:false,
            maxSmall:Number.isInteger(Number(x.maxSmall))?Math.max(0,Math.min(100,Number(x.maxSmall))):0,
            useLarge:x.useLarge!==false,
            maxLarge:Number.isInteger(Number(x.maxLarge))?Math.max(0,Math.min(100,Number(x.maxLarge))):10,
            autoResetPots:x.autoResetPots===true,   // v5.1.4: start a new Large batch when the budget is used up
            useFull:false,
            maxFull:Number.isInteger(Number(x.maxFull))?Math.max(0,Math.min(100,Number(x.maxFull))):10,
            maxHealth:Number.isInteger(Number(x.maxHealth))?Math.max(0,Math.min(100,Number(x.maxHealth))):10,
            autoHealMode:['off','dead','10','25'].includes(x.autoHealMode)?x.autoHealMode:'off'
        };
    })();
    let polyPveBusy=false,polyPveCurrentInst=null,polyPveCurrentLoc=null,polyPveTarget='',polyPveLast='Cube PvE idle';
    let polyPveObs={},polyPveSlash=null;
    const polyPveSaveCfg=()=>{try{localStorage.setItem(POLY_PVE_CFG_KEY,JSON.stringify(polyPveCfg))}catch{}};
    function polyPveLedgerAll(){try{const x=JSON.parse(localStorage.getItem(POLY_PVE_LEDGER_KEY)||'{}');return x&&typeof x==='object'?x:{}}catch{return{}}}
    function polyPveLedger(id){
        const all=polyPveLedgerAll(),row=all[String(id||'')]||{};
        return{small:Math.max(0,+row.small||0),large:Math.max(0,+row.large||0),full:Math.max(0,+row.full||0),health:Math.max(0,+row.health||0),blocked:row.blocked===true,blockedAt:+row.blockedAt||+row.updated||0,updated:+row.updated||0};
    }
    function polyPveLedgerSet(id,patch){
        const all=polyPveLedgerAll(),k=String(id||'');if(!k)return;
        const cur=polyPveLedger(k);
        all[k]={...cur,...patch,updated:Date.now()};
        const entries=Object.entries(all).sort((a,b)=>(b[1]?.updated||0)-(a[1]?.updated||0)).slice(0,12);
        try{localStorage.setItem(POLY_PVE_LEDGER_KEY,JSON.stringify(Object.fromEntries(entries)))}catch{}
    }

    function polyPveResetWatchBackoff(reason='',logIt=false){
        const was=polyPveIdleRounds;
        polyPveIdleRounds=0;
        polyPveNextWatchAt=0;
        if(logIt||was>0)pfLog('Cube PvE watcher fast mode',`${reason||'activity/new phase detected'} | next normal scan ${Math.round(POLY_PVE_FAST_SCAN_INTERVAL/1000)}s`);
    }
    function polyPveScheduleWatcher(outcome){
        const now=Date.now();
        if(outcome==='idle'){
            const old=polyPveIdleRounds;
            polyPveIdleRounds=Math.min(polyPveIdleRounds+1,POLY_PVE_IDLE_BACKOFF.length);
            const delay=POLY_PVE_IDLE_BACKOFF[Math.max(0,polyPveIdleRounds-1)];
            polyPveNextWatchAt=now+delay;
            if(polyPveIdleRounds!==old){
                pfLog('Cube PvE watcher backoff',`no attackable mobs/current phase waiting | idle round ${polyPveIdleRounds} | next scan ~${Math.round(delay/1000)}s`);
            }
            return;
        }
        if(outcome==='activity'){
            const was=polyPveIdleRounds;
            polyPveIdleRounds=0;
            polyPveNextWatchAt=now+POLY_PVE_FAST_SCAN_INTERVAL;
            if(was>0)pfLog('Cube PvE watcher backoff reset',`new phase/mob detected | fast ${Math.round(POLY_PVE_FAST_SCAN_INTERVAL/1000)}s`);
            return;
        }
        polyPveNextWatchAt=now+POLY_PVE_FAST_SCAN_INTERVAL;
    }

    const cubeTimeouts = {}, shadowTimeouts = {}, shadowCycleActive = {};
    const CUBE_COOLDOWN = 5000, TIMER_MARGIN = 5000, SHADOW_SCAN_INTERVAL = 15000;
    const shadowJitter = () => Math.floor(Math.random() * 10000);
    let lastCubeJoin = 0;

    const SHADOW_CACHE_KEY = 'dagorath_shadow_cache';

    function loadShadowCache() {
        try { return JSON.parse(localStorage.getItem(SHADOW_CACHE_KEY)) || {}; } catch { return {}; }
    }
    function saveShadowCache(cache) {
        localStorage.setItem(SHADOW_CACHE_KEY, JSON.stringify(cache));
    }

    window.shadowCache = loadShadowCache();

    function clearInstanceCache(instanceId) {
        delete window.shadowCache[instanceId];
        saveShadowCache(window.shadowCache);
    }
    window.clearInstanceCache = clearInstanceCache;

    function purgeObsoleteInstanceCaches(activeInstanceIds) {
        const cached = Object.keys(window.shadowCache);
        let changed = false;
        cached.forEach(id => {
            if (!activeInstanceIds.includes(String(id))) {
                delete window.shadowCache[id];
                changed = true;
            }
        });
        if (changed) saveShadowCache(window.shadowCache);
    }

    /* v5.1.2: browsers slow normal timers in tabs you're not looking at (down to ~1/min), so
       dungeon runs crawled unless the window was in front. Waits and watchers now tick from a
       Web Worker, which isn't slowed. Falls back to normal timers if a Worker can't start. */
    const dmWT=(()=>{
        let w=null,seq=0;const cbs=new Map();
        try{
            const src='const t=new Map();onmessage=e=>{const d=e.data;if(d.c==="s")t.set(d.i,setTimeout(()=>{t.delete(d.i);postMessage(d.i)},d.ms));else if(d.c==="i")t.set(d.i,setInterval(()=>postMessage(d.i),d.ms));else{clearTimeout(t.get(d.i));clearInterval(t.get(d.i));t.delete(d.i)}}';
            w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
            w.onmessage=e=>{const c=cbs.get(e.data);if(!c)return;if(!c.rep)cbs.delete(e.data);try{c.fn()}catch(err){console.error('[DG timer]',err)}};
        }catch{w=null;}
        return {
            timeout(fn,ms){if(!w)return setTimeout(fn,ms);const i=++seq;cbs.set(i,{fn,rep:false});w.postMessage({c:'s',i,ms:Math.max(0,ms|0)});return 'w'+i;},
            interval(fn,ms){if(!w)return setInterval(fn,ms);const i=++seq;cbs.set(i,{fn,rep:true});w.postMessage({c:'i',i,ms:Math.max(10,ms|0)});return 'w'+i;}
        };
    })();
    const sleep = ms => new Promise(r => dmWT.timeout(r, ms));
    /* v5.1.3: out of stamina with the Large budget used up and no corpse to level from →
       stop retrying every few seconds (it jammed the queue). Rest 10 min, then check again;
       stamina regen, a bigger "Large" number or "Reset pots" ends the rest straight away. */
    const dmDry={};
    const DM_DRY_MS=10*60000;
    const DG_TIMEOUT=12000;
    function dgAssertSameOrigin(url){
        const u=new URL(url,location.href);
        if(u.origin!==location.origin)throw new Error(`Blocked external request: ${u.origin}`);
        return u.href;
    }
    async function dgFetch(url,opts={},timeout=DG_TIMEOUT){
        const safe=dgAssertSameOrigin(url),ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
        try{return await window.fetch(safe,{...opts,credentials:'same-origin',signal:ctrl.signal})}
        catch(e){if(e?.name==='AbortError')throw new Error(`Request timeout: ${new URL(safe).pathname}`);throw e}
        finally{clearTimeout(timer)}
    }
    async function dgGet(url,opts={},retries=2){
        let last;
        for(let i=0;i<=retries;i++){
            try{const r=await dgFetch(url,{...opts,method:'GET'});if(!r.ok)throw new Error(`HTTP ${r.status}`);return r}
            catch(e){last=e;pfLog?.('GET retry',`${new URL(url,location.href).pathname} ${i+1}/${retries+1} ${e.message}`);if(i<retries)await sleep(250*(i+1))}
        }
        throw last;
    }
    const postForm = (url, obj) => dgFetch(url, { method: 'POST', headers: FORM_HDR, body: new URLSearchParams(obj).toString() });
    const getJSON = (url) => dgGet(url, { cache: 'no-store' }, 2).then(r => r.json()).catch(()=>null);
    const getHTML = (url) => dgGet(url, {}, 2).then(r => r.text()).catch(()=> '');
    const parseDoc = html => new DOMParser().parseFromString(html, 'text/html');

    // Native authenticated identity, independent of the old JavaScript-visible
    // "demon" cookie. This matches the game's own const USER_ID on Wave pages.
    // The identity is NOT taken from other userscripts, storage or monster IDs.
    let dgNativeUserCache = { id: null, until: 0 };
    let dgNativeUserPending = null;
    function dgNativeIdFromDoc(doc) {
        const ids = new Set();
        for (const script of doc?.querySelectorAll?.('script:not([src])') || []) {
            const source = String(script.textContent || '');
            for (const m of source.matchAll(/\b(?:const|let|var)\s+USER_ID\s*=\s*['"]?([1-9]\d{0,14})['"]?\s*;/g)) {
                ids.add(m[1]);
            }
        }
        return ids.size === 1 ? [...ids][0] : null;
    }
    async function dgVerifiedUserId() {
        if (dgNativeUserCache.id && Date.now() < dgNativeUserCache.until) return dgNativeUserCache.id;
        if (dgNativeUserPending) return dgNativeUserPending;
        dgNativeUserPending = (async () => {
            let id = location.pathname === '/active_wave.php' ? dgNativeIdFromDoc(document) : null;
            if (!id) {
                const url = `${O}/active_wave.php?gate=3&wave=8`;
                const response = await dgFetch(url, { method: 'GET', cache: 'no-store' }, 10000);
                if (!response.ok) throw Error(`Native identity GET HTTP ${response.status}`);
                const returned = new URL(response.url || url, O);
                if (returned.origin !== O || returned.pathname !== '/active_wave.php') {
                    throw Error('Native identity redirected outside authenticated Wave');
                }
                id = dgNativeIdFromDoc(parseDoc(await response.text()));
            }
            if (!id) throw Error('Authenticated Wave USER_ID missing or ambiguous');
            dgNativeUserCache = { id, until: Date.now() + 30000 };
            return id;
        })();
        try { return await dgNativeUserPending; }
        finally { dgNativeUserPending = null; }
    }


    function getCookie(name) {
        return document.cookie.split('; ').find(r => r.startsWith(name + '='))?.split('=')[1] ?? null;
    }
    function setCookie(name, val) {
        document.cookie = `${name}=${val}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    }
    function restoreCookie(name, val) {
        if (val === null) document.cookie = `${name}=; Path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
        else setCookie(name, val);
    }
    function parseIntStrict(raw, fb = 0) {
        const t = String(raw ?? '').trim().replace(/[,_\s]/g, '');
        if (!t || !/^[-+]?\d+$/.test(t)) return fb;
        const p = Number.parseInt(t, 10);
        return Number.isFinite(p) ? p : fb;
    }

    function makeBtn(cls, instId, onclick, active, labelOn, labelOff, bgOn, bgOff) {
        const on = active !== false;
        return `<button class="${cls}" data-instance-id="${instId}" onclick="${onclick}"
            style="padding:2px 4px;background:${on ? bgOn : bgOff};color:white;border:none;border-radius:4px;font-size:10px;font-weight:bold;cursor:pointer;margin-left:6px;">
            ${on ? labelOn : labelOff}</button>`;
    }
    function dungeonImg(src, link) {
        const style = 'width:45px;height:45px;border-radius:8px;border:1px solid #FFD369;object-fit:cover;';
        return src
            ? `<a href="${link}"><img src="${src}" style="${style}"></a>`
            : `<div style="${style}background:#1e1e2f;"></div>`;
    }
    function showStatusPanel(msg, color = '#FFD369') {
        let p = document.getElementById('gribble-status-panel');
        if (!p) {
            p = Object.assign(document.createElement('div'), { id: 'gribble-status-panel' });
            p.style.cssText = 'padding:8px 10px;margin-bottom:8px;background:#0f0f1a;border:1px solid #FFD369;border-radius:6px;font-size:12px;';
            document.getElementById('dm-mobs-body')?.prepend(p);
        }
        p.textContent = msg;
        p.style.color = color;
        gribbleMsgVisible = true;
    }
    function removeStatusPanel() {
        document.getElementById('gribble-status-panel')?.remove();
        gribbleMsgVisible = false;
    }
    function toastMobs(msg, color = '#4caf50', border = color) {
        const el = document.getElementById('dm-mobs-body');
        if (!el) return;
        const p = Object.assign(document.createElement('div'), {});
        p.style.cssText = `padding:8px;margin:10px 0;background:#0f0f1a;border:1px solid ${border};border-radius:6px;font-size:12px;color:${color};font-family:monospace;`;
        p.textContent = msg;
        el.prepend(p);
        setTimeout(() => p.remove(), 4000);
    }

    async function fetchPolyActiveLocs(instanceId) {
        try {
            const html = await getHTML(`${O}/guild_dungeon_cube.php?instance_id=${instanceId}`);
            const match = html.match(/const STATE = (\{[\s\S]+?\});\n/);
            if (!match) return POLY_LOCS;
            const state = JSON.parse(match[1]);
            if (!state.nodes || !Array.isArray(state.nodes)) return POLY_LOCS;
            const pveNodes = state.nodes
                .filter(n => n.linked_location_id > 0)
                .sort((a, b) => a.linked_location_id - b.linked_location_id);
            const activeLocs = [];
            for (const node of pveNodes) {
                activeLocs.push(node.linked_location_id);
                if (!node.is_cleared) break;
            }
            return activeLocs.length ? activeLocs : POLY_LOCS;
        } catch {
            return POLY_LOCS;
        }
}


    function discoverShadowbridgeInstancesFromDungeonHtml(html, currentInstanceId=''){
        const doc=parseDoc(html);
        const found=new Map();
        // Dungeon links, not text fragments or unrelated numeric fields, establish IDs.
        // The former 4400-character "shadowbridge" window generated false 039/1428/4571 IDs.
        for(const card of doc.querySelectorAll('.grid .card,.dungeon-card')){
            const title=card.querySelector('.h,.dungeon-title,h2,h3,h4')?.textContent||'';
            if(!/shadowbridge/i.test(title))continue;
            const link=card.querySelector('a[href*="guild_dungeon_enter.php"]');
            if(!link)continue;
            let id='';
            try{
                const url=new URL(link.getAttribute('href'),O);
                if(!/\/guild_dungeon_enter\.php$/.test(url.pathname))continue;
                id=String(url.searchParams.get('id')||'');
            }catch{continue;}
            if(!/^[1-9]\d*$/.test(id))continue;
            const text=card.textContent||'';
            const ended=!!card.closest('.ended')||/\bended\b/i.test(text);
            const unclaimed=text.match(/\bunclaimed(?:\s+kills?)?\s*[:\-]?\s*(\d+)/i);
            const prev=found.get(id)||{id,status:ended?'ended':'active',unclaimed:null,sources:[]};
            if(!ended)prev.status='active';
            if(unclaimed)prev.unclaimed=Number(unclaimed[1]);
            prev.sources.push('verified-dungeon-link');
            found.set(id,prev);
        }
        if(/^[1-9]\d*$/.test(String(currentInstanceId))&&!found.has(String(currentInstanceId))){
            const id=String(currentInstanceId);
            found.set(id,{id,status:'active',unclaimed:null,sources:['current-instance']});
        }
        return [...found.values()];
    }

    async function discoverAllShadowbridgeInstances(currentInstanceId=''){
        let html='',scanError='';
        try{
            const r=await dgFetch(`${URLS.dungeons}?_pfdiscover=${Date.now()}`,{method:'GET',cache:'no-store'});
            if(!r.ok)throw new Error(`HTTP ${r.status}`);
            html=await r.text();
            if(!/shadowbridge/i.test(html))throw new Error('No Shadowbridge cards in dungeon response');
        }catch(e){scanError=String(e?.message||e);pfLog('Shadow discovery uncertain',scanError)}
        const robust=discoverShadowbridgeInstancesFromDungeonHtml(html,currentInstanceId);

        try{
            const legacy=extractDungeonIds(html);
            const seen=new Map(robust.map(x=>[x.id,x]));
            const addLegacy=(id,status)=>{
                const s=String(id||'').trim();
                if(!s||seen.has(s))return;
                const rec={id:s,status,unclaimed:null,sources:['legacy-extractor']};
                robust.push(rec);seen.set(s,rec);
            };
            for(const id of (legacy?.active?.easy||[]))addLegacy(id,'active');
            for(const id of (legacy?.ended?.easy||[]))addLegacy(id,'ended');
        }catch{}

        const seen=new Set();
        const result=robust.filter(x=>{
            if(!x?.id||seen.has(x.id))return false;
            seen.add(x.id);
            return true;
        });
        result.scanError=scanError;
        return result;
    }

    async function fetchDungeonIds() {
        try {
            const html = await getHTML(URLS.dungeons);
            const ids = extractDungeonIds(html);
            try { dmLastIds = ids; } catch {}
            return ids;
        } catch {
            return { active: { easy: [], hard: [], poly: [] }, ended: { easy: [], hard: [], poly: [] }, images: {} };
        }
    }
    function extractDungeonIds(html) {
        const doc = parseDoc(html);
        const r = { active: { easy: [], hard: [], poly: [] }, ended: { easy: [], hard: [], poly: [] }, images: {} };
        function processCards(sel, target) {
            doc.querySelectorAll(sel).forEach(card => {
                const link = card.querySelector('a[href*="guild_dungeon_enter.php?id="]');
                const titleEl = card.querySelector('.h');
                if (!link || !titleEl) return;
                const id = new URL(link.href, O).searchParams.get('id');
                const t = titleEl.textContent.trim().toLowerCase();
                let imgSrc = card.querySelector('img')?.getAttribute('src') || '';
                if (imgSrc && !/^(https?:)?\/\//i.test(imgSrc)) imgSrc = O + (imgSrc.startsWith('/') ? '' : '/') + imgSrc;
                r.images[id] = imgSrc;
                if (t.includes('shadowbridge')) target.easy.push(id);
                else if (t.includes('castle')) target.hard.push(id);
                else if (t.includes('polyhedral')) target.poly.push(id);
            });
        }
        processCards('.grid:not(.ended) .card', r.active);
        processCards('.grid.ended .card', r.ended);
        return r;
    }

    const DM_ENDED_DONE_KEY='dagorath_dm_ended_done_v1';
    function dmLoadEndedDone(){try{return new Set(JSON.parse(localStorage.getItem(DM_ENDED_DONE_KEY)||'[]').map(String))}catch{return new Set()}}
    const DM_DEAD_ENDED_DONE_KEY='dagorath_dm_dead_ended_done_v1';
    function dmLoadDeadEndedDone(){try{return new Set(JSON.parse(localStorage.getItem(DM_DEAD_ENDED_DONE_KEY)||'[]').map(String))}catch{return new Set()}}
    function dmSaveDeadEndedDone(set){try{localStorage.setItem(DM_DEAD_ENDED_DONE_KEY,JSON.stringify([...set].slice(-300)))}catch{}}
    function dmSaveEndedDone(set){try{localStorage.setItem(DM_ENDED_DONE_KEY,JSON.stringify([...set].slice(-300)))}catch{}}
    // v4.10.82: which dungeon a room number belongs to (for the ⚙️ DMG list).
    function dmFamilyFromLoc(loc){loc=Number(loc);return loc>=1&&loc<=5?'shadowbridge':loc>=6&&loc<=10?'castle':loc>=11&&loc<=14?'cube':''}

    function parseMonstersFromLocationDoc(doc,instanceId,locId){
        const out=dmParseMonstersFromLocationDoc(doc,instanceId,locId);
        // v4.10.82: learn every monster name the moment a room is seen, so the ⚙️ DMG tab
        // lists all of them (not only the ones already attacked).
        for(const m of out){if(m.name&&m.name!=='Unknown')dmRecordSeen(m.name,dmFamilyFromLoc(locId),0,locId,m.pos);}
        return out;
    }
    function dmParseMonstersFromLocationDoc(doc,instanceId,locId){
        return Array.from(doc.querySelectorAll('.mon')).map((card, pos) => {
            const dgmidLink = card.querySelector('a[href*="dgmid="]');
            const dgmid = dgmidLink ? new URL(dgmidLink.href, O).searchParams.get('dgmid') : null;
            const isDead = card.classList.contains('dead');
            const pills = Array.from(card.querySelectorAll('.pill')).map(p => p.textContent.trim().toLowerCase());
            let name = 'Unknown';
            const nc = card.children[1]?.children[0];
            if (nc) {
                const tn = Array.from(nc.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
                if (tn) name = tn.textContent.trim();
            }
            const img = card.querySelector('img')?.src || '';
            const hpDiv = Array.from(card.querySelectorAll('.muted')).find(d => d.textContent.includes('HP'));
            let currentHp = 0, maxHp = 0;
            if (hpDiv) { const m = hpDiv.textContent.replace(/,/g, '').match(/(\d+)\s*\/\s*(\d+)/); if (m) {currentHp=parseIntStrict(m[1]);maxHp=parseIntStrict(m[2]);} }
            const isJoined = pills.some(p => p === 'joined' || p.startsWith('joined ') || p.includes('already joined') || p.includes('in battle'));
            let category = 'UNKNOWN';
            if (!isDead && !isJoined) category = 'ALIVE_UNJOINED';
            else if (!isDead && isJoined) category = 'ALIVE_JOINED';
            else if (isDead && !isJoined) category = 'DEAD_UNJOINED';
            else if (isDead && isJoined && !pills.includes('looted')) category = 'DEAD_LOOTABLE';
            else if (isDead && isJoined && pills.includes('looted')) category = 'DEAD_LOOTED';
            return { pos, dgmid, name, img, category, isLocked: Array.from(doc.querySelectorAll('.pill')).some(p => p.textContent.trim().toLowerCase() === 'locked'), isDead, isJoined, locId, instanceId, currentHp, maxHp };
        });
    }

    async function fetchMonstersFromLocation(instanceId, locId) {
        try {
            const html = await getHTML(`${URLS.loc}?instance_id=${instanceId}&location_id=${locId}`);
            return parseMonstersFromLocationDoc(parseDoc(html),instanceId,locId);
        } catch { return []; }
    }

    async function fetchBossDamage(instanceId, dgmid) {
        try {
            const html = await getHTML(`${O}/battle.php?dgmid=${dgmid}&instance_id=${instanceId}`);
            return parseIntStrict(parseDoc(html).getElementById('yourDamageValue')?.textContent);
        } catch { return 0; }
    }

    async function fetchBossDamageWithFloor(instanceId,dgmid,floor=0,context='damage'){
        const safeFloor=Math.max(0,Number(floor)||0);
        const fresh=await fetchBossDamage(instanceId,dgmid);
        // Personal cumulative damage must never decrease. fetchBossDamage()
        // historically returns 0 on a failed battle GET, so never let a transient
        // timeout make a partially-completed target look untouched.
        if(fresh<safeFloor){
            pfLog('Personal damage floor preserved',`${context} #${dgmid} | fresh/read ${pfFmt(fresh)} < known ${pfFmt(safeFloor)}; keeping known cumulative damage`);
            return safeFloor;
        }
        return fresh;
    }

    async function lootMonster(instanceId, dgmid) {
        let userId;
        try { userId = await dgVerifiedUserId(); }
        catch (e) {
            pfLog('Dungeon Loot SAFETY HOLD', `#${instanceId} mob #${dgmid} | ${e.message}; no POST sent`);
            return { status: 'error', message: 'Verified game USER_ID unavailable' };
        }
        // One POST only. An unknown response must NOT be repeated blindly.
        try {
            const response = await postForm(URLS.loot, { instance_id: instanceId, dgmid, user_id: userId });
            const raw = await response.text();
            let data;
            try { data = JSON.parse(raw); }
            catch { throw Error(`Non-JSON HTTP ${response.status}: ${raw.slice(0,100).replace(/\s+/g,' ')}`); }
            if (!response.ok || data?.status !== 'success') {
                pfLog('Dungeon Loot rejected', `#${instanceId} mob #${dgmid} | HTTP ${response.status} ${String(data?.message||data?.error||data?.status||'unknown').slice(0,160)}`);
            }
            return data;
        } catch (e) {
            pfLog('Dungeon Loot unverified', `#${instanceId} mob #${dgmid} | ${e.message}; no automatic retry`);
            return { status: 'error', message: `Unverified Loot response: ${e.message}` };
        }
    }

    function processLootItems(items) {
        if (!Array.isArray(items)) return;
        items.forEach(item => {
            const id = item.ITEM_ID || item.id;
            if (!id) return;
            if (!lootTracker[id]) lootTracker[id] = { count: 0, name: item.NAME || item.name || 'Unknown', img: item.IMAGE_URL || item.image || '', tier: item.TIER || item.tier || 'COMMON' };
            lootTracker[id].count++;
        });
    }

    function resetManualLootBatch(){
        sessionExp=0;
        sessionGold=0;
        lootTracker={};
    }

    function addManualLootResult(res){
        if(res?.status!=='success')return;
        sessionExp+=Number(res.rewards?.exp||res.exp||0)||0;
        sessionGold+=Number(res.rewards?.gold||res.gold||0)||0;
        if(res.items?.length)processLootItems(res.items);
    }

    function dmFamilyFromName(name){
        const n=String(name||'').toLowerCase();
        if(n.includes('shadowbridge'))return 'shadowbridge';
        if(n.includes('castle'))return 'castle';
        if(n.includes('polyhedral'))return 'poly';
        return '';
    }

    function dmInstanceFamily(instanceId){
        const id=String(instanceId||'');
        const meta=window.gribbleInstanceDataMap?.[id]||window.gribbleInstanceDataMap?.[Number(id)]||null;
        if(meta?.castle)return 'castle';
        return dmFamilyFromName(meta?.dungeonName||'');
    }

    function dmManualLootLocsForFamily(family){
        // v5.0.5: boss rooms included, so every corpse the count shows can actually be claimed.
        if(family==='shadowbridge')return [1,2,3,4,5];
        if(family==='castle')return [6,7,8,9,10];
        if(family==='poly')return [11,12,13,14];
        return [];
    }

    function dmManualLootFamilyLabel(family){
        return family==='shadowbridge'?'Shadowbridge'
            :family==='castle'?'Castle'
            :family==='poly'?'Polyhedral'
:'Unknown dungeon';
    }

    async function fetchCubeData(instanceId) {
        const nodes = {};
        for (const nodeId of CUBE_NODES) {
            nodes[nodeId] = { name: CUBE_NAMES[nodeId], status: 'waiting... ⏳', color: '#666', progress: '', timer: 0 };
        }
        for (const nodeId of CUBE_NODES) {
            try {
                const html = await getHTML(`${O}/pvp_style_node.php?instance_id=${instanceId}&node_id=${nodeId}`);
                const doc = parseDoc(html);
                const progressVal = doc.querySelector('.pill .val')?.textContent || '0/0';
                const parts = progressVal.split('/');
                const isCleared = parseInt(parts[0]) >= parseInt(parts[1]?.split(' ')[0]) && parts[1] !== undefined;
                const warn = doc.querySelector('.warn')?.textContent || '';
                let nodeTimer = 0;
                if (warn.includes('committed')) {
                    const clk = warn.match(/(\d{1,2}):(\d{2}):(\d{2})/);
                    if (clk) nodeTimer = Date.now() + (parseInt(clk[1]) * 3600 + parseInt(clk[2]) * 60 + parseInt(clk[3])) * 1000;
                }
                if (isCleared) {
                    nodes[nodeId] = { name: CUBE_NAMES[nodeId], status: 'CLEAR ✅', color: '#888', progress: progressVal.split(' ')[0], timer: 0 };
                } else {
                    const locked = html.includes('Locked') && !html.includes('committed');
                    nodes[nodeId] = { name: CUBE_NAMES[nodeId], status: locked ? '🔒 Locked' : 'Open', color: locked ? '#ff4444' : '#00ffcc', progress: progressVal.split(' ')[0], timer: nodeTimer };
                    break;
                }
            } catch { break; }
        }
        return { nodes };
    }

    async function fetchShadowNodes(instanceId) {
        if (!window.shadowCache[instanceId]) {
            window.shadowCache[instanceId] = {};
        }

        const result = {};
        SHADOW_NODES.forEach(id => {
            result[id] = {
                status: 'LOCKED', statusColor: '#f44336', details: 'Waiting...',
                clear: false, locked: true, totalFights: 0, clearedCount: 0,
                playerCommitted: false, playerFightNo: 0, nextFightNo: 0
            };
        });

        for (const nodeId of SHADOW_NODES) {
            if (window.shadowCache[instanceId][nodeId]?.clear) {
                result[nodeId] = window.shadowCache[instanceId][nodeId];
                continue;
            }

            try {
                const stateJson = await (await postForm(URLS.shadowAct, {
                    action: 'state', instance_id: instanceId, node_id: nodeId
                })).json();

                if (!stateJson?.ok) {
                    result[nodeId] = { ...result[nodeId], status: 'ERROR', statusColor: '#ff0000', details: stateJson?.error || 'Unknown' };
                    break;
                }

                const cards = Array.isArray(stateJson.cards) ? stateJson.cards : [];

                let playerCommitted = false, playerFightNo = 0;
                try {
                    const html = await getHTML(`${URLS.shadowEnter}?instance_id=${instanceId}&node_id=${nodeId}`);
                    const m = parseDoc(html).querySelector('.warn')?.textContent?.match(/committed to army fight #(\d+)/i);
                    if (m) { playerCommitted = true; playerFightNo = parseInt(m[1], 10); }
                } catch {}

                const clearedCount = cards.filter(c => c.status === 'cleared').length;
                const totalFights = cards.length;
                const isCleared = clearedCount >= totalFights && totalFights > 0;
                const activeFight = cards.find(c => c.status === 'active');
                const openFight = cards.find(c => c.status === 'open' || c.status === 'failed');

                let status = 'LOCKED', statusColor = '#f44336', details = '', locked = true;
                if (isCleared) {
                    status = 'CLEAR'; statusColor = '#4caf50';
                    details = nodeId === '11' ? 'Boss defeated' : `${clearedCount}/${totalFights} fights won`;
                    locked = false;
                } else if (playerCommitted) {
                    status = 'YOU ARE IN'; statusColor = '#ff9800';
                    details = nodeId === '11' ? 'FINAL FIGHT!' : `FIGHT #${playerFightNo}/${totalFights}`;
                } else if (activeFight) {
                    status = 'JOINABLE'; statusColor = '#2196f3';
                    details = nodeId === '11' ? 'IN PROGRESS' : `FIGHT #${activeFight.match_no}/${totalFights} in progress`;
                    locked = false;
                } else if (openFight) {
                    status = 'READY'; statusColor = '#00ffcc';
                    details = nodeId === '11' ? 'BOSS AVAILABLE' : `FIGHT #${openFight.match_no}/${totalFights} available`;
                    locked = false;
                }

                result[nodeId] = {
                    status, statusColor, details,
                    clear: isCleared, locked,
                    totalFights, clearedCount,
                    playerCommitted, playerFightNo,
                    activeMatchNo: parseInt(stateJson.active_match_no, 10) || 0,
                    nextFightNo: openFight ? openFight.match_no : 0
                };

                if (isCleared) {
                    window.shadowCache[instanceId][nodeId] = result[nodeId];
                    saveShadowCache(window.shadowCache);
                    if (nodeId === '11') {
                        clearTimeout(shadowTimeouts[instanceId]);
                        delete shadowTimeouts[instanceId];
                    }
                }

                if (!isCleared) break;
            } catch (e) {
                result[nodeId] = { ...result[nodeId], status: 'ERROR', statusColor: '#ff0000', details: e.message };
                break;
            }
        }
        return result;
    }


    function pfNorm(v){return String(v||'').trim().toLowerCase().replace(/\s+/g,' ')}
    function pfKey(m){return `${m.locId}|${pfNorm(m.name)}`}
    function pfFmt(n){return Number(n||0).toLocaleString()}
    function pfReadSta(doc=document){
        const valid=text=>[...String(text||'').replace(/,/g,'').matchAll(/(?:\bStamina\b|💪)\s*[:\-]?\s*(\d+)\s*\/\s*(\d+)/gi)]
            .map(m=>({cur:Number(m[1]),max:Number(m[2])}))
            .filter(v=>Number.isSafeInteger(v.cur)&&Number.isSafeInteger(v.max)&&v.max>0&&v.cur>=0&&v.cur<=v.max);
        // Prefer native game top bar. An injected Dagorath panel can quote stale
        // stamina; mixing that quote with the genuine bar previously caused conflict.
        const native=[...doc.querySelectorAll('.gtb-stamina-top,.gtb-stam-top,[data-player-stamina],.gtb-topbar,.gtb-stats,.top-resource-bar')];
        let matches=[];
        for(const el of native){
            if(el.closest('#dm-mobs-body,#Dungeon-menu,#gribble-status-panel,#ec-optimizer-panel'))continue;
            matches=valid(el.textContent);
            if(matches.length)break;
        }
        if(!matches.length){
            const cloned=doc.body?.cloneNode(true);
            if(!cloned){pfSta=null;return false;}
            cloned.querySelectorAll('[id^="dm-"],#Dungeon-menu,#gribble-status-panel,#ec-optimizer-panel,.auto-dungeon-state').forEach(el=>el.remove());
            matches=valid(cloned.textContent);
        }
        if(!matches.length){pfSta=null;return false;}
        const first=matches[0];
        if(matches.some(v=>v.cur!==first.cur||v.max!==first.max)){pfSta=null;return false;}
        pfMaxSta=first.max;
        if(pfStaminaDeniedFloor!==null){
            if(first.cur<=pfStaminaDeniedFloor){pfSta=0;return true;}
            pfLog('Stamina denial cleared',`fresh labelled bar ${first.cur}/${first.max} exceeded denied snapshot ${pfStaminaDeniedFloor}`);
            pfStaminaDeniedFloor=null;
        }
        pfSta=first.cur;
        return true;
    }
    function pfMarkStaminaDenied(context='attack rejected'){
        const prior=Number.isFinite(pfSta)?pfSta:0;
        pfStaminaDeniedFloor=Math.max(pfStaminaDeniedFloor??0,prior);
        pfSta=0;
        pfLog('Server stamina denial',`${context} | previous bar ${prior}; do not retry from unchanged UI; all dungeons → Waves → authorised potion`);
    }
    async function pfRefreshSta(forceServer=false){
        if(!forceServer&&pfReadSta(document))return true;
        let failure='unreadable fresh page';
        const candidates=[new URL(location.href),new URL(URLS.dungeons)];
        for(let i=0;i<candidates.length;i++){
            try{
                const u=candidates[i];u.searchParams.set('_pfsta',String(Date.now())+'-'+i);
                const r=await dgFetch(u.href,{method:'GET',cache:'no-store'},7000);
                if(!r.ok)throw Error(`HTTP ${r.status}`);
                if(pfReadSta(parseDoc(await r.text())))return true;
                failure=`unreadable labelled bar on ${u.pathname}`;
            }catch(e){failure=String(e?.message||e)}
        }
        // Only the LIVE native game bar is a fallback, and never against a
        // /damage.php rejection. No cached value from localStorage or previous run.
        if(pfStaminaDeniedFloor===null&&pfReadSta(document)){
            pfLog('Stamina native-bar fallback',`Two fresh GETs failed (${failure}); game bar ${pfSta}/${pfMaxSta}`);
            return true;
        }
        pfSta=null;
        pfLog('Stamina read failed',`${failure}; no verified native game bar`);
        return false;
    }

    function pfReadExp(doc=document){
        // Prefer dedicated player EXP UI. Generic page text can contain monster/item EXP
        // and previously produced false "need to level" calculations.
        const directCandidates=[
            doc.querySelector('.gtb-exp-top span:nth-child(2)'),
            doc.querySelector('.gtb-exp-top .val'),
            doc.querySelector('[data-player-exp]'),
            doc.querySelector('[data-exp-current][data-exp-max]')
        ].filter(Boolean);

        for(const el of directCandidates){
            const dc=el.getAttribute?.('data-exp-current');
            const dm=el.getAttribute?.('data-exp-max');
            if(dc!=null&&dm!=null){
                const cur=parseIntStrict(dc,-1),max=parseIntStrict(dm,-1);
                if(cur>=0&&max>0&&cur<=max)return{cur,max,source:'dedicated-data'};
            }

            const raw=String(el.textContent||'').replace(/,/g,' ');
            const m=raw.match(/(\d[\d\s]*)\s*\/\s*(\d[\d\s]*)/);
            if(m){
                const cur=parseInt(String(m[1]).replace(/\s+/g,''),10);
                const max=parseInt(String(m[2]).replace(/\s+/g,''),10);
                if(Number.isFinite(cur)&&Number.isFinite(max)&&cur>=0&&max>0&&cur<=max){
                    return{cur,max,source:'dedicated-ui'};
                }
            }
        }

        // Conservative fallback only when the label and ratio are close together.
        const txt=(doc.body?.innerText||'').replace(/,/g,' ');
        const patterns=[
            /(?:^|\n)\s*EXP\s*[:\-]?\s*(\d[\d\s]*)\s*\/\s*(\d[\d\s]*)\s*(?:\n|$)/im,
            /(?:^|\n)\s*Experience\s*[:\-]?\s*(\d[\d\s]*)\s*\/\s*(\d[\d\s]*)\s*(?:\n|$)/im
        ];
        for(const re of patterns){
            const m=txt.match(re);
            if(!m)continue;
            const cur=parseInt(String(m[1]).replace(/\s+/g,''),10);
            const max=parseInt(String(m[2]).replace(/\s+/g,''),10);
            if(Number.isFinite(cur)&&Number.isFinite(max)&&cur>=0&&max>0&&cur<=max){
                return{cur,max,source:'labelled-fallback'};
            }
        }
        return null;
    }
    async function pfRefreshExp(){
        // Never use the original browser document to verify a post-loot EXP gain:
        // its dedicated top bar can remain frozen until an actual page navigation.
        const candidates=[new URL(location.href),new URL(URLS.dungeons)];
        let lastError='';
        for(let i=0;i<candidates.length;i++){
            const u=candidates[i];u.searchParams.set('_pfexp',String(Date.now())+'-'+i);
            try{
                const r=await dgFetch(u.href,{method:'GET',cache:'no-store'},7000);
                if(!r.ok)throw Error(`HTTP ${r.status}`);
                const html=await r.text();
                const exp=pfReadExp(parseDoc(html));
                if(exp)return {...exp,source:exp.source+' / fresh '+u.pathname};
                lastError=`unreadable EXP on ${u.pathname}`;
            }catch(e){lastError=String(e?.message||e)}
        }
        pfLog('Fresh EXP unavailable',lastError+'; cached DOM EXP is not valid proof after loot');
        return null;
    }
    /* Corpse refill sources (Event 115 retired from active scanning):
       1) Normal corpses from ALL supported guild dungeons, oldest instance first:
          Shadowbridge, Castle of the Fallen Prince, Polyhedral Crucible.
       2) Normal Wave corpses.
       3) Authorised stamina potion.
       Boss rooms/cards are never eligible. A recovery cycle stops immediately
       after the first verified level-up/refill. */
    const PF_EVENT115_URL = `${O}/active_wave.php?event=11&wave=115`;
    const PF_EVENT115_NORMAL_MOBS = new Set([
        'ashbrand imp', 'cinderbolt arbalist', 'furnaceback behemoth',
        'gravechain hound', 'ironhorn breaker', 'lizardman guardian',
        'nightveil hexweaver', 'oathscar legionnaire', 'riftwing screecher',
        'vorgath the gatebreaker', 'xolrath the banner of ruin',
        'xelrath the banner of ruin'
    ]);

    function pfIsEvent115NormalCorpse(card){
        if(card?.dataset?.dead!=='1'||card?.dataset?.eligible!=='1')return false;
        const id=String(card.dataset.monsterId||'');
        const name=pfNorm(card.dataset.name||'');
        // Explicit event-normal allowlist prevents consuming event boss corpses.
return /^\d+$/.test(id)&&PF_EVENT115_NORMAL_MOBS.has(name)
            &&card.dataset.boss!=='1'&&card.dataset.isBoss!=='1'
            &&!card.classList.contains('boss');
    }

    async function pfEvent115LootableCorpses(){
        const out=[],seen=new Set(),pages=new Set([1]);
        let next=1,total=0,errors=0;
        const oldHide=getCookie('hide_dead_monsters');
        const oldBoss=getCookie('show_dead_bosses_only');
        try{
            setCookie('hide_dead_monsters','0');
            setCookie('show_dead_bosses_only','0');
            while(next<=20){
                const page=next;
                pages.delete(page);
                const u=new URL(PF_EVENT115_URL);
                if(page>1)u.searchParams.set('dead_page',String(page));
                const result=await pfCorpseFetchHTMLNoRetry(u.toString());
                if(!result.ok){
                    errors++;
                    pfLog('Event corpse scan failed',`page ${page} | ${result.error}`);
                    // No retries after a failed scan; preserve already verified corpses.
                    break;
                }
                const doc=parseDoc(result.html);
                const cards=Array.from(doc.querySelectorAll('.monster-container .monster-card'));
                const eventLinks=doc.querySelectorAll('a[href*="dead_page="]');
                for(const a of eventLinks){
                    try{
                        const link=new URL(a.getAttribute('href'),u.toString());
                        const p=Number(link.searchParams.get('dead_page'));
                        if(link.pathname==='/active_wave.php'&&!link.searchParams.has('gate')
                            &&(!link.searchParams.has('event')||link.searchParams.get('event')==='11')
                            &&(!link.searchParams.has('wave')||link.searchParams.get('wave')==='115')
                            &&Number.isInteger(p)&&p>page&&p<=20)pages.add(p);
                    }catch{}
                }
                if(cards.length>=200&&page<20)pages.add(page+1);
                for(const card of cards){
                    if(!pfIsEvent115NormalCorpse(card))continue;
                    const monsterId=String(card.dataset.monsterId);
                    if(seen.has(monsterId))continue;
                    seen.add(monsterId);
                    const dmg=Number(String(card.dataset.userdmg||'0').replace(/,/g,''));
                    if(!(dmg>0))continue;
                    // Event EXP/DMG is not verified; do not borrow the normal-wave ratio.
                    const reportedExp=Number(card.dataset.lootExp||card.dataset.rewardExp||0);
                    const exp=Number.isFinite(reportedExp)&&reportedExp>0?reportedExp:0;
                    out.push({monsterId,name:String(card.dataset.name||'Event monster'),dmg,exp});
                    total+=exp;
                }
                pfLog('Event corpse page',`${page} | visible ${cards.length} | eligible normal corpses ${out.length}`);
                if(!pages.size)break;
                next=Math.min(...pages);
                await sleep(150);
            }
            return{corpses:out,total,errors};
        }finally{
            if(oldHide==null)document.cookie='hide_dead_monsters=; Max-Age=0; path=/';
            else setCookie('hide_dead_monsters',oldHide);
            if(oldBoss==null)document.cookie='show_dead_bosses_only=; Max-Age=0; path=/';
            else setCookie('show_dead_bosses_only',oldBoss);
        }
    }

    async function pfLootEvent115Corpse(monsterId){
        let userId;
        try{userId=await dgVerifiedUserId();}
        catch(e){
            pfLog('Event corpse Loot SAFETY HOLD',`#${monsterId} | ${e.message}; no POST sent`);
            return{status:'error',message:'Verified game USER_ID unavailable'};
        }
        try{
            const fd=new URLSearchParams();
            fd.set('monster_id',String(monsterId));
            fd.set('user_id',String(userId));
            const r=await dgFetch(`${O}/loot.php`,{
                method:'POST',
                headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'},
                body:fd.toString(),
                credentials:'same-origin'
            });
            if(!r.ok)return{status:'error',message:`HTTP ${r.status}`};
            return await r.json();
        }catch(e){
            // A potentially successful mutating POST is never retried blindly.
            return{status:'error',message:e?.message||'Event loot response uncertain'};
        }
    }

    async function pfCorpseFetchHTMLNoRetry(url){
        try{
            const r=await dgFetch(url,{method:'GET',cache:'no-store'},8000);
            if(!r.ok)throw new Error(`HTTP ${r.status}`);
            return{ok:true,html:await r.text()};
        }catch(e){
            return{ok:false,error:e?.message||'network error'};
        }
    }

    function pfParseShadowbridgeMonsterNameV41(mon){
        const nameEl=mon.querySelector('.name,.monster-name,.h,strong,b')||mon.children?.[1]?.children?.[0];
        if(nameEl){
            const clone=nameEl.cloneNode(true);
            clone.querySelectorAll?.('.pill').forEach(p=>p.remove());
            const name=(clone.textContent||'').trim();
            if(name)return name;
        }
        return 'Dungeon monster';
    }

    function pfParseShadowLootableCardsV41(doc,instanceId,locId){
        const out=[];
        doc.querySelectorAll('.mon').forEach(mon=>{
            const pills=Array.from(mon.querySelectorAll('.pill')).map(p=>p.textContent.trim().toLowerCase());

            // Exact v4.1 Loot + Shadow Links discovery rules.
            const isDead=mon.classList.contains('dead')
                ||pills.includes('dead')
                ||pills.includes('killed')
                ||!!mon.querySelector('a[href*="dungeon_loot.php"]')
                ||Array.from(mon.querySelectorAll('a,button')).some(el=>/loot|claim/i.test(el.textContent||''));
            const nativeLoot=!!mon.querySelector('a[href*="dungeon_loot.php"]')
                ||Array.from(mon.querySelectorAll('a,button')).some(el=>/^(?:claim(?: loot)?|loot)$/i.test((el.textContent||'').trim()));
            const isJoined=pills.includes('joined')||nativeLoot;
            const isLooted=pills.includes('looted');
            if(!isDead||!isJoined||isLooted)return;

            const idLink=mon.querySelector('a[href*="dgmid="]')||mon.querySelector('a[href*="dungeon_loot.php"]');
            let dgmid=null;
            if(idLink){
                try{dgmid=new URL(idLink.href,O).searchParams.get('dgmid')}catch{}
            }
            if(!dgmid)return;

            out.push({
                dgmid:String(dgmid),
                name:pfParseShadowbridgeMonsterNameV41(mon),
                instanceId:String(instanceId),
                locId
            });
        });
        return out;
    }

    async function pfShadowbridgeLootableCorpses(instanceId,expNeeded=Infinity){
        const seen=new Set(),out=[];
        let total=0;

        // Only normal Shadowbridge locations 1..4. Location 5 is the boss room
        // and is explicitly excluded from this stamina-refill corpse pool.
        for(const locId of [1,2,3,4]){
            const locUrl=`${URLS.loc}?instance_id=${encodeURIComponent(instanceId)}&location_id=${encodeURIComponent(locId)}`;
            const locRes=await pfCorpseFetchHTMLNoRetry(locUrl);
            if(!locRes.ok){
                pfLog('Corpse scan network abort',`instance ${instanceId} | location ${locId} | ${locRes.error}`);
                return{ok:false,corpses:out,total,error:locRes.error};
            }

            const cards=pfParseShadowLootableCardsV41(parseDoc(locRes.html),instanceId,locId);
            pfLog('Shadow corpse discovery',`instance ${instanceId} | normal location ${locId}/4 | lootable ${cards.length}`);

            for(const m of cards){
                const key=`${instanceId}:${m.dgmid}`;
                if(seen.has(key))continue;
                seen.add(key);

                // Battle page is used only to estimate the EXP before claiming.
                // Requests remain sequential and have no retry loop.
                const battleUrl=`${URLS.battle}?dgmid=${encodeURIComponent(m.dgmid)}&instance_id=${encodeURIComponent(instanceId)}&_pfcorpse=${Date.now()}`;
                const battleRes=await pfCorpseFetchHTMLNoRetry(battleUrl);
                if(!battleRes.ok){
                    pfLog('Corpse scan network abort',`instance ${instanceId} | ${m.name} #${m.dgmid} | ${battleRes.error}`);
                    return{ok:false,corpses:out,total,error:battleRes.error};
                }

                const d=parseDoc(battleRes.html);
                const dmg=parseIntStrict(d.getElementById('yourDamageValue')?.textContent);
                const text=(d.body?.innerText||'').replace(/,/g,'');
                const mm=text.match(/EXP\s*\/\s*(?:DMG|Damage)\s*[:=]?\s*([0-9]*\.?[0-9]+)/i)
                    ||text.match(/([0-9]*\.?[0-9]+)\s*EXP\s*(?:per|\/)\s*(?:DMG|Damage)/i);
                const ratio=mm?Number(mm[1]):NaN;

                if(dmg>0){
                    // A personal, visibly claimable corpse is still eligible when
                    // EXP/DMG formatting changes; its estimate is only a ranking hint.
                    const corpseExp=ratio>0?dmg*ratio:0;
                    out.push({source:'shadow',m,exp:corpseExp});
                    total+=corpseExp;
                    if(!(ratio>0))pfLog('Shadow corpse EXP estimate unavailable',`${m.name} #${m.dgmid} | claiming only after visible loot + personal damage verified`);
                    if(total>=expNeeded)return{ok:true,corpses:out,total};
                }else{
                    pfLog('Shadow corpse not personally eligible',`${m.name} #${m.dgmid} | damage ${dmg||0}`);
                }

                await sleep(120);
            }

            if(total>=expNeeded)break;
            await sleep(150);
        }

        return{ok:true,corpses:out,total};
    }


    async function pfAllShadowbridgeLootableCorpses(expNeeded=Infinity){
        const out=[];
        const seen=new Set();
        const failures=[];
        let total=0;

        // One robust global discovery path: current, active and ended Shadowbridges.
        // Ended cards can have different markup, so DOM + raw-HTML + legacy sources
        // are merged before probing locations 1..5.
        const currentInstanceId=String(pfInst||'').trim();
        const discovered=await discoverAllShadowbridgeInstances(currentInstanceId);
        const ordered=[];
        const pushId=id=>{
            const s=String(id||'').trim();
            if(!s||ordered.includes(s))return;
            ordered.push(s);
        };

        // Older dungeon corpses are a resource reserve; do not scan the newest
        // instance first simply because it is the current farming target.
        // Scan EVERY discovered active/ended/unknown instance; order oldest first.
        for(const rec of [...discovered].sort((a,b)=>Number(a.id)-Number(b.id)))pushId(rec.id);
        // A dungeon missing from discovery still remains a conservative fallback.
        if(currentInstanceId)pushId(currentInstanceId);

        const endedPending=discovered.filter(x=>x.status==='ended'&&Number(x.unclaimed)>0);
        pfLog('Shadow corpse pool',`oldest first ${ordered.length}: ${ordered.join(', ')||'none'} | ended with known unclaimed ${endedPending.map(x=>`#${x.id}:${x.unclaimed}`).join(', ')||'none'}${discovered.scanError?' | DISCOVERY INCOMPLETE: '+discovered.scanError:''}`);

        for(const instanceId of ordered){
            const remaining=Number.isFinite(expNeeded)?Math.max(0,expNeeded-total):Infinity;
            if(Number.isFinite(remaining)&&remaining<=0)break;

            const res=await pfShadowbridgeLootableCorpses(instanceId,remaining);

            // Corpses already verified before a later network failure are still
            // valid candidates. Keep only explicitly verified, uniquely-keyed items.
            for(const x of (res?.corpses||[])){
                const m=x?.m;
                if(!m?.dgmid||!m?.instanceId)continue;
                const key=`${m.instanceId}:${m.dgmid}`;
                if(seen.has(key))continue;
                seen.add(key);
                out.push(x);
                total+=Number(x.exp)||0;
            }

            if(!res?.ok){
                const error=String(res?.error||'scan failed');
                // An explicitly rejected dungeon (HTTP 400/403/404) cannot supply
                // claimable corpses in this session; missing network data remains uncertain.
                if(!/^HTTP (400|403|404)\b/.test(error))failures.push({instanceId:String(instanceId),error});
                pfLog('Shadow corpse instance skipped',`instance ${instanceId} | ${res?.error||'scan failed'} | verified EXP retained ${pfFmt(Math.floor(res?.total||0))} | continuing other discovered instances`);
            }

            if(Number.isFinite(expNeeded)&&total>=expNeeded)break;
            await sleep(180);
        }

        return{
            ok:!discovered.scanError && failures.length===0,
            corpses:out,
            total,
            failures,
            discoveryError:discovered.scanError||'',
            instances:ordered
        };
    }


    // Unified guild-dungeon corpse pool.
    // Known final/boss rooms are deliberately NOT scanned:
    // Shadowbridge 5, Castle 10, Polyhedral Zenith Lock 14.
    // Polyhedral 14 remains attackable by Cube PvE; it is excluded only from
    // stamina corpse recovery because it is the conservative final/boss room.
    const PF_DUNGEON_CORPSE_LOCS={
        easy:[1,2,3,4],
        hard:[6,7,8,9],
        poly:[11,12,13]
    };
    const PF_DUNGEON_TYPE_LABELS={
        easy:'Shadowbridge',
        hard:'Castle',
        poly:'Polyhedral'
    };

    function pfDungeonCardLooksBoss(mon){
        if(!mon)return true;
        if(mon.dataset?.boss==='1'||mon.dataset?.isBoss==='1')return true;
        if(mon.classList?.contains('boss'))return true;
        const pills=Array.from(mon.querySelectorAll?.('.pill,.badge')||[])
            .map(x=>String(x.textContent||'').trim().toLowerCase());
        if(pills.some(x=>x==='boss'||x.startsWith('boss ')))return true;
        return false;
    }

    function pfParseDungeonLootableCards(doc,instanceId,locId,dungeonType){
        const out=[];
        doc.querySelectorAll('.mon').forEach(mon=>{
            if(pfDungeonCardLooksBoss(mon)){
                pfLog('Dungeon corpse boss excluded',`${PF_DUNGEON_TYPE_LABELS[dungeonType]||dungeonType} #${instanceId} loc ${locId}`);
                return;
            }
            const pills=Array.from(mon.querySelectorAll('.pill')).map(p=>p.textContent.trim().toLowerCase());
            const nativeLoot=!!mon.querySelector('a[href*="dungeon_loot.php"]')
                ||Array.from(mon.querySelectorAll('a,button')).some(el=>/^(?:claim(?: loot)?|loot)$/i.test((el.textContent||'').trim()));
            const isDead=mon.classList.contains('dead')
                ||pills.includes('dead')||pills.includes('killed')||nativeLoot
                ||Array.from(mon.querySelectorAll('a,button')).some(el=>/loot|claim/i.test(el.textContent||''));
            const isJoined=pills.includes('joined')||nativeLoot;
            const isLooted=pills.includes('looted');
            if(!isDead||!isJoined||isLooted)return;

            const idLink=mon.querySelector('a[href*="dgmid="]')||mon.querySelector('a[href*="dungeon_loot.php"]');
            let dgmid=null;
            if(idLink){
                try{dgmid=new URL(idLink.href,O).searchParams.get('dgmid')}catch{}
            }
            if(!dgmid)return;
            out.push({
                dgmid:String(dgmid),
                name:pfParseShadowbridgeMonsterNameV41(mon),
                instanceId:String(instanceId),
                locId:Number(locId),
                dungeonType
            });
        });
        return out;
    }

    function pfBattlePageLooksBoss(doc){
        if(!doc)return true;
        if(doc.querySelector('[data-boss="1"],[data-is-boss="1"],.boss,.boss-badge'))return true;
        const badgeTexts=Array.from(doc.querySelectorAll('.pill,.badge'))
            .map(x=>String(x.textContent||'').trim().toLowerCase());
        return badgeTexts.some(x=>x==='boss'||x.startsWith('boss '));
    }

    async function pfDungeonInstanceLootableCorpses(instanceId,dungeonType,expNeeded=Infinity){
        const out=[],seen=new Set();
        let total=0;
        const locs=PF_DUNGEON_CORPSE_LOCS[dungeonType]||[];
        for(const locId of locs){
            const locUrl=`${URLS.loc}?instance_id=${encodeURIComponent(instanceId)}&location_id=${encodeURIComponent(locId)}`;
            const locRes=await pfCorpseFetchHTMLNoRetry(locUrl);
            if(!locRes.ok){
                const err=String(locRes.error||'scan failed');
                // An inaccessible non-current location is not proof of a network
                // failure. HTTP 400/403/404 is safe to skip; other failures remain
                // uncertain so the caller can preserve corpses conservatively.
                if(/^HTTP (400|403|404)\b/.test(err)){
                    pfLog('Dungeon corpse location skipped',`${PF_DUNGEON_TYPE_LABELS[dungeonType]||dungeonType} #${instanceId} loc ${locId} | ${err}`);
                    continue;
                }
                return{ok:false,corpses:out,total,error:err};
            }

            const cards=pfParseDungeonLootableCards(parseDoc(locRes.html),instanceId,locId,dungeonType);
            pfLog('Dungeon corpse discovery',`${PF_DUNGEON_TYPE_LABELS[dungeonType]||dungeonType} #${instanceId} loc ${locId} | lootable normal ${cards.length}`);

            for(const m of cards){
                const key=`${instanceId}:${m.dgmid}`;
                if(seen.has(key))continue;
                seen.add(key);

                const battleUrl=`${URLS.battle}?dgmid=${encodeURIComponent(m.dgmid)}&instance_id=${encodeURIComponent(instanceId)}&_pfcorpse=${Date.now()}`;
                const battleRes=await pfCorpseFetchHTMLNoRetry(battleUrl);
                if(!battleRes.ok)return{ok:false,corpses:out,total,error:battleRes.error};

                const d=parseDoc(battleRes.html);
                if(pfBattlePageLooksBoss(d)){
                    pfLog('Dungeon corpse boss excluded',`${PF_DUNGEON_TYPE_LABELS[dungeonType]||dungeonType} #${instanceId} loc ${locId} | ${m.name} #${m.dgmid}`);
                    continue;
                }

                const dmg=parseIntStrict(d.getElementById('yourDamageValue')?.textContent);
                const body=(d.body?.innerText||'').replace(/,/g,'');
                const mm=body.match(/EXP\s*\/\s*(?:DMG|Damage)\s*[:=]?\s*([0-9]*\.?[0-9]+)/i)
                    ||body.match(/([0-9]*\.?[0-9]+)\s*EXP\s*(?:per|\/)\s*(?:DMG|Damage)/i);
                const ratio=mm?Number(mm[1]):NaN;
                if(!(dmg>0)){
                    pfLog('Dungeon corpse not personally eligible',`${PF_DUNGEON_TYPE_LABELS[dungeonType]||dungeonType} #${instanceId} | ${m.name} #${m.dgmid} | damage ${dmg||0}`);
                    continue;
                }
                if(!(ratio>0)){
                    // Without a priced EXP estimate this body cannot participate in
                    // the conservative "prove one full level before claiming" plan.
                    pfLog('Dungeon corpse EXP unavailable',`${PF_DUNGEON_TYPE_LABELS[dungeonType]||dungeonType} #${instanceId} | ${m.name} #${m.dgmid} preserved`);
                    continue;
                }

                const corpseExp=dmg*ratio;
                out.push({source:'dungeon',m,exp:corpseExp,dungeonType});
                total+=corpseExp;
                if(Number.isFinite(expNeeded)&&total>=expNeeded)return{ok:true,corpses:out,total};
                await sleep(100);
            }
            if(Number.isFinite(expNeeded)&&total>=expNeeded)break;
            await sleep(120);
        }
        return{ok:true,corpses:out,total};
    }

    async function pfAllDungeonLootableCorpses(expNeeded=Infinity){
        const records=[];
        const seenRecords=new Set();
        const add=(id,type,status='unknown')=>{
            const sid=String(id||'').trim();
            if(!/^\d+$/.test(sid)||!PF_DUNGEON_CORPSE_LOCS[type]?.length)return;
            const key=`${type}:${sid}`;
            if(seenRecords.has(key))return;
            seenRecords.add(key);
            records.push({id:sid,type,status});
        };

        let discoveryError='';
        try{
            const ids=await fetchDungeonIds();
            for(const type of ['easy','hard','poly']){
                for(const id of ids.ended?.[type]||[])add(id,type,'ended');
                for(const id of ids.active?.[type]||[])add(id,type,'active');
            }
        }catch(e){
            discoveryError=String(e?.message||e);
        }

        // Keep the older Shadowbridge-specific discovery as a robust supplement
        // for ended Shadowbridges whose old markup may not appear in fetchDungeonIds.
        try{
            const shadow=await discoverAllShadowbridgeInstances(String(pfInst||''));
            for(const rec of shadow)add(rec.id,'easy',rec.status||'unknown');
            if(shadow.scanError&&!discoveryError)discoveryError=shadow.scanError;
        }catch(e){
            if(!discoveryError)discoveryError=String(e?.message||e);
        }

        records.sort((a,b)=>Number(a.id)-Number(b.id));
        pfLog(
            'All-dungeon corpse pool',
            `${records.map(r=>`${PF_DUNGEON_TYPE_LABELS[r.type]}#${r.id}:${r.status}`).join(', ')||'none'} | boss rooms excluded (Shadow 5, Castle 10, Poly 14)`
        );

        const out=[],seenCorpses=new Set(),failures=[];
        let total=0;
        for(const rec of records){
            const remaining=Number.isFinite(expNeeded)?Math.max(0,expNeeded-total):Infinity;
            if(Number.isFinite(remaining)&&remaining<=0)break;
            const res=await pfDungeonInstanceLootableCorpses(rec.id,rec.type,remaining);
            for(const x of res?.corpses||[]){
                const key=`${x.m.instanceId}:${x.m.dgmid}`;
                if(seenCorpses.has(key))continue;
                seenCorpses.add(key);
                out.push(x);
                total+=Number(x.exp)||0;
            }
            if(!res?.ok){
                const error=String(res?.error||'scan failed');
                failures.push({instanceId:rec.id,type:rec.type,error});
                pfLog('Dungeon corpse instance incomplete',`${PF_DUNGEON_TYPE_LABELS[rec.type]} #${rec.id} | ${error}`);
            }
            if(Number.isFinite(expNeeded)&&total>=expNeeded)break;
            await sleep(150);
        }

        return{
            ok:!discoveryError&&failures.length===0,
            corpses:out,
            total,
            failures,
            discoveryError,
            instances:records
        };
    }


    // Normal-wave corpse fallback. Normal monster NAMES are deliberately dynamic:
    // any card the server marks dead + eligible may be used, regardless of whether
    // that monster name existed when this userscript was written. Bosses remain
    // excluded redundantly by known boss names + metadata/class/badges/text.
    // Waves are the safest first corpse source because /loot.php exposes
    // authoritative player/reward reconciliation. Dungeon corpses are scanned
    // only when verified Wave EXP alone cannot prove one complete level.
    const PF_WAVE_CORPSE_SOURCES = [
        // Monster names are intentionally NOT allowlisted here. The live game
        // changes/rotates normal mobs; corpse eligibility comes from the server
        // card itself (dead + eligible) plus explicit boss exclusion.
        {gate:3,wave:3,expPerDmg:0.00306},
        {gate:3,wave:5,expPerDmg:0.007},
        {gate:3,wave:8,expPerDmg:0.01},
        {gate:5,wave:9,expPerDmg:0.01},
        // Keep later Wave pages in discovery as well. If a non-boss corpse is
        // found here, it is only spendable when the page/card exposes a verified
        // EXP amount or EXP/DMG ratio; otherwise it is preserved conservatively.
        {gate:5,wave:10,expPerDmg:0},
        {gate:5,wave:11,expPerDmg:0},
        // 5.1.4.4: Dragon Realm Wilderness. Its page shows no EXP, so pfBattleExpPrice reads it per monster type.
        // optional: if this page can't be read, the other waves still count.
        {event:13,wave:116,expPerDmg:0,optional:true}
    ];
    const pfWaveSourceName=x=>x?.event?`event ${x.event} wave ${x.wave}`:`gate ${x?.gate} wave ${x?.wave}`; // 5.1.4.4
    // 5.1.4.4: EXP per damage and the damage that still gives EXP (monster max HP x EXP cap), or null.
    async function pfBattleExpPrice(monsterId){
        const res=await pfCorpseFetchHTMLNoRetry(`${URLS.battle}?id=${encodeURIComponent(monsterId)}`);
        if(!res.ok)return null;
        const d=parseDoc(res.html),body=(d.body?.textContent||'').replace(/,/g,'');
        const ratio=Number((body.match(/EXP\s*\/\s*DMG\s*[:=]?\s*([0-9]*\.?[0-9]+)/i)||[])[1]);
        const st=d.querySelector('#yourStats[data-maxhp]');
        const maxHp=Number(String(st?.getAttribute('data-maxhp')||'').replace(/,/g,'')),part=Number(st?.getAttribute('data-capfraction'));
        if(!(ratio>0)||!(maxHp>0)||!(part>0&&part<=1))return null; // without the cap a big hit would be priced too high
        return{ratio,cap:Math.ceil(maxHp*part)};
    }
    const PF_WAVE_BOSS_NAMES = new Set([
        'general skarn the radiant bastion',
        'general vessir the sunfang duelist',
        'general hrazz the dawnflame oathkeeper',
        'drakzareth the tyrant lizard king',
        'oceanus the water titan',
        'poseidon, the sea emperor',
        'pan, wild herald of hermes',
        'hermes, divine herald of the endless road',
        'hermes, ascended herald of the endless road',
        'hermes, fleet duelist of the crossroads',
        'orion, eternal hunter of artemis',
        'artemis, divine huntress of the moonlit wilds',
        'artemis, ascended sovereign of the moonlit wilds',
        'artemis, lunar duelist of the sacred hunt'
    ]);

    function pfIsNormalWaveCorpse(card,source){
if(card?.dataset?.dead!=='1'||card?.dataset?.eligible!=='1')return false;
        const id=String(card.dataset.monsterId||'');
        const name=pfNorm(card.dataset.name||'');
        if(!/^\d+$/.test(id)||!name)return false;

        // Boss protection is intentionally redundant. We accept ANY server-marked
        // normal corpse, even if its name has never appeared in this script before,
        // but never spend a corpse identified as a boss by known name, metadata,
        // CSS class, badge/pill, or explicit text.
        if(PF_WAVE_BOSS_NAMES.has(name))return false;
        if(card.dataset.boss==='1'||card.dataset.isBoss==='1'||card.classList.contains('boss'))return false;
        if(card.querySelector?.('[data-boss="1"],[data-is-boss="1"],.boss,.boss-badge'))return false;
        const badgeTexts=Array.from(card.querySelectorAll?.('.pill,.badge')||[])
            .map(x=>String(x.textContent||'').trim().toLowerCase());
        if(badgeTexts.some(x=>x==='boss'||x.startsWith('boss ')))return false;
        if(/\bboss\b/i.test(String(card.textContent||'')))return false;
        return true;
    }

    function pfWaveCorpseExpEstimate(card,source,dmg){
        const ds=card?.dataset||{};

        // Best evidence first: exact corpse reward already exposed by the server.
        for(const raw of [ds.lootExp,ds.rewardExp,ds.expReward,ds.corpseExp]){
            const n=Number(String(raw||'').replace(/,/g,''));
            if(Number.isFinite(n)&&n>0)return{exp:n,proof:'card reward'};
        }

        // Next: a server/page-provided EXP-per-damage ratio if present.
        for(const raw of [ds.expPerDmg,ds.expPerDamage,ds.expDmg,ds.expRatio]){
            const ratio=Number(raw);
            if(Number.isFinite(ratio)&&ratio>0&&dmg>0)return{exp:dmg*ratio,proof:`card ratio ${ratio}`};
        }

        // Some layouts render EXP/dmg in visible text rather than data-*.
        const body=String(card?.textContent||'').replace(/,/g,' ');
        const m=body.match(/EXP\s*\/\s*(?:DMG|Damage)\s*[:=]?\s*([0-9]*\.?[0-9]+)/i)
            ||body.match(/([0-9]*\.?[0-9]+)\s*EXP\s*(?:per|\/)\s*(?:DMG|Damage)/i);
        const textRatio=m?Number(m[1]):NaN;
        if(Number.isFinite(textRatio)&&textRatio>0&&dmg>0)return{exp:dmg*textRatio,proof:`visible ratio ${textRatio}`};

        // Finally use only the wave-level ratios already verified for these older
        // Wave pages. Later pages intentionally have expPerDmg=0 and remain
        // preserved if no live ratio/reward is exposed.
        const known=Number(source?.expPerDmg||0);
        if(Number.isFinite(known)&&known>0&&dmg>0)return{exp:dmg*known,proof:`verified wave ratio ${known}`};

        return{exp:0,proof:'unverified'};
    }

    async function pfWaveLootableCorpses(){
        const out=[],seen=new Set();
        let total=0,errors=0;

        const oldHide=getCookie('hide_dead_monsters');
        const oldBoss=getCookie('show_dead_bosses_only');
        try{
            setCookie('hide_dead_monsters','0');
            setCookie('show_dead_bosses_only','0');

            for(const source of PF_WAVE_CORPSE_SOURCES){
                const srcName=pfWaveSourceName(source),prices=new Map(); // 5.1.4.4
                const srcKey=source.event?'event':'gate',srcVal=String(source.event||source.gate);
                let next=1;
                const pages=new Set([1]);

                while(next<=20){
                    const page=next;
                    pages.delete(page);

                    const u=new URL(`${O}/active_wave.php`);
                    u.searchParams.set(srcKey,srcVal);
                    u.searchParams.set('wave',String(source.wave));
                    if(page>1)u.searchParams.set('dead_page',String(page));
                    u.searchParams.set('_pfwavecorpse',String(Date.now()));

                    const result=await pfCorpseFetchHTMLNoRetry(u.toString());
                    if(!result.ok){
                        if(!source.optional)errors++;
                        pfLog('Wave corpse scan failed',`${srcName} page ${page} | ${result.error}`);
                        break;
                    }

                    const doc=parseDoc(result.html);
                    const cards=Array.from(doc.querySelectorAll('.monster-container .monster-card'));

                    doc.querySelectorAll('a[href*="dead_page="]').forEach(a=>{
                        try{
                            const link=new URL(a.getAttribute('href'),u.toString());
                            const p=Number(link.searchParams.get('dead_page'));
                            if(link.pathname==='/active_wave.php'
                                &&link.searchParams.get(srcKey)===srcVal
                                &&link.searchParams.get('wave')===String(source.wave)
                                &&Number.isInteger(p)&&p>page&&p<=20)pages.add(p);
                        }catch{}
                    });
                    if(cards.length>=200&&page<20)pages.add(page+1);

                    let added=0;
                    for(const card of cards){
                        if(!pfIsNormalWaveCorpse(card,source))continue;
                        const monsterId=String(card.dataset.monsterId);
                        const key=`${srcName}:${monsterId}`;
                        if(seen.has(key))continue;
                        seen.add(key);

                        const dmg=Number(String(card.dataset.userdmg||'0').replace(/,/g,''));
                        if(!(dmg>0))continue;

                        let priced;
                        if(source.event){ // 5.1.4.4
                            const type=pfNorm(card.dataset.name||'');
                            if(!prices.has(type)){prices.set(type,await pfBattleExpPrice(monsterId));await sleep(120);}
                            const p=prices.get(type);
                            priced=p?{exp:Math.min(dmg,p.cap)*p.ratio,proof:`battle page ${p.ratio}, cap ${pfFmt(p.cap)}`}:{exp:0,proof:'unverified'};
                        }else priced=pfWaveCorpseExpEstimate(card,source,dmg);
                        const estimate=Number(priced.exp)||0;
                        if(!(estimate>0)){
                            pfLog(
                                'Wave corpse EXP unavailable',
                                `${srcName} | ${card.dataset.name||'monster'} #${monsterId} preserved | dead+eligible normal corpse but EXP proof unavailable`
                            );
                            continue;
                        }

                        const normal={
                            monsterId,
                            name:String(card.dataset.name||'Wave monster'),
                            dmg,
                            gate:source.gate,
                            event:source.event,
                            wave:source.wave
                        };
                        out.push({source:'wave',exp:estimate,normal,expProof:priced.proof});
                        total+=estimate;
                        added++;
                    }

                    pfLog('Wave corpse page',`${srcName} page ${page} | visible ${cards.length} | dynamically eligible priced normal corpses +${added}`);
                    if(!pages.size)break;
                    next=Math.min(...pages);
                    await sleep(120);
                }
                await sleep(140);
            }

            return{ok:errors===0,corpses:out,total,errors};
        }finally{
            if(oldHide==null)document.cookie='hide_dead_monsters=; Max-Age=0; path=/';
            else setCookie('hide_dead_monsters',oldHide);
            if(oldBoss==null)document.cookie='show_dead_bosses_only=; Max-Age=0; path=/';
            else setCookie('show_dead_bosses_only',oldBoss);
        }
    }

    function pfCorpseCandidateLabel(x){
        if(x.source==='wave')return `${pfWaveSourceName(x.normal)} | ${x.normal.name} #${x.normal.monsterId}`;
        return `${PF_DUNGEON_TYPE_LABELS[x.dungeonType]||'Dungeon'} instance ${x.m.instanceId} loc ${x.m.locId} | ${x.m.name} #${x.m.dgmid}`;
    }

    function pfCorpseTierName(x){
        return x.source==='dungeon'?(PF_DUNGEON_TYPE_LABELS[x.dungeonType]||'Dungeon'):'Waves';
    }

    // Strict reliability priority, minimum bodies inside each tier:
    // Wave corpses are consumed before dungeon corpses because their normal
    // /loot.php path has proven more reliable for authoritative EXP reconciliation.
    // - if one corpse can cross the remaining EXP, use the smallest such corpse;
    // - otherwise use the largest corpse first, which minimizes body count toward
    //   the threshold.
    function pfPickNextCorpse(candidates,remaining){
        const tiers=['wave','dungeon'];
        for(const tier of tiers){
            const pool=candidates.filter(x=>x.source===tier && (Number(x.exp)||0)>0);
            if(!pool.length)continue;
            const crossing=pool
                .filter(x=>(Number(x.exp)||0)>=remaining)
                .sort((a,b)=>(Number(a.exp)||0)-(Number(b.exp)||0));
            if(crossing.length)return crossing[0];
            pool.sort((a,b)=>(Number(b.exp)||0)-(Number(a.exp)||0));
            return pool[0];
        }
        return null;
    }

    // A READ-ONLY negative result is safe to reuse briefly: no corpses were
    // consumed, and a complete last scan already proved that the discovered pool
    // cannot reach the next level. Positive/uncertain results are NEVER cached.
    // Re-check verified stamina and live EXP on EVERY recovery regardless.
    const PF_CORPSE_SHORTFALL_TTL_MS=3*60*1000;
    let pfCorpseShortfallCache=null;

    function pfCorpseShortfallStillValid(expState,needed,now=Date.now()){
        const c=pfCorpseShortfallCache;
        return !!(c&&now>=c.at&&now-c.at<PF_CORPSE_SHORTFALL_TTL_MS
            &&Number(expState?.max)===c.expMax
            // An EXP drop can indicate level rollover or a reset.
            &&Number(expState?.cur)>=c.expCur
            &&Number.isFinite(needed)&&needed>c.totalExp);
    }

    function pfRememberCorpseShortfall(expState,totalExp,instances=[]){
        if(!expState||!Number.isFinite(totalExp)||totalExp<0)return;
        pfCorpseShortfallCache={
            at:Date.now(),expMax:Number(expState.max),expCur:Number(expState.cur),
            totalExp:Number(totalExp),
            knownIds:new Set((instances||[]).map(x=>`${x.type}:${x.id}`))
        };
    }

    async function pfCanReuseCorpseShortfall(expState,needed,context){
        if(!pfCorpseShortfallStillValid(expState,needed))return false;
        const cache=pfCorpseShortfallCache;
        // A single read-only discovery GET is substantially cheaper than the full
        // Wave + every dungeon room + per-corpse battle-page scan. It detects new
        // instances immediately; newly killed mobs in the SAME instance remain
        // bounded by the 3-minute TTL.
        try{
            const html=await getHTML(`${URLS.dungeons}?_pfcacheprobe=${Date.now()}`);
            if(!html||!/guild_dungeon_enter\.php/i.test(html))return false;
            const ids=extractDungeonIds(html);
            const observed=[];
            for(const type of ['easy','hard','poly']){
                for(const id of [...(ids.active?.[type]||[]),...(ids.ended?.[type]||[])]){
                    observed.push(`${type}:${String(id)}`);
                }
            }
            // The old parser sometimes misses ended Shadowbridge cards; the
            // verified link parser adds them as an independent confirmation.
            for(const rec of discoverShadowbridgeInstancesFromDungeonHtml(html,'')){
                observed.push(`easy:${String(rec.id)}`);
            }
            if(!observed.length)return false;
            if(observed.some(id=>!cache.knownIds.has(id))){
                pfLog('Corpse cache invalidated',`${context} | newly discovered dungeon, scanning corpses fresh`);
                return false;
            }
            // While this GET was in progress, a timer/event might invalidate cache.
            if(pfCorpseShortfallCache!==cache||!pfCorpseShortfallStillValid(expState,needed))return false;
            pfLog('Corpse shortfall cache hit',
                `${context} | last verified ~${pfFmt(Math.floor(cache.totalExp))} EXP < live need ${pfFmt(Math.ceil(needed))}; `+
                `age ${Math.floor((Date.now()-cache.at)/1000)}s/${PF_CORPSE_SHORTFALL_TTL_MS/1000}s; `+
                `Waves/dungeon full rescan skipped; ALL corpses preserved`);
            return true;
        }catch(e){
            pfLog('Corpse cache probe failed',`${context} | ${String(e?.message||e)} | fresh scan required`);
            return false;
        }
    }

    const DM_MANUAL_LOOT_KEY='dagorath_manual_loot_active';
    function dmManualLootFlag(on){try{on?localStorage.setItem(DM_MANUAL_LOOT_KEY,String(Date.now())):localStorage.removeItem(DM_MANUAL_LOOT_KEY)}catch{}}
    function dmManualLootActive(){try{return Date.now()-Number(localStorage.getItem(DM_MANUAL_LOOT_KEY)||0)<60000}catch{return false}}
    async function pfTryCorpseLevelBeforeFsp(context='Shadowbridge/Priority',abortForShadowPriority=false){
        pfCorpseScanUncertain=false;
        pfCorpseDiscoveryUnavailable=false;
        pfCorpseYieldedToShadow=false;
        if(dmManualLootActive()){pfLog('Corpse recovery skipped',`${context}: you are claiming loot right now — not touching corpses`);return false;}

        const shouldYield=()=>{
            if(pfProfile==='SB_BOSS'&&!pfShadowBossEnabled())return true;
            if(!abortForShadowPriority||!pfShadowPriorityWaiting())return false;
            pfCorpseYieldedToShadow=true;
            pfLog('Corpse recovery yielded to Shadowbridge',`${context} | Shadowbridge #${pfShadowPreempt.instanceId} has mutation priority; no corpse/potion mutation sent`);
            return true;
        };

        if(!pfRunLeaseOwned()){
            pfCorpseScanUncertain=true;
            pfLog('Corpse safety stop',`${context} | no exclusive farmer lease`);
            return false;
        }
        if(shouldYield())return false;
        if(!(await pfRefreshSta(true))){
            pfCorpseScanUncertain=true;
            pfLog('Corpse safety stop',`${context} | cannot verify stamina at start of corpse recovery`);
            return false;
        }
        if(pfSta>0)return false;

        pfUiRecovery=true;pfUiRender();
        try{
            let expState=await pfRefreshExp();
            if(!expState){
                pfCorpseScanUncertain=true;
                pfLog('Corpse reconciliation HOLD','Cannot verify initial player EXP; no corpses or LSP used');
                return false;
            }
const cycleStartExp={cur:expState.cur,max:expState.max};
            let needed=Math.max(1,Number(expState.max)-Number(expState.cur)+1);

            // A prior FULL, successful scan proved corpses cannot level us yet.
            // Read-only probe for new dungeon instances; re-scan on any doubt.
            // This does NOT cache/skip stamina, player EXP or potion verification.
            if(shouldYield())return false;
            if(await pfCanReuseCorpseShortfall(expState,needed,context)){
                if(shouldYield())return false;
                return false;
            }

            // ---------- READ-ONLY PRE-FLIGHT ----------
            // Event 115 is intentionally no longer queried.
            //
            // Reliability rule v4.10.43:
            //   1) Scan normal Wave corpses first.
            //   2) If verified Wave EXP alone can reach one full level, preserve
            //      EVERY dungeon corpse and mutate Waves only.
            //   3) Scan normal dungeon rooms only when Waves are insufficient.
            // This prevents a low-value/ambiguous dungeon corpse from blocking a
            // fully verified Wave level-up, as observed in the 2026-10-07 run.

            if(shouldYield())return false;
            const wave=await pfWaveLootableCorpses();
            if(shouldYield())return false;
            if(!wave.ok){
                pfCorpseDiscoveryUnavailable=true;
                pfLog('Wave corpse discovery unavailable',`Wave scan errors ${wave.errors}; all corpses preserved. READ-ONLY failure, so authorised potion remains allowed after final resource reconciliation.`);
                return false;
            }

            const waveItems=(wave.corpses||[]).filter(x=>(Number(x.exp)||0)>0);
            const waveTotal=waveItems.reduce((s,x)=>s+(Number(x.exp)||0),0);
            pfLog('Corpse priority',`Waves ${waveItems.length} priced normal corpse(s) ~${pfFmt(Math.floor(waveTotal))} EXP | need ${pfFmt(Math.ceil(needed))}`);

            let dungeonItems=[];
            let dungeonTotal=0;
            let scannedDungeonInstances=[];
            let waveOnly=waveTotal>=needed;

            if(waveOnly){
                pfLog(
                    'Corpse source decision',
                    `Wave EXP ~${pfFmt(Math.floor(waveTotal))} >= ${pfFmt(Math.ceil(needed))} needed | WAVE-ONLY recovery selected; ALL dungeon corpses preserved`
                );
            }else{
                const dungeon=await pfAllDungeonLootableCorpses(Math.max(1,needed-waveTotal));
                if(shouldYield())return false;
                if(!dungeon.ok){
                    pfCorpseDiscoveryUnavailable=true;
                    pfLog('Corpse discovery unavailable',`Wave EXP is insufficient and all-dungeon scan is incomplete; corpses preserved. READ-ONLY failure, so authorised potion remains allowed after final resource reconciliation.`);
                    return false;
                }
                scannedDungeonInstances=dungeon.instances||[];
                dungeonItems=(dungeon.corpses||[])
                    .filter(x=>(Number(x.exp)||0)>0)
                    .sort((a,b)=>Number(a.m.instanceId)-Number(b.m.instanceId));
                dungeonTotal=dungeonItems.reduce((s,x)=>s+(Number(x.exp)||0),0);
                pfLog(
                    'Corpse priority',
                    `Wave EXP insufficient by ~${pfFmt(Math.max(0,Math.ceil(needed-waveTotal)))}; dungeon fallback ${dungeonItems.length} priced normal corpse(s) ~${pfFmt(Math.floor(dungeonTotal))} EXP`
                );
            }

            const verifiedTotal=waveTotal+dungeonTotal;

            pfLog(
                'Corpse recovery plan',
                waveOnly
                    ? `${context} | WAVE-ONLY ~${pfFmt(Math.floor(waveTotal))} / need ${pfFmt(Math.ceil(needed))} | dungeon corpses preserved | all bosses excluded`
                    : `${context} | Waves ~${pfFmt(Math.floor(waveTotal))} → dungeon fallback ~${pfFmt(Math.floor(dungeonTotal))} | verified total ~${pfFmt(Math.floor(verifiedTotal))} / need ${pfFmt(Math.ceil(needed))} | all boss rooms/cards excluded`
            );
            showStatusPanel(
                waveOnly
                    ? `💀 ${context}: WAVE-ONLY recovery | need ${pfFmt(Math.ceil(needed))} EXP | max 1 level | dungeons preserved`
                    : `💀 ${context}: Waves → dungeon fallback → potion | need ${pfFmt(Math.ceil(needed))} EXP | max 1 level | bosses excluded`,
                '#8bc34a'
            );

            // Do not burn bodies pointlessly. If read-only estimates cannot prove
            // that corpses can reach the NEXT level, preserve every body and let
            // the normal authorised-LSP logic decide what to do.
            if(verifiedTotal<needed){
                // Only a fully successful wave AND dungeon scan reaches this
                // point. Cache the proven shortfall, not a guess or a failed scan.
                pfRememberCorpseShortfall(expState,verifiedTotal,scannedDungeonInstances);
                pfLog(
                    'Corpse preservation',
                    `Verified corpses only ~${pfFmt(Math.floor(verifiedTotal))} EXP < ${pfFmt(Math.ceil(needed))} needed; preserving ALL bodies and falling back to authorised stamina potion`
                );
                return false;
            }

            // Enough corpses were just verified. An older negative cache can no
            // longer represent the available source pool; discard it.
            pfCorpseShortfallCache=null;

            // WAVE-ONLY means dungeon corpses are not merely lower priority: they
            // are deliberately absent from the mutation candidate set.
            const candidates=waveOnly
                ? [...waveItems]
                : [...waveItems,...dungeonItems];
            let claimed=0;

            // ---------- MUTATION PHASE ----------
            // One recovery cycle may generate AT MOST one level. Re-read player
            // EXP/stamina after every single corpse and stop immediately on the
            // first verified rollover/refill.
            while(candidates.length){
                if(shouldYield())return false;
                if(!pfRunLeaseOwned()){
                    pfCorpseScanUncertain=true;
                    pfLog('Corpse safety stop','Exclusive lease lost before loot');
                    return false;
                }
                if(!(await pfRefreshSta(true))){
                    pfCorpseScanUncertain=true;
                    pfLog('Corpse reconciliation HOLD','Cannot verify stamina before next corpse');
                    return false;
                }
                if(pfSta>0){
                    pfLog('Corpse recovery stop',`Stamina already ${pfSta}/${pfMaxSta}; no additional corpse claimed`);
                    return true;
                }

                expState=await pfRefreshExp();
                if(!expState){
                    pfCorpseScanUncertain=true;
                    pfLog('Corpse reconciliation HOLD','Cannot verify EXP before next corpse');
                    return false;
                }

                // Any level boundary change means this cycle is finished. Never
                // claim toward a second level.
                if(expState.max!==cycleStartExp.max || expState.cur<cycleStartExp.cur){
                    for(let i=0;i<5;i++){
                        await sleep(220);
                        await pfRefreshSta(true);
                        if(pfSta>0){
                            pfLog('Free level-up refill verified',`EXP rollover detected; stamina ${pfSta}/${pfMaxSta}; corpse cycle stopped at ONE level`);
                            showStatusPanel(`⬆️ One level-up verified — stamina ${pfSta}/${pfMaxSta}; corpse recovery stopped`,'#4caf50');
                            pfUpdate();
                            return true;
                        }
                    }
                    pfCorpseScanUncertain=true;
                    pfLog('Corpse reconciliation HOLD','EXP crossed one level but stamina refill was not independently verified; no more corpses/LSP');
                    return false;
                }

                needed=Math.max(1,Number(expState.max)-Number(expState.cur)+1);
                const next=pfPickNextCorpse(candidates,needed);
                if(!next){
                    pfCorpseScanUncertain=true;
                    pfLog('Corpse reconciliation HOLD','Verified plan lost all priced candidates before level-up; no LSP on inconsistent state');
                    return false;
                }

                const idx=candidates.indexOf(next);
                if(idx>=0)candidates.splice(idx,1);

                const beforeSta=pfSta||0;
                const beforeExp=expState;
                let res;

                if(next.source==='dungeon'){
                    try{res=await lootMonster(next.m.instanceId,next.m.dgmid)}
                    catch(e){res={status:'error',message:e?.message||'Dungeon loot failed'}}
                }else{
                    // Normal Wave corpses use /loot.php with monster_id.
                    res=await pfLootEvent115Corpse(next.normal.monsterId);
                }

                const label=pfCorpseCandidateLabel(next);
                if(res?.status!=='success'){
                    pfLog(`${pfCorpseTierName(next)} corpse loot failed`,`${label} | ${res?.message||'unknown error'}`);
                    if(/uncertain|timeout|network|abort/i.test(String(res?.message||''))){
                        pfCorpseScanUncertain=true;
                        pfLog('Corpse safety stop','Loot response uncertain; stopping before another mutating request');
                        return false;
                    }
                    continue;
                }

                claimed++;
                // Automatic stamina-recovery loot is logged/reconciled below, but
                // is not mixed into the next manual Dungeon Claim Loot popup.
                let fresh=null,staVerified=false;
                for(const waitMs of [350,750,1400]){
                    await sleep(waitMs);
                    staVerified=await pfRefreshSta(true);
                    fresh=await pfRefreshExp();
                    if(staVerified&&Number.isFinite(pfSta)&&pfSta>beforeSta)break;
                    if(fresh&&beforeExp&&(fresh.max!==beforeExp.max||fresh.cur!==beforeExp.cur))break;
                }

                // Strongest proof: free stamina refill.
                if((pfSta||0)>beforeSta){
                    pfLog(
                        'Free level-up refill verified',
                        `${pfCorpseTierName(next)} corpse ${label} | stamina ${beforeSta}->${pfSta}/${pfMaxSta} | ${claimed} corpse(s) this cycle | STOP at one level`
                    );
                    showStatusPanel(`⬆️ Level-up refill ${pfSta}/${pfMaxSta} — ${claimed} corpse(s), max-one-level stop`,'#4caf50');
                    pfUpdate();
                    return true;
                }

                let actualDelta=null,rolled=false,remaining=null;
                if(beforeExp&&fresh){
                    rolled=fresh.max!==beforeExp.max||fresh.cur<beforeExp.cur;
                    if(!rolled){
                        actualDelta=Math.max(0,fresh.cur-beforeExp.cur);
                        remaining=Math.max(0,fresh.max-fresh.cur+1);
                    }
                }

                if(rolled){
                    for(let i=0;i<5;i++){
                        await sleep(220);
                        await pfRefreshSta(true);
                        if((pfSta||0)>beforeSta){
                            pfLog(
                                'Free level-up refill verified',
                                `${label} | EXP rollover + stamina ${beforeSta}->${pfSta}/${pfMaxSta} | ${claimed} corpse(s) | STOP at one level`
                            );
                            showStatusPanel(`⬆️ One level-up verified — stamina ${pfSta}/${pfMaxSta}; no second-level corpse claims`,'#4caf50');
                            pfUpdate();
                            return true;
                        }
                    }
                    pfCorpseScanUncertain=true;
                    pfLog('Corpse reconciliation HOLD',`${label}: EXP rolled over but stamina refill not independently verified; max-one-level guard blocks all further loot/LSP`);
                    return false;
                }

                const rewardReported=Number(res.rewards?.exp);
                pfLog(
                    `${pfCorpseTierName(next)} corpse looted`,
                    `${label} | authoritative EXP ${actualDelta==null?'?':`+${pfFmt(actualDelta)}`}`+
                    `${remaining==null?'':` | remaining ${pfFmt(remaining)}`}`+
                    `${Number.isFinite(rewardReported)?` | response reward ${pfFmt(rewardReported)}`:''}`+
                    ` | estimate ~${pfFmt(Math.floor(Number(next.exp)||0))}`
                );

                if(!staVerified||!fresh||!beforeExp){
                    pfCorpseScanUncertain=true;
                    pfLog('Corpse reconciliation HOLD',`${label}: fresh player EXP/stamina unavailable after confirmed loot; preserving remaining corpses and LSP`);
                    return false;
                }
                if(fresh.cur===beforeExp.cur&&fresh.max===beforeExp.max){
                    pfCorpseScanUncertain=true;
                    pfLog('Corpse reconciliation HOLD',`${label}: server player EXP unchanged despite loot response; no next corpse/LSP`);
                    return false;
                }

                expState=fresh;
            }

            // We preflighted enough verified EXP. Reaching this point without a
            // level-up means live state diverged from the read-only plan.
            pfCorpseScanUncertain=true;
            pfLog('Corpse reconciliation HOLD',`${claimed} corpse(s) claimed but no verified level-up despite sufficient preflight estimate; no LSP until reconciled`);
            return false;
        }finally{
            pfUiRecovery=false;
            pfUiRender();
        }
    }


    async function pfAcceptServerStamina(nextSta,context='attack'){
        const n=Number(nextSta);if(!Number.isFinite(n)||n<0)return false;
        const before=pfSta,knownMax=pfMaxSta;
        // A successful attack response is authoritative and clears an old denial.
        pfStaminaDeniedFloor=null;pfSta=n;
        if((Number.isFinite(before)&&n>before)||(Number.isFinite(knownMax)&&n>knownMax)){
            await pfRefreshSta(true);
            pfLog('Free stamina refresh',`${context} | server ${before??'?'}->${n} | authoritative ${pfSta??'?'}/${pfMaxSta??'?'}`);
        }
        return true;
    }
    function pfBudget(){
        const remaining=Math.max(0,pfCfg.maxPots-pfPots);
        const available=pfLargePotsAvail==null?remaining:Math.min(remaining,pfLargePotsAvail);
        // Native item description: 5000 STA (or 50% max STA). Use the smaller
        // estimate for planning only; actual restored stamina is verified after use.
        const perPotion=Math.min(5000,Math.floor(Math.max(0,pfMaxSta||0)/2));
        return Math.max(0,pfSta||0)+available*perPotion;
    }
    function pfQty(card){
        const raw=card.dataset.quantity||card.dataset.qty||card.getAttribute('data-quantity')||card.getAttribute('data-qty');
        if(raw!=null&&String(raw).trim()!==''){const n=parseInt(String(raw).replace(/,/g,''));if(Number.isFinite(n))return n}
        const txt=(card.textContent||'').replace(/,/g,' ');
        let m=txt.match(/\bx\s*(\d+)\b/i)||txt.match(/\bqty\s*[:x]?\s*(\d+)\b/i)||txt.match(/\bquantity\s*[:x]?\s*(\d+)\b/i);
        return m?parseInt(m[1]):1;
    }
    async function pfInventory(force=false){
        if(!force&&Date.now()-pfInvStamp<10000&&pfLargePotsAvail!=null)return;
        try{
            const d=parseDoc(await getHTML(URLS.inventory));let large=0,hp=0,mana=0;
            for(const c of d.querySelectorAll('.potion-card,.slot-box,[data-inv-id],[data-invid]')){
                const n=(c.querySelector('.potion-name span,.potion-name,.item-name,.name,[class*="potion-name"]')?.textContent||c.querySelector('.info-btn')?.getAttribute('data-name')||c.querySelector('img[alt]')?.alt||'').trim();
                const q=pfQty(c),nn=pfNorm(n);
                if(nn.includes('large stamina potion'))large+=q;
                if(nn.includes('full hp potion')||nn.includes('full health potion'))hp+=q;
                if(nn.includes('mana potion'))mana+=q;
            }
            pfLargePotsAvail=large;pfHpPotsAvail=hp;pfManaPotsAvail=mana;pfInvStamp=Date.now();
            // Do not silently lower configured per-instance budgets based on current stock.
            // Stock may change in another tab; runtime checks availability before use.
        }catch{}
        pfUpdate();
    }
    async function pfItemId(needle){
        if (/stamina potion/i.test(needle) && needle !== 'large stamina potion') return null;
        const d=parseDoc(await getHTML(URLS.inventory));
        for(const c of d.querySelectorAll('.potion-card,.slot-box,[data-inv-id],[data-invid]')){
            const n=(c.querySelector('.potion-name span,.potion-name,.item-name,.name,[class*="potion-name"]')?.textContent||c.querySelector('.info-btn')?.getAttribute('data-name')||c.querySelector('img[alt]')?.alt||'').trim();
            if(needle==='large stamina potion'){
                if(!/^large stamina potion(?:\s+x\s*[\d,]+)?$/i.test(n.trim()))continue;
                const itemId=c.dataset.itemId||c.dataset.itemid||c.querySelector('.potion-use-btn')?.dataset.item;
                if(itemId!=null&&String(itemId)!=='251')continue;
            }else if(!pfNorm(n).includes(needle))continue;
            const raw=c.dataset.invId||c.dataset.invid||c.getAttribute('data-inv-id')||c.getAttribute('data-invid')||c.querySelector('a[href*="inv_id="]')?.href.match(/[?&]inv_id=(\d+)/)?.[1]||c.querySelector('[onclick*="useItem("]')?.getAttribute('onclick')?.match(/useItem\(\s*(\d+)/)?.[1];
            const id=parseInt(raw);if(id>0)return id;
        }
        return null;
    }
    function pfItemFailed(raw){
        return /not found|not usable|cannot be used|can't be used|cannot use|unable to use|\berror\b/i.test(String(raw||''));
    }
    async function pfFinalResourceReconcile(context='stamina stop',cost=1){
        if(!pfRunLeaseOwned()){
            pfLog('Final resource reconcile failed',`${context}: exclusive lease lost`);
            return {ok:false,usable:false,reason:'lease'};
        }

        pfLog('Final resource reconcile',`${context}: re-reading stamina, inventory and persistent LSP ledger before allowing a stamina stop`);

        // A restart previously fixed some false stops because these reads/flags were
        // reconstructed. Do the same reconciliation in-run, without requiring the user
        // to press Start again.
        for(let attempt=1;attempt<=3;attempt++){
            const staOk=await pfRefreshSta(true);
            await pfInventory(true);
            const led=pfLedger(pfInst);
            pfPots=led.priorityFsp;

            if(staOk&&Number.isFinite(pfSta)&&pfSta>=cost){
                pfCorpseDiscoveryUnavailable=false;
                pfLog('Final resource reconcile recovered',`${context}: stamina ${pfSta}/${pfMaxSta} already usable on attempt ${attempt}`);
                pfUpdate();
                return {ok:true,usable:true,source:'stamina'};
            }

            // Discovery errors are read-only: no corpse was mutated. They may make the
            // corpse fallback unavailable, but they must not turn into a fake "no LSP"
            // state when an authorised potion still exists.
            if(pfCorpseDiscoveryUnavailable){
                pfLog('Corpse fallback skipped',`${context}: one or more corpse sources could not be read; bodies preserved, continuing with verified LSP availability`);
                pfCorpseDiscoveryUnavailable=false;
            }

            // A corpse LOOT result that was genuinely uncertain remains fail-closed.
            // Retry the full corpse reconciliation once; that function starts from fresh
            // EXP/stamina and can clear a transient read failure safely.
            if(pfCorpseScanUncertain){
                pfLog('Corpse state recheck',`${context}: previous corpse state uncertain; retrying fresh reconciliation attempt ${attempt}/3`);
                const refill=await pfTryCorpseLevelBeforeFsp(`${context} retry`,false);
                if(refill){
                    await pfRefreshSta(true);
                    if(Number.isFinite(pfSta)&&pfSta>=cost){
                        pfLog('Final resource reconcile recovered',`${context}: fresh corpse reconciliation restored stamina ${pfSta}/${pfMaxSta}`);
                        return {ok:true,usable:true,source:'corpse'};
                    }
                }
                if(pfCorpseScanUncertain){
                    if(attempt<3){await sleep(450*attempt);continue;}
                    return {ok:false,usable:false,reason:'corpse-uncertain'};
                }
            }

            const remainingBudget=Math.max(0,(pfCfg.maxPots||0)-(pfPots||0));
            const stock=Number.isFinite(pfLargePotsAvail)?pfLargePotsAvail:null;
            if(remainingBudget>0&&(stock===null||stock>0)){
                pfLog('Final resource reconcile LSP available',`${context}: Priority LSP ledger ${pfPots}/${pfCfg.maxPots}; inventory ${stock===null?'unreadable':stock} Large Stamina Potion(s)`);
                pfUpdate();
                return {ok:true,usable:false,source:'fsp',fspAvailable:true};
            }

            if(attempt<3)await sleep(450*attempt);
        }

        pfLog('Final resource reconcile confirmed stop',`${context}: stamina ${pfSta??'?'}/${pfMaxSta??'?'} | Priority LSP ${pfPots}/${pfCfg.maxPots} | inventory ${pfLargePotsAvail==null?'?':pfLargePotsAvail}`);
        return {ok:true,usable:false,reason:'exhausted'};
    }

    async function pfTryClearTransientFspBlock(context='LSP'){
        if(!pfFspSafetyBlocked)return true;
        await pfRefreshSta(true);
        await pfInventory(true);
        const meta=pfFspBlockMeta;

        // Only auto-clear when we can prove the failed attempt did NOT consume a
        // potion. If stock fell, keep fail-closed to avoid double consumption.
        if(meta&&Number.isFinite(meta.beforeInv)&&Number.isFinite(meta.afterInv)
            &&meta.afterInv===meta.beforeInv
            &&Number.isFinite(pfLargePotsAvail)&&pfLargePotsAvail===meta.afterInv){
            pfFspSafetyBlocked=false;
            pfFspBlockMeta=null;
            pfLog('LSP safety block cleared',`${context}: previous unverified request consumed no potion; fresh stamina/inventory reconciliation permits one retry`);
            return true;
        }
        return false;
    }

    async function pfConsumeFspVerified(context='LSP'){
        if(!pfRunLeaseOwned()){
            pfLog('LSP safety stop',`${context}: exclusive lease lost`);
            return false;
        }
        if(pfCorpseScanUncertain){
            pfLog('LSP safety stop',`${context}: corpse LOOT state remains uncertain`);
            return false;
        }
        if(pfFspSafetyBlocked && !(await pfTryClearTransientFspBlock(context))){
            pfLog('LSP safety stop',`${context}: previous LSP mutation remains unverified`);
            return false;
        }
        await pfInventory(true);
        if(pfLargePotsAvail!=null&&pfLargePotsAvail<=0)return false;
        const beforeInv=Number.isFinite(pfLargePotsAvail)?pfLargePotsAvail:null;

        const id=await pfItemId('large stamina potion');
        if(!id){
            pfLargePotsAvail=0;pfUpdate();
            pfLog(`${context} unavailable`,'No Large Stamina Potion found');
            return false;
        }

        if(!(await pfRefreshSta(true))){
            pfLog('LSP safety stop',`${context}: cannot establish pre-use stamina`);
            return false;
        }
        const before=pfSta;
        if(pfProfile==='SB_BOSS'&&!pfShadowBossEnabled())return false;
        const r=await postForm(URLS.useItem,{inv_id:id,qty:1});
        const raw=(await r.text()).replace(/\s+/g,' ').slice(0,700);

        if(!r.ok||pfItemFailed(raw)){
            pfLog(`${context} failed`,`HTTP ${r.status} | ${raw}`);
            return false;
        }

        let verified=false;
        for(const waitMs of [700,1100,1700]){
            await sleep(waitMs);
            await pfRefreshSta(true);
            if(Number.isFinite(before)&&Number.isFinite(pfSta)&&pfSta>before){verified=true;break}
        }
        await pfInventory(true);

        if(!verified){
            pfFspSafetyBlocked=true;
            pfFspBlockMeta={
                context,
                beforeSta:before,
                afterSta:pfSta,
                beforeInv,
                afterInv:Number.isFinite(pfLargePotsAvail)?pfLargePotsAvail:null,
                at:Date.now()
            };
            pfLog('LSP SAFETY STOP',`${context} | no verified stamina increase | before ${before??'?'} | after ${pfSta??'?'} | inventory ${beforeInv??'?'}->${pfLargePotsAvail??'?'} | ${raw}`);
            showStatusPanel('🛑 LSP not verified. No more Large Stamina Potions will be used this run.','#f44336');
            return false;
        }

        pfFspSafetyBlocked=false;
        pfFspBlockMeta=null;
        pfLog(`${context} verified`,`stamina ${before}->${pfSta}`);
        return true;
    }
    async function pfUsePotion(){
        if(pfProfile==='SB_BOSS'&&!pfShadowBossEnabled())return false;
        const led=pfLedger(pfInst);
        pfPots=led.priorityFsp;
        if(led.smallBlocked){pfLog('Stamina safety hold','Previous Small potion result uncertain; no Large potion until manual verification');return false;}
        if(pfPots>=pfCfg.maxPots)return false;
        if(!(await pfConsumeFspVerified('Priority LSP')))return false;
        pfPots++;
        pfLedgerSet(pfInst,{priorityFsp:pfPots});
        pfUpdate();
        pfLog('Priority LSP used',`${pfPots}/${pfCfg.maxPots} for instance #${pfInst} | stamina ${pfSta}/${pfMaxSta}`);
        return true;
    }
    async function pfUseHeal(m){
        if(pfBossDisabledForMob(m))return false;
        if(pfCfg.autoHealMode==='off')return false;
        if(!m)return false;

        // The direct /use_item.php call is NOT equivalent to the battle-page
        // "Use Heal Potion" action when the player is dead. Mirror the manual
        // action instead: load the exact battle page, find its heal button and click it.
        const beforeHp=await pfPlayerHp(m);
        showStatusPanel(`🩹 HP ${beforeHp?beforeHp.cur:'?'} — clicking battle "Use Heal Potion" once...`,'#ef6c00');

        let frame=null;
        try{
            frame=document.createElement('iframe');
            frame.style.cssText='position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-10000px;top:-10000px;border:0;';
            frame.src=`${URLS.battle}?dgmid=${encodeURIComponent(m.dgmid)}&instance_id=${encodeURIComponent(m.instanceId)}&_heal=${Date.now()}`;
            document.documentElement.appendChild(frame);

            await new Promise((resolve,reject)=>{
                const timer=setTimeout(()=>reject(new Error('battle iframe load timeout')),12000);
                frame.addEventListener('load',()=>{clearTimeout(timer);resolve()},{once:true});
            });

            const fd=frame.contentDocument;
            const fw=frame.contentWindow;
            if(!fd||!fw)throw new Error('battle iframe not accessible');

            // Prefer the site's real potion-use control. The previously inspected
            // Dagorath battle helper uses this same .potion-use-btn[data-inv] click path.
            const candidates=[...fd.querySelectorAll('button,a,input[type="button"],input[type="submit"],.potion-use-btn')];
            const btn=candidates.find(el=>/^\s*use\s+heal\s+potion\s*$/i.test((el.textContent||el.value||'').trim()))
                || candidates.find(el=>/use\s+heal\s+potion/i.test((el.textContent||el.value||'').trim()));

            if(!btn)throw new Error('Exact Use Heal Potion control not found on battle page');
            if(btn.disabled || btn.getAttribute('aria-disabled')==='true')throw new Error('Use Heal Potion button is disabled');

            if(pfBossDisabledForMob(m))return false;
            const originalConfirm=fw.confirm;
            try{
                fw.confirm=()=>true;
                btn.click();
            }finally{
                fw.confirm=originalConfirm;
            }

            pfLog('Auto-heal manual action',`${m.name} | clicked battle "Use Heal Potion" once`);

            // Do not issue another click. Give the same-origin battle state time to
            // propagate, then require authoritative HP > 0 before continuing.
            let verified=null;
            const waits=[1200,1800,2500,3500];
            for(const waitMs of waits){
                await sleep(waitMs);
                verified=await pfPlayerHp(m);
                if(verified&&verified.cur>0)break;
            }

            await pfInventory(true);

            if(!verified||verified.cur<=0){
                pfLog('AUTO-HEAL SAFETY STOP',
                    `${m.name} | manual battle-button click did not verify revival | HP ${verified?verified.cur+'/'+verified.max:'unverified'}`);
                showStatusPanel('🛑 Auto-heal STOPPED: manual-style heal click did not restore HP. No second heal will be attempted.','#f44336');
                return false;
            }

            pfHeals++;
            if(pfHpPotsAvail!=null)pfHpPotsAvail=Math.max(0,pfHpPotsAvail-1);
            pfLog('Auto-heal verified',`Battle heal #${pfHeals} | HP ${verified.cur}/${verified.max}`);
            pfUpdate();
            return true;
        }catch(err){
            pfLog('AUTO-HEAL SAFETY STOP',`${m.name} | ${err?.message||err}`);
            showStatusPanel('🛑 Auto-heal STOPPED: could not reproduce the battle-page heal action.','#f44336');
            return false;
        }finally{
            try{frame?.remove()}catch{}
        }
    }
    async function pfPlayerHp(m){
        try{
            const h=await getHTML(`${URLS.battle}?dgmid=${m.dgmid}&instance_id=${m.instanceId}&_pfhp=${Date.now()}`);
            const d=parseDoc(h);
            const el=d.querySelector('#pHpText');
            if(el){
                const z=(el.textContent||'').replace(/,/g,'').match(/(\d+)\s*\/\s*(\d+)/);
                if(z)return{cur:+z[1],max:+z[2]};
            }
            const txt=d.body?.innerText?.replace(/,/g,'')||'';
            const z=txt.match(/Your HP[\s\S]{0,100}?(\d+)\s*\/\s*(\d+)\s*HP/i);
            return z?{cur:+z[1],max:+z[2]}:null;
        }catch{return null}
    }
    async function pfPlayerMana(m){
        try{
            const h=await getHTML(`${URLS.battle}?dgmid=${m.dgmid}&instance_id=${m.instanceId}&_pfmp=${Date.now()}`);
            const d=parseDoc(h);
            let z=null;
            const el=d.querySelector('#pManaText');
            if(el)z=(el.textContent||'').replace(/,/g,'').match(/(\d+)\s*\/\s*(\d+)/);
            if(!z){
                const txt=d.body?.innerText?.replace(/,/g,'')||'';
                z=txt.match(/(\d+)\s*\/\s*(\d+)\s*MP/i);
            }
            if(!z)return null;
            pfMana=+z[1];pfMaxMana=+z[2];
            return{cur:pfMana,max:pfMaxMana};
        }catch{return null}
    }
    async function pfUseManaPotion(m){
        if(pfBossDisabledForMob(m))return false;
        if(pfManaSafetyBlocked||pfCfg.maxManaPots<=0)return false;
        const led=pfLedger(pfInst);
        pfManaPots=led.manaPots;
        if(pfManaPots>=pfCfg.maxManaPots)return false;

        await pfInventory(true);
        if(pfManaPotsAvail!=null&&pfManaPotsAvail<=0)return false;

        let id=await pfItemId('mana potion s');
        if(!id)id=await pfItemId('mana potion');
        if(!id){pfManaPotsAvail=0;pfUpdate();pfLog('Mana potion unavailable','No Mana Potion found');return false}

        const before=await pfPlayerMana(m);
        const beforeVal=before?.cur;
        if(pfBossDisabledForMob(m))return false;
        const r=await postForm(URLS.useItem,{inv_id:id,qty:1});
        const raw=(await r.text()).replace(/\s+/g,' ').slice(0,600);
        if(!r.ok||pfItemFailed(raw)){
            pfLog('Mana potion failed',`HTTP ${r.status} | ${raw}`);
            return false;
        }

        let after=null;
        for(const waitMs of [900,1200,1600]){
            await sleep(waitMs);
            after=await pfPlayerMana(m);
            if(after && Number.isFinite(beforeVal) && after.cur>beforeVal)break;
        }
        await pfInventory(true);

        if(!after || !Number.isFinite(beforeVal) || after.cur<=beforeVal){
            pfManaSafetyBlocked=true;
            pfLog('MANA POTION SAFETY STOP',`No verified mana increase after one potion | before ${beforeVal??'?'} | after ${after?.cur??'?'} | ${raw}`);
            showStatusPanel('🛑 Mana potion not verified. No more mana potions will be used this run.','#f44336');
            return false;
        }

        pfManaPots++;
        pfLedgerSet(pfInst,{manaPots:pfManaPots});
        if(pfManaPotsAvail!=null)pfManaPotsAvail=Math.max(0,pfManaPotsAvail-1);
        pfLog('Mana potion verified',`#${pfManaPots}/${pfCfg.maxManaPots} | MP ${beforeVal}->${after.cur}`);
        pfUpdate();
        return true;
    }
    async function pfEnsureHealth(m){
        if(pfBossDisabledForMob(m))return false;
        const hp=await pfPlayerHp(m);if(!hp)return true;
        const pct=hp.max>0?(hp.cur/hp.max)*100:100;
        const threshold=pfCfg.autoHealMode==='25'?25:pfCfg.autoHealMode==='10'?10:0;
        if(hp.cur<=0||threshold>0&&pct<=threshold){pfLog('Auto-heal trigger',`${m.name}: ${hp.cur}/${hp.max} (${pct.toFixed(1)}%)`);return pfUseHeal(m)}
        return true;
    }
    async function pfEnsure(cost){
        if(pfProfile==='SB_BOSS'&&!pfShadowBossEnabled())return false;
        if(!pfRunLeaseOwned())return false;
        if(pfSta==null && !(await pfRefreshSta(true)))return false;
        if(pfSta>=cost)return true;
        // Before spending an LSP, re-read current/max stamina from the server.
        // This captures a free level-up refill even if the previous attack response
        // did not expose the new stamina value.
        if(!(await pfRefreshSta(true)))return false;
        if(pfSta>=cost)return true;

        // v5.0.4: Large potions FIRST while the per-dungeon budget (Large pots box) allows it —
        // straight away, no slow corpse level-up routine. Corpses are the fallback afterwards.
        {
            const led=pfLedger(pfInst);
            if(!led.smallBlocked&&led.priorityFsp<pfCfg.maxPots){
                pfLog('Stamina out',`using Large potions (${led.priorityFsp}/${pfCfg.maxPots} used for #${pfInst})`);
                for(let i=0;i<101&&pfLedger(pfInst).priorityFsp<pfCfg.maxPots;i++){
                    const before=pfSta;
                    if(!(await pfUsePotion()))break;
                    if(!(await pfRefreshSta(true)))return false;
                    if(Number.isFinite(pfSta)&&pfSta>=cost)return true;
                    if(!Number.isFinite(pfSta)||pfSta<=before)break;
                }
            }
        }

        // Current stamina is exhausted: Event 115 -> Shadowbridge -> normal Waves,
        // verifying EXP/stamina after each loot. Bosses remain excluded. If a
        // READ-ONLY corpse scan fails, preserve those corpses and reconcile LSP
        // instead of creating a false permanent stamina stop.
        if(await pfTryCorpseLevelBeforeFsp('Shadowbridge/Priority',false)){
            if(!(await pfRefreshSta(true)))return false;
            if(pfSta>=cost)return true;
        }
        if(pfCorpseScanUncertain){
            const recon=await pfFinalResourceReconcile('Priority before stamina stop',cost);
            if(recon.usable&&pfSta>=cost)return true;
            if(pfCorpseScanUncertain){
                pfLog('Priority stamina safety stop','Corpse LOOT state remains unverified after final reconciliation; no LSP mutation sent');
                return false;
            }
        }

        // Even when the first path says "no stamina", do one final server+inventory+
        // ledger reconciliation. This replaces the manual Stop/Start workaround.
        const recon=await pfFinalResourceReconcile('Priority before LSP/stop',cost);
        if(recon.usable&&pfSta>=cost)return true;
        if(!recon.ok)return false;
        // A Large Potion may restore less stamina than the requested skill costs.
        // Verify after each drink; never claim resources that are not available.
        const largeLeft=Math.max(0,pfCfg.maxPots-pfPots);
        for(let attempts=0;attempts<Math.min(101,largeLeft);attempts++){
            const before=pfSta;
            if(!(await pfUsePotion()))return false;
            if(!(await pfRefreshSta(true)))return false;
            if(Number.isFinite(pfSta)&&pfSta>=cost)return true;
            if(!Number.isFinite(pfSta)||pfSta<=before)return false;
        }
        pfLog('Shadowbridge stamina recovery','Additional stamina required after reaching the authorized Large potion attempt limit');
        return false;
    }
    async function pfDamage(m){return m.isJoined?fetchBossDamage(m.instanceId,m.dgmid):0}
    async function pfLootCap(m){
const k=pfKey(m);if(pfCapCache.has(k))return pfCapCache.get(k);
        let max=0;
        try{const h=await getHTML(`${URLS.battle}?dgmid=${m.dgmid}&instance_id=${m.instanceId}`);for(const x of h.matchAll(/DMG\s*req\s*:\s*([\d,]+)/gi))max=Math.max(max,parseInt(x[1].replace(/,/g,''))||0)}catch{}
        pfCapCache.set(k,max);return max;
    }
    async function pfAlive(id){const a=(await Promise.all(SB_LOCS.map(l=>fetchMonstersFromLocation(id,l)))).flat();return a.filter(m=>!m.isDead&&m.dgmid&&pfNorm(m.name)!==PF_GRIBBLE)}
    async function pfPlan(id,p,onlyDgmid=null){
        // AUTO HP scheduler targets ONE victim at a time; avoid damage GETs for
        // unrelated mobs that another player may kill during those extra reads.
        const mobs=(await pfAlive(id)).filter(m=>onlyDgmid==null||String(m.dgmid)===String(onlyDgmid)),out=[];
        if(p==='LOOT'){
            out.push(...pfCollectionPlanFromMobs(mobs));
        }else if(p==='D'){
            const byType=new Map();
            for(const m of mobs){
                const k=pfKey(m),norm=pfNorm(m.name);
                if(!byType.has(k))byType.set(k,await pfLootCap(m));
                let cap=byType.get(k);
                if(norm===PF_PIP)cap=Math.max(cap||0,PF_PIP_CAP);
                if(norm===PF_NIB)cap=Math.max(cap||0,PF_NIB_CAP);
                // v5.0.1: your ⚙️ DMG value, else the roster default, even if the game's req is unreadable.
                const pref=dmCustomCap(m.name)||dmDefaultCap(m.name);
                if(pref>0)cap=pref;
                if(cap>0)out.push({mob:m,cap});
            }
        }else{
            const caps=PF_PROFILES[p].caps;
            for(const m of mobs){
                const norm=pfNorm(m.name);
                const cap=norm===PF_PIP ? PF_PIP_CAP
                    : norm===PF_NIB ? PF_NIB_CAP
                    : (caps[pfKey(m)]||0);
                if(cap)out.push({mob:m,cap});
            }
        }
        // v4.10.81: per-monster targets from the ⚙️ DMG tab override the built-in caps.
        for(const x of out){
            dmRecordSeen(x.mob.name,'shadowbridge',p==='D'?x.cap:0);
            if(p==='LOOT')continue; // collection plan already applied the custom target
            const custom=dmCustomCap(x.mob.name);
            if(custom>0)x.cap=custom;
            // v4.10.88: full-loot mode uses the roster default (treat amount for treat mobs).
            else if(p==='D'&&pfNorm(x.mob.name)!==PF_GRIBBLE){const d=dmDefaultCap(x.mob.name);if(d>0)x.cap=d;}
        }
        // v4.10.85: Gribble (10M = Full Stamina Potion + large treat) is part of EVERY mode.
        if(p!=='LOOT'){
            try{
                const gribs=(await Promise.all(GRIBBLE_LOCS.map(l=>fetchMonstersFromLocation(id,l)))).flat()
                    .filter(m=>!m.isDead&&m.dgmid&&pfNorm(m.name)===PF_GRIBBLE&&(onlyDgmid==null||String(m.dgmid)===String(onlyDgmid)));
                const have=new Set(out.map(x=>String(x.mob.dgmid)));
                for(const m of gribs)if(!have.has(String(m.dgmid)))out.push({mob:m,cap:dmGribbleTarget()});
            }catch{}
        }
        for(let i=out.length-1;i>=0;i--)if(dmMonsterDisabled(out[i].mob.name,'Shadowbridge'))out.splice(i,1);
        for(const x of out){x.existing=await pfDamage(x.mob);x.remaining=Math.max(0,x.cap-x.existing)}
        return out.filter(x=>x.remaining>0);
    }
    function pfNeed(plan){return pfSlash?Math.ceil(plan.reduce((s,x)=>s+x.remaining,0)/pfSlash):Infinity}
    function pfEstSkill(s){return pfObs[s.k]??(pfSlash?pfSlash*s.m:null)}
    function pfRecord(s,d){
        if(!(d>0))return;
        if(pfObs[s.k]==null||d<pfObs[s.k])pfObs[s.k]=d;
        // Every observed skill can correct the Slash baseline.
        // A crit is higher, so keeping the smallest normalized observation naturally
        // converges to the non-critical base as soon as one is seen.
        const normalized=d/Math.max(1,s.m||1);
        if(normalized>0&&(pfSlash==null||normalized<pfSlash)){
            pfSlash=normalized;
            pfObs.SLASH=pfSlash;
        }
    }
    function pfSkill(rem,name=''){
        if(!pfSlash)return (pfSta||0)>=1?PF_SLASH:null;
        const PF_LIST=dmAttackList(name,PF_SKILLS);

        // Preserve every point of current stamina before consuming a Large Stamina Potion.
        // Choose the largest attack that BOTH fits below the remaining cap and is
        // affordable with the stamina currently on hand.
        for(const sk of PF_LIST){
            const est=pfEstSkill(sk);
            if((pfSta||0)>=sk.cost&&est&&est<=rem)return sk;
        }

        // If the remaining gap is smaller than every affordable estimated hit,
        // use the cheapest affordable finisher rather than a larger attack.
        for(const sk of [...PF_LIST].reverse()){
            if((pfSta||0)>=sk.cost)return sk;
        }
        return null;
    }
    async function pfServerJoined(m){
        try{
            // Cache-bust the authoritative battle page so a just-completed join is not
            // mistaken for the previous unjoined response.
            const h=await getHTML(`${URLS.battle}?dgmid=${m.dgmid}&instance_id=${m.instanceId}&_pf=${Date.now()}`);
            const doc=parseDoc(h),t=pfNorm(doc.body?.innerText||'');

            if(/you haven(?:'|’)t joined this battle yet|you have not joined this battle yet|not in battle|tap to join instantly|join the battle/.test(t))return false;
            if(/you(?:'|’)re in this battle|you are in this battle|already joined this battle|status\s*:?\s*joined|in combat/.test(t))return true;

            const controls=Array.from(doc.querySelectorAll('a,button,input[type=submit],input[type=button]'));
            const joinControl=controls.some(el=>/join (?:the )?battle|tap to join/i.test((el.textContent||el.value||'').trim()));
            if(joinControl)return false;

            // Joined battle pages expose combat/attack controls instead of the Join button.
            // Treat those as authoritative positive evidence rather than requiring a specific
            // sentence whose wording may change with the game UI.
            const attackControl=controls.some(el=>/attack|slash|power slash|heroic slash|ultimate slash|legendary slash/i.test((el.textContent||el.value||'').trim()));
            if(attackControl)return true;

            return false;
        }catch{return false}
    }
    async function pfJoin(m){
        if(pfBossDisabledForMob(m))return false;
        if(m.isJoined||await pfServerJoined(m)){m.isJoined=true;return true}
        try{
            // The game's own instant-join control posts ONLY dgmid + instance_id.
            // Do not send user_id: the session cookie identifies the player server-side.
            if(pfBossDisabledForMob(m))return false;
            const t=await(await postForm(URLS.joinBattle,{instance_id:m.instanceId,dgmid:m.dgmid})).text();
            if(/Not enough stamina|already dead|Invalid monster|You cannot join/i.test(t)){
                pfLog('Join rejected',`${m.name}: ${t.slice(0,180).replace(/\s+/g,' ')}`);return false
            }
            // The join endpoint's explicit success response is authoritative.
            // Do not require the battle page to reflect the new state immediately:
            // that page can lag/cache briefly after a successful join.
            if(/(?:you\s+have\s+)?successfully\s+joined\s+this\s+battle/i.test(String(t))){
                m.isJoined=true;
                pfLog('Joined via POST response',`${m.name} #${m.dgmid}`);
                return true;
            }

            // Ambiguous responses still get reconciled against the battle page.
            for(let i=0;i<4;i++){
                if(await pfServerJoined(m)){m.isJoined=true;pfLog('Joined via battle page',`${m.name} #${m.dgmid}`);return true}
                if(i<3)await sleep(250);
            }
            pfLog('Join not confirmed',`${m.name} #${m.dgmid} | response: ${String(t).slice(0,180).replace(/\s+/g,' ')}`);
            return false;
        }catch(e){
            if(await pfServerJoined(m)){m.isJoined=true;pfLog('Join reconciled after timeout',m.name);return true}
            pfLog('Join failed',`${m.name}: ${e.message}`);return false;
        }
    }
    async function pfHit(m,s,before){
        if(pfBossDisabledForMob(m))return{status:'stopped',message:'Shadowbridge final boss disabled'};
        if(!pfRunLeaseOwned())return{status:'error',message:'Exclusive dungeon lease lost'};
        try{
            await dmPauseBeforeHit();
            const resp=await postForm(URLS.damage,{instance_id:m.instanceId,dgmid:m.dgmid,skill_id:s.id,stamina_cost:s.cost});
            const httpStatus=resp.status;
            const contentType=resp.headers?.get?.('content-type')||'';
            const raw=await resp.text();

            let data=null;
            try{data=raw?JSON.parse(raw):null}catch(parseErr){
                pfLog('Attack response non-JSON',`${m.name} #${m.dgmid} | ${s.label} | HTTP ${httpStatus} | type ${contentType||'?'} | raw ${String(raw).replace(/\s+/g,' ').slice(0,700)}`);
            }

            if(!data){
                // The POST may still have landed. Reconcile before returning failure.
                const reconciled=await pfDamage(m);
                await pfRefreshSta();
                if(Number.isFinite(before)&&reconciled>before){
                    pfLog('Hit reconciled after response parse',`${m.name} ${s.label} ${before}->${reconciled} | HTTP ${httpStatus}`);
                    return{status:'success',totaldmgdealt:reconciled,stamina:pfSta,reconciled:true};
                }
                return{status:'diagnostic_failure',httpStatus,contentType,raw:String(raw).slice(0,1200)};
            }

            // Preserve the exact server payload for diagnostics when the endpoint
            // answers but no attack effect is observed. Never log credentials/cookies;
            // this is only the body returned by the same-origin damage endpoint.
            if(data.status!=='success'){
                const summary=JSON.stringify(data).replace(/\s+/g,' ').slice(0,1200);
                pfLog('Attack response rejected',`${m.name} #${m.dgmid} | ${s.label} | HTTP ${httpStatus} | ${summary}`);
                if(/not enough stamina|insufficient stamina|no stamina/i.test(String(data.message||data.error||''))){
                    pfMarkStaminaDenied(`${m.name} ${s.label} HTTP ${httpStatus}`);
                    return {...data,_staminaDenied:true,_diag:{httpStatus,contentType,raw:String(raw).slice(0,1200)}};
                }
            }
            return{...data,_diag:{httpStatus,contentType,raw:String(raw).slice(0,1200)}};
        }
        catch(e){
            // Damage POST may have succeeded server-side even when the response was lost.
            // Re-read authoritative damage before ever considering another attack.
            const reconciled=await pfDamage(m);
            if(Number.isFinite(before)&&reconciled>before){
                await pfRefreshSta();
                pfLog('Hit reconciled after timeout',`${m.name} ${s.label} ${before}->${reconciled}`);
                return{status:'success',totaldmgdealt:reconciled,stamina:pfSta,reconciled:true};
            }
            pfLog('Hit failed',`${m.name} ${s.label}: ${e.message}`);return null;
        }
    }
    async function pfCalibrate(m,cap,collectionOnly=false){
        if(pfBossDisabledForMob(m))return{ok:false,reason:'disabled'};
        // Return a structured result so the caller can distinguish a stale/dead
        // calibration target from a real resource problem such as no stamina/HP.
if(!(await pfJoin(m)))return{ok:false,reason:'join'};
        if(!(await pfEnsureHealth(m)))return{ok:false,reason:'health'};
        if(collectionOnly){
            const fresh=await pfCollectionReadCurrentMob(m);
            if(!fresh)return{ok:false,reason:'unreachable'};
            const seen=await pfDamage(m);
            const possible=pfCollectionReachableCap(m,seen,pfCollectionStrictHp(fresh),cap,false);
            if(!possible||possible<=seen){
                pfLog('Calibration avoided no-overkill',`${m.name} #${m.dgmid}: ${pfFmt(seen)} + ${pfFmt(fresh.currentHp)} HP cannot reach a further loot tier`);
                return{ok:false,reason:'unreachable'};
            }
            if(possible<cap){
                pfLog('Calibration lower loot tier',`${m.name} #${m.dgmid}: ${pfFmt(cap)} -> ${pfFmt(possible)} before initial attack`);
                cap=possible;
            }
            if(Number(m.locId)!==PF_SHADOW_BOSS_LOC&&cap-seen>pfCollectionStrictHp(fresh)){ // 5.1.4.3
                pfLog('Calibration skipped',`${m.name} #${m.dgmid}: ${pfFmt(fresh.currentHp)} HP left for ${pfFmt(cap-seen)} missing damage; finisher without a test Slash`);
                pfSlash=dmHitRange(m.name)?.lo||null;
                return{ok:true,reason:'finisher',mob:m,cap};
            }
        }
        if(!(await pfEnsure(1)))return{ok:false,reason:'stamina'};

        const before=await pfDamage(m);
        if(before>=cap)return{ok:false,reason:'cap'};
        const staBefore=pfSta;

        const d=await pfHit(m,PF_SLASH,before);

        // Some freshly opened dungeon instances can briefly return an attack
        // response that is not usable even though the target is valid. Before
        // declaring the target bad, reconcile both authoritative damage and
        // stamina so we never repeat an attack that actually landed.
        if(!d||d.status!=='success'){
            if(d?._staminaDenied)return{ok:false,reason:'stamina'};
            const afterDamage=await pfDamage(m);
            await pfRefreshSta();
            if(afterDamage>before){
                const hit=Math.max(0,afterDamage-before);
                pfStats.hits++;
                pfSlash=hit;
                pfObs.SLASH=hit;
                pfLog('Calibration reconciled',`${m.name}: Slash ${pfFmt(hit)} | ${before}->${afterDamage} | stamina ${staBefore}->${pfSta}`);
                showStatusPanel(`🎯 Initial Slash ≈ ${pfFmt(hit)} — reconciled`,'#4caf50');
                await sleep(PF_DELAY);
                return{ok:true,reason:'ok',mob:m,cap};
            }

            const staminaUnchanged =
                Number.isFinite(staBefore) && Number.isFinite(pfSta) && Number(staBefore)===Number(pfSta);

            if(staminaUnchanged && afterDamage===before){
                if(d?._diag){
                    pfLog('Attack no-effect diagnostic',`${m.name} #${m.dgmid} | HTTP ${d._diag.httpStatus} | raw ${String(d._diag.raw||'').replace(/\s+/g,' ').slice(0,900)}`);
                }
                return{ok:false,reason:'hit_no_effect',before,afterDamage,staBefore,staAfter:pfSta};
            }
            return{ok:false,reason:'hit'};
        }

        pfStats.hits++;
        if(d.stamina!==undefined)pfSta=+d.stamina;
        const total=parseInt(d.totaldmgdealt)||before;
        const hit=Math.max(0,total-before);
        if(!(hit>0)){
            // Reconcile once before calling this a zero/no-effect hit.
            const afterDamage=await pfDamage(m);
            await pfRefreshSta();
            if(afterDamage>before){
                const reconciledHit=Math.max(0,afterDamage-before);
                pfSlash=reconciledHit;
                pfObs.SLASH=reconciledHit;
                pfLog('Calibration reconciled',`${m.name}: Slash ${pfFmt(reconciledHit)} | ${before}->${afterDamage}`);
                showStatusPanel(`🎯 Initial Slash ≈ ${pfFmt(reconciledHit)} — reconciled`,'#4caf50');
                await sleep(PF_DELAY);
                return{ok:true,reason:'ok',mob:m,cap};
            }
            const staminaUnchanged =
                Number.isFinite(staBefore) && Number.isFinite(pfSta) && Number(staBefore)===Number(pfSta);
            if(staminaUnchanged && afterDamage===before){
                if(d?._diag){
                    pfLog('Attack zero-effect diagnostic',`${m.name} #${m.dgmid} | HTTP ${d._diag.httpStatus} | raw ${String(d._diag.raw||'').replace(/\s+/g,' ').slice(0,900)}`);
                }
                return{ok:false,reason:'hit_no_effect',before,afterDamage,staBefore,staAfter:pfSta};
            }
            return{ok:false,reason:'zero'};
        }

        // One successful Slash only. If it was a crit, later non-critical attacks
        // lower the normalized baseline automatically through pfRecord().
        pfSlash=hit;
        pfObs.SLASH=hit;
        dmHitSample(m.name,PF_SLASH,hit);
        pfLog('Calibration',`${m.name}: Slash ${pfFmt(hit)} | cap ${pfFmt(cap)}`);
        showStatusPanel(`🎯 Initial Slash ≈ ${pfFmt(hit)} — live correction enabled`,'#4caf50');
        await sleep(PF_DELAY);
        return{ok:true,reason:'ok',mob:m,cap};
    }

    async function pfCalibrateResilient(id,maxAttempts=5,targetFilter=null,collectionOnly=false,onlyDgmid=null,targetCap=null){
        const tried=new Set();
        let lastReason='no candidate';
        for(let attempt=1;attempt<=maxAttempts;attempt++){
            if(!pfActive||pfStopFlag)return{ok:false,reason:'stopped',attempts:attempt-1};

            // Re-read the dungeon on every attempt. Candidate order uses the same
            // remaining-first scheduler as the real farm, so resumed partial caps
            // are preferred over untouched higher-remaining targets.
            // 5.1.4.2: full loot (D, shown as C) calibrates on its own plan. 'LOOT' knows only the treat/potion
            // mobs, so every ordinary mob failed here and the sequence went to rest as "no stamina".
            const calProfile=pfCfg.strategy==='D'&&onlyDgmid!=null?'D':(collectionOnly||['AUTO','C'].includes(pfCfg.strategy))?'LOOT':'A';
            let candidates=pfSort(await pfPlan(id,calProfile,onlyDgmid),'LOOT');
            if(targetFilter)candidates=candidates.filter(x=>targetFilter(x.mob));
            if(!candidates.length){
                const alive=await pfAlive(id),fallback=[];
                for(const m of alive){
                    if(onlyDgmid!=null&&String(m.dgmid)!==String(onlyDgmid))continue;
                    if(targetFilter&&!targetFilter(m))continue;
                    if(tried.has(String(m.dgmid)))continue;
                    const isCollection=collectionOnly||['AUTO','C'].includes(pfCfg.strategy);
                    const info=isCollection ? pfCollectionMeta(m) : null;
                    const cap=isCollection ? (info?.cap||0) : await pfLootCap(m);
                    if(!(cap>0))continue;
                    const dmg=await pfDamage(m);
                    if(dmg<cap)fallback.push({mob:m,cap,existing:dmg,remaining:Math.max(0,cap-dmg)});
                }
                candidates=pfSort(fallback,'D');
            }
            const x=candidates.find(v=>!tried.has(String(v.mob.dgmid)));
            if(!x)return{ok:false,reason:lastReason==='no candidate'?'no unfinished target':lastReason,attempts:attempt-1};

            if(collectionOnly && onlyDgmid!=null && Number(targetCap)>0){
                x.cap=Math.min(x.cap,Number(targetCap));
                x.remaining=Math.max(0,x.cap-(x.existing||0));
            }
            const m=x.mob;
            tried.add(String(m.dgmid));
            pfTarget=`Calibration ${attempt}/${maxAttempts}: ${m.name} — ${pfFmt(x.existing||0)}/${pfFmt(x.cap)}`;
            pfUpdate();
            showStatusPanel(`🎯 Calibration ${attempt}/${maxAttempts} on ${m.name} | stamina ${pfSta}/${pfMaxSta}`);
            pfLog('Calibration attempt',`${attempt}/${maxAttempts} | ${m.name} #${m.dgmid} | remaining ${pfFmt(x.remaining)}`);

            let r=await pfCalibrate(m,x.cap,collectionOnly&&onlyDgmid!=null);
            if(r.ok)return{...r,attempts:attempt};

            // Specific settle-window recovery:
            // if the attack produced no damage AND consumed no stamina, keep the
            // same target, wait 5–10 seconds, then retry it exactly once.
            // This avoids burning through five valid targets while a newly opened
            // dungeon/battle endpoint is still settling.
            if(r.reason==='hit_no_effect' && pfStaminaDeniedFloor===null){
                const settleMs=5000+Math.floor(Math.random()*5001);
                pfLog('Calibration settle retry',`${m.name} #${m.dgmid} | no damage/no stamina | wait ${settleMs}ms then retry same target`);
                showStatusPanel(`⏳ Calibration waiting ${(settleMs/1000).toFixed(1)}s, then retrying ${m.name}`,'#ffb300');
                await sleep(settleMs);
                if(!pfActive||pfStopFlag)return{ok:false,reason:'stopped',attempts:attempt-1};

                r=await pfCalibrate(m,x.cap,collectionOnly&&onlyDgmid!=null);
                if(r.ok){
                    pfLog('Calibration settle recovered',`${m.name} #${m.dgmid} | retry succeeded`);
                    return{...r,attempts:attempt};
                }
                pfLog('Calibration settle retry failed',`${m.name} #${m.dgmid} | reason ${r.reason||'unknown'}`);
            }

            lastReason=r.reason||'unknown';
            if(lastReason==='unreachable' && collectionOnly && onlyDgmid!=null)
                return{ok:false,reason:'unreachable',attempts:attempt};
            await pfRefreshSta();
            pfLog('Calibration target skipped',`${m.name} #${m.dgmid} | reason ${lastReason} | stamina ${pfSta==null?'?':pfSta}`);

            // These are global resource failures; switching mobs cannot fix them.
            if(lastReason==='stamina'||lastReason==='health'||pfStaminaDeniedFloor!==null)
                return{ok:false,reason:pfStaminaDeniedFloor!==null?'stamina':lastReason,attempts:attempt};

            // join/cap/hit/zero/hit_no_effect are treated as stale/changed only
            // after the one same-target settle retry above has failed.
            if(attempt<maxAttempts)await sleep(250);
        }
        return{ok:false,reason:lastReason,attempts:maxAttempts};
    }
    async function pfAttack(x){
        if(pfBossDisabledForMob(x.mob))return'disabled';
        const m=x.mob;if(!(await pfJoin(m)))return'join';if(!(await pfEnsureHealth(m)))return'health';let total=await pfDamage(m),zero=0,err=0;
        let liveHp=null,rivals=false; // 5.1.4.3
        {   // 5.1.4.3: every profile looks at the live HP (was LOOT and SB_BOSS only)
            const fresh=await pfCollectionReadCurrentMob(m);
            if(!fresh)return'unreachable';
            const viable=pfCollectionReachableCap(m,total,pfCollectionStrictHp(fresh),x.cap,false);
            if(!viable)return'unreachable';
            if(viable<x.cap){pfLog('Loot tier reduced before attack',`${m.name}: ${pfFmt(x.cap)} -> ${pfFmt(viable)}`);x.cap=viable;}
            if(total>=x.cap)return'ok';
            liveHp=pfCollectionStrictHp(fresh);
        }
        pfTarget=`${m.name} — ${LOC_NAMES[m.locId]} — ${pfFmt(total)}/${pfFmt(x.cap)}`;pfUpdate();
        while(pfActive&&!pfStopFlag&&total<x.cap){
            if(pfBossDisabledForMob(m))return'disabled';
            const rem=x.cap-total;
            let sk=null;

            // 5.1.4.3 finisher: less HP left than damage missing.
            if(liveHp!==null&&rem>liveHp&&Number(m.locId)!==PF_SHADOW_BOSS_LOC){
                const plan=dmFinisherPlan(m,rem,liveHp,rivals);
                if(!plan)return'unreachable';
                if((pfSta||0)<plan.cost){
                    // All swings must be paid for before the first one.
                    if(!(await pfEnsure(plan.cost))){
                        pfLog('Finisher skipped',`${m.name} #${m.dgmid}: needs ${plan.cost} stamina, have ${pfSta??'?'}`);
                        return (pfSta||0)<1?'stamina':'unreachable';
                    }
                    const again=await pfCollectionReadCurrentMob(m);
                    if(!again)return'dead';
                    liveHp=pfCollectionStrictHp(again);
                    continue;
                }
                sk=plan.first;
                pfLog('Finisher',`${m.name} #${m.dgmid} | ${pfFmt(liveHp)} HP left, ${pfFmt(rem)} missing | ${sk.label} now, ${plan.cost} stamina in ${plan.swings} swing(s)${rivals?' | others are hitting it':''}`);
            }

            // FIREBALL POLICY:
            // - only on 10M+ targets;
            // - only when 200 current stamina is already available (never drink LSP just to unlock it);
            // - only when the remaining cap is at least what a normal 200-stamina Legendary
            //   is expected to cover, so Fireball does not waste stamina on a small remainder;
            // - natural MP first; optional mana potions are a separate per-instance budget.
            if(!sk && pfCfg.useFireball && x.cap>=10_000_000 && (pfSta||0)>=PF_FIREBALL.cost){
                const normal200=Math.max(1,(pfSlash||0)*200);
                if(rem>=normal200){
                    let mana=await pfPlayerMana(m);
                    // Only spend Mana Potions when Fireball is actionable NOW:
                    // target is 10M+, enough remaining damage, and current stamina already
                    // covers Fireball's 200-stamina cost. Never use a Mana Potion merely
                    // in anticipation of a later LSP refill.
                    if((pfSta||0)>=PF_FIREBALL.cost && (mana?.cur||0)<PF_FIREBALL.manaCost && pfCfg.maxManaPots>0){
                        while((pfSta||0)>=PF_FIREBALL.cost &&
                              (mana?.cur||0)<PF_FIREBALL.manaCost &&
                              pfManaPots<pfCfg.maxManaPots){
const before=Number(mana?.cur)||0;
                            const used=await pfUseManaPotion(m);
                            if(!used)break;
                            mana=await pfPlayerMana(m);
                            if((Number(mana?.cur)||0)<=before){
                                pfLog('Mana potion safety stop',`${m.name}: MP did not increase (${before} -> ${mana?.cur??'?'}); Fireball skipped.`);
                                break;
                            }
                        }
                    }
                    if((pfSta||0)>=PF_FIREBALL.cost && (mana?.cur||0)>=PF_FIREBALL.manaCost)sk=PF_FIREBALL;
                }
            }

            if(!sk)sk=pfSkill(rem,m.name);

            // Do NOT drink a Large Stamina Potion merely to unlock a larger skill.
            // Spend the current stamina first. Refill only when no attack at all
            // can be made (normally stamina == 0), then recalculate the best skill.
            if(!sk){
                if(!(await pfEnsure(1)))return'stamina';
                sk=pfSkill(rem,m.name);
                if(!sk)return'stamina';
            }

            if(pfBossDisabledForMob(m))return'disabled';
            const before=total,d=await pfHit(m,sk,before);
            if(pfBossDisabledForMob(m)||d?.status==='stopped')return'disabled';
            if(!d||d.status!=='success'){
                const msg=String(d?.message||d?.error||'');

                if(d?._staminaDenied || /not enough stamina|insufficient stamina/i.test(msg)){
                    if(!d?._staminaDenied)pfMarkStaminaDenied(`${m.name} ${sk.label}`);
                    if(await pfEnsure(1))continue;
                    return'stamina';
                }

                // The damage endpoint is authoritative. If it says the player is
                // dead, heal immediately instead of relying on HTML HP parsing.
                if(/you are dead|player is dead|you're dead/i.test(msg)){
                    pfLog('Auto-heal trigger',`${m.name}: server attack response says "${msg}"`);
                    if(await pfUseHeal(m)){err=0;continue}
                    return'health';
                }

                const hp=await pfPlayerHp(m);
                if(hp&&hp.cur<=0){
                    pfLog('Auto-heal trigger',`${m.name}: parsed HP ${hp.cur}/${hp.max}`);
                    if(await pfUseHeal(m)){err=0;continue}
                    return'health';
                }

                if(/dead|slain|invalid/i.test(msg))return'dead';
                if(++err<=3){showStatusPanel(`⚠️ ${m.name}: attack retry ${err}/3 — ${msg||'no response'}`,'#fbc02d');await sleep(350);continue}
                return'error';
            }
            err=0;pfStats.hits++;if(d.stamina!==undefined)await pfAcceptServerStamina(d.stamina,`${m.name} ${sk.label}`);const rep=parseInt(d.totaldmgdealt)||total,hit=Math.max(0,rep-before);
            if(sk.k==='FIREBALL'){
                pfStats.fireballs++;
                if(hit>0)pfFireballPerSta=hit/PF_FIREBALL.cost;
                pfMana=Math.max(0,(pfMana??PF_FIREBALL.manaCost)-PF_FIREBALL.manaCost);
                pfLog('Fireball',`${m.name} | +${pfFmt(hit)} | ${pfFmt(hit/PF_FIREBALL.cost)} dmg/stam | estimated MP ${pfMana}`);
            }else{pfRecord(sk,hit);dmHitSample(m.name,sk,hit);}
            if(rep<=total){if(++zero>=3)return'zero'}else zero=0;total=rep;
            pfLog('Hit',`${m.name} | ${sk.label} | +${pfFmt(hit)} | ${pfFmt(total)}/${pfFmt(x.cap)} | sta ${pfSta}`);
            pfTarget=`${m.name} — ${pfFmt(total)}/${pfFmt(x.cap)} — ${sk.label}`;pfUpdate();
            if(total>=x.cap)return'ok';
            {   // 5.1.4.3: every profile
                let remainingHp=pfCollectionResponseHp(d);
                if(remainingHp===null){
                    const fresh=await pfCollectionReadCurrentMob(m);
                    if(!fresh)return'unreachable';
                    remainingHp=pfCollectionStrictHp(fresh);
                }
                if(liveHp!==null&&remainingHp<liveHp-hit*1.02)rivals=true;
                liveHp=remainingHp;
                const viable=pfCollectionReachableCap(m,total,remainingHp,x.cap,false);
                if(!viable){
                    pfLog('AUTO in-combat no-overkill stop',`${m.name} #${m.dgmid}: damage ${pfFmt(total)} + HP ${pfFmt(remainingHp)} insufficient for any remaining loot, also with a finisher`);
                    return'unreachable';
                }
                if(viable<x.cap){
                    pfLog('AUTO in-combat loot downgraded',`${m.name} #${m.dgmid}: ${pfFmt(x.cap)} -> ${pfFmt(viable)} due to competing damage`);
                    x.cap=viable;
                    if(total>=x.cap)return'ok';
                }
            }

            // d.hp is MONSTER HP, not player HP. If the monster died below our
            // personal damage cap, the cap is no longer reachable.
            if(d.hp && Number(d.hp.value)<=0)return'dead';

            // Player HP, when provided by the damage endpoint, lives in retaliation.
            const playerHpAfter=Number(d.retaliation?.user_hp_after);
            if(Number.isFinite(playerHpAfter)){
                const threshold=pfCfg.autoHealMode==='25'?25:pfCfg.autoHealMode==='10'?10:0;
                const hpMax=(await pfPlayerHp(m))?.max||0;
                const pct=hpMax>0?(playerHpAfter/hpMax)*100:100;
                if(playerHpAfter<=0 || (threshold>0&&pct<=threshold)){
                    pfLog('Auto-heal trigger',`${m.name}: retaliation player HP ${playerHpAfter}${hpMax?'/'+hpMax:''}`);
                    if(await pfUseHeal(m))continue;
                    return'health';
                }
            }

            await sleep(PF_DELAY);
        }
        return total>=x.cap?'ok':'error';
    }

    // =========================================================================
    // Castle of the Fallen Prince — maximum visible loot automation
    // =========================================================================
    const CASTLE_ATTACKS=[
        {k:'LEGENDARY',label:'Legendary Slash',id:-4,cost:200,m:200},
        {k:'ULTIMATE',label:'Ultimate Slash',id:-3,cost:100,m:100},
        {k:'HEROIC',label:'Heroic Slash',id:-2,cost:50,m:50},
        {k:'POWER',label:'Power Slash',id:-1,cost:10,m:10},
        {k:'SLASH',label:'Slash',id:0,cost:1,m:1}
    ];
    // Castle-only Fireball. Shadowbridge and Cube retain their own skill logic.
    // Skill 4, 200 STA / 30 MP is the verified game-wide example; each Castle
    // target is independently read before use and explicit unsupported responses
    // disable this skill for its room group. The game remains authoritative.
    const CASTLE_FIREBALL={k:'FIREBALL',label:'Fireball',id:4,cost:200,manaCost:30,m:200};
    const CASTLE_FIREBALL_ATTACKS=[CASTLE_FIREBALL,...CASTLE_ATTACKS];
    const castleFireballDenied=new Set();
    const castleFireballDeniedGroups=new Set();
    let castleFireballPeak=34_062_928; // User-observed critical, for conservative cap fitting.
    const castleFireballKey=m=>`${m.instanceId}:${m.dgmid}`;
    const castleFireballGroupKey=m=>`${m.instanceId}:${castleIsBossLoc(m)?'boss':'normal'}`;
    const castleCanFireball=m=>(castleIsNormalLoc(m)||castleIsBossLoc(m))
        &&!castleFireballDenied.has(castleFireballKey(m))
        &&!castleFireballDeniedGroups.has(castleFireballGroupKey(m));

    function castleSetStatus(msg,instanceId=castleCurrentInst){
        castleLast=String(msg||'');
        if(instanceId)castleCurrentInst=String(instanceId);
        pfLog('Castle',`${instanceId?'#'+instanceId+' | ':''}${castleLast}`);
        document.querySelectorAll('.castle-auto-state').forEach(el=>{
            const mine=!instanceId||el.dataset.instanceId===String(instanceId);
            if(mine)el.textContent=castleLast;
        });
    }

    function castleNormKey(m){return pfNorm(m?.name||'castle monster')}
    function castleTargetCap(gameCap,name=''){
        // v4.10.81: a per-monster target from the ⚙️ DMG tab wins over everything.
        const custom=dmCustomCap(name);
        if(custom>0)return custom;
        // A single saved cap applies independently to EACH monster's own
        // cumulative personal damage, never as a shared Castle damage budget.
        if(castleCfg.damageCap>0)return castleCfg.damageCap;
        const def=dmDefaultCap(name); // v4.10.88: roster default (5B normal, Prince 6B)
        if(def>0)return def;
        return Number(gameCap)>0?Number(gameCap):CASTLE_FALLBACK_CAP;
    }
    function castleSmallestSafeGap(){
        const slash=castleEstSkill(CASTLE_ATTACKS[CASTLE_ATTACKS.length-1]);
        return slash>0 ? Math.ceil(slash*CASTLE_DAMAGE_CRIT_RESERVE) : 0;
    }
    function castleEstSkill(sk){
        const exact=castleObs[sk.k];
        return exact??(castleSlash?castleSlash*sk.m:null);
    }
    function castleRecordSkill(sk,delta){
        if(!(delta>0)||!(sk?.cost>0))return;
        if(castleObs[sk.k]==null||delta<castleObs[sk.k])castleObs[sk.k]=delta;
        if(sk.k==='FIREBALL'){
            castleFireballPeak=Math.max(castleFireballPeak,delta);
            return; // Spell damage must never contaminate Slash calibration.
        }
        const normalized=delta/Math.max(1,sk.m||1);
        if(normalized>0&&(castleSlash==null||normalized<castleSlash)){
            castleSlash=normalized;
            castleObs.SLASH=normalized;
        }
    }
    function castleChooseSkill(remaining,stamina,allowFireball=false,name=''){
        const available=dmAttackList(name,allowFireball?CASTLE_FIREBALL_ATTACKS:CASTLE_ATTACKS)
            .filter(sk=>Number(stamina)>=sk.cost);
        if(!available.length)return null;
        // One 1-STA Slash is required to establish a fresh damage baseline.
        // The first hit or an unexpected critical can overshoot a tiny cap;
        // the game does not offer an exactly controlled damage amount.
        if(!(castleSlash>0))return available[available.length-1];
        const custom=castleCfg.damageCap>0;
        for(const sk of available){
            const estimate=castleEstSkill(sk);
            if(sk.k==='FIREBALL'){
                if(remaining>=Math.max(castleFireballPeak,estimate||0)
                    *(custom?CASTLE_DAMAGE_CRIT_RESERVE:1.05))return sk;
                continue;
            }
            // In custom-cap mode do not deliberately select an attack whose
            // projected CRITICAL damage exceeds the requested personal limit.
            // Preserve the original max-loot behaviour when AUTO is selected.
            const reserved=custom ? CASTLE_DAMAGE_CRIT_RESERVE : 1;
            if(estimate&&estimate*reserved<=remaining)return sk;
        }
        return custom ? null : available[available.length-1];
    }

    // Separate Castle-only mana journal: no change to Shadowbridge potion quotas.
    // A lost/uncertain use is never retried; ordinary stamina-only attacks remain
    // available when mana potions are exhausted or unsafe.
    async function castleUseManaPotion(m,before){
        if(!before || !Number.isFinite(before.cur) || !Number.isFinite(before.max)
           || before.cur>=CASTLE_FIREBALL.manaCost || before.max<CASTLE_FIREBALL.manaCost)
            return false;
        if(!pfRunLeaseOwned() || pfYieldToShadowbridge(`Castle mana potion ${m.name}`))return false;
        const led=castleLedger(m.instanceId);
        if(led.manaBlocked||led.mana>=100)return false;
        await pfInventory(true);
        if(pfManaPotsAvail===0)return false;
        // S restores 20 MP; L restores 200 MP. Always prefer the
        // smaller available recovery; never consume an empty stack.
        const inv=parseDoc(await getHTML(URLS.inventory));
        const options=[];
        for(const card of inv.querySelectorAll('.potion-card,.slot-box,[data-inv-id],[data-invid]')){
            const name=(card.querySelector('.potion-name span,.potion-name,.item-name,.name')?.textContent||
                        card.querySelector('img[alt]')?.alt||'').trim();
            if(!/^mana potion(?: [sml])?(?:\s*[×x]\s*[\d,.]+)?$/i.test(name))continue;
            if(pfQty(card)<=0)continue;
            const raw=card.dataset.invId||card.dataset.invid||card.getAttribute('data-inv-id')||card.getAttribute('data-invid');
            const id=Number(raw);
            if(Number.isSafeInteger(id)&&id>0)
                options.push({id,rank:/\bmana potion s\b/i.test(name)?0:/\bmana potion m\b/i.test(name)?1:2});
        }
        options.sort((a,b)=>a.rank-b.rank);
        const id=options[0]?.id;
        if(!id)return false;
        // Reserve BEFORE mutation, including uncertain POSTs.
        castleLedgerSet(m.instanceId,{mana:led.mana+1,manaBlocked:true});
        let r,raw='';
        try{
            r=await postForm(URLS.useItem,{inv_id:id,qty:1});
            raw=(await r.text()).replace(/\s+/g,' ').slice(0,600);
        }catch(e){
            castleSetStatus(`Castle Mana Potion response uncertain; no retry: ${e?.message||e}`,m.instanceId);
            return false;
        }
        if(!r.ok||pfItemFailed(raw)){
            castleLedgerSet(m.instanceId,{manaBlocked:true}); // Explicit rejection: stop future potion POSTs for this Castle instance.
            castleSetStatus(`Castle Mana Potion rejected: ${raw.slice(0,110)}`,m.instanceId);
            return false;
        }
        for(const delay of [500,900,1500,2200]){
            await sleep(delay);
            const after=await pfPlayerMana(m);
            if(after&&after.cur>before.cur&&after.cur<=after.max){
                castleLedgerSet(m.instanceId,{manaBlocked:false});
                pfLog('Castle Mana Potion verified',`${m.name}: ${before.cur}/${before.max} -> ${after.cur}/${after.max}; ${led.mana+1}/100 uses`);
                return true;
            }
        }
        castleSetStatus('Castle Mana Potion effect unverified; no more mana potions this instance; falling back to stamina-only attacks',m.instanceId);
        return false;
    }

    // v4.10.84: a manual ▶ RUN press farms the dungeon even when Auto Join/Attack are unticked.
    let castleForce=false,polyPveForce=false;
    const castleWantJoin=()=>castleCfg.autoJoin||castleForce;
    const castleWantAttack=()=>castleCfg.autoAttack||castleForce;
    const polyPveWantJoin=()=>polyPveCfg.autoJoin||polyPveForce;
    const polyPveWantAttack=()=>polyPveCfg.autoAttack||polyPveForce;
    async function castleBattleInfo(m){
        const h=await getHTML(`${URLS.battle}?dgmid=${encodeURIComponent(m.dgmid)}&instance_id=${encodeURIComponent(m.instanceId)}&_castle=${Date.now()}`);
        const d=parseDoc(h);
        const text=((d.body?.innerText||d.body?.textContent||'')+'').replace(/\u00a0/g,' ');
        const damage=parseIntStrict(d.getElementById('yourDamageValue')?.textContent);
        const reqs=[];
        for(const mm of text.matchAll(/DMG\s*req\s*:\s*([0-9][0-9,]*)/ig)){
            const n=parseIntStrict(mm[1]);if(n>0)reqs.push(n);
        }
        // All five currently observed Castle monsters expose a 5B final loot
        // threshold. Dynamic parsing remains authoritative; 5B is only a fallback
        // when the game changes the loot-card markup but keeps the current dungeon.
        const cap=reqs.length?Math.max(...reqs):CASTLE_FALLBACK_CAP;
        const joined=!/you haven(?:'|’)t joined this battle yet|you have not joined this battle yet|not in battle/i.test(text);
        const dead=/monster is dead|has been slain|monster has been slain/i.test(text)
            ||/HP\s*0\s*\/\s*[0-9,]+/i.test(text);
        return{damage,cap,joined,dead,reqs,text};
    }

    async function castleUsePotion(kind,instanceId){
        if(pfYieldToShadowbridge(`Castle ${kind} potion`))return{ok:false,reason:'shadow-priority'};
        let led=castleLedger(instanceId);
        // v5.0.5: an unverified potion (usually a slow stamina read) no longer freezes the dungeon
        // until a manual reset. After 60s the hold lifts; the potion was already counted against
        // the Large limit, so total use can never exceed that limit.
        if(led.blocked&&Date.now()-Number(led.blockedAt||0)>60000){
            castleLedgerSet(instanceId,{blocked:false});led=castleLedger(instanceId);
            pfLog('Castle potion hold lifted',`#${instanceId} | previous potion unverified for 60s+ — continuing (counted ${Number(led.large||0)} against the Large limit)`);
        }
        if(led.blocked)return{ok:false,reason:'safety-block'};
        const opt=kind==='large'?['useLarge','maxLarge']:null;
        if(!opt)return{ok:false,reason:'invalid-kind'};
        const used=Number(led[kind]||0);
        const combined=Number(led.small||0)+Number(led.large||0)+Number(led.full||0)+Number(led.health||0);
        if(castleCfg.autoResetPots&&castleCfg[opt[0]]&&kind==='large'&&used>=castleCfg[opt[1]]&&castleCfg[opt[1]]>0){   // v5.1.4: auto-reset → next batch
            castleLedgerSet(instanceId,{small:0,large:0,full:0});led=castleLedger(instanceId);
            pfLog('Castle potions auto-reset',`#${instanceId} | Large budget used (${used}/${castleCfg[opt[1]]}) — starting a new batch of ${castleCfg[opt[1]]}`);
            return castleUsePotion(kind,instanceId);
        }
        if(!castleCfg[opt[0]]||used>=castleCfg[opt[1]]||combined>=100)return{ok:false,reason:'budget'};
        const invId=await pfItemId(kind+' stamina potion');
        if(!invId){castleSetStatus(`${kind} Stamina Potion unavailable`,instanceId);return{ok:false,reason:'unavailable'};}
        if(!(await pfRefreshSta(true)))return{ok:false,reason:'stamina-unreadable'};
        const before=pfSta;
        // Reserve the per-instance count BEFORE mutation so reloads cannot replenish the allowance.
        castleLedgerSet(instanceId,{[kind]:used+1,blocked:true,blockedAt:Date.now()});
        let r,raw;
        try{
            r=await postForm(URLS.useItem,{inv_id:invId,qty:1});
            raw=(await r.text()).replace(/\s+/g,' ').slice(0,700);
        }catch(e){castleSetStatus(`SAFETY STOP: ${kind} potion request uncertain: ${e?.message||e}`,instanceId);return{ok:false,reason:'unverified'};}
        if(!r.ok||pfItemFailed(raw)){
            // Keep the reserved count, but explicit refusal permits other kinds to proceed.
            castleLedgerSet(instanceId,{blocked:false});
            castleSetStatus(`${kind} potion rejected — ${raw.slice(0,120)}`,instanceId);
            return{ok:false,reason:'rejected'};
        }
        for(const waitMs of [700,1100,1700]){
            await sleep(waitMs);
            await pfRefreshSta(true);
            if(Number.isFinite(before)&&Number.isFinite(pfSta)&&pfSta>before){
                castleLedgerSet(instanceId,{blocked:false});
                castleSetStatus(`${kind} potion verified ${before}→${pfSta} (${used+1}/${castleCfg[opt[1]]})`,instanceId);
                return{ok:true,reason:'verified'};
            }
        }
        castleSetStatus(`SAFETY STOP: ${kind} potion not verified (${before??'?'}→${pfSta??'?'}). Review inventory/stamina before a manual reset.`,instanceId);
        return{ok:false,reason:'unverified'};
    }

    async function castleEnsureStamina(instanceId,cost=1){
        if(!(await pfRefreshSta(true)))return false;
        if((pfSta||0)>=cost)return true;
        {   // v5.1.3: resting after a failed recovery — unless budget was raised/reset
            const led=castleLedger(instanceId),left=castleCfg.useLarge?(castleCfg.autoResetPots?Number(castleCfg.maxLarge||0):Math.max(0,Number(castleCfg.maxLarge||0)-Number(led.large||0))):0;
            if(Date.now()<Number(dmDry['castle:'+instanceId]||0)&&!left)return false;
            if(left)delete dmDry['castle:'+instanceId];
        }

        // Spend all native stamina first. If stamina is exhausted, use the SAME
        // corpse-first recovery policy as Shadowbridge/Priority:
        // verified normal Waves -> normal dungeon fallback -> potions.
        // Boss corpses are explicitly excluded by every corpse source scanner.
        if((pfSta||0)>0&&cost>1)return true;

        // v5.0.5: Large potions FIRST (if "Large" is ticked, up to its number) — straight away;
        // the slow corpse level-up routine is only the fallback once the budget is used.
        for(let i=0;i<101;i++){
            const r=await castleUsePotion('large',instanceId);
            if(!r.ok)break;
            await pfRefreshSta(true);
            if((pfSta||0)>=cost)return true;
        }
        pfLog('Castle stamina recovery',`#${instanceId} | stamina ${pfSta??'?'} < ${cost} | Large budget used/off — trying corpses`);
        const corpseRecovered=await pfTryCorpseLevelBeforeFsp(`Castle #${instanceId}`,true);
        if(pfCorpseYieldedToShadow)return false;
        if(corpseRecovered){
            if(!(await pfRefreshSta(true)))return false;
            if((pfSta||0)>=cost){
                pfLog('Castle stamina recovered from corpses',`#${instanceId} | stamina ${pfSta}/${pfMaxSta} | no potion used`);
                return true;
            }
        }
        // A genuinely ambiguous corpse LOOT must fail closed. A read-only corpse
        // discovery failure is safe to fall through to the already-authorised potion.
        if(pfCorpseScanUncertain){
            pfLog('Castle stamina safety stop',`#${instanceId} | corpse mutation state uncertain; no stamina potion sent`);
            return false;
        }

        // Large is the only authorised stamina potion; never fall back to Small or Full.
        for(const kind of ['large']){
            const r=await castleUsePotion(kind,instanceId);
            if(r.ok){
                await pfRefreshSta(true);
                if((pfSta||0)>=cost)return true;
            }
            if(['unverified','safety-block','shadow-priority','stamina-unreadable'].includes(r.reason))return false;
        }
        if((pfSta||0)>=cost)return true;
        {   // v5.1.3
            const led=castleLedger(instanceId);
            dmDry['castle:'+instanceId]=Date.now()+DM_DRY_MS;
            const why=castleCfg.useLarge?`Large budget used (${Number(led.large||0)}/${castleCfg.maxLarge})`:'Large potions off';
            castleSetStatus(`Out of stamina — ${why}, no corpse to level from. Resting 10 min (raise Large or Reset pots to continue now)`,instanceId);
            pfLog('Castle out of stamina',`#${instanceId} | ${why} | corpses gave nothing | next check in 10 min`);
        }
        return false;
    }

    async function castleEnsureHealth(m){
        if(castleCfg.autoHealMode==='off')return true;
        const hp=await pfPlayerHp(m);
        const threshold=castleCfg.autoHealMode==='25'?25:castleCfg.autoHealMode==='10'?10:0;
        const needsHeal=!!hp&&(hp.cur<=0||(threshold>0&&hp.max>0&&hp.cur/hp.max*100<=threshold));
        if(!needsHeal)return true;
        const led=castleLedger(m.instanceId);
        if(led.health>=castleCfg.maxHealth || led.health+led.small+led.large+led.full>=100){
            castleSetStatus(`Health Potion budget reached (${led.health}/${castleCfg.maxHealth})`,m.instanceId);
            return false;
        }
        // Reserve before the click. Count remains spent if the game's response is uncertain.
        castleLedgerSet(m.instanceId,{health:led.health+1});
        const old=pfCfg.autoHealMode;
        try{
            pfCfg.autoHealMode=castleCfg.autoHealMode;
            return await pfEnsureHealth(m);
        }finally{pfCfg.autoHealMode=old;}
    }

    async function castleLootOne(m){
        if(pfYieldToShadowbridge(`Castle loot ${m.name}`))return false;
        const r=await lootMonster(m.instanceId,m.dgmid);
        if(r?.status!=='success')return false;
        resetManualLootBatch();
        addManualLootResult(r);
        renderDmInventory();
        castleSetStatus(`Loot claimed: ${m.name}`,m.instanceId);
        return true;
    }

    function castleIsNormalLoc(m){
        const loc=Number(m?.locId);
        return Number.isFinite(loc)&&loc>=6&&loc<=9;
    }
    function castleIsBossLoc(m){return Number(m?.locId)===10;}
    function castleAliveNormalMobs(mobs){
        return (mobs||[]).filter(m=>castleIsNormalLoc(m)&&!m.isDead&&m.dgmid);
    }

    async function castleJoinAll(instanceId,mobs){
        if(!castleWantJoin())return;
        for(const m of mobs){
            if(!pfRunLeaseOwned())return;
            if(pfYieldToShadowbridge(`Castle join pass #${instanceId}`))return;
            if(m.isDead||m.isJoined||!m.dgmid)continue;
            castleTarget=`Join ${m.name}`;
            castleSetStatus(castleTarget,instanceId);
            await pfJoin(m);
            await sleep(180);
        }
    }

    async function castleBuildPlan(instanceId,mobs){
        const plan=[];
        for(const m of mobs){
            if(m.isDead||!m.dgmid)continue;
            if(dmMonsterDisabled(m.name,'Castle'))continue;
            if(!m.isJoined){
                if(!castleWantJoin())continue;
                if(pfYieldToShadowbridge(`Castle plan/join ${m.name}`))return plan;
                if(!(await pfJoin(m)))continue;
            }
            const info=await castleBattleInfo(m);
            m.isJoined=info.joined||m.isJoined;
            if(info.dead)continue;
            const gameCap=info.cap||CASTLE_FALLBACK_CAP;
            dmRecordSeen(m.name,'castle',info.cap);
            const cap=castleTargetCap(gameCap,m.name);
            const damage=info.damage||0;
            const remaining=Math.max(0,cap-damage);
            // In strict custom mode, do not queue a target repeatedly when
            // even the smallest calibrated Slash can exceed its remaining gap.
            const tooClose=castleCfg.damageCap>0 && castleSmallestSafeGap()>0
                && remaining<castleSmallestSafeGap();
            if(remaining>0&&!tooClose)plan.push({mob:m,cap,gameCap,damage,remaining});
            await sleep(80);
        }
        // Protect partial work first, then finish the closest cap. This reduces
        // the chance another player kills a target before our personal max-loot cap.
        // v5.0.6: the 4 normal mobs first (they die to other players fastest and each needs
        // only 5B), the True Heir boss last — a partly-hit 6B boss used to take every turn and
        // all the stamina while the normal mobs died unhit.
        plan.sort((a,b)=>{
            const ab=castleIsBossLoc(a.mob)?1:0,bb=castleIsBossLoc(b.mob)?1:0;
            if(ab!==bb)return ab-bb;
            const ap=a.damage>0?1:0,bp=b.damage>0?1:0;
            return bp-ap||a.remaining-b.remaining||a.mob.locId-b.mob.locId;
        });
        return plan;
    }

    async function castleAttackTarget(x){
        const m=x.mob;
        let cap=castleTargetCap(x.gameCap||x.cap,m.name);
        if(!m.isJoined){
            if(!castleWantJoin())return'not-joined';
            if(!(await pfJoin(m)))return'join';
        }
        let total=await fetchBossDamageWithFloor(m.instanceId,m.dgmid,x.damage||0,`Castle ${m.name}`);
        castleTarget=`${m.name} — ${pfFmt(total)}/${pfFmt(cap)}`;
        castleSetStatus(castleTarget,m.instanceId);

        // Planning all dungeon mobs can take several seconds. Never use an old
        // in-memory stamina value for the first hit on a newly selected target.
        if(total<cap && !(await pfRefreshSta(true))){
            castleSetStatus(`Stamina unreadable before first hit — ${m.name}`,m.instanceId);
            return'stamina';
        }

        while(castleWantAttack()&&pfRunLeaseOwned()){
            // A user change of the uniform limit applies before the next POST,
            // including when the script is already attacking this monster.
            cap=castleTargetCap(x.gameCap||x.cap,m.name);
            if(total>=cap)break;
            if(pfYieldToShadowbridge(`Castle attack ${m.name}`)){
                castleSetStatus(`Castle yielding to Shadowbridge #${pfShadowPreempt.instanceId}`,m.instanceId);
                return'shadow-priority';
            }
            if(!(await castleEnsureHealth(m))){
                castleSetStatus(`Health stop: ${m.name}`,m.instanceId);
                return'health';
            }
            if(pfSta==null&&!(await pfRefreshSta(true)))return'stamina';
            const rem=cap-total;
            const allowFireball=castleCanFireball(m);
            let sk=castleChooseSkill(rem,pfSta||0,allowFireball,m.name);
            if(!sk){
                const floor=castleSmallestSafeGap();
                if(castleCfg.damageCap>0 && floor>0 && rem<floor){
                    castleSetStatus(`Custom damage cap safety: ${m.name} ${pfFmt(total)}/${pfFmt(cap)} — no safe smaller hit`,m.instanceId);
                    return 'cap-close';
                }
                if(!(await castleEnsureStamina(m.instanceId,1))){
                    castleSetStatus(`Waiting for stamina/potion budget — ${m.name}`,m.instanceId);
                    return'stamina';
                }
                sk=castleChooseSkill(rem,pfSta||0,allowFireball,m.name);
                if(!sk){
                    if(castleCfg.damageCap>0 && castleSmallestSafeGap()>0 && rem<castleSmallestSafeGap())return 'cap-close';
                    return'stamina';
                }
            }
            let fireballManaBefore=null;
            if(sk.k==='FIREBALL'){
                let mana=await pfPlayerMana(m);
                if(mana&&mana.max>=CASTLE_FIREBALL.manaCost&&mana.cur<CASTLE_FIREBALL.manaCost){
                    // Bounded by the real deficit, 100-use Castle ledger and
                    // strictly positive server-confirmed mana increases.
                    for(let attempt=0;attempt<3 && mana.cur<CASTLE_FIREBALL.manaCost;attempt++){
                        if(!(await castleUseManaPotion(m,mana)))break;
                        const next=await pfPlayerMana(m);
                        if(!next||next.cur<=mana.cur)break;
                        mana=next;
                    }
                }
                if(!mana||mana.cur<CASTLE_FIREBALL.manaCost)
                    sk=castleChooseSkill(rem,pfSta||0,false,m.name);
                else fireballManaBefore=mana.cur;
            }
            // Never submit an unverified / undefined skill (e.g. no stamina
            // attack fits after Fireball was rejected for insufficient mana).
            if(!sk){
                if(castleCfg.damageCap>0 && castleSmallestSafeGap()>0 && rem<castleSmallestSafeGap())return 'cap-close';
                return 'stamina';
            }
            cap=castleTargetCap(x.gameCap||x.cap,m.name);
            if(total>=cap)return 'ok';
            if(castleCfg.damageCap>0){
                // Re-evaluate after asynchronous mana / potion GETs and a live
                // change in the UI; never attack against an obsolete custom cap.
                const freshSkill=castleChooseSkill(cap-total,pfSta||0,sk.k==='FIREBALL'&&!!fireballManaBefore);
                if(!freshSkill){
                    castleSetStatus(`Custom damage cap safety: ${m.name} ${pfFmt(total)}/${pfFmt(cap)} — stopping before excess`,m.instanceId);
                    return 'cap-close';
                }
                sk=freshSkill;
            }

            const before=total;
            const staminaBefore=pfSta;
            const d=await pfHit(m,sk,before);
            if(!d||d.status!=='success'){
                const msg=String(d?.message||d?.error||'');
                // Fireball can be rejected on a particular Castle room.
                // Downgrade ONLY after independent no-damage/no-stamina-spend
                // proof; ambiguous POST outcomes preserve the previous stop.
                if(sk.k==='FIREBALL'&&d&&d.status!=='diagnostic_failure'){
                    const rec=await castleBattleInfo(m).catch(()=>null);
                    const staminaOk=await pfRefreshSta(true);
                    const noEffect=rec&&rec.damage===before&&staminaOk&&pfSta===staminaBefore;
                    if(noEffect){
                        castleFireballDenied.add(castleFireballKey(m));
                        if(castleIsNormalLoc(m))castleFireballDeniedGroups.add(castleFireballGroupKey(m));
                        pfLog('Castle Fireball disabled',`${m.name} #${m.dgmid} | verified no-effect: ${msg.slice(0,150)||d.status}`);
                        castleSetStatus(`Fireball unavailable on ${m.name}; using stamina-only attacks`,m.instanceId);
                        continue;
                    }
                    if(rec&&rec.damage>before){
                        total=rec.damage;
                        castleSetStatus(`Fireball reconciled after server response on ${m.name}`,m.instanceId);
                        continue;
                    }
                    castleSetStatus(`Fireball response uncertain on ${m.name}; stopped safely`,m.instanceId);
                    return'error';
                }
                if(d?._staminaDenied||/not enough stamina|insufficient stamina|no stamina/i.test(msg)){
                    if(!(await castleEnsureStamina(m.instanceId,1)))return'stamina';
                    continue;
                }
                if(/you are dead|player is dead|you're dead/i.test(msg)){
                    if(await castleEnsureHealth(m))continue;
                    return'health';
                }
                if(/dead|slain|invalid/i.test(msg))return'dead';

                // Reconcile once before declaring an attack failure.
                const rec=await castleBattleInfo(m).catch(()=>null);
                if(rec&&rec.damage>before){total=Math.max(total,rec.damage);continue}
                castleSetStatus(`Attack stopped: ${m.name} — ${msg.slice(0,120)||'unverified response'}`,m.instanceId);
                return'error';
            }

            if(d.stamina!==undefined)await pfAcceptServerStamina(d.stamina,`Castle ${m.name} ${sk.label}`);
            const rep=parseIntStrict(d.totaldmgdealt,total);
            const nextTotal=Math.max(before,rep);
            if(rep<before)pfLog('Castle damage monotonic guard',`${m.name} #${m.dgmid} | server/read total ${pfFmt(rep)} < prior ${pfFmt(before)}; prior retained`);
            const hit=Math.max(0,nextTotal-before);
            castleRecordSkill(sk,hit);
            if(sk.k==='FIREBALL'){
                // First real hit is the only authoritative cost calibration.
                // If server data is missing or a concurrent potion changed the
                // balances, stop using this spell on the target; keep combat.
                const manaAfter=await pfPlayerMana(m);
                const staminaVerified=await pfRefreshSta(true);
                const spentMana=manaAfter&&Number.isFinite(fireballManaBefore)
                    ?fireballManaBefore-manaAfter.cur:null;
                const spentSta=staminaVerified&&Number.isFinite(staminaBefore)
                    ?staminaBefore-pfSta:null;
                if(spentMana!==30||spentSta!==200){
                    castleFireballDenied.add(castleFireballKey(m));
                    pfLog('Castle Fireball cost unverified',`${m.name}: observed STA ${spentSta??'?'} (expected 200), MP ${spentMana??'?'} (expected 30). Use existing stamina-only attacks on this target.`);
                }else{
                    pfLog('Castle Fireball cost verified',`${m.name}: 200 STA + 30 MP (game confirmed)`);
                }
            }
            total=nextTotal;
            castleTarget=`${m.name} — ${pfFmt(total)}/${pfFmt(cap)} — ${sk.label}`;
            castleSetStatus(castleTarget,m.instanceId);

            if(total>=cap){
                castleSetStatus(`${castleCfg.damageCap>0?'CUSTOM DAMAGE reached':'MAX LOOT reached'}: ${m.name} ${pfFmt(total)}/${pfFmt(cap)}`,m.instanceId);
                return'ok';
            }
            if(d.hp&&Number(d.hp.value)<=0)return'dead';
            await sleep(PF_DELAY);
        }
        return total>=cap?'ok':'stopped';
    }


    /* v5.0.4: the game refuses dungeon attacks while its own Auto Farm is ON. Each dungeon run
       pauses it and switches it back on afterwards — only if THIS script paused it. */
    const DM_AF_PAUSED_FLAG='dagorath_af_paused_by_dungeon';
    let dmAfResumeTimer=null;
    async function dmReadGameAutoFarm(){
        try{
            const r=await fetch(`${O}/auto_farm_status.php?_=${Date.now()}`,{credentials:'same-origin',cache:'no-store'});
            if(!r.ok)return null;
            const d=await r.json();
            return !!d?.settings?.IS_ENABLED;
        }catch{return null;}
    }
    async function dmSetGameAutoFarm(on){
        try{await fetch(`${O}/auto_farm_actions.php`,{method:'POST',credentials:'same-origin',
            headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'action=toggle&enabled='+(on?1:0)});}catch{}
        for(let i=0;i<4;i++){await sleep(1000);if(await dmReadGameAutoFarm()===!!on)return true;}
        return false;
    }
    async function dmPauseGameAutoFarm(label){
        const on=await dmReadGameAutoFarm();
        if(on!==true){if(localStorage.getItem(DM_AF_PAUSED_FLAG)&&!dmAfResumeTimer)dmResumeGameAutoFarmSoon();return;}
        if(dmAfResumeTimer){clearTimeout(dmAfResumeTimer);dmAfResumeTimer=null;}
        pfLog('Game Auto Farm',`ON — pausing it for ${label} (it blocks dungeon attacks)`);
        if(await dmSetGameAutoFarm(false)){try{localStorage.setItem(DM_AF_PAUSED_FLAG,String(Date.now()))}catch{}pfLog('Game Auto Farm','paused for a dungeon hit — switched back on 15 s after the dungeon scripts go idle');dmResumeGameAutoFarmSoon();}
        else pfLog('Game Auto Farm','could not confirm it is paused — attacks may be refused; turn it off by hand');
    }
    /* v5.0.8: pause lazily — only right before a real damage POST, and at most one status
       check every 30 s. Runs that find nothing to hit leave the game's Auto Farm alone. */
    let dmAfRunLabel='dungeon run',dmAfLastCheck=0;
    async function dmPauseBeforeHit(){
        if(dmAfMode()==='leave'&&!(castleForce||polyPveForce||pfForceRun))return;
        if(Date.now()-dmAfLastCheck<30000)return;
        dmAfLastCheck=Date.now();
        await dmPauseGameAutoFarm(dmAfRunLabel||'dungeon attack');
    }
    /* v5.0.9: Auto Farm mode. 'leave' (default) = never switch the game's Auto Farm off;
       automatic dungeon runs simply wait while it is ON and hit when it is OFF/paused.
       'pause' = v5.0.8 behaviour (switch it off right before a real hit, back on after).
       Manual FORCE runs always pause it, because you asked for that run. */
    const DM_AF_MODE_KEY='dagorath_af_mode_v1';
    const dmAfMode=()=>{try{return localStorage.getItem(DM_AF_MODE_KEY)==='pause'?'pause':'leave'}catch{return'leave'}};
    let dmAfOnCache={at:0,on:null},dmAfWaitLogAt=0;
    async function dmAfOnCached(){
        if(Date.now()-dmAfOnCache.at<20000&&dmAfOnCache.on!==null)return dmAfOnCache.on;
        const on=await dmReadGameAutoFarm();dmAfOnCache={at:Date.now(),on};return on;
    }
    async function dmAfBlocksAutoRun(label){
        if(dmAfMode()!=='leave')return false;
        if((await dmAfOnCached())!==true)return false;
        if(Date.now()-dmAfWaitLogAt>300000){dmAfWaitLogAt=Date.now();pfLog('Game Auto Farm is ON',`${label} waits — Auto Farm is left running (setting: Leave on). Dungeon hits resume when it is off or pauses itself.`);}
        return true;
    }
    window.dmSetAfMode=e=>{e?.stopPropagation();try{localStorage.setItem(DM_AF_MODE_KEY,e.target.value==='pause'?'pause':'leave')}catch{}
        pfLog('Game Auto Farm mode',dmAfMode()==='pause'?'Pause it for dungeon hits':'Leave it on (dungeons wait)');pfUpdate();};
    function dmResumeGameAutoFarmSoon(){
        if(!localStorage.getItem(DM_AF_PAUSED_FLAG))return;
        if(dmAfResumeTimer)clearTimeout(dmAfResumeTimer);
        // Short delay so back-to-back dungeon runs don't flip it on/off in between.
        dmAfResumeTimer=setTimeout(async()=>{
            dmAfResumeTimer=null;
            if(castleBusy||polyPveBusy||pfAutoBusy||pfActive||gribbleActive)return dmResumeGameAutoFarmSoon();
            if(!localStorage.getItem(DM_AF_PAUSED_FLAG))return;
            if(await dmSetGameAutoFarm(true)){dmAfLastCheck=0;try{localStorage.removeItem(DM_AF_PAUSED_FLAG)}catch{}pfLog('Game Auto Farm','switched back on (dungeon runs finished)');}
            else{pfLog('Game Auto Farm','could not confirm it is back on — retrying');dmResumeGameAutoFarmSoon();}
        },15000);
    }
    // A tab reload mid-run must not leave Auto Farm off forever.
    setTimeout(()=>{try{if(localStorage.getItem(DM_AF_PAUSED_FLAG))dmResumeGameAutoFarmSoon();}catch{}},20000);
    async function castleRunInstance(instanceId,{manual=false}={}){
        instanceId=String(instanceId||'');
        if(!instanceId||castleBusy)return false;
        pfLog('Castle run request',`#${instanceId} manual=${manual} | ${pfAutomationBusyDetail()}`);
        const castleTurn=manual?null:dmMayStart('castle');
        if(castleTurn){
            dmNoteWaiting('castle');
            castleSetStatus(`Castle waiting its turn — ${castleTurn==='shadow'?'Shadowbridge':'Cube PvE'} goes first`,instanceId);
            return false;
        }
        if(!manual&&Object.values(shadowCycleActive).some(Boolean)){dmNoteWaiting('castle');castleSetStatus('Castle waiting — Cube PvP/Shadow Army cycle running',instanceId);return false;}
        if(pfActive||gribbleActive||pfAutoBusy||pfPriorityRunning||gribbleRunning||polyPveBusy){
            dmNoteWaiting('castle');
            castleSetStatus(`Castle waiting — another dungeon farmer is active`,instanceId);
            pfLog('Castle blocked by active farmer',`#${instanceId} | ${pfAutomationBusyDetail()}`);
            return false;
        }
        if(!manual&&await dmAfBlocksAutoRun(`Castle #${instanceId}`)){dmClearWait('castle');castleSetStatus('Castle waiting — game Auto Farm is ON (left running)',instanceId);return false;}
        if(castleBusy)return false;
        if(!pfAcquireRunLease(`Castle max loot #${instanceId}`)){
            dmNoteWaiting('castle');
            castleSetStatus(`Castle blocked — mutation lease busy (see LOG)`,instanceId);
            pfLog('Castle lease block',`#${instanceId} | ${pfAutomationBusyDetail()}`);
            return false;
        }

        castleBusy=true;castleCurrentInst=instanceId;castleForce=!!manual;dmNoteStart('castle');
        dmAfRunLabel=`Castle #${instanceId}`;
        if(manual&&(!castleCfg.autoJoin||!castleCfg.autoAttack))pfLog('Castle FORCE run',`#${instanceId} | manual button: joins + attacks this run even though Auto Join/Attack is off`);
        pfSetRefreshResume('castle',instanceId);
        let castleRunOutcome='activity';
        try{
            castleSetStatus(`Castle scan #${instanceId}`,instanceId);
            let mobs=[];
            for(const loc of CASTLE_LOCS){
                mobs.push(...await fetchMonstersFromLocation(instanceId,loc));
                await sleep(80);
            }

            // v4.10.44: normal Castle corpses are deliberately preserved.
            // Automatic loot here could trigger a level-up while stamina is still
            // available, wasting the stamina refill. Only the centralized
            // stamina-0 corpse recovery may auto-claim them.
            const reservedCastleCorpses=mobs.filter(x=>x.category==='DEAD_LOOTABLE').length;
            if(reservedCastleCorpses>0){
                pfLog('Castle corpse reserve',`#${instanceId} | ${reservedCastleCorpses} joined normal corpse(s) preserved for stamina-0 level recovery`);
            }

            const aliveNormalsBefore=castleAliveNormalMobs(mobs);
            const aliveBossBefore=mobs.filter(x=>castleIsBossLoc(x)&&!x.isDead&&x.dgmid);
            if(aliveNormalsBefore.length){
                await castleJoinAll(instanceId,aliveNormalsBefore);
                if(aliveBossBefore.length){
                    pfLog('Castle boss gate',`#${instanceId} | boss join deferred: ${aliveNormalsBefore.length} normal mob(s) still alive in locs 6-9`);
                }
            }else{
                await castleJoinAll(instanceId,aliveBossBefore);
            }

            if(!castleWantAttack()){
                castleSetStatus(castleCfg.autoJoin?'Auto Join complete — Auto Attack OFF':'Castle armed — Join/Attack OFF',instanceId);
                return 'activity';
            }

            // Re-read locations after the join pass so joined flags are authoritative.
            mobs=[];
            for(const loc of CASTLE_LOCS){
                mobs.push(...await fetchMonstersFromLocation(instanceId,loc));
                await sleep(60);
            }

            let safety=0;
            while(castleWantAttack()&&pfRunLeaseOwned()&&safety++<20){
                if(!manual && pfHigherPriorityReady('castle')){
                    castleRunOutcome='blocked';
                    castleSetStatus('Castle yielding to higher-priority automatic combat',instanceId);
                    break;
                }
                const aliveNormals=castleAliveNormalMobs(mobs);
                const planSource=aliveNormals.length ? mobs.filter(castleIsNormalLoc) : mobs;
                const plan=await castleBuildPlan(instanceId,planSource);
                if(!plan.length){
                    castleRunOutcome='idle';
if(aliveNormals.length){
                        castleSetStatus(
                            `Castle waiting — ${aliveNormals.length} normal mob(s) alive; ${castleCfg.damageCap>0?'custom personal damage targets reached/safe-close':'visible loot caps complete'}; boss remains locked`,
                            instanceId
                        );
                        pfLog(
                            'Castle boss gate',
                            `#${instanceId} | ${aliveNormals.length} normal mob(s) alive; no personal target below cap. Boss join suppressed until all normal mobs are dead.`
                        );
                    }else{
                        castleSetStatus(`Castle ${castleCfg.damageCap>0?'uniform damage cap':'max-loot'} complete/waiting — no alive target below safe cap`,instanceId);
                    }
                    break;
                }
                castleRunOutcome='activity';
                const x=plan[0];
                const result=await castleAttackTarget(x);
                if(result==='shadow-priority'){
                    castleRunOutcome='blocked';
                    castleSetStatus(`Castle yielded — Shadowbridge #${pfShadowPreempt.instanceId} starts first`,instanceId);
                    break;
                }
                if(result==='stamina'&&Date.now()<Number(dmDry['castle:'+instanceId]||0)){castleRunOutcome='idle';break;}   // v5.1.3: resting — step aside, keep the clear status
                if(result==='stamina'||result==='health'||result==='error'){
                    castleRunOutcome='blocked';
                    castleSetStatus(`Castle paused: ${result} — will retry while AUTO remains ON`,instanceId);
                    break;
                }

                // Refresh after each target; another player may have killed or
                // spawned/changed a monster while this target was being finished.
                mobs=[];
                for(const loc of CASTLE_LOCS){
                    mobs.push(...await fetchMonstersFromLocation(instanceId,loc));
                    await sleep(50);
                }
            }

            // Do not auto-loot newly dead Castle mobs. Their EXP is reserved for
            // the centralized stamina-0 corpse recovery path.
            return castleRunOutcome;
        }catch(e){
            castleSetStatus(`Castle error: ${e?.message||e}`,instanceId);
            return 'error';
        }finally{
            castleBusy=false;castleForce=false;dmResumeGameAutoFarmSoon();
            pfReleaseRunLease();
            if(!pfPageUnloading)pfClearRefreshResume('castle',instanceId);
            if(pfShadowPriorityWaiting())setTimeout(()=>{try{pfWatchShadowbridgeOpen()}catch{}},30);
            setTimeout(()=>window.scanMobs?.(),1000);
        }
    }

    async function castleWatcher(){
        if(castleBusy||(!castleCfg.autoJoin&&!castleCfg.autoAttack))return;
        if(pfHigherPriorityReady('castle')||pfActive||gribbleActive||pfAutoBusy||pfPriorityRunning||gribbleRunning||polyPveBusy){
            if(dmHasOpen('hard'))dmNoteWaiting('castle'); // v5.0.5: queue for the next turn
            return;
        }
        if(Date.now()<castleNextWatchAt)return;
        // Cube is higher than Castle: make one bounded Cube watcher pass
        // before trying Castle, but do not reserve the queue for an idle Cube.
        if((polyPveCfg.autoJoin||polyPveCfg.autoAttack)&&Date.now()-pfCubeWatchCheckedAt>12000){
            pfCubeWatchCheckedAt=Date.now();
            await polyPveWatcher();
            if(polyPveBusy||pfHigherPriorityReady('castle'))return;
        }
        let sawIdle=false,sawActivity=false,sawOther=false;
        try{
            const ids=await fetchDungeonIds();
            if(!(ids.active.hard||[]).length)dmClearWait('castle');
            for(const id of ids.active.hard||[]){
                if(castleBusy)break;
                const outcome=await castleRunInstance(id);
                if(outcome==='idle')sawIdle=true;
                else if(outcome==='activity'){sawActivity=true;dmNoteBusyWork('castle');}
                else sawOther=true;
            }
            if(sawIdle&&!sawActivity)dmNoteIdle('castle');   // v5.1.2: nothing to do → don't hold the queue
            if(sawActivity){if(castleCfg.autoAttack)pfCastleActivityAt=Date.now();castleScheduleWatcher('activity');}
            else if(sawIdle)castleScheduleWatcher('idle');
            else castleScheduleWatcher(sawOther?'other':'idle');
        }catch(e){
            castleScheduleWatcher('error');
            pfLog('Castle watcher',e?.message||String(e));
        }
    }

    window.castleSetAutoJoin=function(event){
        event?.stopPropagation?.();
        castleCfg.autoJoin=!!event.target.checked;castleSaveCfg();
        castleSetStatus(`Auto Join ${castleCfg.autoJoin?'ON':'OFF'}`,event.target.dataset.instanceId||castleCurrentInst);
        if(castleCfg.autoJoin){castleResetWatchBackoff('Auto Join enabled');setTimeout(castleWatcher,50);}
    };
    window.castleSetAutoAttack=function(event){
        event?.stopPropagation?.();
        castleCfg.autoAttack=!!event.target.checked;castleSaveCfg();
        castleSetStatus(`Auto Attack ${castleCfg.autoAttack?'ON':'OFF'}${castleCfg.autoJoin?'':' — will attack JOINED targets only'}`,event.target.dataset.instanceId||castleCurrentInst);
        if(castleCfg.autoAttack){castleResetWatchBackoff('Auto Attack enabled');setTimeout(castleWatcher,50);}
    };
    window.castleSetAutoLoot=function(event){
        event?.stopPropagation?.();castleCfg.autoLoot=false;castleSaveCfg();pfLog('Castle Auto Loot','ignored — corpses are reserved for stamina recovery; use manual Claim Loot if desired');
    };
    window.castleSetDamageCap=function(event){
        event?.stopPropagation?.();
        const value=castleParseDamageCap(event?.target?.value);
        if(value===null){
            if(event?.target)event.target.value=castleDamageCapLabel(castleCfg.damageCap);
            castleSetStatus('Invalid Castle damage limit. Use AUTO, 500M, 2B, 5B or an integer up to 1T.',event?.target?.dataset?.instanceId||castleCurrentInst);
            return;
        }
        castleCfg.damageCap=value;
        castleSaveCfg();
        document.querySelectorAll('.castle-damage-cap').forEach(el=>{
            el.value=castleDamageCapLabel(value);
        });
        document.querySelectorAll('.castle-auto-title').forEach(el=>{el.textContent=castlePanelTitle()});
        castleSetStatus(`Damage per monster: ${value?pfFmt(value):'AUTO (game DMG req)'}`,event.target.dataset.instanceId||castleCurrentInst);
        castleResetWatchBackoff('damage-per-monster cap changed');
        if(castleCfg.autoAttack&&!castleBusy)setTimeout(castleWatcher,50);
    };
    // The same setting is also applied to Castle automation in other tabs
    // before their next attack; a userscript-local variable alone is not
    // synchronised by localStorage.setItem().
    window.addEventListener('storage',event=>{
        if(event.key!==CASTLE_CFG_KEY||!event.newValue)return;
        try{
            const incoming=JSON.parse(event.newValue);
            const next=castleParseDamageCap(incoming?.damageCap===undefined?'AUTO':incoming.damageCap);
            if(next===null||next===castleCfg.damageCap)return;
            castleCfg.damageCap=next;
            document.querySelectorAll('.castle-damage-cap').forEach(el=>{el.value=castleDamageCapLabel(next)});
            document.querySelectorAll('.castle-auto-title').forEach(el=>{el.textContent=castlePanelTitle()});
            pfLog('Castle damage cap synchronised across tabs',next?pfFmt(next):'AUTO');
        }catch(_){/* Do not overwrite valid settings on malformed storage. */}
    });
    window.castleSetUseSmall=function(event){event?.stopPropagation?.();castleCfg.useSmall=false;castleSaveCfg();};
    window.castleSetMaxSmall=function(event){event?.stopPropagation?.();castleCfg.maxSmall=Math.max(0,Math.min(100,parseInt(event.target.value)||0));castleSaveCfg();};
    window.castleSetMaxHealth=function(event){event?.stopPropagation?.();castleCfg.maxHealth=Math.max(0,Math.min(100,parseInt(event.target.value)||0));castleSaveCfg();};
    window.castleSetUseLarge=function(event){
        event?.stopPropagation?.();castleCfg.useLarge=!!event.target.checked;castleSaveCfg();
    };
    window.castleSetUseFull=function(event){
        event?.stopPropagation?.();castleCfg.useFull=false;castleSaveCfg();
    };
    window.castleSetMaxLarge=function(event){
        event?.stopPropagation?.();castleCfg.maxLarge=Math.max(0,parseInt(event.target.value)||0);castleSaveCfg();
    };
    window.castleSetMaxFull=function(event){
        event?.stopPropagation?.();castleCfg.maxFull=Math.max(0,parseInt(event.target.value)||0);castleSaveCfg();
    };
    window.castleSetHeal=function(event){
        event?.stopPropagation?.();castleCfg.autoHealMode=['off','dead','10','25'].includes(event.target.value)?event.target.value:'off';castleSaveCfg();
    };
    window.castleRunNow=function(event,instanceId){
        event?.stopPropagation?.();
        castleResetWatchBackoff('manual RUN CASTLE',true);
        dmStopFinisher(`Castle #${instanceId} FORCE FARM`);dmProgressKick(instanceId);
        pfLog('RUN CASTLE clicked',`#${instanceId} | ${pfAutomationBusyDetail()}`);
        castleRunInstance(instanceId,{manual:true}).then(outcome=>castleScheduleWatcher(outcome||'other'));
    };
    window.castleSetAutoReset=function(event){event?.stopPropagation?.();castleCfg.autoResetPots=!!event.target.checked;castleSaveCfg();pfLog('Castle potions',`Auto-reset ${castleCfg.autoResetPots?'ON':'OFF'}`);};
    window.castleResetPots=function(event,instanceId){
        event?.stopPropagation?.();if(castleBusy||polyPveBusy||pfActive||pfAutoBusy){castleSetStatus('Cannot reset potion counters while combat automation is running',instanceId);return;}if(!confirm('Reset potion usage for this Castle instance? Only do this after verifying inventory and stamina.'))return;castleLedgerSet(instanceId,{small:0,large:0,full:0,health:0,blocked:false});castleSetStatus(`Potion ledger reset for #${instanceId}`,instanceId);window.scanMobs?.();
    };

    dmWT.interval(castleWatcher,CASTLE_WATCH_TICK);   // v5.1.2: not slowed in background tabs
    // Fast refresh bootstrap below starts enabled Castle automation; interval remains fallback.


    // =========================================================================
    // Polyhedral Crucible PvE — dynamic phase / maximum visible loot automation
    // =========================================================================
    function polyPveSetStatus(msg,instanceId=polyPveCurrentInst,locId=polyPveCurrentLoc){
        polyPveLast=String(msg||'');
        if(instanceId)polyPveCurrentInst=String(instanceId);
        if(locId!=null)polyPveCurrentLoc=Number(locId)||locId;
        pfLog('Cube PvE',`${instanceId?'#'+instanceId+' | ':''}${locId?'loc '+locId+' | ':''}${polyPveLast}`);
        document.querySelectorAll('.poly-pve-auto-state').forEach(el=>{
            const mine=!instanceId||el.dataset.instanceId===String(instanceId);
            if(mine)el.textContent=polyPveLast;
        });
    }

    const POLY_PVE_INACCESSIBLE_BACKOFF_MS=60000;
    const polyPveLocBackoff=new Map();
    const polyPveStateSignatureByInstance=new Map();

    function polyPveLocBackoffKey(instanceId,locId){return `${instanceId}:${locId}`;}
    function polyPveClearLocBackoff(instanceId,reason=''){
        const prefix=`${instanceId}:`;
        let cleared=0;
        for(const key of [...polyPveLocBackoff.keys()]){
            if(key.startsWith(prefix)){polyPveLocBackoff.delete(key);cleared++;}
        }
        if(cleared&&reason)pfLog('Cube PvE loc backoff reset',`#${instanceId} | ${reason} | ${cleared} cached inaccessible loc(s) released`);
    }
    function polyPveStateSignature(nodes,stateError=''){
        const nodeSig=(nodes||[]).map(n=>`${Number(n?.linked_location_id)||0}:${n?.is_cleared?'1':'0'}`).join('|');
        return `${nodeSig}|${stateError||''}`;
    }
    async function polyPveFetchLocation(instanceId,locId){
        const key=polyPveLocBackoffKey(instanceId,locId);
        const cached=polyPveLocBackoff.get(key);
        const now=Date.now();
        if(cached?.until>now)return [];

        const url=`${URLS.loc}?instance_id=${encodeURIComponent(instanceId)}&location_id=${encodeURIComponent(locId)}`;
        try{
            const r=await dgFetch(url,{method:'GET'});
            if(!r.ok){
                if([400,403,404].includes(r.status)){
                    const until=Date.now()+POLY_PVE_INACCESSIBLE_BACKOFF_MS;
                    polyPveLocBackoff.set(key,{status:r.status,until});
                    pfLog(
                        'Cube PvE loc backoff',
                        `#${instanceId} loc ${locId} HTTP ${r.status}; skipping repeated probes for ${Math.round(POLY_PVE_INACCESSIBLE_BACKOFF_MS/1000)}s unless Cube STATE changes`
                    );
                    return [];
                }
                throw new Error(`HTTP ${r.status}`);
            }
            polyPveLocBackoff.delete(key);
            const html=await r.text();
            return parseMonstersFromLocationDoc(parseDoc(html),instanceId,locId);
        }catch(e){
            pfLog('Cube PvE loc probe error',`#${instanceId} loc ${locId} | ${e?.message||e}`);
            return [];
        }
    }

    async function fetchPolyPveState(instanceId){
        let state=null,nodes=[],stateError='';
        try{
            const html=await getHTML(`${O}/guild_dungeon_cube.php?instance_id=${encodeURIComponent(instanceId)}&_pve=${Date.now()}`);
            const match=html.match(/const\s+STATE\s*=\s*(\{[\s\S]*?\})\s*;(?:\s*\n|\s*<\/script>)/i);
            if(match){
                state=JSON.parse(match[1]);
                nodes=Array.isArray(state.nodes)?state.nodes.filter(n=>Number(n?.linked_location_id)>0):[];
                nodes.sort((a,b)=>Number(a.linked_location_id)-Number(b.linked_location_id));
            }else{
                stateError='Cube STATE not found';
            }
        }catch(e){
            stateError=String(e?.message||e);
        }

        const stateSig=polyPveStateSignature(nodes,stateError);
        const prevStateSig=polyPveStateSignatureByInstance.get(String(instanceId));
        if(prevStateSig!==undefined&&prevStateSig!==stateSig){
            polyPveClearLocBackoff(instanceId,`Cube STATE changed ${prevStateSig||'(empty)'} -> ${stateSig||'(empty)'}`);
        }
        polyPveStateSignatureByInstance.set(String(instanceId),stateSig);

        // Do NOT infer PvE accessibility from PvP node state. In live data the
        // Cube STATE can report nodes as "open"/uncleared while later PvE rooms
        // (e.g. Crown Lens / loc 13) are already directly accessible.
        //
        // The authoritative test for automation is therefore the location page:
        // probe 11,12,13,14 and include every room that currently exposes monster
        // cards. Empty/inaccessible rooms are harmlessly ignored until they expose
        // cards on a later watcher pass.
        const present=[];
        const counts={};
        for(const loc of POLY_LOCS){
            const mobs=await polyPveFetchLocation(instanceId,loc);
            counts[loc]=Array.isArray(mobs)?mobs.length:0;
            if(Array.isArray(mobs)&&mobs.length)present.push(loc);
            await sleep(35);
        }

        const clean=[...new Set(present.map(Number).filter(Number.isFinite))].sort((a,b)=>a-b);
        const currentLoc=clean.length?clean[clean.length-1]:null;
        const nodeText=nodes.length
            ? nodes.map(n=>`${n.linked_location_id}:${n.is_cleared?'cleared':'open'}`).join(', ')
            : 'unavailable';

        pfLog(
            'Cube PvE direct probe',
            `#${instanceId} | loc cards ${POLY_LOCS.map(l=>`${l}:${counts[l]||0}`).join(', ')} | actionable locs ${clean.join(',')||'none'} | PvP STATE ${nodeText}${stateError?' | STATE '+stateError:''}`
        );

        return{
            ok:clean.length>0,
            state,
            nodes,
            unlockedLocs:clean,
            currentLoc,
            allCleared:false,
            pvpNodesAllCleared:nodes.length>0&&nodes.every(n=>!!n.is_cleared),
            stateError
        };
    }

    function polyPveEstSkill(sk){
        const exact=polyPveObs[sk.k];
        return exact??(polyPveSlash?polyPveSlash*sk.m:null);
    }
    function polyPveRecordSkill(sk,delta){
        if(!(delta>0)||!(sk?.cost>0))return;
        if(polyPveObs[sk.k]==null||delta<polyPveObs[sk.k])polyPveObs[sk.k]=delta;
        const normalized=delta/Math.max(1,sk.m||1);
        if(normalized>0&&(polyPveSlash==null||normalized<polyPveSlash)){
            polyPveSlash=normalized;
            polyPveObs.SLASH=normalized;
        }
    }
    function polyPveChooseSkill(remaining,stamina,name=''){
        const available=dmAttackList(name,CASTLE_ATTACKS).filter(s=>Number(stamina)>=s.cost);
        if(!available.length)return null;
        // Dynamic PvE caps can be small (10M-40M in observed early phases), so
        // calibrate with one Slash before large attacks to reduce overkill.
        if(!(polyPveSlash>0))return available[available.length-1];
        for(const sk of available){
            const est=polyPveEstSkill(sk);
            if(est&&est<=remaining)return sk;
        }
        return available[available.length-1];
    }

    async function polyPveBattleInfo(m){
        const h=await getHTML(`${URLS.battle}?dgmid=${encodeURIComponent(m.dgmid)}&instance_id=${encodeURIComponent(m.instanceId)}&_polypve=${Date.now()}`);
        const d=parseDoc(h);
        const text=((d.body?.innerText||d.body?.textContent||'')+'').replace(/\u00a0/g,' ');
        const damage=parseIntStrict(d.getElementById('yourDamageValue')?.textContent);
        const reqs=[];
        // v4.10.81: also accept "Damage required: 1,000,000" style wording.
        for(const mm of text.matchAll(/(?:DMG|Damage)\s*req(?:uired|uirement)?\s*:?\s*([0-9][0-9,]*)/ig)){
            const n=parseIntStrict(mm[1]);if(n>0)reqs.push(n);
        }
        // No fixed fallback here: this PvE has sequential phases and unknown future
        // monsters. If the loot thresholds cannot be read, fail closed rather than
        // guessing an amount and wasting stamina.
        const cap=reqs.length?Math.max(...reqs):0;
        const joined=!/you haven(?:'|’)t joined this battle yet|you have not joined this battle yet|not in battle/i.test(text);
        const dead=/monster is dead|has been slain|monster has been slain/i.test(text)
            ||/HP\s*0\s*\/\s*[0-9,]+/i.test(text);
        return{damage,cap,joined,dead,reqs,text};
    }

    async function polyPveUsePotion(kind,instanceId){
        if(pfYieldToShadowbridge(`Cube PvE ${kind} potion`))return{ok:false,reason:'shadow-priority'};
        let led=polyPveLedger(instanceId);
        // v5.0.5: an unverified potion (usually a slow stamina read) no longer freezes the dungeon
        // until a manual reset. After 60s the hold lifts; the potion was already counted against
        // the Large limit, so total use can never exceed that limit.
        if(led.blocked&&Date.now()-Number(led.blockedAt||0)>60000){
            polyPveLedgerSet(instanceId,{blocked:false});led=polyPveLedger(instanceId);
            pfLog('Cube PvE potion hold lifted',`#${instanceId} | previous potion unverified for 60s+ — continuing (counted ${Number(led.large||0)} against the Large limit)`);
        }
        if(led.blocked)return{ok:false,reason:'safety-block'};
        const opt=kind==='large'?['useLarge','maxLarge']:null;
        if(!opt)return{ok:false,reason:'invalid-kind'};
        const used=Number(led[kind]||0);
        const combined=Number(led.small||0)+Number(led.large||0)+Number(led.full||0)+Number(led.health||0);
        if(polyPveCfg.autoResetPots&&polyPveCfg[opt[0]]&&kind==='large'&&used>=polyPveCfg[opt[1]]&&polyPveCfg[opt[1]]>0){   // v5.1.4: auto-reset → next batch
            polyPveLedgerSet(instanceId,{small:0,large:0,full:0});led=polyPveLedger(instanceId);
            pfLog('Cube PvE potions auto-reset',`#${instanceId} | Large budget used (${used}/${polyPveCfg[opt[1]]}) — starting a new batch of ${polyPveCfg[opt[1]]}`);
            return polyPveUsePotion(kind,instanceId);
        }
        if(!polyPveCfg[opt[0]]||used>=polyPveCfg[opt[1]]||combined>=100)return{ok:false,reason:'budget'};
        const invId=await pfItemId(kind+' stamina potion');
        if(!invId){polyPveSetStatus(`${kind} Stamina Potion unavailable`,instanceId);return{ok:false,reason:'unavailable'};}
        if(!(await pfRefreshSta(true)))return{ok:false,reason:'stamina-unreadable'};
        const before=pfSta;
        // Reserve the per-instance count BEFORE mutation so reloads cannot replenish the allowance.
        polyPveLedgerSet(instanceId,{[kind]:used+1,blocked:true,blockedAt:Date.now()});
        let r,raw;
        try{
            r=await postForm(URLS.useItem,{inv_id:invId,qty:1});
            raw=(await r.text()).replace(/\s+/g,' ').slice(0,700);
        }catch(e){polyPveSetStatus(`SAFETY STOP: ${kind} potion request uncertain: ${e?.message||e}`,instanceId);return{ok:false,reason:'unverified'};}
        if(!r.ok||pfItemFailed(raw)){
            // Keep the reserved count, but explicit refusal permits other kinds to proceed.
            polyPveLedgerSet(instanceId,{blocked:false});
            polyPveSetStatus(`${kind} potion rejected — ${raw.slice(0,120)}`,instanceId);
            return{ok:false,reason:'rejected'};
        }
        for(const waitMs of [700,1100,1700]){
            await sleep(waitMs);
            await pfRefreshSta(true);
            if(Number.isFinite(before)&&Number.isFinite(pfSta)&&pfSta>before){
                polyPveLedgerSet(instanceId,{blocked:false});
                polyPveSetStatus(`${kind} potion verified ${before}→${pfSta} (${used+1}/${polyPveCfg[opt[1]]})`,instanceId);
                return{ok:true,reason:'verified'};
            }
        }
        polyPveSetStatus(`SAFETY STOP: ${kind} potion not verified (${before??'?'}→${pfSta??'?'}). Review inventory/stamina before a manual reset.`,instanceId);
        return{ok:false,reason:'unverified'};
    }

    async function polyPveEnsureStamina(instanceId,cost=1){
        if(!(await pfRefreshSta(true)))return false;
        if((pfSta||0)>=cost)return true;
        {   // v5.1.3: resting after a failed recovery — unless budget was raised/reset
            const led=polyPveLedger(instanceId),left=polyPveCfg.useLarge?(polyPveCfg.autoResetPots?Number(polyPveCfg.maxLarge||0):Math.max(0,Number(polyPveCfg.maxLarge||0)-Number(led.large||0))):0;
            if(Date.now()<Number(dmDry['polyPve:'+instanceId]||0)&&!left)return false;
            if(left)delete dmDry['polyPve:'+instanceId];
        }

        // Same stamina hierarchy as Shadowbridge/Priority and Castle:
        // current stamina -> verified normal Wave corpses -> normal guild-dungeon fallback
        // -> authorised Large potions.
        // Boss corpses never enter the recovery candidate pool.
        if((pfSta||0)>0&&cost>1)return true;

        // v5.0.5: Large potions FIRST (if "Large" is ticked, up to its number) — straight away;
        // the slow corpse level-up routine is only the fallback once the budget is used.
        for(let i=0;i<101;i++){
            const r=await polyPveUsePotion('large',instanceId);
            if(!r.ok)break;
            await pfRefreshSta(true);
            if((pfSta||0)>=cost)return true;
        }
        pfLog('Cube PvE stamina recovery',`#${instanceId} | stamina ${pfSta??'?'} < ${cost} | Large budget used/off — trying corpses`);
        const corpseRecovered=await pfTryCorpseLevelBeforeFsp(`Cube PvE #${instanceId}`,true);
        if(pfCorpseYieldedToShadow)return false;
        if(corpseRecovered){
            if(!(await pfRefreshSta(true)))return false;
            if((pfSta||0)>=cost){
                pfLog('Cube PvE stamina recovered from corpses',`#${instanceId} | stamina ${pfSta}/${pfMaxSta} | no potion used`);
                return true;
            }
        }
        if(pfCorpseScanUncertain){
            pfLog('Cube PvE stamina safety stop',`#${instanceId} | corpse mutation state uncertain; no stamina potion sent`);
            return false;
        }

        // Large is the only authorised stamina potion; never fall back to Small or Full.
        for(const kind of ['large']){
            const r=await polyPveUsePotion(kind,instanceId);
            if(r.ok){
                await pfRefreshSta(true);
                if((pfSta||0)>=cost)return true;
            }
            if(['unverified','safety-block','shadow-priority','stamina-unreadable'].includes(r.reason))return false;
        }
        if((pfSta||0)>=cost)return true;
        {   // v5.1.3
            const led=polyPveLedger(instanceId);
            dmDry['polyPve:'+instanceId]=Date.now()+DM_DRY_MS;
            const why=polyPveCfg.useLarge?`Large budget used (${Number(led.large||0)}/${polyPveCfg.maxLarge})`:'Large potions off';
            polyPveSetStatus(`Out of stamina — ${why}, no corpse to level from. Resting 10 min (raise Large or Reset PvE pots to continue now)`,instanceId);
            pfLog('Cube PvE out of stamina',`#${instanceId} | ${why} | corpses gave nothing | next check in 10 min`);
        }
        return false;
    }

    async function polyPveEnsureHealth(m){
        if(polyPveCfg.autoHealMode==='off')return true;
        const hp=await pfPlayerHp(m);
        const threshold=polyPveCfg.autoHealMode==='25'?25:polyPveCfg.autoHealMode==='10'?10:0;
        const needsHeal=!!hp&&(hp.cur<=0||(threshold>0&&hp.max>0&&hp.cur/hp.max*100<=threshold));
        if(!needsHeal)return true;
        const led=polyPveLedger(m.instanceId);
        if(led.health>=polyPveCfg.maxHealth || led.health+led.small+led.large+led.full>=100){
            polyPveSetStatus(`Health Potion budget reached (${led.health}/${polyPveCfg.maxHealth})`,m.instanceId);
            return false;
        }
        // Reserve before the click. Count remains spent if the game's response is uncertain.
        polyPveLedgerSet(m.instanceId,{health:led.health+1});
        const old=pfCfg.autoHealMode;
        try{
            pfCfg.autoHealMode=polyPveCfg.autoHealMode;
            return await pfEnsureHealth(m);
        }finally{pfCfg.autoHealMode=old;}
    }

    async function polyPveLootOne(m){
        if(pfYieldToShadowbridge(`Cube PvE loot ${m.name}`))return false;
        const r=await lootMonster(m.instanceId,m.dgmid);
        if(r?.status!=='success')return false;
        resetManualLootBatch();
        addManualLootResult(r);
        renderDmInventory();
        polyPveSetStatus(`Loot claimed: ${m.name}`,m.instanceId,m.locId);
        return true;
    }

    async function polyPveScanLocs(instanceId,locs){
        const mobs=[];
        for(const loc of [...new Set((locs||[]).map(Number).filter(Number.isFinite))]){
            mobs.push(...await polyPveFetchLocation(instanceId,loc));
            await sleep(45);
        }
        return mobs;
    }

    async function polyPveJoinAll(instanceId,mobs,locId){
        const eligible=(mobs||[]).filter(m=>!m.isDead&&!m.isJoined&&m.dgmid);
        if(!polyPveWantJoin()){
            if(eligible.length)pfLog('Cube PvE join skipped',`#${instanceId} | Auto Join OFF | ${eligible.length} alive unjoined mob(s) left untouched`);
            return{attempted:0,joined:0,failed:0,skipped:eligible.length,autoJoin:false};
        }
        let attempted=0,joined=0,failed=0;
        for(const m of eligible){
            if(!pfRunLeaseOwned())break;
            if(pfYieldToShadowbridge(`Cube PvE join pass #${instanceId} loc ${locId||m.locId}`))break;
            attempted++;
            polyPveTarget=`Join ${m.name}`;
            polyPveSetStatus(polyPveTarget,instanceId,locId||m.locId);
            const ok=await pfJoin(m);
            if(ok){joined++;m.isJoined=true;}
            else failed++;
            await sleep(180);
        }
        pfLog('Cube PvE join summary',`#${instanceId} | candidates ${eligible.length} | attempted ${attempted} | joined ${joined} | failed ${failed}`);
        return{attempted,joined,failed,skipped:Math.max(0,eligible.length-attempted),autoJoin:true};
    }

    async function polyPveBuildPlan(instanceId,mobs){
        const plan=[];
        let unjoinedSkipped=0,capUnreadable=0;
        for(const m of mobs){
            if(m.isDead||!m.dgmid)continue;
            if(dmMonsterDisabled(m.name,'Cube PvE'))continue;
            if(!m.isJoined){
                if(!polyPveWantJoin()){unjoinedSkipped++;pfLog('Cube PvE skip',`${m.name} #${m.dgmid} | not joined and Cube Auto Join is OFF`);continue;}
                if(pfYieldToShadowbridge(`Cube PvE plan/join ${m.name}`))return plan;
                if(!(await pfJoin(m)))continue;
            }
            const info=await polyPveBattleInfo(m);
            m.isJoined=info.joined||m.isJoined;
            if(info.dead){pfLog('Cube PvE skip',`${m.name} #${m.dgmid} | already dead`);continue;}
            dmRecordSeen(m.name,'cube',info.cap);
            // v4.10.81: your own target (⚙️ DMG tab) is used first; the game's DMG req otherwise.
            const cap=dmCustomCap(m.name)||dmDefaultCap(m.name)||info.cap;
            if(!(cap>0)){
                capUnreadable++;
                polyPveSetStatus(`Loot cap unreadable — preserving stamina: ${m.name}`,instanceId,m.locId);
                pfLog('Cube PvE skip',`${m.name} #${m.dgmid} | no "DMG req" on its battle page and no target set in ⚙️ Settings — set one there to farm it`);
                continue;
            }
            const damage=info.damage||0;
            if(damage<cap)plan.push({mob:m,cap,damage,remaining:Math.max(0,cap-damage)});
            else pfLog('Cube PvE skip',`${m.name} #${m.dgmid} | target already reached ${pfFmt(damage)}/${pfFmt(cap)}`);
            await sleep(70);
        }
        // Finish partial personal progress first, then the closest cap. This reduces
        // loss when guildmates are simultaneously killing the phase.
        plan.sort((a,b)=>{
            const ap=a.damage>0?1:0,bp=b.damage>0?1:0;
            return bp-ap||a.remaining-b.remaining||String(a.mob.name).localeCompare(String(b.mob.name));
        });
        plan.unjoinedSkipped=unjoinedSkipped;
        plan.capUnreadable=capUnreadable;
        return plan;
    }

    async function polyPveAttackTarget(x){
        const m=x.mob,cap=x.cap;
        if(!m.isJoined){
            if(!polyPveWantJoin())return'not-joined';
            if(!(await pfJoin(m)))return'join';
        }
        let total=await fetchBossDamageWithFloor(m.instanceId,m.dgmid,x.damage||0,`Cube PvE ${m.name}`);
        polyPveTarget=`${m.name} — ${pfFmt(total)}/${pfFmt(cap)}`;
        polyPveSetStatus(polyPveTarget,m.instanceId,m.locId);

        // BuildPlan reads many battle pages. Refresh server stamina immediately
        // before the first mutation so a stale top-bar value cannot cause a
        // pointless "Not enough stamina" attack POST.
        if(total<cap && !(await pfRefreshSta(true))){
            polyPveSetStatus(`Stamina unreadable before first hit — ${m.name}`,m.instanceId,m.locId);
            return'stamina';
        }

        while(polyPveWantAttack()&&pfRunLeaseOwned()&&total<cap){
            if(pfYieldToShadowbridge(`Cube PvE attack ${m.name}`)){
                polyPveSetStatus(`Cube PvE yielding to Shadowbridge #${pfShadowPreempt.instanceId}`,m.instanceId,m.locId);
                return'shadow-priority';
            }
            if(!(await polyPveEnsureHealth(m))){
                polyPveSetStatus(`Health stop: ${m.name}`,m.instanceId,m.locId);
                return'health';
            }
            if(pfSta==null&&!(await pfRefreshSta(true)))return'stamina';
            const rem=cap-total;
            let sk=polyPveChooseSkill(rem,pfSta||0,m.name);

            if(!sk){
                if(!(await polyPveEnsureStamina(m.instanceId,1))){
                    polyPveSetStatus(`Waiting for stamina/potion budget — ${m.name}`,m.instanceId,m.locId);
                    return'stamina';
                }
                sk=polyPveChooseSkill(rem,pfSta||0,m.name);
                if(!sk)return'stamina';
            }

            const before=total;
            const d=await pfHit(m,sk,before);
            if(!d||d.status!=='success'){
                const msg=String(d?.message||d?.error||'');
                if(d?._staminaDenied||/not enough stamina|insufficient stamina|no stamina/i.test(msg)){
                    if(!(await polyPveEnsureStamina(m.instanceId,1)))return'stamina';
                    continue;
                }
                if(/you are dead|player is dead|you're dead/i.test(msg)){
                    if(await polyPveEnsureHealth(m))continue;
                    return'health';
                }
                if(/dead|slain|invalid/i.test(msg))return'dead';

                const rec=await polyPveBattleInfo(m).catch(()=>null);
                if(rec&&rec.damage>before){total=Math.max(total,rec.damage);continue}
                polyPveSetStatus(`Attack stopped: ${m.name} — ${msg.slice(0,120)||'unverified response'}`,m.instanceId,m.locId);
                return'error';
            }

            if(d.stamina!==undefined)await pfAcceptServerStamina(d.stamina,`Cube PvE ${m.name} ${sk.label}`);
            const rep=parseIntStrict(d.totaldmgdealt,total);
            const nextTotal=Math.max(before,rep);
            if(rep<before)pfLog('Cube PvE damage monotonic guard',`${m.name} #${m.dgmid} | server/read total ${pfFmt(rep)} < prior ${pfFmt(before)}; prior retained`);
            const hit=Math.max(0,nextTotal-before);
            polyPveRecordSkill(sk,hit);
            total=nextTotal;
            polyPveTarget=`${m.name} — ${pfFmt(total)}/${pfFmt(cap)} — ${sk.label}`;
            polyPveSetStatus(polyPveTarget,m.instanceId,m.locId);

            if(total>=cap){
                polyPveSetStatus(`MAX LOOT reached: ${m.name} ${pfFmt(total)}/${pfFmt(cap)}`,m.instanceId,m.locId);
                return'ok';
            }
            if(d.hp&&Number(d.hp.value)<=0)return'dead';
            await sleep(PF_DELAY);
        }
        return total>=cap?'ok':'stopped';
}

    async function polyPveRunInstance(instanceId,{manual=false}={}){
        instanceId=String(instanceId||'');
        if(!instanceId||polyPveBusy)return false;
        pfLog('Cube PvE run request',`#${instanceId} manual=${manual} | ${pfAutomationBusyDetail()}`);
        const cubeTurn=manual?null:dmMayStart('cube');
        if(cubeTurn){
            dmNoteWaiting('cube');
            polyPveSetStatus(`Cube PvE waiting its turn — ${cubeTurn==='shadow'?'Shadowbridge':'Castle'} goes first`,instanceId);
            return false;
        }
        if(pfActive||gribbleActive||pfAutoBusy||pfPriorityRunning||gribbleRunning||castleBusy||polyPveBusy||Object.values(shadowCycleActive).some(Boolean)){
            dmNoteWaiting('cube');
            polyPveSetStatus(`Cube PvE waiting — another dungeon/PvP-Army farmer is active`,instanceId);
            pfLog('Cube PvE blocked by active farmer',`#${instanceId} | ${pfAutomationBusyDetail()}`);
            return false;
        }
        if(!manual&&await dmAfBlocksAutoRun(`Cube PvE #${instanceId}`)){dmClearWait('cube');polyPveSetStatus('Cube PvE waiting — game Auto Farm is ON (left running)',instanceId);return false;}
        if(polyPveBusy)return false;
        if(!pfAcquireRunLease(`Cube PvE max loot #${instanceId}`)){
            dmNoteWaiting('cube');
            polyPveSetStatus(`Cube PvE blocked — mutation lease busy (see LOG)`,instanceId);
            pfLog('Cube PvE lease block',`#${instanceId} | ${pfAutomationBusyDetail()}`);
            return false;
        }

        polyPveBusy=true;polyPveCurrentInst=instanceId;polyPveForce=!!manual;dmNoteStart('cube');
        dmAfRunLabel=`Cube PvE #${instanceId}`;
        pfSetRefreshResume('cube-pve',instanceId);
        let polyPveRunOutcome='activity';
        let lastUnlockedKey='';
        try{
            let safety=0;
            while((polyPveCfg.autoJoin||polyPveCfg.autoAttack||manual)&&pfRunLeaseOwned()&&safety++<120){
                if(!manual&&pfHigherPriorityReady('cube')){
                    polyPveRunOutcome='blocked';
                    polyPveSetStatus('Cube yielding to higher-priority automatic combat',instanceId,polyPveCurrentLoc);
                    break;
                }
                if(pfYieldToShadowbridge(`Cube PvE main loop #${instanceId}`)){
                    polyPveRunOutcome='blocked';
                    polyPveSetStatus(`Cube PvE yielded — Shadowbridge #${pfShadowPreempt.instanceId} starts first`,instanceId,polyPveCurrentLoc);
                    break;
                }

                const phase=await fetchPolyPveState(instanceId);
                const unlocked=[...new Set((phase.unlockedLocs||[]).map(Number).filter(Number.isFinite))].sort((a,b)=>a-b);
                if(!unlocked.length){
                    // Rooms are opened progressively by previous room kills; HTTP
                    // 403/404 on a later room is a normal, temporary game state.
                    // Keep the watcher armed and retry on the next fast cycle.
                    polyPveRunOutcome='blocked';
                    polyPveSetStatus(`Cube PvE waiting for accessible rooms / next unlock${phase.stateError?' ('+phase.stateError+')':''}`,instanceId);
                    pfLog('Cube PvE unlock wait',`#${instanceId} | no rooms with verified monster cards; locked rooms will be rechecked without attack`);
                    break;
                }

                const unlockedKey=unlocked.join(',');
                if(unlockedKey!==lastUnlockedKey){
                    polyPveRunOutcome='activity';
                    polyPveResetWatchBackoff(lastUnlockedKey?'new PvE location accessible':'PvE accessible locations detected');
                    pfLog('Cube PvE accessible locations',`#${instanceId} | ${unlockedKey}`);
                    lastUnlockedKey=unlockedKey;
                }

                // STATE determines only what is unlocked. We always scan EVERY unlocked
                // PvE room, because earlier/later rooms can still contain alive mobs.
                let mobs=await polyPveScanLocs(instanceId,unlocked);
                const locCounts=unlocked.map(loc=>{
                    const arr=mobs.filter(m=>Number(m.locId)===loc);
                    const alive=arr.filter(m=>!m.isDead&&m.dgmid);
                    const unjoined=alive.filter(m=>!m.isJoined);
                    return `${loc}:${alive.length} alive/${unjoined.length} unjoined`;
                }).join(' | ');
                pfLog('Cube PvE room scan',`#${instanceId} | ${locCounts}`);

                // v4.10.44: preserve Poly/Cube PvE corpses. Automatic corpse
                // claiming is reserved for stamina-0 level recovery only.
                const reservedPolyCorpses=mobs.filter(x=>x.category==='DEAD_LOOTABLE').length;
                if(reservedPolyCorpses>0){
                    pfLog('Cube PvE corpse reserve',`#${instanceId} | ${reservedPolyCorpses} joined normal corpse(s) preserved for stamina-0 level recovery`);
                }

                const alive=mobs.filter(x=>!x.isDead&&x.dgmid);
                const joinSummary=await polyPveJoinAll(instanceId,alive,null);

                if(!polyPveWantAttack()){
                    polyPveRunOutcome='activity';
                    polyPveSetStatus(
                        polyPveCfg.autoJoin
                            ? `Cube PvE Auto Join complete — accessible locs ${unlockedKey} — Auto Attack OFF`
                            : `Cube PvE armed — accessible locs ${unlockedKey} — Join/Attack OFF`,
                        instanceId,
                        unlocked[unlocked.length-1]
                    );
                    break;
                }

                // Re-read ALL unlocked rooms after joins and build one global max-loot
                // plan. This prevents loc 11 being "complete" from hiding live loc 13 mobs.
                mobs=await polyPveScanLocs(instanceId,unlocked);
                const plan=await polyPveBuildPlan(instanceId,mobs);
                if(!plan.length&&!polyPveWantJoin()&&plan.unjoinedSkipped>0){
                    polyPveRunOutcome='idle';
                    polyPveSetStatus(
                        `Cube PvE waiting — ${plan.unjoinedSkipped} alive mob(s) are UNJOINED and Auto Join PvE is OFF | accessible locs ${unlockedKey}`,
                        instanceId,
                        unlocked[unlocked.length-1]
                    );
                    pfLog('Cube PvE not complete',`#${instanceId} | ${plan.unjoinedSkipped} alive unjoined mob(s) skipped because Auto Join PvE is OFF`);
                    break;
                }
                if(plan.length){
                    polyPveRunOutcome='activity';
                    const next=plan[0];
                    polyPveCurrentLoc=Number(next.mob.locId)||polyPveCurrentLoc;
                    polyPveSetStatus(
                        `PvE loc ${next.mob.locId} target — ${next.mob.name} ${pfFmt(next.damage)}/${pfFmt(next.cap)} | unlocked ${unlockedKey}`,
                        instanceId,
                        next.mob.locId
                    );
                    const result=await polyPveAttackTarget(next);
                    if(result==='shadow-priority'){
                        polyPveRunOutcome='blocked';
                        polyPveSetStatus(`Cube PvE yielded — Shadowbridge #${pfShadowPreempt.instanceId} starts first`,instanceId,next.mob.locId);
                        break;
                    }
                    if(result==='stamina'&&Date.now()<Number(dmDry['polyPve:'+instanceId]||0)){polyPveRunOutcome='idle';break;}   // v5.1.3
                    if(result==='stamina'||result==='health'||result==='error'){
                        polyPveRunOutcome='blocked';
                        polyPveSetStatus(`Cube PvE paused: ${result} — watcher will retry while AUTO remains ON`,instanceId,next.mob.locId);
                        break;
                    }
                    // Target reached cap/died. Rescan all unlocked locations immediately.
                    continue;
                }

                // No personal target below max-loot cap in ANY currently unlocked room.
                // Re-read unlocks once in case another PvP node just opened a new room.
                await sleep(500);
                const after=await fetchPolyPveState(instanceId);
                const afterUnlocked=[...new Set((after.unlockedLocs||[]).map(Number).filter(Number.isFinite))].sort((a,b)=>a-b);
                const afterKey=afterUnlocked.join(',');
                if(afterKey!==unlockedKey){
                    polyPveRunOutcome='activity';
                    polyPveResetWatchBackoff(`unlocked ${unlockedKey} -> ${afterKey}`);
                    polyPveSetStatus(`New PvE location accessible — ${afterKey}`,instanceId,afterUnlocked[afterUnlocked.length-1]);
                    lastUnlockedKey=afterKey;
                    continue;
                }

                polyPveRunOutcome='idle';
                polyPveSetStatus(
                    `Cube PvE max-loot complete/waiting across accessible locs ${unlockedKey} — no joined/alive target below visible loot cap`,
                    instanceId,
                    unlocked[unlocked.length-1]
                );
                break;
            }

            // No final auto-loot pass. Any newly dead PvE bodies stay intact for
            // stamina-0 level recovery or an explicit manual Claim Loot action.
            return polyPveRunOutcome;
        }catch(e){
            polyPveSetStatus(`Cube PvE error: ${e?.message||e}`,instanceId,polyPveCurrentLoc);
            return 'error';
        }finally{
            polyPveBusy=false;polyPveForce=false;dmResumeGameAutoFarmSoon();
            pfReleaseRunLease();
            if(!pfPageUnloading)pfClearRefreshResume('cube-pve',instanceId);

            // Re-arm the already existing Cube PvP + Shadow Army schedulers after the
            // PvE mutation owner releases the global dungeon lease.
            setTimeout(()=>{
                if(pfShadowPriorityWaiting()){try{pfWatchShadowbridgeOpen()}catch{};return;}
                try{scheduleCubeJoin(instanceId)}catch{}
                try{scheduleShadowScan(instanceId,true)}catch{}
            },100);
            setTimeout(()=>window.scanMobs?.(),1000);
        }
    }

    async function polyPveWatcher(){
        if(polyPveBusy||(!polyPveCfg.autoJoin&&!polyPveCfg.autoAttack))return;
        pfCubeWatchCheckedAt=Date.now();
        if(pfHigherPriorityReady('cube')||pfActive||gribbleActive||pfAutoBusy||pfPriorityRunning||gribbleRunning||castleBusy){
            if(dmHasOpen('poly'))dmNoteWaiting('cube'); // v5.0.5: queue for the next turn
            return;
        }
        if(Date.now()<polyPveNextWatchAt)return;
        let sawIdle=false,sawActivity=false,sawOther=false;
        try{
            const ids=await fetchDungeonIds();
            if(!(ids.active.poly||[]).length)dmClearWait('cube');
            for(const id of ids.active.poly||[]){
                if(polyPveBusy)break;
                const outcome=await polyPveRunInstance(id);
                if(outcome==='idle')sawIdle=true;
                else if(outcome==='activity'){sawActivity=true;dmNoteBusyWork('cube');}
                else sawOther=true;
            }
            if(sawIdle&&!sawActivity)dmNoteIdle('cube');   // v5.1.2: nothing to do → don't hold the queue
            if(sawActivity){if(polyPveCfg.autoAttack)pfCubeActivityAt=Date.now();polyPveScheduleWatcher('activity');}
            else if(sawIdle)polyPveScheduleWatcher('idle');
            else polyPveScheduleWatcher(sawOther?'other':'idle');
        }catch(e){
            polyPveScheduleWatcher('error');
            pfLog('Cube PvE watcher',e?.message||String(e));
        }
    }

    window.polyPveSetAutoJoin=function(event){
        event?.stopPropagation?.();
        polyPveCfg.autoJoin=!!event.target.checked;polyPveSaveCfg();
        polyPveSetStatus(`Auto Join PvE ${polyPveCfg.autoJoin?'ON':'OFF'}`,event.target.dataset.instanceId||polyPveCurrentInst);
        if(polyPveCfg.autoJoin){polyPveResetWatchBackoff('Auto Join PvE enabled');setTimeout(polyPveWatcher,50);}
    };
    window.polyPveSetAutoAttack=function(event){
        event?.stopPropagation?.();
        polyPveCfg.autoAttack=!!event.target.checked;polyPveSaveCfg();
        polyPveSetStatus(`Auto Attack PvE ${polyPveCfg.autoAttack?'ON':'OFF'}${polyPveCfg.autoJoin?'':' — joined targets only'}`,event.target.dataset.instanceId||polyPveCurrentInst);
        if(polyPveCfg.autoAttack){polyPveResetWatchBackoff('Auto Attack PvE enabled');setTimeout(polyPveWatcher,50);}
    };
    window.polyPveSetAutoLoot=function(event){event?.stopPropagation?.();polyPveCfg.autoLoot=false;polyPveSaveCfg();pfLog('Cube PvE Auto Loot','ignored — corpses are reserved for stamina recovery; use manual Claim Loot if desired');};
    window.polyPveSetUseSmall=function(event){event?.stopPropagation?.();polyPveCfg.useSmall=false;polyPveSaveCfg();};
    window.polyPveSetMaxSmall=function(event){event?.stopPropagation?.();polyPveCfg.maxSmall=Math.max(0,Math.min(100,parseInt(event.target.value)||0));polyPveSaveCfg();};
    window.polyPveSetMaxHealth=function(event){event?.stopPropagation?.();polyPveCfg.maxHealth=Math.max(0,Math.min(100,parseInt(event.target.value)||0));polyPveSaveCfg();};
    window.polyPveSetUseLarge=function(event){event?.stopPropagation?.();polyPveCfg.useLarge=!!event.target.checked;polyPveSaveCfg();};
    window.polyPveSetUseFull=function(event){event?.stopPropagation?.();polyPveCfg.useFull=false;polyPveSaveCfg();};
    window.polyPveSetMaxLarge=function(event){event?.stopPropagation?.();polyPveCfg.maxLarge=Math.max(0,parseInt(event.target.value)||0);polyPveSaveCfg();};
    window.polyPveSetMaxFull=function(event){event?.stopPropagation?.();polyPveCfg.maxFull=Math.max(0,parseInt(event.target.value)||0);polyPveSaveCfg();};
    window.polyPveSetHeal=function(event){event?.stopPropagation?.();polyPveCfg.autoHealMode=['off','dead','10','25'].includes(event.target.value)?event.target.value:'off';polyPveSaveCfg();};
    window.polyPveRunNow=function(event,instanceId){
        event?.stopPropagation?.();
        polyPveResetWatchBackoff('manual RUN PVE',true);
        dmStopFinisher(`Cube #${instanceId} FORCE FARM`);dmProgressKick(instanceId);
        pfLog('RUN PVE clicked',`#${instanceId} | ${pfAutomationBusyDetail()}`);
        polyPveRunInstance(instanceId,{manual:true}).then(outcome=>polyPveScheduleWatcher(outcome||'other'));
    };
    window.polyPveSetAutoReset=function(event){event?.stopPropagation?.();polyPveCfg.autoResetPots=!!event.target.checked;polyPveSaveCfg();pfLog('Cube PvE potions',`Auto-reset ${polyPveCfg.autoResetPots?'ON':'OFF'}`);};
    window.polyPveResetPots=function(event,instanceId){
        event?.stopPropagation?.();
        if(castleBusy||polyPveBusy||pfActive||pfAutoBusy){polyPveSetStatus('Cannot reset potion counters while combat automation is running',instanceId,polyPveCurrentLoc);return;}
        if(!confirm('Reset potion usage for this Cube PvE instance? Only do this after verifying inventory and stamina.'))return;
        polyPveLedgerSet(instanceId,{small:0,large:0,full:0,health:0,blocked:false});
        polyPveSetStatus(`PvE potion ledger reset for #${instanceId}`,instanceId,polyPveCurrentLoc);
        window.scanMobs?.();
    };

    dmWT.interval(polyPveWatcher,POLY_PVE_WATCH_TICK);
    // Fast refresh bootstrap below starts enabled Cube PvE automation; interval remains fallback.

    async function pfProgressAFromMonsters(instanceId,mobs){
        // One physical mob = one dgmid. Deduplicate defensively because location pages
        // can transiently expose the same card in more than one section while updating.
        const uniq=new Map();
        for(const m of mobs){
            if(!m.dgmid||pfNorm(m.name)===PF_GRIBBLE||!PF_PROFILES.A.caps[pfKey(m)])continue;
            if(!uniq.has(String(m.dgmid)))uniq.set(String(m.dgmid),m);
        }
        const targets=[...uniq.values()];
        const rows=await Promise.all(targets.map(async m=>{
            const cap=PF_PROFILES.A.caps[pfKey(m)];
            let dmg=0;
            if(m.isJoined){
                try{ dmg=await fetchBossDamage(instanceId,m.dgmid) }catch{}
            }
            if(dmg>=cap)return'capped';
            if(m.isDead)return'deadEarly';
            return'pending';
        }));
        return{
            total:targets.length,
            capped:rows.filter(x=>x==='capped').length,
            pending:rows.filter(x=>x==='pending').length,
            deadEarly:rows.filter(x=>x==='deadEarly').length
        };
    }
    async function pfCalibrationTarget(id){
        // Prefer an unfinished A target. This avoids the old failure mode where the
        // first alive mob was already above its A cap, causing calibration to abort.
        const a=pfSort(await pfPlan(id,'A'),'A');
        if(a.length)return{mob:a[0].mob,cap:a[0].cap};

        // If A has nothing left, look for any unfinished non-Gribble loot target.
        const alive=await pfAlive(id);
        for(const m of alive){
            const cap=await pfLootCap(m);
            if(!(cap>0))continue;
            const dmg=await pfDamage(m);
            if(dmg<cap)return{mob:m,cap};
        }
        return null;
    }
    async function pfAuto(id){
        const mobs=await pfAlive(id);
        const damageById=new Map();
        for(const m of mobs)damageById.set(String(m.dgmid),await pfDamage(m));

        const plans={},needs={};
        for(const p of ['A','B']){
            const caps=PF_PROFILES[p].caps,out=[];
            for(const m of mobs){
                const norm=pfNorm(m.name);
                const cap=norm===PF_PIP ? PF_PIP_CAP
                    : norm===PF_NIB ? PF_NIB_CAP
                    : (caps[pfKey(m)]||0);
                if(!cap)continue;
                const existing=damageById.get(String(m.dgmid))||0;
                const remaining=Math.max(0,cap-existing);
                if(remaining>0)out.push({mob:m,cap,existing,remaining});
            }
            plans[p]=out;needs[p]=pfNeed(out);
        }

        const dOut=[],capByType=new Map();
        for(const m of mobs){
            const k=pfKey(m),norm=pfNorm(m.name);
            if(!capByType.has(k))capByType.set(k,await pfLootCap(m));
            let cap=capByType.get(k)||0;
            if(norm===PF_PIP)cap=Math.max(cap,PF_PIP_CAP);
            if(norm===PF_NIB)cap=Math.max(cap,PF_NIB_CAP);
            if(!cap)continue;
            const existing=damageById.get(String(m.dgmid))||0;
            const remaining=Math.max(0,cap-existing);
            if(remaining>0)dOut.push({mob:m,cap,existing,remaining});
        }
        plans.D=dOut;needs.D=pfNeed(dOut);

        const budget=pfBudget();let selected='A',fits=false;
        for(const p of['A','B','D'])if(needs[p]<=budget){selected=p;fits=true}
        return{selected,plans,needs,budget,fits};
    }
    // Current HP (NOT maximum HP and NOT missing damage to a loot cap) decides
    // the next collection victim. Maximum HP is used only if the live HP isn't
    // readable. This avoids losing low-HP targets to other guild members.
    function pfCollectionCurrentHp(m){
        const live=Number(m?.currentHp);
        if(Number.isFinite(live)&&live>0)return live;
        const max=Number(m?.maxHp)||Number(pfCollectionMeta(m)?.hp)||Infinity;
        return max>0?max:Infinity;
    }
    function pfSort(plan,p){
        const rank=x=>x.group??pfCollectionMeta(x.mob)?.group??3;
        const byHp=(a,b)=>pfCollectionCurrentHp(a.mob)-pfCollectionCurrentHp(b.mob);
        return [...plan].sort((a,b)=>
            // AUTO Collection: HP first, tier used ONLY if HP is equal.
            (p==='LOOT' ? byHp(a,b)||rank(a)-rank(b) : rank(a)-rank(b)||byHp(a,b)) ||
            (a.remaining??a.cap)-(b.remaining??b.cap) ||
            a.cap-b.cap ||
            a.mob.locId-b.mob.locId ||
            pfNorm(a.mob.name).localeCompare(pfNorm(b.mob.name))
        );
    }

    // One unified live queue. Gribble remains ALWAYS included, but will not
    // leapfrog a more endangered mob. Full location-page reads are mandatory:
    // a network failure must NEVER be interpreted as collection completion.
    async function pfCollectionQueueByHp(instanceId){
        const pages=await Promise.all(SB_LOCS.map(async locId=>{
            const html=await getHTML(`${URLS.loc}?instance_id=${instanceId}&location_id=${locId}`);
            if(typeof html!=='string'||!html.trim())throw Error(`Shadowbridge location ${locId}: empty/unverified reply`);
            return parseMonstersFromLocationDoc(parseDoc(html),instanceId,locId);
        }));
        const all=pages.flat();
        if(!all.length)throw Error('Shadowbridge: zero verified monster cards across locations 1–4; cannot declare completion');
        const seen=new Set(),result=[];
        for(const mob of all){
            if(mob.isDead||!mob.dgmid)continue;
            if(dmMonsterDisabled(mob.name,'Shadowbridge'))continue;
            if(seen.has(String(mob.dgmid)))continue;
            seen.add(String(mob.dgmid));
            const norm=pfNorm(mob.name);
            if(norm===PF_GRIBBLE){
                result.push({mob,group:2,cap:dmGribbleTarget(),loot:'FSP + Pet Feed',gribble:true});
                continue;
            }
            const info=pfCollectionMeta(mob);
            if(info)result.push({mob,group:info.group,cap:dmCustomCap(mob.name)||info.cap,loot:info.loot,gribble:false});
        }
        return pfSort(result,'LOOT');
    }
    // Live strategy selection for AUTO Shadowbridge. Mode AUTO keeps the
    // verified lowest-HP loot queue; A/B/D can be selected mid-run and take
    // effect when the current monster has finished, without changing its cap.
    async function pfAutoQueueByStrategy(instanceId){
        const base=await pfCollectionQueueByHp(instanceId); // Strict location preflight
        const mode=pfCfg.strategy;
        // v4.10.86: AUTO = Gribble only (at the 1M/10M setting); C = treats + potions + Gribble (old AUTO).
        if(mode==='AUTO'){const g=base.filter(x=>x.gribble);pfLog('AUTO live strategy',`Gribble only ${dmGribbleLabel()} | ${g.length} Gribble(s) available`);return g;}
        if(mode==='C')return base;
        const profile=['A','B','D'].includes(mode)?mode:'B';
        const plan=await pfPlan(instanceId,profile);
        const rows=plan.map(x=>({
            // 5.1.4.3: Gribble has its own routine; the normal one refuses it and the run stopped there.
            mob:x.mob,cap:x.cap,group:pfNorm(x.mob.name)===PF_GRIBBLE?2:pfCollectionMeta(x.mob)?.group??1,
            loot:`${profile} loot`,gribble:pfNorm(x.mob.name)===PF_GRIBBLE
        }));
        const existing=new Set(rows.map(x=>String(x.mob.dgmid)));
        for(const x of base){
            if(x.gribble&&!existing.has(String(x.mob.dgmid)))rows.push(x);
        }
        pfLog('AUTO live strategy',`${profile} | ${rows.length} available targets including Gribble; configuration can change before next target`);
        return pfSort(rows,profile);
    }
    async function pfStart(id,opts={}){
        const source=opts.autoSequence?'AUTO':'MANUAL';
        const pipOnly=opts.onlyPip===true;
        const nibOnly=opts.onlyNib===true;
        const excludePip=opts.excludePip===true;
        const excludeNib=opts.excludeNib===true;
        const stageTarget=m=>{
            if(opts.targetDgmid!=null&&String(m.dgmid)!==String(opts.targetDgmid))return false;
            const n=pfNorm(m.name);
            if(pipOnly)return n===PF_PIP;
            if(nibOnly)return n===PF_NIB;
            if(excludePip&&n===PF_PIP)return false;
            if(excludeNib&&n===PF_NIB)return false;
            return true;
        };
        if(pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||castleBusy||polyPveBusy){
            const reason=`blocked before start: pfActive=${pfActive} gribbleActive=${gribbleActive}`;
            pfLog('Priority blocked',`${source} #${id} | ${reason}`);
            return {started:false,ok:false,reason};
        }
        if(!pfAcquireRunLease(`Priority ${source} #${id}`))return{started:false,ok:false,reason:'another tab owns dungeon automation'};
        pfPriorityRunning=true;
        let pfRunOk=false,pfRunError='';
        const ledAtStart=pfLedger(id);
        pfActive=true;pfInst=id;pfStopFlag=false;pfPots=ledAtStart.priorityFsp;pfHeals=0;pfManaPots=ledAtStart.manaPots;pfManaSafetyBlocked=false;pfFspSafetyBlocked=false;pfSlash=null;pfFireballPerSta=null;pfProfile=null;pfTarget='';pfObs={};pfCapCache=new Map();pfStats={total:0,current:0,capped:0,deadEarly:0,errors:0,joinFail:0,hits:0,fireballs:0};
        try{
            if(!(await pfRefreshSta(true)))throw Error('Could not verify current stamina; no attacks or LSP sent');
            await pfInventory(true);pfUpdate();updateGribbleUI();
            const alive=(await pfAlive(id)).filter(stageTarget);
            if(!alive.length){
                if(opts.targetDgmid!=null){
                    const verified=await pfCollectionQueueByHp(id);
                    if(!verified.some(x=>String(x.mob.dgmid)===String(opts.targetDgmid))){
                        pfLog('AUTO target disappeared',`#${id} mob #${opts.targetDgmid}: dead/missing between selection and attack; moving to next lowest HP`);
                        return {started:true,ok:true,skipped:true,error:''};
                    }
                }
                throw Error(pipOnly?'No alive Pip targets':nibOnly?'No alive Nib targets':'No alive eligible normal mobs');
            }
            if(opts.targetDgmid!=null && opts.autoSequence){
                const updated=await pfCollectionReadCurrentMob(alive[0]);
                if(!updated){
                    pfLog('AUTO eligibility stop',`${alive[0].name} #${opts.targetDgmid}: died before calibration`);
                    return {started:true,ok:true,skipped:true,error:''};
                }
                const already=updated.isJoined?await pfDamage(updated):0;
                const attainable=pfCollectionReachableCap(updated,already,pfCollectionStrictHp(updated),opts.targetCap||Infinity,false);
                if(!attainable||attainable<=already){
                    pfLog('AUTO no overkill skip',`${updated.name} #${opts.targetDgmid}: ${pfFmt(already)} + ${pfFmt(updated.currentHp)} HP insufficient for next loot threshold; no LSP / attack`);
                    return {started:true,ok:true,skipped:true,error:''};
                }
                opts.targetCap=attainable;
            }
            // Ensure recovery happens before ANY calibration POST, regardless of
            // how many instances are open and whether the LSP budget is zero.
            if(pfSta<1 && !(await pfEnsure(1))){
                throw Error(pfCorpseScanUncertain
                    ? 'Corpse discovery/loot unverified; no potion or attack sent'
                    : '0 stamina, no verified corpse refill or authorised LSP');
            }

            // The previous version re-calibrated (one Slash + multiple GETs)
            // for EVERY monster because pfStart resets pfSlash / pfObs above.
            // Within the SAME AUTO sequence restore the validated baseline and
            // let pfAttack/pfRecord adapt it on real hits. Manual runs still get
            // their own calibration; Gribble retains its separate combat engine.
const reusedAutoCalibration=!!(opts.autoSequence && opts.targetDgmid!=null &&
                pfAutoCalibrationRestore(id,alive[0].name));
            let calibration=reusedAutoCalibration
                ? {ok:true,reason:'reused',cap:Number(opts.targetCap)||0,attempts:0}
                : await pfCalibrateResilient(id,5,stageTarget,!!opts.autoSequence,opts.targetDgmid,opts.targetCap);
            if(!calibration.ok && calibration.reason==='stamina' && pfStaminaDeniedFloor!==null){
                pfLog('Calibration stamina reconciliation',`#${id}: server rejected attack; checking verified Waves → dungeon fallback before LSP`);
                if(await pfEnsure(1)){
                    calibration=await pfCalibrateResilient(id,5,stageTarget,!!opts.autoSequence,opts.targetDgmid,opts.targetCap);
                }
            }
            if(!calibration.ok){
                if(opts.targetDgmid!=null && calibration.reason==='unreachable'){
                    pfLog('AUTO loot became impossible',`#${opts.targetDgmid}: HP dropped before calibration; no further stamina`);
                    return{started:true,ok:true,skipped:true,error:''};
                }
                await pfRefreshSta();
                const resourceHint=calibration.reason==='stamina'?'no usable stamina/LSP':calibration.reason==='health'?'HP/heal unavailable':'all candidate targets died/changed or became invalid';
                throw Error(`Calibration failed after ${calibration.attempts||0}/5 target attempts — ${resourceHint} | STA ${pfSta==null?'unreadable':pfSta+'/'+(pfMaxSta||'?')}`);
            }
            if(opts.targetDgmid!=null && calibration.cap>0 && Number(opts.targetCap)>calibration.cap){
                pfLog('AUTO cap adjusted after calibration',`#${opts.targetDgmid}: ${pfFmt(opts.targetCap)} -> ${pfFmt(calibration.cap)}`);
                opts.targetCap=calibration.cap;
            }
            let profile,plan,need,budget;
            if(pipOnly){
                // Pip is intentionally isolated as the very first AUTO stage.
                // Its loot cap is 10M but its 20M HP makes it highly contestable.
                profile='A';plan=await pfPlan(id,'A',opts.targetDgmid);need=pfNeed(plan);budget=pfBudget();
            }else if(nibOnly){
                // Do not attack any non-Nib target during its dedicated stage, including calibration.
                profile='A';plan=await pfPlan(id,'A',opts.targetDgmid);need=pfNeed(plan);budget=pfBudget();
            }else if(opts.autoSequence&&!['AUTO','C'].includes(pfCfg.strategy)){
                profile=pfCfg.strategy;
                plan=await pfPlan(id,profile,opts.targetDgmid);
                need=pfNeed(plan);budget=pfBudget();
                pfLog('AUTO strategy applied',`${profile}; current monster cap ${opts.targetCap||'from profile'}`);
            }else if(opts.autoSequence||['AUTO','C'].includes(pfCfg.strategy)){
                profile='LOOT';plan=await pfPlan(id,profile,opts.targetDgmid);need=pfNeed(plan);budget=pfBudget();
                const summary='CURRENT HP ASCENDING | tie: FEED → POTION → GRIBBLE';
                showStatusPanel(`🤖 AUTO COLLECTION: ${summary} | estimated ${pfFmt(need)} stamina | available ${pfFmt(budget)}`,'#7e57c2');await sleep(650);
            }else{
                profile=pfCfg.strategy;plan=await pfPlan(id,profile,opts.targetDgmid);need=pfNeed(plan);budget=pfBudget();
                if(need>budget){
                    if(opts.autoSequence){
                        pfLog('AUTO partial profile',`${profile} needs ~${pfFmt(need)} stamina; available ${pfFmt(budget)}. Running until authorised resources are exhausted.`);
                    }else if(!confirm(`${profile==='D'?'D — Full Normal Loot':PF_PROFILES[profile].label} needs ~${pfFmt(need)} stamina; available ${pfFmt(budget)}.\n\nRun partially?`)){
                        pfRunError='Cancelled by user';
                        return {started:true,ok:false,error:pfRunError};
                    }
                }
            }
            plan=pfSort(plan.filter(x=>stageTarget(x.mob)),profile);
            if(opts.targetDgmid!=null && Number(opts.targetCap)>0){
                for(const x of plan){
                    x.cap=Math.min(x.cap,Number(opts.targetCap));
                    x.remaining=Math.max(0,x.cap-(x.existing||0));
                }
                plan=plan.filter(x=>x.remaining>0);
            }
            need=pfNeed(plan);
            const pipTargets=plan.filter(x=>pfNorm(x.mob.name)===PF_PIP);
            const nibTargets=plan.filter(x=>pfNorm(x.mob.name)===PF_NIB);
            if(pipTargets.length)pfLog('Pip priority',`${pipTargets.length} Pip Tanglefoot target(s) queued first to ${pfFmt(PF_PIP_CAP)} damage.`);
            if(nibTargets.length&&!pipOnly)pfLog('Nib priority',`${nibTargets.length} Nib Wickfingers target(s) queued after Pip to ${pfFmt(PF_NIB_CAP)} damage.`);
            pfStats.total=plan.length;pfProfile=profile;pfUpdate();
            const label=pipOnly?'Pip 10M':nibOnly?'Nib 6M':profile==='D'?'D — Full Normal Loot':PF_PROFILES[profile].label;
            pfLog('Priority plan',`${label} | ${plan.length} mobs | need ${pfFmt(need)} | budget ${pfFmt(budget)}`);
            showStatusPanel(`⚔️ ${label}: ${plan.length} mobs | est. ${pfFmt(need)} / available ${pfFmt(budget)}`);
            let fatalStop='';
            for(let i=0;i<plan.length;i++){
                if(!pfActive||pfStopFlag)break;const x=plan[i];pfStats.current=i+1;x.existing=await pfDamage(x.mob);
                if(x.existing>=x.cap){pfStats.capped++;pfUpdate();continue}
                pfTarget=`#${i+1}/${plan.length} ${x.mob.name} — ${pfFmt(x.existing)}/${pfFmt(x.cap)}`;pfUpdate();
                const r=await pfAttack(x),final=await pfDamage(x.mob);
                if(final>=x.cap||r==='ok'){pfStats.capped++;showStatusPanel(`✅ ${x.mob.name}: ${pfFmt(final)}/${pfFmt(x.cap)} | ${pfStats.capped}/${pfStats.total} capped`,'#4caf50')}
                else if(r==='dead'){pfStats.deadEarly++;showStatusPanel(`💀 ${x.mob.name} died early at ${pfFmt(final)}/${pfFmt(x.cap)} | continuing`,'#fbc02d')}
                else if(r==='unreachable'){pfStats.deadEarly++;pfLog('AUTO skipped unreachable',`${x.mob.name} #${x.mob.dgmid}: damage ${pfFmt(final)} / tier ${pfFmt(x.cap)}; no overkill`);showStatusPanel(`⏭️ ${x.mob.name}: no attainable loot tier; next mob`,'#fbc02d')}
                else if(r==='join'){pfStats.joinFail++;showStatusPanel(`⚠️ ${x.mob.name}: could not join | continuing`,'#fbc02d')}
                else if(r==='stamina'){fatalStop='stamina';showStatusPanel(`🛑 Out of stamina — Large pots ${pfPots}/${pfCfg.maxPots}`,'#fbc02d');break}
                else if(r==='health'){fatalStop='health';showStatusPanel('🛑 HP/heal unavailable.','#f44336');break}
                else{pfStats.errors++;showStatusPanel(`⚠️ ${x.mob.name}: stopped below cap (${pfFmt(final)}/${pfFmt(x.cap)}) [${r}] | continuing`,'#f44336')}
                pfUpdate();
            }
            if(pfActive&&!pfStopFlag)showStatusPanel(`✅ ${label} run ended — capped ${pfStats.capped}/${pfStats.total} | dead early ${pfStats.deadEarly} | errors ${pfStats.errors+pfStats.joinFail} | FB ${pfStats.fireballs||0} | LSP ${pfPots}/${pfCfg.maxPots} | MPpot ${pfManaPots}/${pfCfg.maxManaPots} | heals ${pfHeals}`,'#4caf50');
            pfLastRun=`Last ${label}: capped ${pfStats.capped}/${pfStats.total} | dead ${pfStats.deadEarly} | err ${pfStats.errors+pfStats.joinFail} | hits ${pfStats.hits} | FB ${pfStats.fireballs||0} | LSP ${pfPots} | MPpot ${pfManaPots} | heals ${pfHeals}`;
            pfLog('Priority run ended',pfLastRun);
            if(opts.autoSequence && opts.targetDgmid!=null){
                pfAutoCalibrationSave(id,!reusedAutoCalibration&&calibration.reason!=='finisher');
            }
            if(fatalStop){
                pfRunError=`Priority stopped on ${fatalStop}`;
                pfRunOk=false;
            }else if((pfStats.errors+pfStats.joinFail)>0){
                pfRunError=`Priority completed with ${pfStats.errors+pfStats.joinFail} unresolved error(s)`;
                pfRunOk=false;
            }else{
                pfRunOk=true;
            }
        }catch(e){
            console.error('[PriorityFarm]',e);
            pfRunError=e.message;
            pfLastRun=`Did not start/continue: ${e.message}`;
            pfLog('Priority run error',`${source} #${id} | ${e.message}`);
            showStatusPanel('❌ Priority Farm: '+e.message,'#f44336')
        }
        finally{pfActive=false;pfPriorityRunning=false;pfInst=null;pfTarget='';pfReleaseRunLease();pfUpdate();updateGribbleUI();setTimeout(()=>window.scanMobs?.(),1200)}
        return {started:true,ok:pfRunOk,error:pfRunError};
    }

    async function pfPriorityHasMainWork(id,opts={}){
        try{
            // For AUTO, D is the superset of normal loot targets. If D has no
            // unfinished non-Gribble targets, there is nothing left for A/B/D either.
            const profile=(opts.onlyPip===true||opts.onlyNib===true)?'A':['AUTO','C'].includes(pfCfg.strategy)?'LOOT':pfCfg.strategy;
            const plan=await pfPlan(id,profile,opts.targetDgmid);
            return plan.some(x=>{
                if(opts.targetDgmid!=null&&String(x.mob.dgmid)!==String(opts.targetDgmid))return false;
                const n=pfNorm(x.mob.name);
                if(opts.onlyPip===true)return n===PF_PIP;
                if(opts.onlyNib===true)return n===PF_NIB;
                if(opts.excludePip===true&&n===PF_PIP)return false;
                if(opts.excludeNib===true&&n===PF_NIB)return false;
                return true;
            });
        }catch(e){
            pfLog('Priority preflight warning',`#${id} | ${e?.message||e} | falling back to normal Priority start`);
            return true;
        }
    }

    async function pfRunFinalGribbleWithPriorityBudget(id,source='MANUAL'){
        await pfInventory(true);
        await pfRefreshSta(true);

        const led=pfLedger(id);
        const used=Math.max(0,led.priorityFsp||0);
        const remaining=Math.max(0,pfCfg.maxPots-used);

        pfLog('Priority final Gribble start',
            `${source} #${id} | target 10M | Priority LSP ${used}/${pfCfg.maxPots} | remaining authorised ${remaining} | stamina ${pfSta??'?'}/${pfMaxSta??'?'}`);

        showStatusPanel(
            `🤖 Shadowbridge #${id} — final Gribble ${dmGribbleLabel()} | Priority LSP ${used}/${pfCfg.maxPots} (${remaining} left)`,
            '#7e57c2'
        );

        // max is the TOTAL Priority allowance for this instance. The state starts
        // from the ledger's already-used count, so only the remaining allowance can
        // be consumed. Standalone Gribble keeps its old no-extra-LSP behaviour.
        const result=await startGribbleFarming(id,dmGribbleTarget(),true,pfCfg.maxPots,'priority');

        const after=pfLedger(id).priorityFsp;
        pfLog('Priority final Gribble end',
            `${source} #${id} | capped ${result?.capped||0} dead ${result?.dead||0} join ${result?.joinFail||0} err ${result?.errors||0} | Priority LSP ${after}/${pfCfg.maxPots}`);

        return result;
    }

    async function pfRunPriorityFlow(id,opts={}){
        const source=opts.autoSequence?'AUTO':'MANUAL';
        if(pfAutoBusy && !opts.autoSequence){
            pfLog('Priority blocked',`MANUAL #${id}: automatic four-stage sequence owns this tab`);
            return{started:false,ok:false,reason:'AUTO dungeon sequence currently running'};
        }
        if(pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||castleBusy||polyPveBusy){
            const reason=`blocked before flow: pfActive=${pfActive} gribbleActive=${gribbleActive}`;
            pfLog('Priority blocked',`${source} #${id} | ${reason}`);
            return {started:false,ok:false,reason};
        }

        const hasMainWork=await pfPriorityHasMainWork(id,opts);
        if(!hasMainWork){
            pfLog('Priority main complete',
                `${source} #${id} | no unfinished ${opts.onlyPip?'Pip 10M':opts.onlyNib?'Nib 6M':['AUTO','C'].includes(pfCfg.strategy)?'normal-loot':'profile '+pfCfg.strategy} targets`);
            showStatusPanel(`✅ ${opts.onlyPip?'Pip 10M':opts.onlyNib?'Nib 6M':'Priority'} already complete for #${id}`,'#4caf50');
            return {started:true,ok:true,skipped:true,error:''};
        }

        return await pfStart(id,opts);
    }

    async function pfManualFinalGribble(id){
        if(pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||pfAutoBusy||castleBusy||polyPveBusy){
            const reason=`blocked: pfActive=${pfActive} gribbleActive=${gribbleActive}`;
            pfLog('Priority Gribble 10M blocked',`#${id} | ${reason}`);
            return {started:false,ok:false,reason};
        }

        const led=pfLedger(id);
        const used=Math.max(0,led.priorityFsp||0);
        const remaining=Math.max(0,pfCfg.maxPots-used);

        pfLog('Priority Gribble 10M manual request',
            `#${id} | Priority LSP ${used}/${pfCfg.maxPots} | remaining authorised ${remaining}`);

        return await pfRunFinalGribbleWithPriorityBudget(id,'MANUAL BUTTON');
    }

    function pfHalt(){
        pfStopFlag=true;
        pfLastRun=`Stopped: mob ${pfStats.current}/${pfStats.total||'?'} | capped ${pfStats.capped}/${pfStats.total||'?'} | dead ${pfStats.deadEarly} | err ${pfStats.errors+pfStats.joinFail} | hits ${pfStats.hits} | FB ${pfStats.fireballs||0} | LSP ${pfPots} | MPpot ${pfManaPots} | heals ${pfHeals}`;
        pfActive=false;showStatusPanel('🛑 Priority Farm stopped.','#fbc02d');pfUpdate();updateGribbleUI()
    }
    function pfUpdate(){
        document.querySelectorAll('.priority-farm-btn').forEach(b=>{const cur=pfActive&&pfInst==b.dataset.instanceId;const unavailable=!pfRunLeaseAvailable();b.textContent=cur?'🛑 STOP PRIORITY':'⚔️ FARM PRIORITY';b.disabled=pfAutoBusy||unavailable||(!cur&&pfActive)||gribbleActive;b.style.background=pfAutoBusy||unavailable?'#333':cur?'#b71c1c':((pfActive||gribbleActive)?'#333':'#6a1b9a');b.title=pfAutoBusy?'Auto Dungeon owns this instance. Wait until it finishes.':unavailable?'Another tab is running the dungeon.':''});
        document.querySelectorAll('.priority-strategy').forEach(e=>{e.value=pfCfg.strategy;e.disabled=false;e.title=PF_STRATEGY_HELP[pfCfg.strategy]||''});
        document.querySelectorAll('.priority-strategy-help').forEach(e=>{e.textContent=PF_STRATEGY_HELP[pfCfg.strategy]||''});
        document.querySelectorAll('.priority-gribble-toggle').forEach(e=>{e.textContent='Gribble ALWAYS ON · HP order';e.disabled=true;e.title='Gribble is always ON, targeting 10M in the current lowest-HP queue (FSP/feed).' });
        document.querySelectorAll('.priority-small-toggle').forEach(e=>{e.checked=!!pfCfg.useSmall;e.disabled=false});
        document.querySelectorAll('.priority-small-pots').forEach(e=>{if(document.activeElement!==e)e.value=pfCfg.maxSmall;e.disabled=false});
        document.querySelectorAll('.priority-pots').forEach(e=>{if(document.activeElement!==e)e.value=pfCfg.maxPots;/* 5.1.4.5 */e.disabled=false;e.title=pfLargePotsAvail==null?'Inventory not scanned yet':`${pfLargePotsAvail} Large Stamina Potion(s) currently available`});
        document.querySelectorAll('.priority-autoheal-mode').forEach(e=>{e.value=pfCfg.autoHealMode;e.disabled=false});
        document.querySelectorAll('.priority-fireball').forEach(e=>{e.checked=!!pfCfg.useFireball;e.disabled=false});
        document.querySelectorAll('.priority-manapots').forEach(e=>{if(document.activeElement!==e)e.value=pfCfg.maxManaPots;e.disabled=false;e.title=pfManaPotsAvail==null?'Inventory not scanned yet':`${pfManaPotsAvail} Mana Potion(s) currently available`});
        document.querySelectorAll('.priority-autoopen').forEach(e=>{e.checked=!!pfCfg.autoOpen;e.disabled=false});
        document.querySelectorAll('.priority-final-boss').forEach(e=>{e.checked=pfShadowBossEnabled();e.disabled=false});
        document.querySelectorAll('.priority-final-boss-cap').forEach(e=>{if(document.activeElement!==e)e.value=pfShadowBossEnabled()?dmShadowBossLabel():'off'});
        document.querySelectorAll('.priority-run-active').forEach(b=>{
            const busy=!pfCfg.autoOpen||pfAutoBusy||pfManualStartupBusy||pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||castleBusy||polyPveBusy||!pfRunLeaseAvailable();
            b.disabled=busy;b.style.background=busy?'#333':'#1565c0';b.style.color=busy?'#888':'#fff';
            b.title=busy?'Auto unavailable/busy or another tab owns run':'Recheck this active Shadowbridge: collection by HP first, then final boss 7B after full room clear';
        });
        document.querySelectorAll('.priority-gribble10m-btn').forEach(b=>{
            const busy=pfActive||gribbleActive||pfAutoBusy||pfPriorityRunning||gribbleRunning||castleBusy||polyPveBusy||!pfRunLeaseAvailable();
            const id=b.dataset.instanceId;
            const led=pfLedger(id);
            const remain=Math.max(0,pfCfg.maxPots-(led.priorityFsp||0));
            b.disabled=busy;
            b.textContent=`🐐 GRIBBLE 10M${remain>0?` (${remain} LSP left)`:''}`;
            b.style.background=busy?'#333':'#8d6e63';
            b.style.color=busy?'#888':'white';
        });
        document.querySelectorAll('.priority-live').forEach(e=>e.textContent=pfActive?`${pfProfile?(pfProfile==='D'?'D — Full Normal Loot':(PF_PROFILES[pfProfile]?.label || pfProfile)):'Calibrating'} | mob ${pfStats.current}/${pfStats.total||'?'} | capped ${pfStats.capped}/${pfStats.total||'?'} | dead ${pfStats.deadEarly} | err ${pfStats.errors+pfStats.joinFail} | hits ${pfStats.hits} | FB ${pfStats.fireballs||0} | LSP ${pfPots}/${pfCfg.maxPots} | MPpot ${pfManaPots}/${pfCfg.maxManaPots} | heals ${pfHeals}${pfTarget?' | '+pfTarget:''}`:`${pfLastRun} | ${pfCfg.strategy}${pfCfg.strategy==='AUTO'?' default':' selected'} | LSP ${pfLargePotsAvail==null?'?':pfLargePotsAvail} avail | HP ${pfHpPotsAvail==null?'?':pfHpPotsAvail} avail | ManaPot ${pfManaPotsAvail==null?'?':pfManaPotsAvail} avail | Fireball ${pfCfg.useFireball?'ON':'off'} | Auto-open ${pfCfg.autoOpen?(pfAutoBusy?'RUNNING':'armed'):'off'}`);
        updateGribbleUI();pfUiRender();
    }
    window.pfToggle=(e,id)=>{e?.stopPropagation();if(pfAutoBusy||!pfRunLeaseAvailable())return;pfActive?(pfInst==id&&pfHalt()):pfRunPriorityFlow(id)};
    window.pfRunGribble10M=(e,id)=>{e?.stopPropagation();if(pfAutoBusy||!pfRunLeaseAvailable())return;pfManualFinalGribble(id)};
    // Compatibility shim for a stale open tab's button. Gribble no longer has OFF.
    window.pfToggleCollectionGribble=e=>{
        e?.stopPropagation?.();
        pfLog('Gribble AUTO','ALWAYS ON in the lowest-current-HP collection queue; dedicated 1 LSP per instance, corpses first');
        pfUpdate();
    };
    window.pfSetStrategy=e=>{e?.stopPropagation();pfCfg.strategy=['AUTO','A','C','D'].includes(e.target.value)?e.target.value:'AUTO';pfSave();pfLog('Dungeon strategy saved',`${pfCfg.strategy}; current target finishes before next target is chosen`);pfUpdate()};
    window.pfSetSmall=e=>{e?.stopPropagation();pfCfg.useSmall=false;pfSave();pfLog('Shadowbridge Small potion mode',pfCfg.useSmall?'ON':'OFF');pfUpdate()};
    window.pfSetSmallPots=e=>{e?.stopPropagation();pfCfg.maxSmall=Math.max(0,Math.min(100,parseInt(e.target.value)||0));pfSave();pfLog('Shadowbridge Small potion limit',String(pfCfg.maxSmall));pfUpdate()};
    window.pfClearSmallHold=(e,id)=>{e?.stopPropagation();const led=pfLedger(id);if(!led.smallBlocked)return;
        if(!confirm('Only clear the Small potion verification hold AFTER confirming the game stamina and potion inventory manually. The reserved potion count will NOT be reset. Continue?'))return;
        pfLedgerSet(id,{smallBlocked:false});pfLog('Small potion hold cleared by user',`#${id}; reserved count ${led.prioritySmall} retained`);pfUpdate();};
    window.pfSetPots=e=>{e?.stopPropagation();pfCfg.maxPots=Math.max(0,Math.min(parseInt(e.target.value)||0,9999));/* 5.1.4.5 */pfSave();pfLog('Dungeon LSP limit saved',String(pfCfg.maxPots));pfUpdate()};
    window.pfSetAutoHealMode=e=>{e?.stopPropagation();pfCfg.autoHealMode=['off','dead','10','25'].includes(e.target.value)?e.target.value:'off';pfSave();pfLog('Dungeon heal mode saved',pfCfg.autoHealMode);pfUpdate()};
    window.pfSetFireball=e=>{e?.stopPropagation();pfCfg.useFireball=!!e.target.checked;
        try{localStorage.setItem('dagorath_fireball_optin_v1','1')}catch{}
        if(!pfCfg.useFireball)document.querySelectorAll('button[data-dm-fireball="1"]').forEach(b=>b.remove());
        pfSave();pfLog('Dungeon Fireball setting saved',String(pfCfg.useFireball));pfUpdate()};
    window.pfSetManaPots=e=>{e?.stopPropagation();pfCfg.maxManaPots=Math.max(0,parseInt(e.target.value)||0);pfSave();pfLog('Dungeon Mana Potion limit saved',String(pfCfg.maxManaPots));pfUpdate()};
    window.pfSetAutoOpen=e=>{e?.stopPropagation();pfCfg.autoOpen=!!e.target.checked;if(!pfCfg.autoOpen)pfClearResourceRetry();pfSave();pfAutoArmed=pfCfg.autoOpen;pfUiNotice=null;pfLog('Auto dungeon settings',pfCfg.autoOpen?'Auto enabled; future instances permitted':'Auto disabled; current sequence stops at its next safe boundary');pfUpdate()};
    window.dmSetShadowBoss=e=>{
        e?.stopPropagation();
        const v=e.target.value;
        // 5.1.4.2: a new target checks a dungeon already marked complete again (damage done is re-read).
        if(v!=='off'){try{localStorage.setItem('dagorath_sb_boss_cap',SB_BOSS_CAPS[v]?v:'7B');localStorage.removeItem(PF_AUTO_COMPLETE_KEY)}catch{}}
        window.pfSetFinalBoss({stopPropagation(){},target:{checked:v!=='off'}});
        document.querySelectorAll('.priority-final-boss-cap').forEach(x=>x.value=v);
    };
    window.pfSetFinalBoss=e=>{
        e?.stopPropagation();
        const enabled=!!e.target.checked;
        try{
            const stored=JSON.parse(localStorage.getItem(PF_KEY)||'{}');
            localStorage.setItem(PF_KEY,JSON.stringify({...stored,finalBossEnabled:enabled}));
            pfCfg.finalBossEnabled=enabled;
        }catch(err){pfLog('Final boss setting failed',String(err?.message||err));pfUpdate();return;}
        if(!enabled&&pfProfile==='SB_BOSS')pfStopFlag=true;
        pfLog('Shadowbridge final boss setting',enabled?`ON — ${dmShadowBossLabel()}, after Castle`:'OFF — collection and Gribble only');
        pfUpdate();
        if(pfCfg.autoOpen&&!pfAutoBusy)setTimeout(pfWatchShadowbridgeOpen,100);
    };
    window.addEventListener('storage',event=>{
        if(event.key!==PF_KEY||!event.newValue)return;
        try{
            const enabled=JSON.parse(event.newValue).finalBossEnabled!==false;
            if(enabled===pfCfg.finalBossEnabled)return;
            pfCfg.finalBossEnabled=enabled;
            if(!enabled&&pfProfile==='SB_BOSS')pfStopFlag=true;
            pfUpdate();
        }catch{}
    });
    window.pfShowLog=e=>{
        e?.stopPropagation();
        const lines=pfLogBuffer.slice(-120).map(x=>`${x.t.replace('T',' ').replace('Z','')} | ${x.msg}${x.meta?' | '+x.meta:''}`).join('\n')||'No log entries yet';
        let p=document.getElementById('pf-log-panel');if(p)p.remove();p=document.createElement('div');p.id='pf-log-panel';p.style='position:fixed;inset:8% 5%;z-index:100000;background:#11131b;border:1px solid #7e57c2;border-radius:10px;padding:12px;color:#ddd;box-shadow:0 12px 40px #000;';
        p.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="color:#ce93d8">Priority Farm local log</b><button id="pf-log-close" style="background:#333;color:#fff;border:0;border-radius:4px;padding:4px 8px">×</button></div><textarea readonly style="width:100%;height:75vh;background:#080910;color:#cfd8dc;border:1px solid #333;padding:8px;font:11px monospace;box-sizing:border-box">${lines.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</textarea>`;
        document.body.appendChild(p);p.querySelector('#pf-log-close').onclick=()=>p.remove();
    };

    function updateGribbleUI() {
        document.querySelectorAll('.gribble-farm-btn').forEach(btn => {
            const isCurrent = gribbleActive && gribbleCurrentInst == btn.dataset.instanceId;
            btn.textContent = isCurrent ? '🛑 STOP' : '⚔️ FARM GRIBBLE';
            btn.disabled = pfAutoBusy || !pfRunLeaseAvailable() || (!isCurrent && gribbleActive) || pfActive;
            btn.style.background = pfAutoBusy || !pfRunLeaseAvailable() ? '#333' : isCurrent ? '#b71c1c' : ((gribbleActive || pfActive) ? '#333' : '#1976d2');
            btn.style.color = (pfAutoBusy || !pfRunLeaseAvailable() || (!isCurrent && gribbleActive) || pfActive) ? '#888' : 'white';
            btn.title=pfAutoBusy?'Auto Dungeon is running. Manual starts are blocked.':!pfRunLeaseAvailable()?'Dungeon is running in another tab.':'';
        });
        pfUiRender();
    }
    function updateGribbleCounters(instanceId) {
        const g = window.gribbleInstanceDataMap?.[instanceId]?.gribble;
        if (!g) return;
        ['million', 'under', 'dead'].forEach(k => {
            const el = document.getElementById(`gribble-count-${k}-${instanceId}`);
            if (el) el.textContent = g[`count${k.charAt(0).toUpperCase() + k.slice(1)}`];
        });
    }

    async function gribbleUseAutoFsp(state,cost=GRIBBLE_SKILL.cost){
        if(!state||!pfRunLeaseOwned())return false;
        const led=pfLedger(gribbleCurrentInst);
        const priorityPool=state.pool==='priority';
        state.used=Math.max(state.used||0,
            priorityPool ? (led.priorityFsp||0) : (led.gribbleFsp||0));

        // Full verified stamina is always consumed first. At ZERO only,
        // check Event 115 -> Shadowbridge corpses BEFORE any authorised LSP.
        const prevInst=pfInst;
        try{
            pfInst=gribbleCurrentInst;
            if(!(await pfRefreshSta(true))){pfLog('Gribble SAFETY STOP','Stamina cannot be verified before corpse/LSP');return false;}
            state.currentSta=pfSta;
            if((pfSta||0)>=cost)return true;
            if(await pfTryCorpseLevelBeforeFsp()){
                if(!(await pfRefreshSta(true)))return false;
                state.currentSta=pfSta;
                if((pfSta||0)>=cost){
                    pfLog('Gribble corpse refill',`instance #${gribbleCurrentInst} | All dungeons -> Waves | stamina ${pfSta}/${pfMaxSta} | LSP preserved ${state.used}/${state.max}`);
                    return true;
                }
            }
        }finally{
            pfInst=prevInst;
        }

        // No refill: only now consider an explicitly authorised potion.
        if(pfCorpseScanUncertain){
            pfLog('Gribble stamina safety stop','Event/older dungeon scan incomplete; LSP preserved');
            return false;
        }
        if(state.used>=state.max){
            // Rebuild the same state a manual restart would rebuild before declaring
            // resources exhausted. Never lower below the persistent verified ledger.
            await pfInventory(true);
            await pfRefreshSta(true);
            const freshLed=pfLedger(gribbleCurrentInst);
            const verifiedUsed=priorityPool ? (freshLed.priorityFsp||0) : (freshLed.gribbleFsp||0);
            if(verifiedUsed<state.used){
                pfLog('Gribble LSP state reconciled',`transient counter ${state.used}/${state.max} -> persistent verified ${verifiedUsed}/${state.max}`);
                state.used=verifiedUsed;
            }
            if((pfSta||0)>=cost){state.currentSta=pfSta;return true;}
            if(state.used>=state.max){
                pfLog('Gribble stamina stop',`verified LSP limit ${state.used}/${state.max} reached | inventory ${pfLargePotsAvail==null?'?':pfLargePotsAvail}`);
                return false;
            }
        }
        if(!(await pfRefreshSta(true))){pfLog('Gribble SAFETY STOP','Stamina verification failed immediately before LSP');return false;}
        if(pfSta>=cost){state.currentSta=pfSta;return true;}
        if(!(await pfConsumeFspVerified(priorityPool?'Priority LSP':'Gribble LSP')))return false;
        state.used++;
        if(priorityPool){
            pfPots=state.used;
            pfLedgerSet(gribbleCurrentInst,{priorityFsp:state.used});
            pfLog('Priority LSP used',`${state.used}/${state.max} for Gribble in instance #${gribbleCurrentInst} | stamina ${pfSta}/${pfMaxSta}`);
        }else{
            pfLedgerSet(gribbleCurrentInst,{gribbleFsp:state.used});
            pfLog('Gribble LSP used',`${state.used}/${state.max} | stamina ${pfSta}/${pfMaxSta}`);
        }
        state.currentSta=pfSta;
        pfUpdate();
        return true;
    }

    async function runSlashLoop(mob,cap=gribbleCap,autoFspState=null,collectionMode=false) {
        // Gribble Join/Attack are session-authenticated, but validate the same
        // native game USER_ID as Dungeon Loot before any mutating request.
        try { await dgVerifiedUserId(); }
        catch (e) {pfLog('Gribble SAFETY STOP',`${e.message}; no attack sent`);return 'safety';}
        if(collectionMode){
            const pre=await pfCollectionReadCurrentMob(mob);
            if(!pre)return'unreachable';
            const known=pre.isJoined?await pfDamage(pre):0;
            if(pfCollectionReachableCap(pre,known,pfCollectionStrictHp(pre),cap,true)<cap){
                pfLog('AUTO Gribble no-overkill precheck',`${mob.name} #${mob.dgmid}: damage ${pfFmt(known)} + HP ${pfFmt(pre.currentHp)} cannot reach 10M`);
                return'unreachable';
            }
        }
        if(!(await pfEnsureHealth(mob))){
            pfLog('Gribble stopped','HP/heal unavailable before join');
            return 'health';
        }
        if(!(await pfJoin(mob))){
            pfLog('Gribble join failed',`${mob.name} #${mob.dgmid}`);
            return 'join';
        }
        let currentTotal = await fetchBossDamage(mob.instanceId, mob.dgmid);
        let liveHp=null,rivals=false; // 5.1.4.3
        if (currentTotal >= cap) return true;
        if(collectionMode){
            const fresh=await pfCollectionReadCurrentMob(mob);
            if(!fresh||pfCollectionReachableCap(mob,currentTotal,pfCollectionStrictHp(fresh),cap,true)<cap){
                pfLog('AUTO Gribble no-overkill skip',`${mob.name} #${mob.dgmid}: ${pfFmt(currentTotal)} personal dmg + ${pfFmt(fresh?.currentHp||0)} HP cannot reach ${pfFmt(cap)}; no LSP/attack`);
                return'unreachable';
            }
            liveHp=pfCollectionStrictHp(fresh);
        }
        // A new run or an externally restored session can start with stale pfSta.
        if(!(await pfRefreshSta(true))){
            pfLog('Gribble SAFETY STOP',`${mob.name} #${mob.dgmid} | initial stamina unreadable`);
            return 'safety';
        }
        if(autoFspState)autoFspState.currentSta=pfSta;
        let zeroHits=0, lastData=null, rateLimitRetries=0;
        while (gribbleActive && currentTotal < cap) {
            // Use ALL verified current stamina before considering loot or an LSP.
            // Only the explicit 0-stamina path may invoke gribbleUseAutoFsp.
            if(autoFspState){
                if(!Number.isFinite(autoFspState.currentSta)){
                    if(!(await pfRefreshSta(true))){
                        pfLog('Gribble SAFETY STOP',`${mob.name} #${mob.dgmid} | stamina could not be read`);
                        return 'safety';
                    }
                    autoFspState.currentSta=pfSta;
                }
                if(autoFspState.currentSta<GRIBBLE_SKILL.cost){
                    if(!(await pfRefreshSta(true))){
                        pfLog('Gribble SAFETY STOP',`${mob.name} #${mob.dgmid} | failed authoritative stamina verification before refill`);
                        return 'safety';
                    }
                    autoFspState.currentSta=pfSta;
                    if(pfSta<GRIBBLE_SKILL.cost){
                        pfLog('Gribble zero stamina verified',`${mob.name} #${mob.dgmid} | stamina ${pfSta}/${pfMaxSta}; Waves -> dungeon fallback -> authorised LSP`);
                        if(!(await gribbleUseAutoFsp(autoFspState)))return 'stamina';
                    }
                }
            }else{
                // Standalone FARM GRIBBLE never has an authorised LSP quota.
                // Stop safely at zero rather than sending repeated rejected attacks.
                if(pfSta==null && !(await pfRefreshSta(true)))return 'safety';
                if(pfSta<GRIBBLE_SKILL.cost){
                    if(!(await pfRefreshSta(true)))return 'safety';
                    if(pfSta<GRIBBLE_SKILL.cost){
                        const previous=pfInst;
                        try{
                            pfInst=gribbleCurrentInst;
                            if(await pfTryCorpseLevelBeforeFsp() && await pfRefreshSta(true) && pfSta>=1){
                                pfLog('Standalone Gribble corpse refill',`#${gribbleCurrentInst} | All dungeons -> Waves; no LSP authorised`);
                                continue;
                            }
                        }finally{pfInst=previous;}
                        pfLog('Gribble stamina stop',pfCorpseScanUncertain
                            ? 'Corpse scan uncertain: LSP preserved; no retry'
                            : 'No verified corpse refill; standalone has no LSP authorisation');
                        return 'stamina';
                    }
                }
            }

            // 5.1.4.3: same finisher as the other mobs.
            let finisher=null;
            if(collectionMode&&liveHp!==null&&cap-currentTotal>liveHp){
                const plan=dmFinisherPlan(mob,cap-currentTotal,liveHp,rivals);
                if(!plan)return'unreachable';
                if((pfSta||0)<plan.cost){
                    if(!autoFspState||!(await gribbleUseAutoFsp(autoFspState,plan.cost))||(pfSta||0)<plan.cost){
                        pfLog('Finisher skipped',`${mob.name} #${mob.dgmid}: needs ${plan.cost} stamina, have ${pfSta??'?'}`);
                        return 'unreachable';
                    }
                    const again=await pfCollectionReadCurrentMob(mob);
                    if(!again)return'unreachable';
                    liveHp=pfCollectionStrictHp(again);
                    continue;
                }
                finisher={id:plan.first.id,cost:plan.first.cost,name:plan.first.label};
                pfLog('Finisher',`${mob.name} #${mob.dgmid} | ${pfFmt(liveHp)} HP left, ${pfFmt(cap-currentTotal)} missing | ${finisher.name} now, ${plan.cost} stamina in ${plan.swings} swing(s)`);
            }
            const skill=finisher||gribbleChooseAttack(cap-currentTotal,pfSta||0);
            if(!skill){
                pfLog('Gribble SAFETY STOP',`${mob.name} #${mob.dgmid} | no affordable skill with stamina ${pfSta??'?'}`);
                return 'safety';
            }
            if(!pfRunLeaseOwned()){
                pfLog('Gribble SAFETY STOP','Exclusive lease lost before damage POST');
                return 'safety';
            }
            const before=currentTotal;
            let data=null, httpStatus=null, raw='';
            try{
                await dmPauseBeforeHit();
                const response=await postForm(URLS.damage, {instance_id:mob.instanceId,dgmid:mob.dgmid,skill_id:skill.id,stamina_cost:skill.cost});
                httpStatus=response.status;
                raw=await response.text();
                try{data=JSON.parse(raw)}catch{data=null}
            }catch(e){
                // An uncertain mutating POST MUST NOT be blindly repeated.
                const rec=await fetchBossDamage(mob.instanceId,mob.dgmid);
                if(rec>before){data={status:'success',totaldmgdealt:rec,reconciled:true}}
                else{
                    pfLog('Gribble SAFETY STOP',`${mob.name} #${mob.dgmid} | ambiguous attack: ${e?.message||e} | damage ${before}->${rec}; no retry`);
                    return 'safety';
                }
            }
            if(!data){
                const rec=await fetchBossDamage(mob.instanceId,mob.dgmid);
                if(rec>before)data={status:'success',totaldmgdealt:rec,reconciled:true};
                else{
                    pfLog('Gribble SAFETY STOP',`${mob.name} #${mob.dgmid} | non-JSON HTTP ${httpStatus} | ${raw.replace(/\s+/g,' ').slice(0,250)} | no retry`);
                    return 'safety';
                }
            }
            lastData=data;
            if(data.status!=='success'){
                const msg=String(data.message||data.error||'');
                pfLog('Gribble attack rejected',`${mob.name} #${mob.dgmid} | HTTP ${httpStatus??'?'} | ${msg.slice(0,250)} | sta ${pfSta??'?'}`);
                if(/you are dead|player is dead|you're dead/i.test(msg)){
                    if(await pfUseHeal(mob))continue;
                    return 'health';
                }
                if(/slow down|too quickly|rate.?limit/i.test(msg)||httpStatus===429){
                    if(rateLimitRetries++<2){
                        pfLog('Gribble explicit rate limit','Rejected by server; waiting 15 seconds, then reconciling damage before a retry');
                        await sleep(15000);
                        const rec=await fetchBossDamage(mob.instanceId,mob.dgmid);
                        if(rec>before){currentTotal=rec;continue;}
                        continue;
                    }
                    pfLog('Gribble SAFETY STOP','Rate limit persists after 2 explicit rejections');
                    return 'safety';
                }
                if(/stamina|not enough energy|insufficient energy/i.test(msg)){
                    pfMarkStaminaDenied(`${mob.name} ${skill.name} HTTP ${httpStatus??'?'}`);
                    if(!(await pfRefreshSta(true))){pfLog('Gribble SAFETY STOP','Cannot verify stamina after explicit rejection');return 'safety';}
                    if(autoFspState)autoFspState.currentSta=pfSta;
                    if(pfSta<GRIBBLE_SKILL.cost){
                        if(autoFspState && await gribbleUseAutoFsp(autoFspState))continue;
                        return 'stamina';
                    }
                    if(pfSta<skill.cost){
                        // A stronger skill may have become unaffordable. Choose a
                        // cheaper attack next iteration; NEVER consume an LSP yet.
                        pfLog('Gribble skill downshift',`${skill.name} needs ${skill.cost}, verified stamina ${pfSta}; choosing lower-cost skill`);
                        continue;
                    }
                    pfLog('Gribble SAFETY STOP',`Server rejected ${skill.name} stamina despite confirmed ${pfSta}; not switching targets or spending LSP`);
                    return 'safety';
                }
                pfLog('Gribble SAFETY STOP',`Unexpected attack rejection: ${msg.slice(0,250)||JSON.stringify(data).slice(0,250)}; remaining monsters not abandoned`);
                return 'safety';
            }
            rateLimitRetries=0;
            if(data.stamina!==undefined && Number.isFinite(Number(data.stamina))){
                await pfAcceptServerStamina(data.stamina,`${mob.name} Gribble hit`);
            }else if(Number.isFinite(pfSta)){
                pfSta=Math.max(0,pfSta-skill.cost);
            }
            if(autoFspState)autoFspState.currentSta=pfSta;

            const reported=Number(data.totaldmgdealt);
            if(!Number.isFinite(reported)||reported<before){
                const rec=await fetchBossDamage(mob.instanceId,mob.dgmid);
                if(rec>=before)currentTotal=rec;
                else{pfLog('Gribble SAFETY STOP',`${mob.name} #${mob.dgmid} | damage regressed/unreadable`);return 'safety';}
            }else currentTotal=reported;
            if(currentTotal>before){gribbleRecordAttack(skill,currentTotal-before);dmHitSample(mob.name,skill,currentTotal-before);}
            if(currentTotal<=before){
                if(++zeroHits>=3){pfLog('Gribble SAFETY STOP',`${mob.name} #${mob.dgmid} | three successful replies without progress`);return 'safety';}
            }else zeroHits=0;
            pfLog('Gribble hit',`${mob.name} #${mob.dgmid} | ${skill.name} (${skill.cost} stamina) +${pfFmt(Math.max(0,currentTotal-before))} | ${pfFmt(currentTotal)}/${pfFmt(cap)} | verified/local stamina ${pfSta??'?'}`);
            showStatusPanel(`⚔️ Farm Gribble : ${currentTotal.toLocaleString()} / ${cap>=10_000_000?'10M':'1M'}${autoFspState?` | ${autoFspState.pool==='priority'?'Priority':'AUTO'} LSP ${autoFspState.used}/${autoFspState.max}`:''}`, '#FFD369');
            if(currentTotal>=cap)break;
            if(collectionMode){
                let hp=pfCollectionResponseHp(data);
                if(hp===null){
                    const live=await pfCollectionReadCurrentMob(mob);
                    if(!live)return'unreachable';
                    hp=pfCollectionStrictHp(live);
                }
                if(liveHp!==null&&hp<liveHp-(currentTotal-before)*1.02)rivals=true;
                liveHp=hp;
                if(pfCollectionReachableCap(mob,currentTotal,hp,cap,true)<cap){
                    pfLog('AUTO Gribble stop after attack',`${mob.name} #${mob.dgmid}: ${pfFmt(currentTotal)} damage + ${pfFmt(hp)} HP < ${pfFmt(cap)}; preserving remaining stamina/LSP`);
                    return'unreachable';
                }
            }
            if(data.hp && Number(data.hp.value)<=0)return false;
            const playerHpAfter=Number(data.retaliation?.user_hp_after);
            if(Number.isFinite(playerHpAfter)){
                const threshold=pfCfg.autoHealMode==='25'?25:pfCfg.autoHealMode==='10'?10:0;
                const hpMax=(await pfPlayerHp(mob))?.max||0;
                const pct=hpMax>0?(playerHpAfter/hpMax)*100:100;
                if(playerHpAfter<=0||(threshold>0&&pct<=threshold)){
                    pfLog('Gribble auto-heal trigger',`${mob.name}: retaliation player HP ${playerHpAfter}${hpMax?'/'+hpMax:''}`);
                    if(await pfUseHeal(mob))continue;
                    return 'health';
                }
            }
            await sleep(GRIBBLE_ATK_DELAY);
        }
        if(currentTotal>=cap)return true;
        if(lastData && Number(lastData.hp?.value)<=0 && lastData.hp)return false;
        return null;
    }

    async function startGribbleFarming(instanceId,capOverride=null,autoSequence=false,autoFspMax=0,fspPool='gribble',onlyDgmid=null) {
        if (gribbleActive || pfActive || gribbleRunning || pfPriorityRunning || castleBusy || polyPveBusy || (pfAutoBusy&&!autoSequence))
            return {started:false,capped:0,dead:0,fsp:0};
        if(!pfAcquireRunLease(`Gribble #${instanceId}`))return{started:false,capped:0,dead:0,fsp:0,reason:'another tab owns dungeon automation'};
        gribbleRunning=true;
        const runCap=capOverride||gribbleCap;
        gribbleActive = true; gribbleCurrentInst = instanceId; gribbleUserStop = false;
        gribbleDamagePerSta=null; // Require a fresh Slash calibration for this run.
        const capLabel = runCap>=10_000_000?'10M':'1M';
        let runCapped=0,runDead=0,runJoinFail=0,runErrors=0,healthFailed=false,staminaFailed=false,safetyFailed=false;
        const ledForRun=pfLedger(instanceId);
        const autoFspState = autoSequence && autoFspMax>0
            ? {
                max:autoFspMax,
                used:fspPool==='priority' ? ledForRun.priorityFsp : ledForRun.gribbleFsp,
                currentSta:null,
                pool:fspPool
              }
            : null;
        let foundTargets=false;
        const definitive=new Set();
        const attempts=new Map();

        try {
        if(autoFspState){
            await pfInventory(true);
            await pfRefreshSta(true);
            autoFspState.currentSta=pfSta;
        }

        showStatusPanel(`⚔️ Farm Gribble (${capLabel}) in instance #${instanceId}${autoFspState?` | ${autoFspState.pool==='priority'?'Priority':'AUTO'} LSP ${autoFspState.used}/${autoFspState.max}`:''}...`);
        updateGribbleUI();
        await sleep(1000);
            outer:
            for (const locId of GRIBBLE_LOCS) {
                if (!gribbleActive) break;

                // Re-scan after each batch. A single location snapshot can be incomplete
                // or stale after joins/attacks; AUTO stage must try every viable Gribble.
                for(let scanRound=1;scanRound<=25&&gribbleActive;scanRound++){
                    const snapshot=await fetchMonstersFromLocation(instanceId,locId);
                    const targets=snapshot.filter(m=>
                        pfNorm(m.name)===PF_GRIBBLE &&
                        !dmMonsterDisabled(m.name,'Gribble') &&
                        (onlyDgmid==null||String(m.dgmid)===String(onlyDgmid)) &&
                        !m.isDead &&
                        m.dgmid &&
                        !definitive.has(String(m.dgmid))
                    );

                    if(!targets.length)break;
                    foundTargets=true;
                    pfLog('Gribble rescan',`instance #${instanceId} loc ${locId} round ${scanRound} | ${targets.length} viable target(s)`);

                    let progressed=false;
                    for(const t of targets){
                        if(!gribbleActive)break outer;
                        const key=String(t.dgmid);
                        const n=(attempts.get(key)||0)+1;
                        attempts.set(key,n);

                        const res=await runSlashLoop(t,runCap,autoFspState,autoSequence&&onlyDgmid!=null);
                        const g=window.gribbleInstanceDataMap?.[instanceId]?.gribble;

                        if(res===true){
                            definitive.add(key);runCapped++;progressed=true;
                        }else if(res===false){
definitive.add(key);runDead++;progressed=true;
                        }else if(res==='unreachable'){
                            definitive.add(key);progressed=true;
                            pfLog('Gribble collection skipped',`${t.name} #${key}: loot target out of reach, also with a finisher`);
                        }else if(res==='health'){
                            healthFailed=true;break outer;
                        }else if(res==='join'){
                            // Join failures are definitive for this pass; do not loop forever.
                            definitive.add(key);runJoinFail++;progressed=true;
                        }else if(res==='stamina'){
                            staminaFailed=true;break outer;
                        }else if(res==='safety'){
                            safetyFailed=true;runErrors++;pfLog('Gribble global SAFETY STOP',`#${instanceId} | ${t.name} #${t.dgmid} | remaining targets preserved`);break outer;
                        }else{
                            // Ambiguous/network stop: reconcile damage and allow one retry
                            // on a fresh location snapshot if the target is still below cap.
                            const dmg=await fetchBossDamage(instanceId,t.dgmid);
                            if(dmg>=runCap){
                                definitive.add(key);runCapped++;progressed=true;
                            }else if(n>=2){
                                definitive.add(key);runErrors++;progressed=true;
                                pfLog('Gribble target abandoned',`${t.name} #${t.dgmid} | ${pfFmt(dmg)}/${pfFmt(runCap)} after ${n} attempts`);
                            }else{
                                pfLog('Gribble target retry',`${t.name} #${t.dgmid} | ${pfFmt(dmg)}/${pfFmt(runCap)} | fresh rescan`);
                            }
                        }

                        if(g&&runCap===1_000_000){
                            if(res===true)g.countMillion++;
                            else if(res===false)g.countDead++;
                            updateGribbleCounters(instanceId);
                        }

                        // Do not stop just because the LSP quota is exhausted:
                        // the next hit can still be funded by a corpse level-up.
                        // runSlashLoop invokes gribbleUseAutoFsp (corpse first) at 0 stamina.
                    }

                    if(!progressed){
                        await sleep(250);
                    }else{
                        await sleep(180);
                    }
                }
            }
        } catch (e) {
            console.error('Gribble error:', e);
            runErrors++;
            pfLog('Gribble scan error',e?.message||String(e));
        }
        finally {
            gribbleActive = false; gribbleRunning=false; gribbleCurrentInst = null;
            pfReleaseRunLease();
            const msg = gribbleUserStop ? 'Farm stopped manually.' : safetyFailed ? 'Gribble SAFETY STOP — inspect LOG.' : staminaFailed ? 'Gribble stopped: stamina/corpse/LSP exhausted.' : (!foundTargets ? 'No Gribble found.' : 'Farm complete.');
            const color = safetyFailed ? '#f44336' : gribbleUserStop || staminaFailed ? '#fbc02d' : (!foundTargets ? '#888' : '#4caf50');
            showStatusPanel(msg, color);
            setTimeout(() => { removeStatusPanel(); if (foundTargets && typeof window.scanMobs === 'function') window.scanMobs(); }, 2000);
            updateGribbleUI();
        }
        const fspUsed=autoFspState?.used||0;
        pfLog('Gribble run ended',`#${instanceId} ${capLabel} capped ${runCapped} dead ${runDead} | join ${runJoinFail} err ${runErrors} | ${autoFspState?.pool==='priority'?'Priority':'AUTO'} LSP ${fspUsed}/${autoFspState?.max||0}`);
        return {started:true,capped:runCapped,dead:runDead,joinFail:runJoinFail,errors:runErrors,fsp:fspUsed,healthFailed,staminaFailed,safetyFailed};
    }

    window.toggleGribbleFarm = (e, id) => {
        e?.stopPropagation();
        if(pfAutoBusy||!pfRunLeaseAvailable())return;
        if (gribbleActive) { if (gribbleCurrentInst == id) { gribbleUserStop = true; gribbleActive = false; updateGribbleUI(); } return; }
        startGribbleFarming(id);
    };
    window.toggleGribbleCap = (e) => {
        e?.stopPropagation();
        const caps = Object.keys(GRIBBLE_CAPS);
        const next = caps[(caps.findIndex(k => GRIBBLE_CAPS[k] === gribbleCap) + 1) % caps.length];
        gribbleCap = GRIBBLE_CAPS[next];
        try { localStorage.setItem('dagorath_gribble_cap', next); } catch { }
        document.querySelectorAll('.gribble-cap-btn').forEach(btn => { btn.textContent = next; btn.title = `Change cap (current: ${next})`; });
        updateGribbleUI();
    };

    // The final Shadowbridge boss is NOT part of the normal HP/loot queue.
    // Never enter room 5 while a single normal monster in rooms 1-4 is alive.
    // All four source pages must be verified; a blank/failed read is NOT a clear.
    async function pfShadowBossGate(instanceId){
        const normals=await Promise.all(SB_LOCS.map(async locId=>{
            const html=await getHTML(`${URLS.loc}?instance_id=${instanceId}&location_id=${locId}`);
            if(typeof html!=='string'||!html.trim())throw Error(`Boss gate: room ${locId} not verified`);
            const doc=parseDoc(html),cards=parseMonstersFromLocationDoc(doc,instanceId,locId);
            if(!cards.length)throw Error(`Boss gate: room ${locId} has no confirmed monster cards`);
            return cards;
        }));
        const alive=normals.flat().filter(m=>!m.isDead);
        if(alive.length){
            return {status:'wait',reason:`${alive.length} normal monster(s) still alive across rooms 1-4`};
        }
        const html=await getHTML(`${URLS.loc}?instance_id=${instanceId}&location_id=${PF_SHADOW_BOSS_LOC}`);
        if(typeof html!=='string'||!html.trim())throw Error('Boss room 5 not verified (empty response)');
        const doc=parseDoc(html),bosses=parseMonstersFromLocationDoc(doc,instanceId,PF_SHADOW_BOSS_LOC);
        const roomText=String(doc.body?.textContent||'').replace(/\s+/g,' ').toLowerCase();
        if(bosses.some(m=>m.isLocked)||(!bosses.some(m=>!m.isDead&&m.dgmid)&&/\b(?:boss room|room 5|boss)\s+(?:is\s+)?locked\b/.test(roomText))){
            return {status:'wait',reason:'room 5 is still locked'};
        }
        const living=bosses.filter(m=>!m.isDead&&m.dgmid);
        if(living.length>1)throw Error('Boss gate: multiple alive room-5 bosses; refuse ambiguous selection');
        if(living.length===1){
            const boss=living[0];
            if(pfCollectionStrictHp(boss)===null)throw Error(`Boss gate: ${boss.name} has no verified live HP`);
            return {status:'attack',boss};
        }
        if(bosses.length&&bosses.every(m=>m.isDead))return {status:'done',reason:'room-5 boss already dead'};
        return {status:'wait',reason:'room 5 has not exposed a verified boss card yet'};
    }
    // Independent wait, but shares the existing delayed retry slot. This is
    // NOT a stamina shortage: other players may need to kill the normal mobs.
    // 5.1.4.2: with no automatic Castle / Cube PvE there is nothing to let go first, so the boss
    // doesn't sit out the 45 s "after Castle" delay or the 15 s start-up grace of every page load.
    function pfBossGoesLast(){return castleWantJoin()||castleWantAttack()||polyPveWantJoin()||polyPveWantAttack();}
    function pfBossReadyAt(nextAt){return pfBossGoesLast()?Math.max(Number(nextAt)||0,PF_BOOT_GRACE_UNTIL):Number(nextAt)||0;}
    function pfWaitShadowBoss(instanceId,reason){
        const id=String(instanceId),previous=pfGetResourceRetry();
        const attempts=previous?.id===id&&previous.stage===3?previous.attempts+1:1;
        const delay=30000; // 5.1.4.2: was 30 s, 60 s, then 120 s
        const row={id,stage:3,kind:'boss-gate-wait',attempts,nextAt:Date.now()+delay,reason:String(reason),at:Date.now()};
        try{localStorage.setItem(PF_AUTO_RESOURCE_RETRY_KEY,JSON.stringify(row))}catch{}
        pfLog('AUTO Shadowbridge boss waiting',`#${id}: ${reason} | retry in ${Math.ceil(delay/1000)}s`);
        pfUiSet('running',id,3,reason);
    }
    async function pfRunShadowBoss7B(instanceId,initialBoss){
        const id=String(instanceId);
        if(!pfShadowBossEnabled())return {status:'disabled',reason:'final boss OFF'};
        if(initialBoss?.name&&dmMonsterDisabled(initialBoss.name,'Boss 7B'))return {status:'disabled',reason:'boss unticked in ⚙️ Settings'};
        if(pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||castleBusy||polyPveBusy){
            throw Error('Boss 7B cannot start while another dungeon combat owns this tab');
        }
        if(!pfAcquireRunLease(`AUTO Shadowbridge boss 7B #${id}`))throw Error('Boss 7B cannot acquire nested dungeon lease');
        pfActive=true;pfPriorityRunning=true;pfInst=id;pfStopFlag=false;
        const led=pfLedger(id);
        pfPots=led.priorityFsp;pfHeals=0;pfManaPots=led.manaPots;
        pfManaSafetyBlocked=false;pfFspSafetyBlocked=false;
        pfSlash=null;pfObs={};pfFireballPerSta=null;pfProfile='SB_BOSS';pfTarget='';
        pfStats={total:1,current:1,capped:0,deadEarly:0,errors:0,joinFail:0,hits:0,fireballs:0};
        try{
            // Reconfirm the whole unlock condition immediately before doing
            // anything that can mutate combat/stamina, not just at queue exit.
            const gate=await pfShadowBossGate(id);
            if(!pfShadowBossEnabled())return {status:'disabled',reason:'final boss OFF'};
            if(gate.status==='wait')return {status:'wait',reason:gate.reason};
            if(gate.status==='done')return {status:'done',reason:gate.reason};
            const boss=gate.boss;
            if(String(boss.dgmid)!==String(initialBoss.dgmid))throw Error('Boss identity changed before attack');
            // v4.10.82: your ⚙️ DMG target for this boss replaces the default 7B.
            dmRecordSeen(boss.name,'shadowbridge',0);
            const BOSS_CAP=dmCustomCap(boss.name)||dmShadowBossCap();
            const existing=await fetchBossDamage(id,boss.dgmid);
            if(existing>=BOSS_CAP){
                pfLog('AUTO Shadowbridge boss already capped',`#${id} ${boss.name} #${boss.dgmid} | ${pfFmt(existing)}/${pfFmt(BOSS_CAP)}`);
                return {status:'done',reason:`${pfFmt(BOSS_CAP)} personal damage already recorded`};
            }
            const hp=pfCollectionStrictHp(boss);
            if(existing+hp<BOSS_CAP){
                pfLog('AUTO Shadowbridge boss unreachable',`${boss.name} #${boss.dgmid}: ${pfFmt(existing)} personal + ${pfFmt(hp)} live HP < ${pfFmt(BOSS_CAP)}; no stamina used`);
                return {status:'done',reason:`${pfFmt(BOSS_CAP)} no longer attainable; no overkill`};
            }
            if(!(await pfRefreshSta(true)))throw Error('Boss 7B: cannot verify stamina');
            await pfInventory(true);
            pfLog('AUTO Shadowbridge boss start',`#${id} | ${boss.name} #${boss.dgmid} | damage ${pfFmt(existing)}/${pfFmt(BOSS_CAP)} | live HP ${pfFmt(hp)} | stamina ${pfSta}`);
            showStatusPanel(`👑 Shadowbridge #${id}: ${boss.name} → ${pfFmt(BOSS_CAP)} personal damage`,'#7e57c2');
            if(!pfShadowBossEnabled())return {status:'disabled',reason:'final boss OFF'};
            // 5.1.4.2: top up BEFORE joining (normal mobs already do). A join refused at 0 stamina
            // counted as an error and was repeated every 2 minutes without ever using a potion.
            if(pfSta<1&&!(await pfEnsure(1)))return pfShadowBossEnabled()
                ?{status:'resource',reason:`no stamina; Large potions ${pfPots}/${pfCfg.maxPots} used for this dungeon`}
                :{status:'disabled',reason:'final boss OFF'};
            const calibration=await pfCalibrate(boss,BOSS_CAP,true);
            if(!pfShadowBossEnabled()||calibration.reason==='disabled')return {status:'disabled',reason:'final boss OFF'};
            if(!calibration.ok){
                if(calibration.reason==='unreachable'||calibration.reason==='cap'){
                    const now=await fetchBossDamage(id,boss.dgmid);
                    if(now>=BOSS_CAP)return {status:'done',reason:'7B verified at calibration'};
                    const fresh=await pfCollectionReadCurrentMob(boss);
                    if(!fresh)return {status:'done',reason:'boss died before calibration'};
                    const currentHp=pfCollectionStrictHp(fresh);
                    if(now+currentHp<BOSS_CAP)return {status:'done',reason:'7B impossible after rival attacks'};
                }
                if(calibration.reason==='stamina')return {status:'resource',reason:'boss 7B needs stamina/resources'};
                throw Error(`Boss 7B calibration failed: ${calibration.reason}`);
            }
            const result=await pfAttack({mob:boss,cap:BOSS_CAP});
            if(!pfShadowBossEnabled()||result==='disabled')return {status:'disabled',reason:'final boss OFF'};
            const final=await fetchBossDamage(id,boss.dgmid);
            if(final>=BOSS_CAP){
                pfLog('AUTO Shadowbridge boss 7B achieved',`${boss.name} #${boss.dgmid} | ${pfFmt(final)}/${pfFmt(BOSS_CAP)} | ${pfStats.hits} hits`);
                return {status:'done',reason:`${pfFmt(final)} personal damage (target ${pfFmt(BOSS_CAP)})`};
            }
            if(result==='stamina')return {status:'resource',reason:'boss 7B stamina/resources exhausted'};
            if(result==='dead'||result==='unreachable'){
                const fresh=await pfCollectionReadCurrentMob(boss);
                if(!fresh||final+pfCollectionStrictHp(fresh)<BOSS_CAP){
                    pfLog('AUTO Shadowbridge boss opportunity lost',`${boss.name} | ${pfFmt(final)}/${pfFmt(BOSS_CAP)} | ${result}`);
                    return {status:'done',reason:'boss died or 7B became unreachable'};
                }
            }
            throw Error(`Boss 7B stopped below target at ${pfFmt(final)}/${pfFmt(BOSS_CAP)}: ${result}`);
        }finally{
            pfActive=false;pfPriorityRunning=false;pfInst=null;pfProfile=null;pfTarget='';
            pfReleaseRunLease();pfUpdate();updateGribbleUI();
        }
    }

    function pfDeferShadowBoss(instanceId,reason,delayMs=30000){
        const id=String(instanceId),previous=pfGetResourceRetry();
        const attempts=previous?.id===id&&Number(previous.stage)===3?Math.min(99,previous.attempts+1):1;
        const row={id,stage:3,kind:'boss-deferred',attempts,nextAt:Date.now()+delayMs,reason,at:Date.now()};
        try{localStorage.setItem(PF_AUTO_RESOURCE_RETRY_KEY,JSON.stringify(row))}catch{}
        pfClearShadowPreempt(id,'final boss queued at lowest priority');
        pfPublishShadowReady(id,false);
        pfUiSet('stopped',id,3,`Final boss queued last; recheck in ${Math.ceil(delayMs/1000)}s`);
        pfLog('Shadowbridge final boss deferred',`#${id} | ${reason} | ${Math.ceil(delayMs/1000)}s; lower priorities released`);
    }
    async function pfRunLastPriorityShadowBoss(instanceId){
        const id=String(instanceId);
        if(pfAutoBusy||pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||castleBusy||polyPveBusy||!pfRunLeaseAvailable())return;
        if(!pfShadowBossEnabled()){pfFinishWithoutBoss(id);return;}
        const higher=pfHigherPriorityReady('shadow-boss');
        if(higher){pfDeferShadowBoss(id,`waiting for ${higher}`,30000);return;}
        // Only READ the boss gate until all higher-priority work is idle.
        const gate=await pfShadowBossGate(id);
        if(!pfShadowBossEnabled()){pfFinishWithoutBoss(id);return;}
        if(gate.status==='wait'){pfWaitShadowBoss(id,gate.reason);return;}
        if(gate.status==='done'){
            pfClearResourceRetry(id);pfMarkShadowbridgeComplete(id);
            pfUiSet('complete',id,3,gate.reason);
            return;
        }
        if(pfHigherPriorityReady('shadow-boss')||!pfRunLeaseAvailable()){
            pfDeferShadowBoss(id,'higher-priority job became ready during boss gate check',30000);return;
        }
        // Boss routine takes its own verified mutation lease. Do not retain a
        // preempt flag or a lease while waiting on insufficient stamina.
        pfAutoBusy=true;pfUiSet('running',id,3);
        try{
            const result=await pfRunShadowBoss7B(id,gate.boss);
            if(result.status==='disabled'||!pfShadowBossEnabled()){pfFinishWithoutBoss(id);}
            else if(result.status==='done'){
                pfClearResourceRetry(id);pfMarkShadowbridgeComplete(id);
                pfUiSet('complete',id,3,result.reason);
            }else if(result.status==='resource'){
                pfRecordResourceRetry(id,3,result.reason);
            }else{
                pfDeferShadowBoss(id,result.reason||'boss waiting',60000);
            }
        }catch(e){if(!pfShadowBossEnabled())pfFinishWithoutBoss(id);else pfRecordRuntimeRetry(id,3,e);}
        finally{pfAutoBusy=false;pfAutoArmed=pfCfg.autoOpen;pfUpdate();}
    }
    let pfForceRun=false,pfUserStopSeq=false;
    async function pfRunAutoSequence(instanceId){
        if(pfAutoBusy||pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||castleBusy||polyPveBusy)return false;
        if(!pfForceRun&&await dmAfBlocksAutoRun(`Shadowbridge #${instanceId}`)){
            pfUiSet('stopped',instanceId,1,'the game\'s Auto Farm is ON and "Game AF" says Leave on'); // 5.1.4.2: was only in the LOG
            return false;
        }
        if(pfAutoBusy||pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||castleBusy||polyPveBusy)return false;
        pfClearShadowPreempt(instanceId,'AUTO sequence entering mutation ownership');
        if(!pfAcquireRunLease(`AUTO Shadowbridge #${instanceId}`))return false;
        const id=String(instanceId);
        pfAutoBusy=true;pfAutoArmed=false;pfUserStopSeq=false;pfUiSet('running',instanceId,1);
        dmAfRunLabel=`Shadowbridge #${instanceId}`;
        // Fresh calibration only for this AUTO instance. No values leak from a
        // previous dungeon or an unrelated/manual Priority run.
        pfAutoCalibration={instanceId:id,at:0,targetsSinceCalibration:0,slash:null,obs:{}};
        pfLog('AUTO dungeon start',`Shadowbridge #${id} | collection by lowest live HP; Gribble ${dmGribbleLabel()} always ON; after all rooms 1-4 die, room-5 boss personal damage 7B`);
        try{
            const bossGateResume=(()=>{
                const last=pfGetResourceRetry();
                return !!(last && last.id===id && last.kind==='boss-gate-wait' &&
                    Number(last.stage)===3);
            })();
            // A passive gate check is read-only. No stamina refresh and no
            // already-completed loot queue until a boss is actually unlocked.
            if(!bossGateResume && !(await pfRefreshSta(true))){
                pfRecordStartupRetry(id,'Cannot verify stamina before any battle action');
                return false;
            }
            if(bossGateResume)pfLog('AUTO Shadowbridge gate recheck',`#${id} | skipped capped loot queue; checking rooms 1–4, then boss 7B`);
            pfClearStartupRetry();
            try{localStorage.setItem(PF_AUTO_SEEN_KEY,id)}catch{}

            // Re-read all four locations between victims. Another player can
            // reduce any monster's remaining HP while this automation is running.
            // Do not return to an already processed mob in this pass; on a future
            // resource-retry pass, persistent damage caps are checked again.
            const processed=new Set();
            let count=0,failedInRow=0;
            if(!bossGateResume) while(true){
                if(pfUserStopSeq){pfUiSet('stopped',instanceId,2,'Stopped by you');return false;}
                if(!pfCfg.autoOpen&&!pfForceRun){pfUiSet('stopped',instanceId,2,'AUTO disabled');return false;}
                pfUiSet('running',instanceId,1);
                const queue=await pfAutoQueueByStrategy(instanceId);
                const candidates=queue.filter(x=>!processed.has(String(x.mob.dgmid)));
                if(!candidates.length)break;

                // Confirm personal cumulative damage so that a resumed run
                // ignores fully-capped mobs, not only mobs previously processed
                // during this execution.
                let target=null;
                for(const x of candidates){
                    const existing=x.mob.isJoined?await pfDamage(x.mob):0;
                    if(existing>=x.cap){
                        processed.add(String(x.mob.dgmid));
                        pfLog('AUTO already capped',`${x.mob.name} #${x.mob.dgmid}: ${pfFmt(existing)}/${pfFmt(x.cap)}`);
                        continue;
                    }
                    const hp=pfCollectionStrictHp(x.mob);
                    if(hp===null){
                        // Never treat unparsed HP as the maximum. A failed parse
                        // must not cause stamina spending on an impossible target.
                        throw Error(`Shadowbridge #${id}: no verified live HP for ${x.mob.name} #${x.mob.dgmid}`);
                    }
                    const attainable=pfCollectionReachableCap(x.mob,existing,hp,x.cap,!!x.gribble);
                    if(!attainable||attainable<=existing){
                        processed.add(String(x.mob.dgmid));
                        pfLog('AUTO loot impossible (also with a finisher)',`${x.mob.name} #${x.mob.dgmid} | personal ${pfFmt(existing)} + live HP ${pfFmt(hp)} < next useful threshold; target ${pfFmt(x.cap)} | skipped without stamina`);
                        continue;
                    }
                    if(attainable<x.cap){
                        pfLog('AUTO lower loot tier',`${x.mob.name} #${x.mob.dgmid} | ${pfFmt(x.cap)} unavailable; attainable ${pfFmt(attainable)} with ${pfFmt(hp)} live HP`);
                        x.cap=attainable;
                    }
                    target=x;
                    break;
                }
                if(!target)continue;
                const m=target.mob, key=String(m.dgmid);
                const fresh=await pfCollectionReadCurrentMob(m);
                if(!fresh){
                    processed.add(key);
                    pfLog('AUTO target died before join',`${m.name} #${key}: no attack`);
                    continue;
                }
                const hp=pfCollectionStrictHp(fresh);
                const currentDamage=fresh.isJoined?await pfDamage(fresh):0;
                const canReach=pfCollectionReachableCap(fresh,currentDamage,hp,target.cap,!!target.gribble);
                if(!canReach||canReach<=currentDamage){
                    processed.add(key);
                    pfLog('AUTO HP preflight skip',`${m.name} #${key} | damage ${pfFmt(currentDamage)} + HP ${pfFmt(hp)} cannot reach next loot tier, also with a finisher (cap ${pfFmt(target.cap)})`);
                    continue;
                }
                if(canReach<target.cap){
                    pfLog('AUTO HP preflight lower tier',`${m.name} #${key}: ${pfFmt(target.cap)} -> ${pfFmt(canReach)}`);
                    target.cap=canReach;
                }
                pfUiSet('running',instanceId,2);
                pfLog('AUTO next by HP',`#${id} | target ${++count}: ${m.name} #${key} | HP ${pfFmt(hp)} / ${pfFmt(m.maxHp||0)} | loot ${target.loot} | Gribble=${!!target.gribble}`);
                showStatusPanel(`🤖 Shadowbridge #${id} | lowest HP first | ${m.name}: ${pfFmt(hp)} HP | ${target.loot}`,'#7e57c2');

                if(target.gribble){
                    // The same Gribble 10M and dedicated 1-LSP-per-instance pool
                    // are preserved. The target restriction prevents this helper
                    // from attacking a different Gribble with higher live HP.
                    const gr=await startGribbleFarming(instanceId,Math.min(dmGribbleTarget(),target.cap||Infinity),true,1,'gribble',key);
                    if(!gr?.started)throw Error(`Gribble #${key} could not start`);
                    if(gribbleUserStop){pfUiSet('stopped',instanceId,2,'Gribble stopped by user');return false;}
                    if(gr.staminaFailed){
                        pfLog('AUTO waiting',`Gribble #${key} at ${pfFmt(hp)} HP: stamina/resources unavailable`);
                        pfRecordResourceRetry(id,2,`Gribble #${key}: stamina/resources unavailable`);
                        return true;
                    }
                    if(gr.healthFailed)throw Error(`Gribble #${key}: HP/healing unavailable`);
                    if(gr.safetyFailed)throw Error(`Gribble #${key}: unverified attack/rejection (SAFETY STOP)`);
                    if(gr.errors||gr.joinFail)pfLog('AUTO Gribble warning',`${m.name} #${key}: ${gr.errors} errors, ${gr.joinFail} join failures`);
                }else{
                    // Exactly one target; calibration, verified attacks, corpse
                    // recovery, LSP cap and health safety stay in the tested
                    // Priority flow. A new target is selected only afterwards.
                    let res=await pfRunPriorityFlow(instanceId,{autoSequence:true,targetDgmid:key,targetCap:target.cap});
                    if(!res?.started)throw Error(`Collection target ${m.name} could not start: ${res?.reason||'busy'}`);
                    if(!res.ok && /stamina/i.test(res.error||'')){
                        const prevInst=pfInst;
                        pfInst=instanceId;
                        try{
                            const recon=await pfFinalResourceReconcile('AUTO per-mob final stop check',1);
                            if(recon.ok&&(recon.usable||recon.fspAvailable)){
                                pfLog('AUTO per-mob stamina retry',`${m.name} #${key} | resource verified; one retry`);
                                const retry=await pfRunPriorityFlow(instanceId,{autoSequence:true,targetDgmid:key,targetCap:target.cap});
                                if(retry?.started)res=retry;
                            }
                        }finally{pfInst=prevInst;}
                    }
                    if(!res.ok){
                        if(!/stamina/i.test(res.error||'')){
                            const verified=await pfCollectionQueueByHp(instanceId);
                            if(!verified.some(x=>String(x.mob.dgmid)===key)){
                                pfLog('AUTO target lost during attack',`${m.name} #${key} no longer alive; advancing to next lowest HP`);
                                processed.add(key);
                                continue;
                            }
                        }
                        if(/stamina/i.test(res.error||'')){
                            pfLog('AUTO waiting',`${m.name} #${key}: insufficient verified stamina/resources`);
                            pfRecordResourceRetry(id,2,`${m.name} #${key}: stamina/resources unavailable`);
                            return true;
                        }
                        // 5.1.4.3: one mob that can't be joined / hit is left for the next pass; three in a row is a real problem.
                        if(++failedInRow>=3||/HP\/heal|on health/i.test(res.error||''))throw Error(`Collection target ${m.name} failed: ${res.error||'unknown error'}`);
                        pfLog('AUTO target skipped',`${m.name} #${key}: ${res.error||'unknown error'}`);
                        processed.add(key);
                        continue;
                    }
                }
                processed.add(key);failedInRow=0;
            }

            // Collection caps are NOT dungeon completion. The final boss is
            // gated by the game's full normal-monster clear, not by our list of
            // useful drops (many irrelevant monsters may remain alive).
            if(!pfShadowBossEnabled()){pfFinishWithoutBoss(id);return true;}
            pfUiSet('running',instanceId,3);
            const gate=await pfShadowBossGate(instanceId);
            if(!pfShadowBossEnabled()){pfFinishWithoutBoss(id);return true;}
            if(gate.status==='wait'){
                pfWaitShadowBoss(id,gate.reason);
                return true;
            }
            if(gate.status==='attack'){
                // The final boss has enormous HP. Never reserve the high-priority
                // Shadowbridge slot for it: defer until Wave, PvP, Cube and Castle
                // have all had their chance to run. The phase remains resumable.
                pfDeferShadowBoss(id,'boss verified unlocked; final priority after Castle',pfBossGoesLast()?45000:1000);
                return true;
            }
            const bossResult={status:'done',reason:gate.reason};
            if(bossResult.status==='wait'){
                pfWaitShadowBoss(id,bossResult.reason);
                return true;
            }
            if(bossResult.status==='resource'){
                pfLog('AUTO boss stamina retry',`#${id} | ${bossResult.reason}`);
                pfRecordResourceRetry(id,3,bossResult.reason);
                return true;
            }
            if(bossResult.status!=='done')throw Error('Boss 7B did not return a verified completion status');
            pfClearResourceRetry(id);
            pfMarkShadowbridgeComplete(id);
            pfLog('AUTO dungeon complete',`Shadowbridge #${id} | ${processed.size} collection targets + boss room 5 checked | ${bossResult.reason}`);
            showStatusPanel(`✅ AUTO Shadowbridge #${id}: boss ${bossResult.reason}`,'#4caf50');
            pfUiSet('complete',instanceId,3);
            return true;
        }catch(e){
            pfLog('AUTO dungeon error',e.message);
            showStatusPanel('❌ AUTO dungeon: '+e.message,'#f44336');
            pfRecordRuntimeRetry(id,pfUiStage||3,e);
            return false;
        }finally{
            pfAutoCalibration=null;pfForceRun=false;
            pfAutoBusy=false;pfAutoArmed=pfCfg.autoOpen;pfReleaseRunLease();dmResumeGameAutoFarmSoon();
            pfUpdate();
            // The global mob-scan can fan out to hundreds of battle GETs.
            // Do not trigger that costly scan every two minutes while waiting
            // for a locked boss that requires other players' kills.
            if(!pfIsPassiveShadowBossWait(id))setTimeout(()=>window.scanMobs?.(),1200);
        }
    }

    async function pfWatchShadowbridgeOpen(){
        // Single watcher at a time. Slow network scans MUST NOT stack up.
        if(pfWatcherBusy||pfManualStartupBusy||!pfCfg.autoOpen||pfAutoBusy||pfActive||gribbleActive||pfPriorityRunning||gribbleRunning)return;
        // IMPORTANT: do not skip the read-only Shadowbridge discovery just because
        // Castle/Cube currently own the mutation lease. Discovery is what requests
        // their cooperative preemption.
        pfWatcherBusy=true;
        try{
            const r=await dgFetch(`${URLS.dungeons}?_pfwatch=${Date.now()}`,{method:'GET',cache:'no-store'},7000);
            if(!r.ok)throw Error(`Dungeon discovery HTTP ${r.status}`);
            const html=await r.text();
            if(!/shadowbridge/i.test(html)){
                // Do not treat an empty/login/error response as an empty dungeon.
                if(!/guild_dungeon_enter\.php|no active|no dungeons|dungeons/i.test(html))throw Error('Dungeon list not verified');
            }
            const ids=extractDungeonIds(html),active=ids.active.easy||[];
            if(!active.length){
                pfClearShadowPreempt(null,'no active Shadowbridge');
                pfPublishShadowReady('',false);
                pfAutoArmed=true;pfUpdate();return;
            }
            const id=String([...active].sort((a,b)=>(parseInt(b)||0)-(parseInt(a)||0))[0]);
            const retry=pfGetStartupRetry(),resourceRetry=pfGetResourceRetry();
            const completed=pfCompletedShadowbridgeId();

            // A collection-only marker persists across refreshes and tabs.
            // Re-enable resumes stage 3 only; it does not reacquire collection priority.
            if(completed!==id && (pfCollectionOnlyId()===id || (resourceRetry?.id===id&&Number(resourceRetry.stage)===3&&!pfShadowBossEnabled()))){
                pfClearShadowPreempt(id,'collection complete; optional final boss');
                pfPublishShadowReady(id,false);
                pfAutoArmed=true;
                if(!pfShadowBossEnabled()){
                    if(pfCollectionOnlyId()!==id&&pfRunLeaseAvailable())pfFinishWithoutBoss(id);
                    else pfUiSet('complete',id,2,'Collection complete; final boss OFF');
                    return;
                }
                // A re-enabled boss still observes any legitimate stage-3 retry.
                const next=resourceRetry?.id===id&&Number(resourceRetry.stage)===3?Number(resourceRetry.nextAt||0):0;
                if(Date.now()>=pfBossReadyAt(next))await pfRunLastPriorityShadowBoss(id);
                return;
            }

            // v4.10.46: SEEN no longer means processed. It was historically written
            // before the first mutation, so a refresh could make an unfinished active
            // Shadowbridge look "done" and allow Castle/Cube to take the lease.
            // Only an explicit full-sequence completion marker can release priority.
            if(completed===id && retry?.id!==id && resourceRetry?.id!==id){
                pfClearShadowPreempt(id,'Shadowbridge full sequence already completed');
                pfPublishShadowReady(id,false);
                pfAutoArmed=true;pfUpdate();return;
            }

            // Stage 3 is ALWAYS lower priority, even when its timer expires.
            // Any retry/backoff is passive: sleeping must never reserve the
            // mutation queue. This fixes the observed all-other-jobs stall.
            if(resourceRetry?.id===id && Number(resourceRetry.stage)===3){
                pfClearShadowPreempt(id,'final boss is lowest priority');
                pfPublishShadowReady(id,false);
                pfAutoArmed=true;pfUpdate();
                if(Date.now()>=pfBossReadyAt(resourceRetry.nextAt))await pfRunLastPriorityShadowBoss(id);
                return;
            }
            const startupRest=retry?.id===id && (retry.attempts>=PF_AUTO_RETRY_LIMIT||Date.now()<Number(retry.nextAt||0));
            const resourceRest=resourceRetry?.id===id && Date.now()<Number(resourceRetry.nextAt||0);
            if(startupRest||resourceRest){
                pfClearShadowPreempt(id,'Shadowbridge is resting; others may run');
                pfPublishShadowReady(id,false);
                pfAutoArmed=true;pfUpdate();return;
            }
            // The collector has priority only while it can make progress.
            pfRequestShadowPreempt(id,'Shadowbridge collection ready');
            pfPublishShadowReady(id,true,'collection stage 1-2');
            pfAutoArmed=true;pfUpdate();

            if(retry?.id===id){
                if(retry.attempts>=PF_AUTO_RETRY_LIMIT){
                    pfLog('Shadowbridge priority hold',`#${id} | startup verification retry limit reached; Castle/Cube remain blocked while Shadowbridge is active`);
                    return;
                }
                if(Date.now()<retry.nextAt)return;
            }
            if(resourceRetry?.id===id){
                if(Date.now()<Number(resourceRetry.nextAt||0))return;
                pfLog('AUTO resource retry due',`#${id} | stage ${resourceRetry.stage||'?'} | attempt ${resourceRetry.attempts||1} | ${resourceRetry.reason||'resource wait'}`);
            }

            // v5.0.5: fair turns — wait for a running Castle/Cube run to finish, and let a
            // dungeon that has been waiting longer go first.
            if(castleBusy||polyPveBusy||!pfRunLeaseAvailable()){dmNoteWaiting('shadow');return;}
            const sbTurn=dmMayStart('shadow');
            if(sbTurn){dmNoteWaiting('shadow');pfUiSet('waiting',id,1,`waiting its turn — ${sbTurn==='castle'?'Castle':'Cube PvE'} goes first`);return;}
            dmNoteStart('shadow');

            pfClearShadowPreempt(id,'starting AUTO Shadowbridge now');
            await pfRunAutoSequence(id);
            pfPublishShadowReady(id,false);

            // Never immediately retake priority after a resource wait, a
            // failed startup, or a deferred final boss.
            if(pfCfg.autoOpen && pfCompletedShadowbridgeId()!==id && pfCollectionOnlyId()!==id){
                const rr=pfGetResourceRetry(),sr=pfGetStartupRetry();
                const waiting=(rr?.id===id&&(Number(rr.stage)===3||Date.now()<Number(rr.nextAt||0)))||
                    (sr?.id===id&&(sr.attempts>=PF_AUTO_RETRY_LIMIT||Date.now()<Number(sr.nextAt||0)));
                if(waiting){pfClearShadowPreempt(id,'passive rest after AUTO');pfPublishShadowReady(id,false);}
                else {pfRequestShadowPreempt(id,'unfinished collection ready');pfPublishShadowReady(id,true,'collection available');}
                pfAutoArmed=true;pfUpdate();
            }
        }catch(e){
            pfClearShadowPreempt(null,'read-only watcher failed');
            pfPublishShadowReady('',false);
            const now=Date.now();
            if(now-Number(pfWatchShadowbridgeOpen.lastErrorAt||0)>20000){
                pfLog('AUTO watcher read error',String(e?.message||e));
                pfWatchShadowbridgeOpen.lastErrorAt=now;
            }
        }finally{pfWatcherBusy=false;}
    }
    // Explicitly authorised active-instance start: useful after upgrading an
    // installed script or when a previous start failed. Existing per-instance
    // damage and potion ledgers are re-read; no journal or guard is erased.
    window.pfRunActiveDungeon=(e,id)=>{
        e?.stopPropagation();
        const dungeonId=String(id||'');
        if(!/^\d+$/.test(dungeonId)||!pfCfg.autoOpen||pfAutoBusy||pfWatcherBusy||pfManualStartupBusy||
           pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||!pfRunLeaseAvailable())return;
        pfManualStartupBusy=true;pfUpdate();
        void (async()=>{
            try{
                const r=await dgFetch(`${URLS.dungeons}?_pfrun=${Date.now()}`,{method:'GET',cache:'no-store'},7000);
                if(!r.ok)throw Error(`HTTP ${r.status}`);
                const ids=extractDungeonIds(await r.text());
                if(!(ids.active.easy||[]).map(String).includes(dungeonId)){
                    pfLog('RUN ACTIVE blocked',`#${dungeonId} is not verified active on fresh dungeon list`);return;
                }
                if(pfAutoBusy||pfActive||gribbleActive||!pfRunLeaseAvailable())return;
                pfClearStartupRetry(); // explicit new attempt, preserve resource ledger
                const rr=pfGetResourceRetry();
                if(rr?.id===dungeonId)pfLog('RUN ACTIVE overrides resource wait',`#${dungeonId} | scheduled retry bypassed manually`);
                await pfRunAutoSequence(dungeonId);
            }catch(err){pfLog('RUN ACTIVE failed',String(err?.message||err));}
            finally{pfManualStartupBusy=false;pfUpdate();}
        })();
    };
    window.addEventListener('pagehide',()=>pfPublishShadowReady('',false));
    setTimeout(pfWatchShadowbridgeOpen,700);
    dmWT.interval(pfWatchShadowbridgeOpen,5000);

    async function fetchMatchNumbers(nodeId, instanceId) {
        try {
            const html = await getHTML(`${O}/pvp_style_node.php?source=cube&instance_id=${instanceId}&node_id=${nodeId}`);
            const set = {}, out = [];
            for (const re of [/match_no=(\d+)/gi, /Match\s*#\s*(\d+)/gi, /data-match-no\s*=\s*"(\d+)"/gi]) {
                let m; while ((m = re.exec(html)) !== null) { const n = parseInt(m[1], 10); if (n > 0 && !set[n]) { set[n] = 1; out.push(n); } }
            }
            return out.sort((a, b) => a - b);
        } catch { return []; }
    }

    async function fetchMatchState(nodeId, matchNo, instanceId) {
        try {
            const json = await getJSON(`${O}/pvp_style_state.php?source=cube&instance_id=${instanceId}&node_id=${nodeId}&match_no=${matchNo}&since_log_id=0`);
            if (!json || json.ok === false) return null;
            const roomStatus = String(json.room_status || 'unknown');
            const meId = parseInt((json.me || json.viewer || {}).user_id || 0, 10);
            const allyMap = ((json.teams || {}).ally || {}).players_by_num || {};
            const template = Array.isArray(json.template_numbers) && json.template_numbers.length ? json.template_numbers.map(n => parseInt(n, 10)).filter(n => n > 0) : [1, 2, 3, 4, 5];
            let joinableSlot = 0, joinedByMe = Boolean(json.room_joined);
            for (const slot of template) {
                const p = allyMap[String(slot)] || allyMap[slot] || null;
                if (!p?.key?.trim() && !joinableSlot && roomStatus === 'open' && !json.room_joined) joinableSlot = slot;
                if (parseInt((p?.user_id) || 0, 10) === meId && meId > 0) joinedByMe = true;
            }
            return { nodeId, matchNo, roomStatus, joinableSlot, joinedByMe };
        } catch { return null; }
    }

    async function findJoinableMatch(nodeId, instanceId) {
        const nums = await fetchMatchNumbers(nodeId, instanceId);
        for (const matchNo of nums) {
            const s = await fetchMatchState(nodeId, matchNo, instanceId);
            if (s?.roomStatus === 'open' && !s.joinedByMe && s.joinableSlot > 0) return { nodeId, matchNo, joinableSlot: s.joinableSlot };
        }
        return null;
    }

    async function attemptJoinCube(instanceId, nodeId, matchNo, slot) {
        try {
            const res = await postForm(`${O}/pvp_style_action.php`, { source: 'cube', instance_id: String(instanceId), node_id: String(nodeId), match_no: String(matchNo), action: 'pick_slot', slot_index: String(slot) });
            const json = await res.json().catch(() => null);
            if (!res.ok || !json?.ok) {
                const msg = String(json?.error || json?.message || `HTTP ${res.status}`);
                const m = msg.match(/(\d+)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)/i);
                let cooldownMs = 0;
                if (m) { const v = parseInt(m[1], 10), u = m[2][0].toLowerCase(); cooldownMs = u === 'h' ? v * 3600000 : u === 'm' ? v * 60000 : v * 1000; }
                if (/cooldown|locked to another match|you are currently locked/i.test(msg)) return { success: false, cooldownMs: cooldownMs || 15000, error: msg };
                return { success: false, error: msg };
            }
            return { success: true };
        } catch (e) { return { success: false, error: e.message }; }
    }

    async function autoJoinCubeForInstance(instanceId) {
        if(pfHigherPriorityReady('cube')||castleBusy||pfActive||pfAutoBusy||!pfRunLeaseAvailable()||pfActiveWaveLeaseLive()){
            clearTimeout(cubeTimeouts[instanceId]);
            cubeTimeouts[instanceId]=setTimeout(()=>{delete cubeTimeouts[instanceId];autoJoinCubeForInstance(instanceId).catch(console.error)},10000);
            return;
        }
        if(polyPveBusy){
            clearTimeout(cubeTimeouts[instanceId]);
            cubeTimeouts[instanceId]=setTimeout(()=>{delete cubeTimeouts[instanceId];autoJoinCubeForInstance(instanceId).catch(console.error)},5000);
            return;
        }
        const inst = window.gribbleInstanceDataMap?.[instanceId];
        if (!inst?.cube) return;
        const saved = loadJSON(AUTOJOIN_KEY);
        if (saved[instanceId] === false) return;
        const now = Date.now();
        if (now - lastCubeJoin < CUBE_COOLDOWN) return;
        lastCubeJoin = now;

        for (const nodeId of CUBE_NODES) {
            const nd = inst.cube[nodeId];
            if (!nd || nd.status === 'CLEAR ✅' || nd.status === 'waiting... ⏳') continue;

            if (nd.timer && nd.timer > now) continue;

            if (nd.status.includes('Locked')) continue;

            const candidate = await findJoinableMatch(nodeId, instanceId);
            if (!candidate) continue;

            // Re-check after the asynchronous candidate scan; an AUTO combat
            // of higher priority may have started in the meantime.
            if(pfHigherPriorityReady('cube')||pfActive||castleBusy||pfAutoBusy||!pfRunLeaseAvailable()||pfActiveWaveLeaseLive()){
                scheduleCubeJoin(instanceId);return;
            }
            const result = await attemptJoinCube(instanceId, candidate.nodeId, candidate.matchNo, candidate.joinableSlot);
            if (result.success) {
                inst.cube[candidate.nodeId] = { ...nd, status: 'Joined', color: '#4caf50', timer: 0 };
                clearTimeout(cubeTimeouts[instanceId]); delete cubeTimeouts[instanceId];
                toastMobs(`⚡ Cube PvP: joined node ${candidate.nodeId} match #${candidate.matchNo}`);
                if (typeof window.scanMobs === 'function') await window.scanMobs();
                return;
            } else if (result.cooldownMs) {
                inst.cube[nodeId] = { ...nd, timer: now + result.cooldownMs };
                if (typeof window.scanMobs === 'function') window.scanMobs();
                continue;
            } else {
                break;
            }
        }
        scheduleCubeJoin(instanceId);
    }

    function scheduleCubeJoin(instanceId) {
        const inst = window.gribbleInstanceDataMap?.[instanceId];
        if (!inst || autoJoinInst[instanceId] === false) return;
        clearTimeout(cubeTimeouts[instanceId]);
        const now = Date.now();
        const nodeTimers = CUBE_NODES.map(n => inst.cube?.[n]?.timer || 0).filter(t => t > now);
        const nextExpiry = nodeTimers.length ? Math.min(...nodeTimers) : 0;
        const delay = Math.max(0, nextExpiry - now) + TIMER_MARGIN;
        cubeTimeouts[instanceId] = setTimeout(() => { delete cubeTimeouts[instanceId]; autoJoinCubeForInstance(instanceId).catch(console.error); }, delay);
    }

    window.toggleAutoJoinCube = (e, id) => {
        e?.stopPropagation();
        autoJoinInst[id] = !autoJoinInst[id];
        localStorage.setItem(AUTOJOIN_KEY, JSON.stringify(autoJoinInst));
        const btn = document.querySelector(`.autojoin-cube-btn[data-instance-id="${id}"]`);
        if (btn) { btn.textContent = autoJoinInst[id] ? '🛑 PvP ON' : '⚡ PvP OFF'; btn.style.background = autoJoinInst[id] ? '#b71c1c' : '#1976d2'; }
        if (autoJoinInst[id]) {
            const inst = window.gribbleInstanceDataMap?.[id];
            inst?.cube ? scheduleCubeJoin(id) : window.scanMobs?.().then(() => scheduleCubeJoin(id));
        } else { clearTimeout(cubeTimeouts[id]); delete cubeTimeouts[id]; }
    };

    window.toggleAutoShadow = (e, id) => {
        e?.stopPropagation();
        autoShadowInst[id] = !autoShadowInst[id];
        localStorage.setItem(AUTOSHADOW_KEY, JSON.stringify(autoShadowInst));
        const btn = document.querySelector(`.autoshadow-btn[data-instance-id="${id}"]`);
        if (btn) { btn.textContent = autoShadowInst[id] ? '🛑 Army ON' : '⚡ Army OFF'; btn.style.background = autoShadowInst[id] ? '#b71c1c' : '#6a1b9a'; }
        autoShadowInst[id] ? scheduleShadowScan(id, true) : (clearTimeout(shadowTimeouts[id]), delete shadowTimeouts[id]);
    };

    function scheduleShadowScan(instanceId, immediate = false) {
        if (autoShadowInst[instanceId] === false) return;

        if (window.shadowCache[instanceId]?.['11']?.clear) return;

        clearTimeout(shadowTimeouts[instanceId]);
        if (shadowCycleActive[instanceId]) { shadowTimeouts[instanceId] = setTimeout(() => scheduleShadowScan(instanceId), SHADOW_SCAN_INTERVAL + shadowJitter()); return; }
        shadowTimeouts[instanceId] = setTimeout(async () => { delete shadowTimeouts[instanceId]; await autoShadowScanAndCycle(instanceId); }, immediate ? 1000 : SHADOW_SCAN_INTERVAL + shadowJitter());
    }

    async function autoShadowScanAndCycle(instanceId) {
        if(polyPveBusy||pfHigherPriorityReady('cube')||castleBusy||pfActive||pfAutoBusy||!pfRunLeaseAvailable()||pfActiveWaveLeaseLive()){
            scheduleShadowScan(instanceId);return;
        }
        if (!autoShadowInst[instanceId] || shadowCycleActive[instanceId]) {
            scheduleShadowScan(instanceId);
            return;
        }

        if (window.shadowCache[instanceId]?.['11']?.clear) {
            clearTimeout(shadowTimeouts[instanceId]);
            delete shadowTimeouts[instanceId];
            return;
        }

        try {
            const nodes = await fetchShadowNodes(instanceId);
            if (SHADOW_NODES.every(n => nodes[n]?.clear)) {
                clearTimeout(shadowTimeouts[instanceId]);
			delete shadowTimeouts[instanceId];
                return;
            }
            if (window.gribbleInstanceDataMap?.[instanceId]) {
                window.gribbleInstanceDataMap[instanceId].shadowNodes = nodes;
            }
            let target = null;
            for (const id of SHADOW_NODES) {
                const n = nodes[id];
                if (!n || n.clear) continue;

                if (n.status === 'JOINABLE' || n.status === 'READY') {
    			target = id;
    			break;
			}
			if (n.status === 'YOU ARE IN') {
    			if (id === '11') return;
    			continue;
			}

            }
            if (target) {
                toastMobs(`👁️ Auto-Shadow: node ${target} ${nodes[target].status}, launching...`, '#ce93d8', '#9c27b0');
                shadowCycleActive[instanceId] = true;
                try {
                    await window.optimalShadowCycle(instanceId, target);
                } finally {
                    shadowCycleActive[instanceId] = false;
                    scheduleShadowScan(instanceId);
                }
            } else {
                scheduleShadowScan(instanceId);
            }
        } catch (e) {
            console.error('[AutoShadow]', e);
            shadowCycleActive[instanceId] = false;
            scheduleShadowScan(instanceId);
        }
    }

    window.optimalShadowCycle = async function (instanceId, nodeId) {
        if(polyPveBusy||pfHigherPriorityReady('cube')||castleBusy||pfActive||pfAutoBusy||!pfRunLeaseAvailable()||pfActiveWaveLeaseLive()){
            toastMobs('⏳ Shadow Army waiting for higher-priority combat.','#fbc02d','#fbc02d');
            scheduleShadowScan(instanceId);return;
        }
        const mobsBody = document.getElementById('dm-mobs-body');
        if (!mobsBody) return;
        const panel = Object.assign(document.createElement('div'), {});
        panel.style.cssText = 'padding:8px;margin:10px 0;background:#0f0f1a;border:1px solid #FFD369;border-radius:6px;font-size:12px;color:#FFD369;';
        panel.textContent = '⏳ Starting...';
        mobsBody.prepend(panel);
        const upd = (msg, c = '#FFD369') => { panel.textContent = msg; panel.style.color = c; };

        try {
            const html = await getHTML(`${URLS.shadowEnter}?instance_id=${instanceId}&node_id=${nodeId}`);
            const cardsMatch = html.match(/let\s+fightCards\s*=\s*(\[[\s\S]*?\]);/);
            if (!cardsMatch) throw new Error('No fightCards');
            const fightCards = JSON.parse(cardsMatch[1]);

            const activeCard = fightCards.find(c => c.status === 'active');
            const openCard = fightCards.find(c => c.status === 'open' || c.status === 'failed');
            if (!activeCard && !openCard) throw new Error('No active or open fight');
            const matchNo = (activeCard || openCard).match_no;
            if (!activeCard) upd(`🔹 Entering open fight #${matchNo}...`);

            const enterJson = await (await postForm(URLS.shadowAct, { action: 'enter_fight', instance_id: String(instanceId), node_id: String(nodeId), match_no: String(matchNo) })).json();
            if (!enterJson.ok || !enterJson.redirect) throw new Error('Missing redirect');

            const battleId = new URL(enterJson.redirect, O).searchParams.get('battle_id');
            if (!battleId) throw new Error('No battle_id');

            const battleHtml = await getHTML(`${O}/shadow_army_live_battle.php?battle_id=${battleId}`);
            const stateMatch = battleHtml.match(/const\s+initialState\s*=\s*(\{[\s\S]*?\});/);
            if (!stateMatch) throw new Error('No initialState');
            let { captains, viewer } = JSON.parse(stateMatch[1]);

            if (viewer?.can_join) {
                upd('⚔️ Join the fight...');
                let joinData=null, joinStatus=null, joinRaw='',joinErr='';
                try{
                    const joinResp=await postForm(`${O}/shadow_army_live_battle.php`, {action:'join_battle',battle_id:String(battleId)});
                    joinStatus=joinResp.status;
                    joinRaw=await joinResp.text();
                    try{joinData=JSON.parse(joinRaw)}catch{joinErr='Non-JSON reply';}
                }catch(e){joinErr=e?.message||String(e);}
                if(joinData?.ok && Array.isArray(joinData.state?.captains)){
                    captains=joinData.state.captains;
                }else{
                    // Join is a mutating action: read authoritative battle state, never POST twice blindly.
                    await sleep(700);
                    try{
                        const freshHtml=await getHTML(`${O}/shadow_army_live_battle.php?battle_id=${battleId}&_joinverify=${Date.now()}`);
                        const freshMatch=freshHtml.match(/const\s+initialState\s*=\s*(\{[\s\S]*?\});/);
                        if(freshMatch){
                            const fresh=JSON.parse(freshMatch[1]);
                            if(Array.isArray(fresh.captains))captains=fresh.captains;
                            viewer=fresh.viewer||viewer;
                        }
                    }catch(e){joinErr+=' | verify '+(e?.message||e);}
                    const confirmed=Array.isArray(captains)&&captains.some(c=>c.is_mine&&!c.is_dead&&!c.retreat_requested);
                    if(!confirmed){
                        const message=String(joinData?.error||joinData?.message||joinErr||joinRaw||'empty reply').replace(/\s+/g,' ').slice(0,250);
                        pfLog('Shadow Army join unverified',`instance ${instanceId} node ${nodeId} battle ${battleId} | HTTP ${joinStatus??'?'} | ${message} | NO retry`);
                        const err=new Error(`Join not verified (HTTP ${joinStatus??'?'}): ${message}. No automatic retry; inspect live battle.`);
                        err.uncertainJoin=true;
                        throw err;
                    }
                    pfLog('Shadow Army join reconciled',`instance ${instanceId} node ${nodeId} battle ${battleId} | joined on fresh GET`);
                }
                await sleep(2000);
            }

            const mine = captains.find(c => c.is_mine && !c.is_dead && !c.retreat_requested);
            const enemy = captains.find(c => c.side === 'ENEMY' && !c.is_dead);
            if (!mine) throw new Error('Captain not found');
            if (!enemy) throw new Error('All dead');

            upd('⚡ ATK in progress...');
            await postForm(`${O}/shadow_army_live_battle.php`, { action: 'assign_target', battle_id: String(battleId), attacker_captain_unit_id: String(mine.id), defender_captain_unit_id: String(enemy.id) });
            await sleep(500);
            upd('🏃 Retreat...');
            await postForm(`${O}/shadow_army_live_battle.php`, { action: 'retreat_captain', battle_id: String(battleId), captain_unit_id: String(mine.id) });

            upd('✅ Cycle success!', '#4caf50');
            const fresh = await fetchShadowNodes(instanceId);
            if (fresh[nodeId]?.clear) {
                const next = SHADOW_NODES[SHADOW_NODES.indexOf(nodeId) + 1];
                if (next) { upd(`✅ Node ${nodeId} cleared! → node ${next}`, '#4caf50'); await sleep(2000); panel.remove(); await window.optimalShadowCycle(instanceId, next); return; }
                else { upd('✅ All Shadow Army nodes cleared!', '#4caf50'); await sleep(2000); panel.remove(); window.scanMobs?.(); return; }
            }
            setTimeout(() => { panel.remove(); window.scanMobs?.(); }, 2000);
        } catch (err) {
            upd('❌ ' + err.message, '#f44336');
            if(err.uncertainJoin){
                // Don't loop ambiguous join requests. Disable this instance's auto-shadow
                // until the user explicitly re-enables it after inspecting the battle.
                autoShadowInst[instanceId]=false;
                localStorage.setItem(AUTOSHADOW_KEY,JSON.stringify(autoShadowInst));
                clearTimeout(shadowTimeouts[instanceId]);
                pfLog('Shadow Army SAFETY HOLD',`#${instanceId} node ${nodeId} | auto-shadow OFF; verify live battle and manually re-enable`);
                setTimeout(()=>{panel.remove();window.scanMobs?.()},12000);
                return;
            }
            setTimeout(() => { upd('Retrying in 30s...', '#fbc02d'); setTimeout(() => { panel.remove(); window.optimalShadowCycle(instanceId, nodeId); }, 30000); }, 2000);
        }
    };

    window.dmLootBoss = async function (instanceId, dgmid, btn, keepBatch=false) {
        btn.disabled = true; btn.textContent = '⏳';
        if(!keepBatch)resetManualLootBatch();
        const res = await lootMonster(instanceId, dgmid);
        if (res?.status === 'success') {
            addManualLootResult(res);
            renderDmInventory();
        } else {
            pfLog('Manual boss Loot failed', `#${instanceId} mob #${dgmid} | ${String(res?.message||res?.status||'unknown').slice(0,180)}`);
            btn.title=String(res?.message||'Loot not confirmed');
            btn.disabled = false; btn.textContent = '🎁 Claim Loot';
        }
        return res?.status === 'success';
    };

    // v4.10.82 QUICK LOOT: same checks and still ONE request per corpse, but rooms are read
    // in parallel and corpses are claimed several at a time instead of one-by-one.
    const DM_QUICK_LOOT_PARALLEL=8;
    // v5.0.5: optional per-dungeon limit on corpses claimed per press (empty = all).
    const DM_CLAIM_LIMIT_KEY='dagorath_claim_limit_v1';
    function dmClaimLimitGet(id){try{return Math.max(0,parseInt(JSON.parse(localStorage.getItem(DM_CLAIM_LIMIT_KEY)||'{}')[String(id)])||0)}catch{return 0}}
    window.dmSetClaimLimit=function(event,id){
        event?.stopPropagation?.();
        try{const m=JSON.parse(localStorage.getItem(DM_CLAIM_LIMIT_KEY)||'{}');const v=Math.max(0,parseInt(event.target.value)||0);
            if(v)m[String(id)]=v;else delete m[String(id)];localStorage.setItem(DM_CLAIM_LIMIT_KEY,JSON.stringify(m));}catch{}
    };
    window.dmQuickLootAll=(instanceId,btn,explicitFamily='')=>window.dmLootAll(instanceId,btn,explicitFamily,true);
    window.dmLootAll = async function (instanceId, btn, explicitFamily='', quick=false) {
        if(btn.disabled)return;
        btn.disabled=true;
        btn.textContent='⏳';
        btn.title='Checking authenticated corpse locations';
        resetManualLootBatch();
        const id=String(instanceId||'');
        let held=false,lootShared=false;
        try{
            // Never mutate unknown families or from stale row cache.
            const inferredFamily=dmInstanceFamily(id);
            const family=String(explicitFamily||inferredFamily||'').toLowerCase();
            if(explicitFamily && inferredFamily && explicitFamily!==inferredFamily){
                throw new Error(`UI family ${explicitFamily} disagrees with dungeon metadata ${inferredFamily}`);
            }
            let locs=dmManualLootLocsForFamily(family);
            if(!/^[1-9]\d*$/.test(id))throw new Error('Invalid instance ID');
            if(!locs.length){
                // v4.10.80: dungeon type not in the built-in list (new/event dungeon):
                // read its room numbers from the dungeon's own page instead of refusing.
                try{
                    const html=await getHTML(`${O}/guild_dungeon_enter.php?id=${encodeURIComponent(id)}`);
                    locs=[...new Set([...html.matchAll(/location_id=(\d+)/g)].map(m=>Number(m[1])))].filter(n=>n>0).sort((a,b)=>a-b);
                }catch(e){pfLog('Manual Claim Loot room discovery failed',`#${id} | ${e?.message||e}`);}
                if(!locs.length)throw new Error('Unknown dungeon type and no rooms found on its page');
                pfLog('Manual Claim Loot rooms discovered',`#${id} | locs ${locs.join(',')}`);
            }
            manualLootContext=`${dmManualLootFamilyLabel(family)} #${id} · locs ${locs.join(',')}`;

            // Authentication first: don't burn a batch of GETs if mutation identity is unavailable.
            await dgVerifiedUserId();
            // v4.10.80: automation (Wave/World Boss/Dungeon AUTO) may hold the shared lock for a
            // moment. Wait up to 90s for it instead of silently giving up.
            // v5.0.5: claiming spends no stamina — never wait for a farm run. If a run holds the
            // lock, claim alongside it; the run's corpse fallback steps aside meanwhile.
            const leaseOk=pfAcquireRunLease(`Manual Claim Loot ${manualLootContext}`);
            if(!leaseOk){
                lootShared=true;
                dmManualLootFlag(true);
                pfLog('Manual Claim Loot','farm run is active — claiming alongside it (no waiting)');
            }
            btn.textContent='⏳';
            held=leaseOk;

            const targets=[];
            let inaccessible=0;
            // Quick: all rooms at once. Normal: one room after another (unchanged).
            const roomPages=quick?await Promise.all(locs.map(async loc=>{
                const url=`${URLS.loc}?instance_id=${encodeURIComponent(id)}&location_id=${loc}`;
                try{const r=await dgFetch(url,{method:'GET',cache:'no-store'});return{loc,r,html:r.ok?await r.text():''};}
                catch(e){return{loc,err:e};}
            })):null;
            for(const loc of locs){
                if(quick){
                    const pg=roomPages.find(x=>x.loc===loc);
                    if(pg.err||!pg.r.ok){
                        inaccessible++;
                        pfLog('Manual Claim Loot room unavailable',`${manualLootContext} | loc ${loc}: ${pg.err?.message||('HTTP '+pg.r.status)}`);
                        continue;
                    }
                    for(const mob of parseMonstersFromLocationDoc(parseDoc(pg.html),id,loc)){
                        if(mob.category!=='DEAD_LOOTABLE'||!mob.dgmid||Number(mob.locId)!==Number(loc))continue;
                        targets.push({dgmid:String(mob.dgmid),name:mob.name,locId:Number(loc)});
                    }
                    continue;
                }
                // Authoritative, no-cache read. A locked room (notably Cube) is not an empty room.
                const url=`${URLS.loc}?instance_id=${encodeURIComponent(id)}&location_id=${loc}`;
                let response;
                try{response=await dgFetch(url,{method:'GET',cache:'no-store'});}
                catch(e){
                    inaccessible++;
                    pfLog('Manual Claim Loot room unavailable',`${manualLootContext} | loc ${loc}: ${e?.message||e}`);
                    continue;
                }
                if(!response.ok){
                    inaccessible++;
                    pfLog(family==='poly'&&[403,404,400].includes(response.status)?'Manual Claim Loot room locked':'Manual Claim Loot room unavailable',
                        `${manualLootContext} | loc ${loc} HTTP ${response.status}`);
                    continue;
                }
                const mons=parseMonstersFromLocationDoc(parseDoc(await response.text()),id,loc);
                for(const mob of mons){
                    if(mob.category!=='DEAD_LOOTABLE'||!mob.dgmid)continue;
                    if(Number(mob.locId)!==Number(loc)){
                        pfLog('Manual Claim Loot HOLD',`#${id} | ${mob.name} #${mob.dgmid} wrong room ${mob.locId}`);
                        continue;
                    }
                    targets.push({dgmid:String(mob.dgmid),name:mob.name,locId:Number(loc)});
                }
            }
            let unique=[...new Map(targets.map(m=>[m.dgmid,m])).values()];
            dmLootCache[id]=unique;
            // v5.0.5: keep the row's count honest (a stale "1" must not stay lit).
            try{
                const inst=(window.gribbleInstanceDataMap||{})[id];
                if(inst&&inst.count!==unique.length){inst.count=unique.length;
                    document.querySelectorAll(`.dm-loot-count[data-instance-id="${id}"]`).forEach(e=>e.textContent=String(unique.length));}
            }catch{}
            pfLog('Manual Claim Loot authoritative scope',
                `${manualLootContext} | ${unique.length} freshly verified lootable corpse(s) | ${inaccessible} unavailable room(s) | cache ignored`);
            if(!unique.length){
                const detail=inaccessible?`${inaccessible} room(s) inaccessible — check unlocks`:'No verified lootable corpses in accessible rooms';
                pfLog('Manual Claim Loot waiting',`${manualLootContext} | ${detail}`);
                btn.title=detail;
                btn.dataset.result=inaccessible?'🔒 rooms locked':'∅ nothing to loot';
                return;
            }
            const claimLimit=dmClaimLimitGet(id);
            let overLimit=[];
            if(claimLimit>0&&unique.length>claimLimit){
                overLimit=unique.slice(claimLimit);
                pfLog('Manual Claim Loot limit',`${manualLootContext} | claiming ${claimLimit} of ${unique.length} (Max box)`);
                unique=unique.slice(0,claimLimit);
            }
            const results=[],remaining=[];
            if(quick){
                btn.textContent=`⚡ 0/${unique.length}`;
                let next=0,doneN=0,stopAll=false;
                const worker=async()=>{
                    while(!stopAll&&next<unique.length){
                        if(!lootShared&&!pfRunLeaseOwned()){stopAll=true;break;}
                        if(lootShared)dmManualLootFlag(true);
                        const mob=unique[next++];
                        const result=await lootMonster(id,mob.dgmid).catch(e=>({status:'error',message:e?.message||String(e)}));
                        results.push(result);doneN++;
                        btn.textContent=`⚡ ${doneN}/${unique.length}`;
                        if(result?.status==='success'){addManualLootResult(result);}
                        else{
                            remaining.push(mob);
                            pfLog('Quick Loot failed',`${manualLootContext} | ${mob.name} #${mob.dgmid} | ${String(result?.message||result?.status||'unknown').slice(0,180)}`);
                            if(result?.message==='Verified game USER_ID unavailable')stopAll=true;
                        }
                        await sleep(15);
                    }
                };
                await Promise.all(Array.from({length:Math.min(DM_QUICK_LOOT_PARALLEL,unique.length)},worker));
                if(next<unique.length)remaining.push(...unique.slice(next));
                pfLog('Quick Loot done',`${manualLootContext} | ${results.filter(r=>r?.status==='success').length}/${unique.length} claimed`);
            }
            for(let i=0;!quick&&i<unique.length;i++){
                if(!lootShared&&!pfRunLeaseOwned()){
                    remaining.push(...unique.slice(i));
                    pfLog('Manual Claim Loot stopped',`${manualLootContext} | mutation lease lost, no further POST`);
                    break;
                }
                const mob=unique[i];
                const result=await lootMonster(id,mob.dgmid).catch(e=>({status:'error',message:e?.message||String(e)}));
                results.push(result);
                if(result?.status==='success'){
                    addManualLootResult(result);
                    pfLog('Manual Claim Loot success',`${manualLootContext} | ${mob.name} #${mob.dgmid}`);
                }else{
                    remaining.push(mob);
                    pfLog('Manual Claim Loot failed',`${manualLootContext} | ${mob.name} #${mob.dgmid} | ${String(result?.message||result?.status||'unknown').slice(0,180)}`);
                    if(result?.message==='Verified game USER_ID unavailable'){
                        remaining.push(...unique.slice(i+1));
                        break;
                    }
                }
                await sleep(LOOT_DELAY);
            }
            dmLootCache[id]=[...remaining,...overLimit]; // v5.0.5: corpses beyond the Max stay for the next press
            if(results.some(r=>r?.status==='success'))renderDmInventory();
            // v4.10.80: write into the Lootables cell (was cells[1] = the dungeon name, which wiped the row).
            const countCell=document.querySelector(`#dm-mobs-body td.dm-loot-count[data-instance-id="${id}"]`);
            const leftN=remaining.length+overLimit.length;
            if(countCell){
                countCell.textContent=leftN;
                countCell.style.color=leftN?'#fbc02d':'#444';
            }
            try{const inst=(window.gribbleInstanceDataMap||{})[id];if(inst)inst.count=leftN;}catch{}
            const successes=results.filter(x=>x?.status==='success').length;
            btn.title=`${successes} confirmed / ${results.length} attempted / ${remaining.length} remaining; ${inaccessible} inaccessible rooms`;
            pfLog('Manual Claim Loot summary',`${manualLootContext} | ${btn.title}`);
            btn.dataset.result=remaining.length?`⚠️ ${successes}/${results.length}`:`✅ ${successes} looted${overLimit.length?` · ${overLimit.length} left`:''}`;
        }catch(e){
            pfLog('Manual Claim Loot blocked',`${id} | ${e?.message||e}; no further POST`);
            btn.title=String(e?.message||e).slice(0,250);
            btn.dataset.result='⛔ blocked (hover)';
        }finally{
            if(held)pfReleaseRunLease();
            if(lootShared)dmManualLootFlag(false);
            btn.disabled=false;
            // v4.10.80: show the outcome for a few seconds instead of resetting silently.
            const idle=quick?'⚡ Quick':'🎁 Claim Loot';
            btn.textContent=btn.dataset.result||idle;
            setTimeout(()=>{btn.textContent=idle;delete btn.dataset.result;},6000);
        }
    };

    window.dmLootWorldBoss = async function (monsterId, bossName, btn, keepBatch=false) {
        btn.disabled = true; btn.textContent = '⏳';
        if(!keepBatch)resetManualLootBatch();
        try {
            const fd = new FormData(); fd.append('monster_id', monsterId);
            const d = await (await dgFetch(O + '/loot.php', { method: 'POST', body: fd, credentials: 'same-origin' })).json();
            if (d?.status === 'success') {
                addManualLootResult(d);
                renderDmInventory();
                return true;
            } else throw new Error(d.message || 'Failed');
        } catch (err) { btn.disabled = false; btn.textContent = '🎁 Claim Loot'; pfLog('World Boss manual loot failed',`${bossName}: ${err?.message||err}`); return false; }
    };

    window.dmCloseLootAndRefresh = () => window.location.reload();

    function dmEscHtml(str) {
        return String(str ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
    }
    const dmFmtNum = v => { const n = Number(v ?? 0); return Number.isFinite(n) ? new Intl.NumberFormat().format(n) : '0'; };

    function dmOpenExtractModal(isSuccess, data, bossImg) {
        const modal = document.getElementById('dm-extract-modal');
        const card = document.getElementById('dm-extract-card');
        const body = document.getElementById('dm-extract-body');
        if (!modal || !card || !body) return;

        if (!isSuccess) {
            card.className = 'dm-extract-card fail';
            body.innerHTML = `
                <div class="dm-extract-kicker" style="color:#ff9aa6;">Shadow Rejection</div>
                <h2 class="dm-extract-title">Extraction Failed</h2>
                <p class="dm-extract-copy">${dmEscHtml(data.message || 'The shadow refused your command.')}</p>
                <div class="dm-extract-note">The darkness did not answer your call. Strengthen your extraction skill, preserve your daily attempts, and try again on a valid corpse.</div>`;
        } else {
            const shadow = data.shadow || {};
            const img = shadow.image || bossImg || '';
            const rankHtml = shadow.rank ? `<div class="dm-extract-rank">${dmEscHtml(shadow.rank)}</div>` : '';
            const leadHtml = shadow.type === 'special' ? `<div class="dm-extract-stat"><span>Leads</span><strong>${dmFmtNum(shadow.lead_capacity || 0)}</strong></div>` : '';
            const noteHtml = (shadow.extra_copies_now !== null && shadow.extra_copies_now !== undefined)
                ? `<div class="dm-extract-note">Your existing special shadow absorbed this extraction. Extra copies: <strong>${dmFmtNum(shadow.extra_copies_now)}</strong>.</div>`
                : `<div class="dm-extract-note">A new shadow has joined your army.</div>`;

            card.className = 'dm-extract-card success';
            body.innerHTML = `
                <div class="dm-extract-kicker">Arise</div>
                <h2 class="dm-extract-title">Extraction Successful</h2>
                <p class="dm-extract-copy">${dmEscHtml(data.message || 'The dead answered your command.')}</p>
                <div class="dm-extract-unit">
                    <div class="dm-extract-art">
                        <img src="${dmEscHtml(img)}" alt="">
                        <div class="dm-extract-stars">${dmEscHtml(shadow.stars_text || '★')}</div>
                    </div>
                    <div class="dm-extract-meta">
                        <div class="dm-extract-name">${dmEscHtml(shadow.name || 'Shadow')}</div>
                        ${rankHtml}
                        <div class="dm-extract-stats">
                            <div class="dm-extract-stat"><span>Attack</span><strong>${dmFmtNum(shadow.attack || 0)}</strong></div>
                            <div class="dm-extract-stat"><span>Defense</span><strong>${dmFmtNum(shadow.defense || 0)}</strong></div>
                            <div class="dm-extract-stat"><span>Health</span><strong>${dmFmtNum(shadow.health || 0)}</strong></div>
                            ${leadHtml}
                        </div>
                        ${noteHtml}
                    </div>
                </div>`;
        }
        modal.classList.add('show');
    }

    function dmCloseExtractModal() {
        document.getElementById('dm-extract-modal')?.classList.remove('show');
    }

    document.addEventListener('click', e => {
        const modal = document.getElementById('dm-extract-modal');
        if (!modal) return;
        if (e.target === modal || e.target.id === 'dm-extract-close-btn') dmCloseExtractModal();
    });

    window.dmExtractShadow = async function (monsterId, bossImg, btn) {
        btn.disabled = true; btn.textContent = '⏳';
        try {
            const d = await (await dgFetch(`${O}/battle.php?id=${monsterId}`, { method: 'POST', headers: FORM_HDR, body: new URLSearchParams({ action: 'extract_shadow', monster_id: monsterId }), credentials: 'same-origin' })).json();
            if (d.status === 'error' || !d.ok) {
                const msg = (d.message || '').toLowerCase();
                if (/daily limit|extraction limit|all your extraction attempts|extraction attempts for today/.test(msg)) {
                    btn.textContent = '🛑 Limit';
                    dmOpenExtractModal(false, { message: d.message || 'Daily extraction limit reached.' }, bossImg);
                    return;
                }
                dmOpenExtractModal(false, { message: d.message || 'Extraction failed.' }, bossImg);
                btn.textContent = '❌ Failed';
                setTimeout(() => { btn.disabled = false; btn.textContent = '☠ Arise'; }, 2000);
                return;
            }
            dmOpenExtractModal(true, d, bossImg);
            btn.replaceWith(Object.assign(document.createElement('span'), { textContent: '☠ Shadowless', style: 'color:#7c3aed;font-size:10px;font-weight:bold;' }));
        } catch (err) {
            dmOpenExtractModal(false, { message: err.message || 'Network error.' }, bossImg);
            btn.textContent = '❌ Error';
            setTimeout(() => { btn.disabled = false; btn.textContent = '☠ Arise'; }, 2000);
        }
    };

    function renderDmInventory() {
        let modal = document.getElementById('dm-loot-popup');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'dm-loot-popup';
            modal.style.cssText = 'display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.82);z-index:99999;align-items:center;justify-content:center;';
            modal.innerHTML = `<div style="background:#2a2a3d;border-radius:14px;padding:18px;max-width:85vw;width:340px;text-align:center;color:white;overflow-y:auto;max-height:75vh;box-shadow:0 10px 35px rgba(0,0,0,0.7);border:1px solid #444;">
                <h2 style="margin:0 0 6px;font-size:16px;color:#FFD369;">🎁 Loot</h2>
                <div id="dm-loot-popup-context" style="margin:0 0 10px;font-size:10px;color:#8bc34a;"></div>
                <div id="dm-loot-popup-rewards" style="display:flex;justify-content:center;gap:16px;margin-bottom:12px;"></div>
                <div id="dm-loot-popup-items" style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;"></div>
                <button onclick="window.dmCloseLootAndRefresh()" style="margin-top:14px;padding:8px 20px;background:#333;border:1px solid #555;color:#fff;border-radius:8px;cursor:pointer;font-size:13px;">Close</button>
            </div>`;
            modal.addEventListener('click', e => { if (e.target === modal) window.dmCloseLootAndRefresh(); });
            document.body.appendChild(modal);
        }
        const ctxEl=document.getElementById('dm-loot-popup-context');
        if(ctxEl)ctxEl.textContent=manualLootContext||'Manual Dungeon loot';
        document.getElementById('dm-loot-popup-rewards').innerHTML = `
            <div style="background:#1e1e2f;border:1px solid #9c27b0;border-radius:8px;padding:6px 14px;"><div style="font-size:9px;color:#888;text-transform:uppercase;">EXP</div><div style="font-size:14px;font-weight:bold;color:#ce93d8;">+${sessionExp.toLocaleString()}</div></div>
            <div style="background:#1e1e2f;border:1px solid #f9a825;border-radius:8px;padding:6px 14px;"><div style="font-size:9px;color:#888;text-transform:uppercase;">Gold</div><div style="font-size:14px;font-weight:bold;color:#FFD369;">+${sessionGold.toLocaleString()}</div></div>`;
        const container = document.getElementById('dm-loot-popup-items');
        const items = Object.values(lootTracker);
        if (!items.length) { container.innerHTML = '<div style="color:#888;font-size:11px;">Nothing this session</div>'; }
        else {
            const order = { LEGENDARY: 0, EPIC: 1, RARE: 2, COMMON: 3 };
            items.sort((a, b) => (order[a.tier] ?? 4) - (order[b.tier] ?? 4) || a.name.localeCompare(b.name));
            container.innerHTML = items.map(item => {
                const s = TIER_STYLES[item.tier] || TIER_STYLES.COMMON;
                return `<div title="${item.name} (x${item.count})" style="width:60px;text-align:center;"><div style="position:relative;display:inline-block;"><img src="${item.img}" style="width:52px;height:52px;border-radius:8px;border:2px solid ${s.border};box-shadow:${s.glow};object-fit:cover;display:block;"><div style="position:absolute;bottom:2px;right:2px;background:rgba(0,0,0,0.78);color:white;font-size:9px;font-weight:bold;padding:1px 4px;border-radius:3px;">${item.count}</div></div><div style="font-size:9px;color:${s.border};max-width:60px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:1.3;word-break:break-word;margin-top:4px;">${item.name}</div></div>`;
            }).join('');
        }
        modal.style.display = 'flex';
    }

    /* v4.10.85: 📊 PROGRESS — compact ring per dungeon (+ folded per-monster details).
       Read-only: room pages + battle pages of the monsters that matter. Refreshes every 20s while open. */
    const dmProgressHtml={},dmProgressData={},dmProgressDetails=new Set(),dmProgressTimers={};
    const dmProgressBusy=new Set();
    const dmProgressFinal=new Map(); // `${instance}|${dgmid}` → last reading of a capped/dead monster
    function dmProgressTarget(family,m,info){
        const maxReq=info&&info.reqs&&info.reqs.length?Math.max(...info.reqs):0;
        const custom=dmCustomCap(m.name);
        if(family==='castle')return {target:castleTargetCap(maxReq||CASTLE_FALLBACK_CAP,m.name),maxReq};
        if(family==='cube')return {target:custom||dmDefaultCap(m.name)||maxReq,maxReq};
        // Shadowbridge: same targets the farmer uses (⚙️ DMG first, then the selected mode).
        if(custom)return {target:custom,maxReq};
        const norm=pfNorm(m.name);
        if(norm===PF_GRIBBLE)return {target:dmGribbleTarget(),maxReq};
        if(Number(m.locId)===PF_SHADOW_BOSS_LOC)return {target:pfShadowBossEnabled()?(custom||dmShadowBossCap()):0,maxReq};
        if(pfCfg.strategy==='AUTO')return {target:0,maxReq}; // Gribble only
        if(pfCfg.strategy==='D')return {target:dmDefaultCap(m.name)||maxReq,maxReq};
        const meta=pfCollectionMeta(m);
        if(pfCfg.strategy==='A'){const c=PF_PROFILES[pfCfg.strategy].caps[pfKey(m)]||(meta?meta.cap:0);return {target:c,maxReq};}
        return {target:meta?meta.cap:0,maxReq};
    }
    // Every Cube PvE room the game links (all phases, incl. the Apex room), not only 11-14.
    async function dmPolyAllLocs(id){
        const locs=new Set(POLY_LOCS);
        try{
            const html=await getHTML(`${O}/guild_dungeon_cube.php?instance_id=${id}`);
            const mm=html.match(/const STATE = (\{[\s\S]+?\});\n/);
            const st=mm?JSON.parse(mm[1]):null;
            (st?.nodes||[]).forEach(n=>{const l=Number(n.linked_location_id);if(l>0)locs.add(l);});
        }catch{}
        return [...locs].sort((a,b)=>a-b);
    }
    async function dmProgressScan(id,family){
        const locs=family==='castle'?CASTLE_LOCS:family==='cube'?await dmPolyAllLocs(id):[...SB_LOCS,PF_SHADOW_BOSS_LOC];
        const mobs=(await Promise.all(locs.map(l=>fetchMonstersFromLocation(id,l)))).flat().filter(m=>m.dgmid);
        const rows=mobs.map(m=>({m,info:null}));
        // Shadowbridge has ~260 mobs: only read battle pages of monsters the current mode targets.
        const needsRead=r=>{
            if(r.m.isDead&&!r.m.isJoined)return false;
            if(family!=='shadowbridge'||pfCfg.strategy==='D')return true;
            return dmProgressTarget(family,r.m,null).target>0;
        };
        // v5.0.4 speed: capped or dead monsters can't change — reuse their last reading.
        const need=[];
        for(const r of rows){
            if(!needsRead(r))continue;
            const c=dmProgressFinal.get(`${id}|${r.m.dgmid}`);
            if(c)r.info=c;else need.push(r);
        }
        let next=0;
        await Promise.all(Array.from({length:Math.min(10,need.length)},async()=>{
            while(next<need.length){
                const r=need[next++];
                try{
                    r.info=await polyPveBattleInfo(r.m);
                    const t=dmProgressTarget(family,r.m,r.info).target;
                    if(r.info&&(r.info.dead||(t>0&&r.info.damage>=t)))dmProgressFinal.set(`${id}|${r.m.dgmid}`,r.info);
                }catch{r.info=null;}
            }
        }));
        return rows;
    }
    function dmProgressRing(pct,col){
        const r=15,c=2*Math.PI*r,done=pct>=100;
        return `<svg width="40" height="40" viewBox="0 0 40 40" style="flex:none;"><circle cx="20" cy="20" r="${r}" fill="none" stroke="#2a2a3a" stroke-width="5"/>
            <circle cx="20" cy="20" r="${r}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(c*Math.min(100,pct)/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 20 20)"/>
            <text x="20" y="24" text-anchor="middle" font-size="${done?14:10}" font-weight="bold" fill="${col}">${done?'✓':pct+'%'}</text></svg>`;
    }
    function dmProgressRender(id,family,rows,readAt){
        const esc=t=>String(t??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
        const fmt=n=>{n=Number(n)||0;const f=(v,u)=>(+v.toFixed(2)).toString()+u;return n>=1e9?f(n/1e9,'B'):n>=1e6?f(n/1e6,'M'):n>=1e3?f(n/1e3,'K'):String(n);};
        const order={pending:0,notjoined:1,short:2,missed:3,capped:4,inactive:5,unknown:6};
        const cnt={capped:0,pending:0,short:0,missed:0,notjoined:0};
        const disabled=dmLoadDisabled();
        let sumT=0,sumD=0;
        const out=[];
        for(const {m,info} of rows){
            const {target,maxReq}=dmProgressTarget(family,m,info);
            const dmg=info?info.damage:0,dead=m.isDead||info?.dead,joined=m.isJoined||info?.joined;
            let st;
            if(disabled.has(dmNormName(m.name)))st='inactive';
            else if(!(target>0))continue; // not part of this mode: left out to keep it short
            else if(dead&&!joined)st='missed';
            else if(!info)st='unknown';
            else if(dmg>=target)st='capped';
            else if(dead)st='short';
            else if(!joined)st='notjoined';
            else st='pending';
            if(st in cnt)cnt[st]++;
            // v5.0.4: every monster of the selected scenario weighs the same (a 2B boss no longer
            // drowns fifteen 10M Gribbles). Each counts 0–100% of its own target.
            if(st!=='missed'&&st!=='inactive'&&st!=='unknown'){sumT+=1;sumD+=Math.min(1,(Number(dmg)||0)/target);}
            out.push({m,st,dmg,target,maxReq});
        }
        // Dungeon order: room by room, then as the cards appear on the room page.
        out.sort((a,b)=>dmRoomRank(a.m.locId)-dmRoomRank(b.m.locId)||(Number(a.m.pos)||0)-(Number(b.m.pos)||0));
        const pct=sumT>0?Math.floor(sumD/sumT*100):100;
        const todo=cnt.pending+cnt.notjoined;
        const ringCol=pct>=100?'#66bb6a':todo?'#ffca28':'#ef5350';
        const isActive=(window.gribbleInstanceDataMap||{})[id]?.isActive!==false;
        const running=family==='shadowbridge'?(pfAutoBusy||pfActive||gribbleActive)&&[String(pfInst),String(pfUiInstance),String(gribbleCurrentInst)].includes(String(id))
            :family==='castle'?castleBusy&&String(castleCurrentInst)===String(id):polyPveBusy&&String(polyPveCurrentInst)===String(id);
        const runFn=family==='castle'?`window.castleRunNow(event,'${id}')`:family==='cube'?`window.polyPveRunNow(event,'${id}')`:`window.dmForceShadowbridge(event,'${id}')`;
        const btn='border-radius:4px;padding:3px 8px;font-size:10px;font-weight:bold;cursor:pointer;';
        const part=(n,t,c)=>n?`<span style="color:${c};">${n} ${t}</span>`:'';
        const total=cnt.capped+cnt.pending+cnt.notjoined+cnt.short;
        let h=`<div style="margin-top:7px;border:1px solid #333;border-radius:6px;padding:5px 7px;background:#11111a;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:10px;">
              ${dmProgressRing(pct,ringCol)}
              <div style="text-align:left;line-height:1.5;">
                <b style="color:#eee;">${cnt.capped}/${total} capped</b>${family==='shadowbridge'?` <span style="color:#777;">· mode ${esc(PF_MODE_LETTER[pfCfg.strategy]||pfCfg.strategy)}</span>`:''}<br>
                ${[part(cnt.pending,'pending','#ffca28'),part(cnt.notjoined,'not joined','#90a4ae'),part(cnt.short,'died short','#ef5350'),part(cnt.missed,'missed','#8d6e63')].filter(Boolean).join(' · ')||'<span style="color:#66bb6a;">all done</span>'}
              </div>
              <span style="flex:1"></span>
              ${!isActive?'<span style="color:#888;">ended</span>':running?(family==='shadowbridge'?`<button onclick="window.dmStopShadowbridge(event)" style="background:#b71c1c;color:#fff;border:none;${btn}">■ STOP</button>`:'<span style="color:#42a5f5;font-weight:bold;">⚔️ farming…</span>')
                :`<button onclick="${runFn}" title="Farm this dungeon now. Switches the hr408 Finisher off." style="background:${todo?'#2e7d32':'#333'};color:#fff;border:none;${btn}">▶ FORCE FARM${todo?` (${todo})`:''}</button>`}
              <button onclick="window.dmToggleProgressDetails(event,'${id}')" style="background:#333;color:#ddd;border:1px solid #555;${btn}font-weight:normal;">${dmProgressDetails.has(id)?'details ▴':'details ▾'}</button>
              <button onclick="window.dmShowProgress(event,'${id}','${family}',true)" title="Refresh now (auto every 20s)" style="background:#333;color:#ddd;border:1px solid #555;${btn}font-weight:normal;">🔄</button>
              <button onclick="window.dmCloseProgress(event,'${id}')" style="background:#333;color:#ddd;border:1px solid #555;${btn}font-weight:normal;">✕</button>
            </div>`;
        if(dmProgressDetails.has(id)){
            const label={capped:['✅','#66bb6a'],pending:['⏳','#ffca28'],notjoined:['⚪ not joined','#90a4ae'],short:['❌ died short','#ef5350'],missed:['💀 missed','#8d6e63'],inactive:['⛔ off','#777'],unknown:['❔','#777']};
            h+=`<div style="max-height:200px;overflow:auto;margin-top:5px;"><table style="width:100%;border-collapse:collapse;font-size:10px;"><tbody>`;
            for(const r of out){
                const [lab,col]=label[r.st];
                const pc=r.target>0?Math.min(100,Math.floor(r.dmg/r.target*100)):0;
                const url=`${O}/battle.php?dgmid=${encodeURIComponent(r.m.dgmid)}&instance_id=${encodeURIComponent(id)}`;
                h+=`<tr style="border-top:1px solid #222;"><td style="padding:2px 4px;text-align:left;"><a href="${esc(url)}" target="_blank" style="color:#cfd4ff;text-decoration:none;" title="${esc(LOC_NAMES[r.m.locId]||('Room '+r.m.locId))} · open to hit by hand">${esc(r.m.name)}</a></td>
                  <td style="text-align:right;color:#ddd;white-space:nowrap;">${r.st==='missed'?'—':fmt(r.dmg)} / ${fmt(r.target)}</td>
                  <td style="width:70px;padding:0 4px;"><div style="height:5px;background:#2a2a3a;border-radius:3px;"><div style="height:5px;width:${r.st==='missed'?0:pc}%;background:${col};border-radius:3px;"></div></div></td>
                  <td style="color:${col};white-space:nowrap;">${lab}</td></tr>`;
            }
            if(!out.length)h+=`<tr><td style="padding:6px;color:#666;text-align:center;">No targets in this mode.</td></tr>`;
            h+=`</tbody></table></div>`;
        }
        h+=`<div style="color:#555;font-size:9px;text-align:right;">${readAt.toLocaleTimeString()}</div></div>`;
        return h;
    }
    function dmProgressPaint(id){document.querySelectorAll(`.dm-progress[data-instance-id="${id}"]`).forEach(d=>d.innerHTML=dmProgressHtml[id]||'');}
    window.dmShowProgress=async function(event,id,family,refresh=false){
        event?.stopPropagation?.();id=String(id);if(family==='poly')family='cube';
        if(dmProgressHtml[id]&&!refresh){window.dmCloseProgress(null,id);return;} // second click closes
        if(dmProgressBusy.has(id))return;
        dmProgressBusy.add(id);
        if(!dmProgressHtml[id]){dmProgressHtml[id]=`<div style="margin-top:7px;color:#FFD369;font-size:10px;">⏳ Reading #${id}…</div>`;dmProgressPaint(id);}
        try{
            const rows=await dmProgressScan(id,family);
            if(dmProgressHtml[id]===undefined)return; // closed meanwhile
            dmProgressData[id]={family,rows,at:new Date()};
            dmProgressHtml[id]=dmProgressRender(id,family,rows,dmProgressData[id].at);
        }catch(e){dmProgressHtml[id]=`<div style="margin-top:7px;color:#ef5350;font-size:10px;">Progress read failed: ${String(e?.message||e).replace(/</g,'&lt;')}</div>`;}
        finally{dmProgressBusy.delete(id);}
        dmProgressPaint(id);
        if(!dmProgressTimers[id])dmProgressTimers[id]=setInterval(()=>{
            if(dmProgressHtml[id]===undefined){clearInterval(dmProgressTimers[id]);delete dmProgressTimers[id];return;}
            if(!document.hidden)window.dmShowProgress(null,id,family,true);
        },20000);
    };
    function dmProgressKick(id){id=String(id);if(dmProgressData[id])setTimeout(()=>window.dmShowProgress(null,id,dmProgressData[id]?.family||'castle',true),1500);}
    window.dmToggleProgressDetails=function(event,id){
        event?.stopPropagation?.();id=String(id);
        if(dmProgressDetails.has(id))dmProgressDetails.delete(id);else dmProgressDetails.add(id);
        const d=dmProgressData[id];if(!d)return;
        dmProgressHtml[id]=dmProgressRender(id,d.family,d.rows,d.at);dmProgressPaint(id);
    };
    window.dmCloseProgress=function(event,id){
        event?.stopPropagation?.();id=String(id);
        delete dmProgressHtml[id];delete dmProgressData[id];
        if(dmProgressTimers[id]){clearInterval(dmProgressTimers[id]);delete dmProgressTimers[id];}
        dmProgressPaint(id);
    };

    // v4.10.85: a manual FORCE FARM switches the hr408 Finisher off (it listens for this key),
    // so the two never spend stamina at the same time. Restart the finisher by hand afterwards.
    function dmStopFinisher(reason){
        try{
            localStorage.setItem('dagorath_stop_finisher_request',JSON.stringify({at:Date.now(),reason}));
            localStorage.removeItem('wb3_mb_running'); // no auto-resume on the finisher's next page load
        }catch{}
        pfLog('hr408 Finisher switched off',`${reason} — restart it manually when you want it back`);
    }
    window.dmForceShadowbridge=function(event,id){
        event?.stopPropagation?.();id=String(id||'');
        if(pfAutoBusy||pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||pfManualStartupBusy){pfLog('Shadowbridge FORCE','already farming');return;}
        if(castleBusy||polyPveBusy){pfLog('Shadowbridge FORCE blocked','Castle/Cube farm is running — try again when it finishes');return;}
        dmStopFinisher(`Shadowbridge #${id} FORCE FARM`);
        pfForceRun=true;pfManualStartupBusy=true;pfUpdate();dmProgressKick(id);
        void (async()=>{
            try{
                // Give the finisher a moment to release the shared attack lock.
                for(let t=0;t<10&&!pfRunLeaseAvailable();t++)await sleep(500);
                pfClearStartupRetry();
                pfLog('Shadowbridge FORCE run',`#${id} | full sequence (${pfCfg.strategy} + Gribble ${dmGribbleLabel()})`);
                const ok=await pfRunAutoSequence(id);
                if(ok===false&&!pfAutoBusy)pfLog('Shadowbridge FORCE','sequence ended or was blocked — see LOG');
            }catch(err){pfLog('Shadowbridge FORCE failed',String(err?.message||err));}
            finally{pfManualStartupBusy=false;pfForceRun=pfAutoBusy?pfForceRun:false;pfUpdate();}
        })();
    };
    window.dmSetGribbleCap=function(event){
        event?.stopPropagation?.();
        const v=event.target.value==='1M'?'1M':'10M';
        try{localStorage.setItem('dagorath_gribble_cap',v)}catch{}
        gribbleCap=GRIBBLE_CAPS[v];
        pfLog('Gribble target',`${v} — used in every mode from the next Gribble`);
        document.querySelectorAll('.dm-gribble-cap').forEach(e=>e.value=v);
    };
    window.dmStopShadowbridge=function(event){
        event?.stopPropagation?.();
        pfUserStopSeq=true;pfForceRun=false;
        if(gribbleActive)gribbleUserStop=true;
        if(pfActive)pfHalt();
        pfLog('Shadowbridge STOP','stops after the current hit');pfUpdate();
    };

    function renderDmMobs(instances) {
        const el = document.getElementById('dm-mobs-body');
        const list = instances.filter(i => i.isActive || i.count > 0).sort((a, b) => (b.isActive - a.isActive) || b.count - a.count);
        const IMG_STYLE = 'width:45px;height:45px;border-radius:8px;border:1px solid #FFD369;object-fit:cover;';
        const lootBtn = (id, hasLoot, family) => `<div style="display:flex;flex-direction:column;gap:5px;align-items:center;"><button onclick="window.dmLootAll('${id}',this,'${family}')" ${hasLoot ? '' : 'disabled'}
            style="background:${hasLoot ? 'linear-gradient(90deg,#34d058,#28a745)' : '#1e1e2f'};color:${hasLoot ? 'white' : '#444'};border:${hasLoot ? '1px solid #2f9e44' : 'none'};padding:6px 14px;text-align:center;border-radius:12px;cursor:${hasLoot ? 'pointer' : 'default'};font-size:10px;font-weight:bold;box-shadow:${hasLoot ? '0 2px 8px rgba(40,167,69,0.4)' : 'none'};">🎁 Claim Loot</button>
            <button onclick="window.dmQuickLootAll('${id}',this,'${family}')" ${hasLoot ? '' : 'disabled'} title="Claim all corpses in parallel (much faster, same one-claim-per-corpse safety)"
            style="background:${hasLoot ? 'linear-gradient(90deg,#ffb300,#ff8f00)' : '#1e1e2f'};color:${hasLoot ? '#1a1a1a' : '#444'};border:none;padding:5px 12px;border-radius:12px;cursor:${hasLoot ? 'pointer' : 'default'};font-size:10px;font-weight:bold;">⚡ Quick</button>
            <label title="How many corpses to claim per press (each one gives EXP — too many at once can push you past a level and waste the stamina refill). Empty = all." style="font-size:9px;color:#999;display:flex;align-items:center;gap:3px;">Max <input class="dm-claim-limit" data-instance-id="${id}" type="number" min="1" placeholder="all" value="${dmClaimLimitGet(id)||''}" onchange="window.dmSetClaimLimit(event,'${id}')" onclick="event.stopPropagation()" style="width:38px;background:#171722;color:#fff;border:1px solid #444;border-radius:4px;padding:2px;font-size:10px;"></label></div>`;

        let html = `<table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr style="color:#666;border-bottom:1px solid #2a2a3a;font-size:10px;text-transform:uppercase;letter-spacing:.05em;">
            <th style="width:65px;padding:5px 10px;"></th><th style="text-align:left;padding:5px 10px;">Dungeon</th>
            <th style="text-align:center;padding:5px 10px;">Lootables</th><th style="text-align:center;padding:5px 10px;">Action</th>
        </tr></thead><tbody>`;

        if (!list.length) {
            html += `<tr><td colspan="4" style="padding:30px;text-align:center;color:#666;font-style:italic;">Nothing found (No active dungeons or loot available)<br>Set up the next dungeon in ⚙️ Settings.</td></tr>`;
        } else {
            list.forEach(inst => {
                const hasLoot = inst.count > 0;
                const sColor = inst.isActive ? '#4caf50' : '#f44336';
                const sText = inst.isActive ? 'Active' : 'Ended';
                const dLink = `${O}/guild_dungeon_enter.php?id=${inst.id}`;
                const dImg = dungeonImg(inst.img, dLink);
                const capLabel = Object.keys(GRIBBLE_CAPS).find(k => GRIBBLE_CAPS[k] === gribbleCap) || '1M';

                const nameRow = `<div style="display:flex;align-items:center;justify-content:center;gap:6px;">
                    <a href="${dLink}" style="color:#cfd4ff;font-weight:bold;text-decoration:none;font-size:13px;">${inst.dungeonName}</a>
                    <span style="color:#cccccc;font-size:10px;">#${inst.id}</span>
                    <span style="color:${sColor};font-weight:bold;font-size:10px;background:rgba(0,0,0,0.3);padding:2px 8px;border-radius:4px;">${sText}</span>
                </div>`;
                const sharedLootTd = `<td rowspan="2" class="dm-loot-count" data-instance-id="${inst.id}" style="text-align:center;font-weight:bold;font-size:13px;color:${hasLoot ? '#fbc02d' : '#444'};padding:15px;border-bottom:1px solid #1e1e2f;">${inst.count}</td>
                    <td rowspan="2" style="text-align:center;padding:15px;border-bottom:1px solid #1e1e2f;">${lootBtn(inst.id, hasLoot, dmFamilyFromName(inst.dungeonName))}</td>`;

                if (inst.gribble || (inst.isActive && dmFamilyFromName(inst.dungeonName)==='shadowbridge')) {
                    // v4.10.85: compact Shadowbridge panel — mode + resources + PROGRESS only.
                    const g = inst.gribble || { countMillion:0, countUnder:0, countDead:0, total:15 };
                    const gl = dmGribbleLabel();
                    const sel = 'background:#171722;color:#fff;border:1px solid #7e57c2;border-radius:4px;padding:3px;font-size:10px;';
                    const lab = 'font-size:10px;color:#bbb;display:flex;align-items:center;gap:3px;';
                    html += `<tr data-instance-id="${inst.id}" style="border-bottom:1px solid #1e1e2f;">
                        <td style="padding:12px 10px;text-align:center;width:65px;">${dImg}</td>
                        <td style="padding:10px;text-align:center;">
                            ${nameRow}
                            <div style="border-top:1px solid #3b2b55;margin:9px auto 0;padding-top:8px;">
                              <div style="display:flex;justify-content:center;gap:7px;align-items:center;flex-wrap:wrap;">
                                <select class="priority-strategy" title="${PF_STRATEGY_HELP[pfCfg.strategy]||''}" onchange="window.pfSetStrategy(event)" onclick="event.stopPropagation()" style="${sel}max-width:230px;"><option value="AUTO" title="${PF_STRATEGY_HELP.AUTO}">AUTO — Gribble only</option><option value="A" title="${PF_STRATEGY_HELP.A}">A — Cheapest treats + Gribble</option><option value="C" title="${PF_STRATEGY_HELP.C}">B — Treats + potions + Gribble</option><option value="D" title="${PF_STRATEGY_HELP.D}">C — Full loot, every mob + Gribble</option></select>
                                <label title="Gribble always drops a Full Stamina Potion at 1M; 10M also gives a large treat. Used in every mode." style="${lab}">Gribble <select class="dm-gribble-cap" onchange="window.dmSetGribbleCap(event)" onclick="event.stopPropagation()" style="${sel}"><option value="10M" ${gl==='10M'?'selected':''}>10M</option><option value="1M" ${gl==='1M'?'selected':''}>1M</option></select></label>
                                <label title="Large Stamina Potions this dungeon may use (only after current stamina is spent)." style="${lab}">Large pots <input class="priority-pots" type="number" min="0" max="9999" value="${pfCfg.maxPots}" onchange="window.pfSetPots(event)" onclick="event.stopPropagation()" style="width:42px;${sel}"></label>
                                <label style="${lab}">Heal <select class="priority-autoheal-mode" onchange="window.pfSetAutoHealMode(event)" onclick="event.stopPropagation()" style="${sel}"><option value="off">OFF</option><option value="dead">Dead only</option><option value="10">≤10%</option><option value="25">≤25%</option></select></label>
                                <label title="Leave on: never switch the game's Auto Farm off; automatic dungeon runs wait while it runs and hit when it is off or pauses itself. Pause: switch it off right before a dungeon hit and back on 15 s after." style="${lab}">Game AF <select class="dm-af-mode" onchange="window.dmSetAfMode(event)" onclick="event.stopPropagation()" style="${sel}"><option value="leave" ${dmAfMode()==='leave'?'selected':''}>Leave on</option><option value="pause" ${dmAfMode()==='pause'?'selected':''}>Pause for hits</option></select></label>
                                <label title="Mage only: use Fireball on 10M+ targets when stamina and mana allow." style="${lab}"><input class="priority-fireball" type="checkbox" ${pfCfg.useFireball?'checked':''} onchange="window.pfSetFireball(event)" onclick="event.stopPropagation()"> Fireball (mage)</label>
                                <label title="Mage only: Mana Potions this dungeon may use for Fireball. 0 = natural mana only." style="${lab}">Mana pots <input class="priority-manapots" type="number" min="0" value="${pfCfg.maxManaPots}" onchange="window.pfSetManaPots(event)" onclick="event.stopPropagation()" style="width:38px;${sel}"></label>
                                <label title="Farm new Shadowbridge dungeons automatically when they open." style="${lab}"><input class="priority-autoopen" type="checkbox" ${pfCfg.autoOpen?'checked':''} onchange="window.pfSetAutoOpen(event)" onclick="event.stopPropagation()"> Auto</label>
                                <label title="After rooms 1-4 are cleared, hit the room-5 boss (Prince Grixkar) up to this damage. Off = skip the boss." style="${lab}">Boss <select class="priority-final-boss-cap" onchange="window.dmSetShadowBoss(event)" onclick="event.stopPropagation()" style="${sel}"><option value="off" ${pfShadowBossEnabled()?'':'selected'}>Off</option>${['2B','3B','7B'].map(v=>`<option value="${v}" ${pfShadowBossEnabled()&&dmShadowBossLabel()===v?'selected':''}>${v}</option>`).join('')}</select></label>
                                <button class="dm-progress-btn" onclick="window.dmShowProgress(event,'${inst.id}','shadowbridge')" title="Progress ring + Force Farm" style="background:#37474f;color:#fff;border:1px solid #7e57c2;border-radius:4px;padding:3px 7px;font-size:10px;font-weight:bold;cursor:pointer;">📊 PROGRESS</button>
                                <button onclick="window.pfShowLog(event)" style="background:#333;color:#ce93d8;border:1px solid #7e57c2;border-radius:4px;padding:3px 6px;font-size:10px;font-weight:bold;cursor:pointer;">LOG</button>
                                <div class="dm-progress" data-instance-id="${inst.id}" style="flex-basis:100%;"></div>
                              </div>
                              <div class="priority-strategy-help" style="font-size:9px;color:#9e86c8;margin-top:5px;">${PF_STRATEGY_HELP[pfCfg.strategy]||''}</div>
                              <div class="auto-dungeon-state" data-instance-id="${inst.id}" role="status" style="font-size:10px;color:#66bb6a;margin-top:4px;font-weight:700;">AUTO: checking status...</div>
                              <div style="font-size:9px;color:#888;margin-top:2px;">Gribble ≥${gl}: <span id="gribble-count-million-${inst.id}">${g.countMillion}</span>/${g.total} · below: <span id="gribble-count-under-${inst.id}">${g.countUnder}</span> · dead: <span id="gribble-count-dead-${inst.id}">${g.countDead}</span></div>
                            </div>
                        </td>${sharedLootTd.replace(/rowspan="2" /g,'')}</tr>`;
                } else if (inst.castle) {
                    const led=castleLedger(inst.id);
                    const activeColor=castleBusy&&String(castleCurrentInst)===String(inst.id)?'#42a5f5':'#90caf9';
                    const castleState=castleBusy&&String(castleCurrentInst)===String(inst.id)?castleLast:
                        (castleCfg.autoAttack?'AUTO ATTACK armed':castleCfg.autoJoin?'AUTO JOIN armed':'Castle automation OFF');
                    html += `<tr data-instance-id="${inst.id}" style="border-bottom:1px solid #1e1e2f;">
                        <td style="padding:12px 10px;text-align:center;width:65px;">${dImg}</td>
                        <td style="padding:10px;text-align:center;">
                            ${nameRow}
                            <div style="border-top:1px solid #26384b;margin:9px auto 0;padding-top:8px;">
                                <div class="castle-auto-title" style="color:#90caf9;font-weight:bold;margin-bottom:6px;">${castlePanelTitle()}</div>
                                <div style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;">
                                    <label title="Join every alive Castle monster, but do not attack unless Auto Attack is also enabled." style="font-size:10px;color:#bbb;display:flex;align-items:center;gap:3px;">
                                        <input data-instance-id="${inst.id}" type="checkbox" ${castleCfg.autoJoin?'checked':''} onchange="window.castleSetAutoJoin(event)" onclick="event.stopPropagation()"> Auto Join
                                    </label>
                                    <label title="Attack only joined monsters when Auto Join is OFF; with both ON, join first then attack to max loot." style="font-size:10px;color:#bbb;display:flex;align-items:center;gap:3px;">
                                        <input data-instance-id="${inst.id}" type="checkbox" ${castleCfg.autoAttack?'checked':''} onchange="window.castleSetAutoAttack(event)" onclick="event.stopPropagation()"> Auto Attack
                                    </label>
                                    <label title="Personal cumulative damage target PER Castle monster (including final boss). AUTO uses each monster's highest visible DMG req, fallback 5B. Example: 500M, 2B, 5B, 7.5B. This limit is the SAME for every monster; all tabs share the setting." style="font-size:10px;color:#90caf9;display:flex;align-items:center;gap:4px;font-weight:bold;">Damage / monster
                                        <input class="castle-damage-cap" data-instance-id="${inst.id}" type="text" spellcheck="false" maxlength="18" value="${castleDamageCapLabel(castleCfg.damageCap)}" onchange="window.castleSetDamageCap(event)" onclick="event.stopPropagation()" style="width:73px;background:#171722;color:#fff;border:1px solid #64b5f6;border-radius:4px;padding:4px;font-size:11px;font-weight:bold;">
                                    </label>
                                    <span title="Normal Castle corpses are preserved automatically and used only by the stamina-0 level recovery logic, unless you press the manual Claim Loot button." style="font-size:10px;color:#8bc34a;font-weight:bold;">💀 Corpses RESERVED</span>

                                    <label title="Use Large Stamina Potions only after all current stamina has been spent." style="font-size:10px;color:#bbb;display:flex;align-items:center;gap:3px;">
                                        <input type="checkbox" ${castleCfg.useLarge?'checked':''} onchange="window.castleSetUseLarge(event)" onclick="event.stopPropagation()"> Large
                                        <input type="number" min="0" value="${castleCfg.maxLarge}" onchange="window.castleSetMaxLarge(event)" onclick="event.stopPropagation()" style="width:42px;background:#171722;color:#fff;border:1px solid #1976d2;border-radius:4px;padding:3px;">
                                        <span style="color:#777;">used ${led.large}</span>
                                    </label>

                                    ${led.blocked?'<span title="A previous stamina-potion POST was not verifiable. Check inventory/stamina, then Reset pots to authorise further potion use." style="font-size:10px;color:#ef5350;font-weight:bold;">🛑 potion verify hold</span>':''}
                                    <label style="font-size:10px;color:#bbb;">Heal
                                        <select onchange="window.castleSetHeal(event)" onclick="event.stopPropagation()" style="background:#171722;color:#fff;border:1px solid #1976d2;border-radius:4px;padding:3px;font-size:10px;">
                                            <option value="off" ${castleCfg.autoHealMode==='off'?'selected':''}>OFF</option>
                                            <option value="dead" ${castleCfg.autoHealMode==='dead'?'selected':''}>Dead only</option>
                                            <option value="10" ${castleCfg.autoHealMode==='10'?'selected':''}>≤10%</option>
                                            <option value="25" ${castleCfg.autoHealMode==='25'?'selected':''}>≤25%</option>
                                        </select>
                                    </label>
                                    <label title="Maximum Health Potions per Castle instance (shared hard cap 100 with stamina potions)." style="font-size:10px;color:#bbb;">HP max <input type="number" min="0" max="100" value="${castleCfg.maxHealth}" onchange="window.castleSetMaxHealth(event)" onclick="event.stopPropagation()" style="width:42px;background:#171722;color:#fff;border:1px solid #1976d2;border-radius:4px;padding:3px;"> <span style="color:#777;">used ${led.health}</span></label>
                                    <button onclick="window.castleRunNow(event,'${inst.id}')" style="background:#1565c0;color:#fff;border:none;border-radius:4px;padding:3px 7px;font-size:10px;font-weight:bold;cursor:pointer;">▶ RUN CASTLE</button>
                                    <button class="dm-progress-btn" onclick="window.dmShowProgress(event,'${inst.id}','castle')" title="Per-monster check: your damage vs. its target, which ones are capped, still pending, died short or were missed" style="background:#37474f;color:#fff;border:1px solid #64b5f6;border-radius:4px;padding:3px 7px;font-size:10px;font-weight:bold;cursor:pointer;">📊 PROGRESS</button><div class="dm-progress" data-instance-id="${inst.id}" style="flex-basis:100%;"></div>
                                    <button onclick="window.castleResetPots(event,'${inst.id}')" title="Reset only the per-instance Castle potion counters." style="background:#333;color:#bbb;border:1px solid #555;border-radius:4px;padding:3px 7px;font-size:10px;cursor:pointer;">Reset pots</button><label title="When the Large budget is used up, start a new batch automatically instead of stopping." style="font-size:10px;color:#bbb;cursor:pointer;margin-left:6px;"><input type="checkbox" onclick="window.castleSetAutoReset(event)" ${castleCfg.autoResetPots?'checked':''} style="vertical-align:middle;"> Auto-reset</label>
                                </div>
                                <div class="castle-auto-state" data-instance-id="${inst.id}" role="status" style="font-size:10px;color:${activeColor};margin-top:7px;font-weight:700;">${castleState}</div>
                            </div>
                        </td>
                        <td class="dm-loot-count" data-instance-id="${inst.id}" style="text-align:center;font-weight:bold;font-size:13px;color:${hasLoot ? '#fbc02d' : '#444'};padding:15px;">${inst.count}</td>
                        <td style="text-align:center;padding:15px;">${lootBtn(inst.id,hasLoot,dmFamilyFromName(inst.dungeonName))}</td>
                    </tr>`;
                } else if (inst.shadowNodes) {
                    let cubeHtml = '';
                    if (inst.cube) {
                        const c = inst.cube;
                        const active = CUBE_NODES.find(n => c[n].status !== 'CLEAR ✅' && c[n].status !== 'waiting... ⏳');
                        const allCleared = !active && c[9]?.status === 'CLEAR ✅';
                        const autoJoin = autoJoinInst[inst.id] !== false;
                        const joinBtn = makeBtn('autojoin-cube-btn', inst.id, `window.toggleAutoJoinCube(event,'${inst.id}')`, autoJoin, '🛑 PvP ON', '⚡ PvP OFF', '#b71c1c', '#1976d2');
                        if (allCleared) {
                            cubeHtml = `<div style="margin-top:4px;text-align:center;"><span style="color:#888;font-size:10px;">All PvP Nodes Cleared ✅</span>${joinBtn}</div>`;
                        } else {
                            const nd = active ? c[active] : null;
                            const nodeInfo = nd ? `<span style="color:#cccccc;font-size:10px;">${nd.name}</span><span style="color:#cccccc;font-size:10px;">${nd.progress || ''}</span><span style="color:${nd.color};font-weight:bold;font-size:10px;">${nd.status}</span>` : `<span style="color:#666;font-size:10px;">Pending...</span>`;
                            const activeNodeTimer = (active && c[active]?.timer) ? c[active].timer : 0;
                            cubeHtml = `<div style="margin-top:4px;display:flex;align-items:center;justify-content:center;gap:6px;">${nodeInfo}<span class="cube-timer" data-expiry="${activeNodeTimer}"></span>${joinBtn}</div>`;
                        }
                    }
                    const ICONS = { CLEAR: '✅', 'YOU ARE IN': '⚔️', JOINABLE: '🔵', READY: '🟢', LOCKED: '🔒', ERROR: '❌' };
                    let activeNodeId = null, activeNode = null;
                    for (const id of SHADOW_NODES) { const n = inst.shadowNodes[id]; if (n && n.status !== 'CLEAR') { activeNodeId = id; activeNode = n; break; } }
                    const autoShadow = autoShadowInst[inst.id] || false;
                    const shadowBtn = makeBtn('autoshadow-btn', inst.id, `window.toggleAutoShadow(event,'${inst.id}')`, autoShadow, '🛑 Army ON', '⚡ Army OFF', '#b71c1c', '#6a1b9a');
                    const pveLed=polyPveLedger(inst.id);
                    const pveColor=polyPveBusy&&String(polyPveCurrentInst)===String(inst.id)?'#42a5f5':'#80cbc4';
                    const pveState=polyPveBusy&&String(polyPveCurrentInst)===String(inst.id)?polyPveLast:
                        (polyPveCfg.autoAttack?'PVE AUTO ATTACK armed':polyPveCfg.autoJoin?'PVE AUTO JOIN armed':'Cube PvE automation OFF');
                    const pveHtml=`<div style="border-top:1px solid #1d4b46;margin:8px auto 0;padding-top:7px;text-align:center;">
                        <div style="color:#80cbc4;font-weight:bold;margin-bottom:5px;">🔷 Cube PvE</div>
                        <div style="display:flex;align-items:center;justify-content:center;gap:7px;flex-wrap:wrap;">
                            <label title="Join every alive monster in the currently unlocked PvE phase. New phases are followed automatically." style="font-size:10px;color:#bbb;display:flex;align-items:center;gap:3px;"><input data-instance-id="${inst.id}" type="checkbox" ${polyPveCfg.autoJoin?'checked':''} onchange="window.polyPveSetAutoJoin(event)" onclick="event.stopPropagation()"> Auto Join PvE</label>
                            <label title="Attack joined/current-phase monsters only until the largest visible loot DMG requirement is reached. No fixed monster list or phase count." style="font-size:10px;color:#bbb;display:flex;align-items:center;gap:3px;"><input data-instance-id="${inst.id}" type="checkbox" ${polyPveCfg.autoAttack?'checked':''} onchange="window.polyPveSetAutoAttack(event)" onclick="event.stopPropagation()"> Auto Attack PvE</label>
                            <span title="Normal Poly/Cube PvE corpses are preserved automatically and used only by stamina-0 level recovery, unless you press manual Claim Loot." style="font-size:10px;color:#8bc34a;font-weight:bold;">💀 Corpses RESERVED</span>

                            <label title="Spend native stamina first, then use authorised Large Stamina Potions." style="font-size:10px;color:#bbb;display:flex;align-items:center;gap:3px;"><input type="checkbox" ${polyPveCfg.useLarge?'checked':''} onchange="window.polyPveSetUseLarge(event)" onclick="event.stopPropagation()"> Large <input type="number" min="0" value="${polyPveCfg.maxLarge}" onchange="window.polyPveSetMaxLarge(event)" onclick="event.stopPropagation()" style="width:42px;background:#171722;color:#fff;border:1px solid #00897b;border-radius:4px;padding:3px;"><span style="color:#777;">used ${pveLed.large}</span></label>

                            ${pveLed.blocked?'<span title="A PvE stamina-potion POST was not verifiable. Check inventory/stamina, then Reset PvE pots before authorising another." style="font-size:10px;color:#ef5350;font-weight:bold;">🛑 potion verify hold</span>':''}
                            <label style="font-size:10px;color:#bbb;">Heal <select onchange="window.polyPveSetHeal(event)" onclick="event.stopPropagation()" style="background:#171722;color:#fff;border:1px solid #00897b;border-radius:4px;padding:3px;font-size:10px;"><option value="off" ${polyPveCfg.autoHealMode==='off'?'selected':''}>OFF</option><option value="dead" ${polyPveCfg.autoHealMode==='dead'?'selected':''}>Dead only</option><option value="10" ${polyPveCfg.autoHealMode==='10'?'selected':''}>≤10%</option><option value="25" ${polyPveCfg.autoHealMode==='25'?'selected':''}>≤25%</option></select></label>
                            <label title="Maximum Health Potions per Cube PvE instance (shared hard cap 100 with stamina potions)." style="font-size:10px;color:#bbb;">HP max <input type="number" min="0" max="100" value="${polyPveCfg.maxHealth}" onchange="window.polyPveSetMaxHealth(event)" onclick="event.stopPropagation()" style="width:42px;background:#171722;color:#fff;border:1px solid #00897b;border-radius:4px;padding:3px;"> <span style="color:#777;">used ${pveLed.health}</span></label>
                            <button onclick="window.polyPveRunNow(event,'${inst.id}')" style="background:#00796b;color:#fff;border:none;border-radius:4px;padding:3px 7px;font-size:10px;font-weight:bold;cursor:pointer;">▶ RUN PVE</button>
                            <button class="dm-progress-btn" onclick="window.dmShowProgress(event,'${inst.id}','cube')" title="Per-monster check: your damage vs. its target, which ones are capped, still pending, died short or were missed" style="background:#37474f;color:#fff;border:1px solid #00897b;border-radius:4px;padding:3px 7px;font-size:10px;font-weight:bold;cursor:pointer;">📊 PROGRESS</button><div class="dm-progress" data-instance-id="${inst.id}" style="flex-basis:100%;"></div>
                            <button onclick="window.polyPveResetPots(event,'${inst.id}')" style="background:#333;color:#bbb;border:1px solid #555;border-radius:4px;padding:3px 7px;font-size:10px;cursor:pointer;">Reset PvE pots</button><label title="When the Large budget is used up, start a new batch automatically instead of stopping." style="font-size:10px;color:#bbb;cursor:pointer;margin-left:6px;"><input type="checkbox" onclick="window.polyPveSetAutoReset(event)" ${polyPveCfg.autoResetPots?'checked':''} style="vertical-align:middle;"> Auto-reset</label>
                        </div>
                        <div class="poly-pve-auto-state" data-instance-id="${inst.id}" role="status" style="font-size:10px;color:${pveColor};margin-top:6px;font-weight:700;">${pveState}</div>
                    </div>`;
                    const shadowImg = `<a href="/guild_dungeon_cube_army_enter.php?instance_id=${inst.id}&node_id=${activeNodeId || '11'}"><img src="/images/menu/shadow_army.webp" style="${IMG_STYLE}"></a>`;
                    let shadowInfo;
                    if (!activeNode) {
                        shadowInfo = `<div style="font-size:11px;text-align:center;"><span style="color:#FFD369;font-weight:bold;">Shadow Army</span><span style="color:#888;"> All Nodes Cleared ✅</span>${shadowBtn}</div>`;
                    } else {
                        const icon = ICONS[activeNode.status] || '❓';
                        const clean = (activeNode.details || '').replace('You are in ', '');
                        const manualBtn = (activeNode.status === 'JOINABLE' || activeNode.status === 'READY') ? `<button onclick="window.optimalShadowCycle('${inst.id}','${activeNodeId}')" style="padding:2px 4px;background:#9c27b0;border:none;border-radius:4px;color:white;font-weight:bold;cursor:pointer;font-size:10px;margin-left:6px;">🔄</button>` : '';
                        shadowInfo = `<div style="font-size:11px;text-align:center;margin-top:-6px;">
                            <div style="color:#FFD369;font-weight:bold;margin-bottom:2px;">Shadow Army</div>
                            <div style="display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;">
                                <span style="color:#aaa;">${SHADOW_LABELS[activeNodeId]}</span>
                                <span style="color:${activeNode.statusColor};">${icon} ${activeNode.status}</span>
                                ${clean ? `<span style="color:#cccccc;font-size:10px;">${clean}</span>` : ''}
                                ${manualBtn}${shadowBtn}
                            </div></div>`;
                    }
                    html += `<tr data-instance-id="${inst.id}" style="border-bottom:none;">
                        <td style="padding:5px 10px;text-align:center;width:65px;">${dImg}</td>
                        <td style="padding:5px 10px;text-align:center;">${nameRow}${cubeHtml}${pveHtml}</td>${sharedLootTd}</tr>
                    <tr data-instance-id="${inst.id}" style="border-bottom:1px solid #1e1e2f;">
                        <td style="padding:5px 10px;text-align:center;">${shadowImg}</td>
                        <td style="padding:5px 10px;">${shadowInfo}</td></tr>`;
                } else {
                    html += `<tr data-instance-id="${inst.id}" style="border-bottom:1px solid #1e1e2f;">
                        <td style="padding:15px 10px;text-align:center;width:65px;">${dImg}</td>
                        <td style="padding:15px 10px;text-align:center;">${nameRow}${dmFamilyFromName(inst.dungeonName)?`<div style="margin-top:6px;display:flex;flex-wrap:wrap;justify-content:center;"><button class="dm-progress-btn" onclick="window.dmShowProgress(event,'${inst.id}','${dmFamilyFromName(inst.dungeonName)}')" title="Per-monster check: capped, pending, died short or missed" style="background:#37474f;color:#fff;border:1px solid #777;border-radius:4px;padding:3px 7px;font-size:10px;font-weight:bold;cursor:pointer;">📊 PROGRESS</button><div class="dm-progress" data-instance-id="${inst.id}" style="flex-basis:100%;"></div></div>`:''}</td>
                        <td class="dm-loot-count" data-instance-id="${inst.id}" style="text-align:center;font-weight:bold;font-size:13px;color:${hasLoot ? '#fbc02d' : '#444'};padding:15px;">${inst.count}</td>
                        <td style="text-align:center;padding:15px;">${lootBtn(inst.id, hasLoot, dmFamilyFromName(inst.dungeonName))}</td></tr>`;
                }
            });
        }
        html += '</tbody></table>';
        el.innerHTML = html;
        // v4.10.84: keep any open 📊 PROGRESS panel across automatic re-scans.
        el.querySelectorAll('.dm-progress').forEach(d=>{const h=dmProgressHtml[d.dataset.instanceId];if(h)d.innerHTML=h;});
        startUniversalTimer();
        updateGribbleUI();
        pfUpdate();
        pfInventory(false);
    }

    function startUniversalTimer() {
        clearInterval(window.universalTimerInterval);
        window.universalTimerInterval = setInterval(() => {
            const now = Date.now();
            document.querySelectorAll('.cube-timer').forEach(el => {
                const exp = parseInt(el.dataset.expiry || 0);
                if (exp <= 0) { el.innerHTML = `<span style="color:#00ffcc">READY</span>`; return; }
                const rem = exp - now;
                if (rem > 0) { const s = Math.ceil(rem / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60; el.innerHTML = `<span style="color:#ffcc00">waiting ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}</span>`; }
                else el.innerHTML = `<span style="color:#00ffcc">READY</span>`;
            });
            document.querySelectorAll('.world-boss-timer').forEach(el => {
                const exp = parseInt(el.dataset.expire || 0);
                if (!exp) { el.textContent = ''; return; }
                const rem = exp * 1000 - now;
                if (rem <= 0) el.innerHTML = `<span style="color:#00ffcc;">✅ Ready</span>`;
                else { const s = Math.ceil(rem / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60; el.innerHTML = `💀 ${h}h ${m}m ${sec}s`; }
            });
        }, 1000);
    }

    // Manual multi-claim only. Never auto-loot an unselected or non-eligible boss.
    const dmSelectedBossKeys = new Set();
    let dmBossLootBusy = false;
    const dmBossKey = b => `${b.type}:${b.instanceId||''}:${b.dgmid}`;

    // v4.10.82: bosses you removed from the Dead Bosses list (looted / no eligible loot).
    const DM_HIDDEN_BOSSES_KEY='dagorath_dm_hidden_bosses_v1';
    function dmLoadHiddenBosses(){try{return new Set(JSON.parse(localStorage.getItem(DM_HIDDEN_BOSSES_KEY)||'[]'))}catch{return new Set()}}
    function dmSaveHiddenBosses(set){try{localStorage.setItem(DM_HIDDEN_BOSSES_KEY,JSON.stringify([...set].slice(-1000)))}catch{}}
    let dmLastDeadBosses=[];
    function renderDmBosses(deadBosses) {
        const el = document.getElementById('dm-bosses-body');
        if (!el) return;
        dmLastDeadBosses=deadBosses;
        const hiddenBosses=dmLoadHiddenBosses();
        // Dead Bosses is a BOSS LIST, not merely the list of claimable corpses.
        // Unjoined/already-looted bosses stay visible but cannot be claimed.
        const unique = new Map();
        for (const b of deadBosses) {
            if (!b.dgmid || !b.isDead) continue;
            const key = `${b.type}:${b.instanceId || ''}:${b.dgmid}`;
            if (!unique.has(key)) unique.set(key,b);
        }
        const allList = [...unique.values()];
        // v4.10.84: whatever you cleared stays cleared (use "Show removed" to bring it back).
        // v5.1.1: ONLY corpses you can still claim. Looted / no-loot bosses never show,
        // claimed ones drop off immediately, and cleared ones never come back.
        const list = allList.filter(b=>(b.eligible || (b.claimedNow && b.type==='WORLD' && !b.shadowless)) && !hiddenBosses.has(dmBossKey(b))).sort((a,b) => a.name.localeCompare(b.name));
        const hiddenCount=0;
        if (!list.length) { dmSelectedBossKeys.clear(); el.innerHTML = '<div style="color:#888;font-size:11px;text-align:center;">Nothing to claim right now — newly defeated bosses with loot appear here.</div>'; return; }
        const activeKeys=new Set(list.map(dmBossKey));
        for(const key of dmSelectedBossKeys)if(!activeKeys.has(key))dmSelectedBossKeys.delete(key);

        let html = `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:0 0 9px;color:#ddd;">
            <button type="button" id="dm-dead-select-all" style="background:#26405a;color:#fff;border:1px solid #50718a;padding:5px 8px;border-radius:6px;cursor:pointer;">☑ Select all</button>
            <button type="button" id="dm-dead-clear" title="Remove the selected bosses from this list" style="background:#3a2a2a;color:#ffab91;border:1px solid #6d4c41;padding:5px 8px;border-radius:6px;cursor:pointer;">🧹 Clear selected</button>
            <span id="dm-dead-count" style="font-size:10px;">0 selected</span>
            <button type="button" id="dm-dead-claim-selected" style="background:#28a745;color:white;border:none;border-radius:6px;padding:6px 10px;cursor:pointer;font-weight:bold;">🎁 Claim selected</button>
            <button type="button" id="dm-dead-quick-selected" title="Claim the selected bosses in parallel" style="background:linear-gradient(90deg,#ffb300,#ff8f00);color:#1a1a1a;border:none;border-radius:6px;padding:6px 10px;cursor:pointer;font-weight:bold;">⚡ Quick claim</button>
            ${hiddenCount?`<button type="button" id="dm-dead-unhide" style="background:#333;color:#aaa;border:1px solid #555;padding:5px 8px;border-radius:6px;cursor:pointer;">Show removed (${hiddenCount})</button>`:''}
            <span id="dm-dead-batch-status" role="status" style="font-size:10px;color:#ffda88;"></span>
          </div><table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="color:#888;border-bottom:1px solid #2a2a3a;font-size:10px;text-transform:uppercase;">
            <th style="width:24px;padding:5px 4px;"></th><th style="width:60px;padding:5px 10px;"></th><th style="text-align:left;padding:5px 10px;">Boss</th><th style="text-align:center;padding:5px 10px;">Loot status</th>
        </tr></thead><tbody>`;
        list.forEach((b,i) => {
            const world = b.type === 'WORLD';
            const url = world ? `${O}/battle.php?id=${encodeURIComponent(b.dgmid)}` :
                `${O}/battle.php?dgmid=${encodeURIComponent(b.dgmid)}&instance_id=${encodeURIComponent(b.instanceId)}`;
            const name = dmEscHtml(b.name);
const safeUrl = dmEscHtml(url);
            const img = b.img ? `<img src="${dmEscHtml(b.img)}" style="width:45px;height:45px;border-radius:8px;border:1px solid #FFD369;object-fit:cover;">` : '';
            const source = world ? (b.pageTitle || 'World Wave') :
                `Inst #${b.instanceId}${LOC_NAMES[b.locId] ? ' · ' + LOC_NAMES[b.locId] : ''}`;
            const badge = b.eligible ? '<span style="color:#50d17f;">Loot available</span>' :
                b.category === 'DEAD_LOOTED' ? '<span style="color:#888;">Looted</span>' :
                '<span style="color:#999;">No eligible loot</span>';
            const claim = b.eligible ? `<button class="dm-dead-claim" data-row="${i}" style="background:#28a745;color:#fff;border:0;padding:7px 10px;border-radius:8px;cursor:pointer;">🎁 Claim Loot</button>` : '';
            const arise = world && (b.eligible || b.claimedNow) && !b.shadowless ? `<button class="dm-dead-arise btn-arise-dead" data-row="${i}">☠ Arise</button>` : '';
            const timer = world && b.expire ? `<div class="world-boss-timer" data-expire="${b.expire}" style="font-size:11px;color:#FFD369;">💀 ...</div>` : '';
            html += `<tr style="border-bottom:1px solid #1e1e2f;"><td style="padding:8px 3px;text-align:center;"><input class="dm-dead-pick" type="checkbox" data-row="${i}" ${dmSelectedBossKeys.has(dmBossKey(b))?"checked":""} title="Select (Claim/Quick claim use the ones with loot; Clear removes them from the list)" style="cursor:pointer;"></td><td style="padding:12px 8px;"><a href="${safeUrl}">${img}</a></td>
                <td style="padding:12px 8px;"><a href="${safeUrl}" style="color:${world ? '#FFD369':'#74baff'};font-weight:bold;text-decoration:none;">${name}</a>
                    ${timer}<div style="color:#999;font-size:10px;">${dmEscHtml(source)}</div></td>
                <td style="padding:12px 8px;text-align:center;">${badge}<div style="display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:5px;">${claim}${arise}</div></td></tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
        const picks=[...el.querySelectorAll('.dm-dead-pick')];
        const action=el.querySelector('#dm-dead-claim-selected');
        const count=el.querySelector('#dm-dead-count');
        const quickAction=el.querySelector('#dm-dead-quick-selected');
        const clearBtn=el.querySelector('#dm-dead-clear');
        const selAll=el.querySelector('#dm-dead-select-all');
        const refreshCount=()=>{
            const claimable=list.filter(b=>b.eligible&&dmSelectedBossKeys.has(dmBossKey(b))).length;
            count.textContent=`${dmSelectedBossKeys.size} selected${dmSelectedBossKeys.size?` · ${claimable} with loot`:''}`;
            for(const btn of [action,quickAction,clearBtn]){
                btn.disabled=dmBossLootBusy||(btn===clearBtn?dmSelectedBossKeys.size===0:claimable===0);
                btn.style.opacity=btn.disabled?'0.5':'1';
            }
            const allSel=list.length>0&&list.every(b=>dmSelectedBossKeys.has(dmBossKey(b)));
            selAll.textContent=allSel?'☐ Unselect all':'☑ Select all';
            for(const p of picks)p.disabled=dmBossLootBusy;
        };
        for(const p of picks)p.addEventListener('change',()=>{
            const b=list[Number(p.dataset.row)];if(!b)return;
            const key=dmBossKey(b);if(p.checked)dmSelectedBossKeys.add(key);else dmSelectedBossKeys.delete(key);
            refreshCount();
        });
        selAll.onclick=()=>{
            const allSel=list.every(b=>dmSelectedBossKeys.has(dmBossKey(b)));
            if(allSel)dmSelectedBossKeys.clear();else for(const b of list)dmSelectedBossKeys.add(dmBossKey(b));
            for(const p of picks)p.checked=dmSelectedBossKeys.has(dmBossKey(list[Number(p.dataset.row)]));
            refreshCount();
        };
        const unhide=el.querySelector('#dm-dead-unhide');
        if(unhide)unhide.onclick=()=>{dmSaveHiddenBosses(new Set());try{localStorage.removeItem(DM_DEAD_ENDED_DONE_KEY)}catch{};renderDmBosses(dmLastDeadBosses);};
        quickAction.onclick=async()=>{
            if(dmBossLootBusy)return;
            const selected=list.filter(b=>b.eligible&&dmSelectedBossKeys.has(dmBossKey(b)));
            if(!selected.length)return;
            dmBossLootBusy=true;refreshCount();
            const status=el.querySelector('#dm-dead-batch-status');
            resetManualLootBatch();
            let next=0,ok=0,fail=0;
            const worker=async()=>{
                while(next<selected.length){
                    const b=selected[next++],row=list.indexOf(b);
                    const btn=el.querySelector(`.dm-dead-claim[data-row="${row}"]`)||document.createElement('button');
                    let good=false;
                    try{good=b.type==='WORLD'?await window.dmLootWorldBoss(b.dgmid,b.name,btn,true):await window.dmLootBoss(b.instanceId,b.dgmid,btn,true);}
                    catch(err){pfLog('Quick boss loot HOLD',String(err?.message||err));}
                    if(good){ok++;b.eligible=false;b.claimedNow=true;btn.textContent='Looted';btn.disabled=true;dmSelectedBossKeys.delete(dmBossKey(b));const p=picks.find(x=>Number(x.dataset.row)===row);if(p)p.checked=false;}
                    else fail++;
                    status.textContent=`⚡ ${ok+fail}/${selected.length} (${ok} claimed${fail?`, ${fail} not confirmed`:''})`;
                }
            };
            await Promise.all(Array.from({length:Math.min(6,selected.length)},worker));
            dmBossLootBusy=false;refreshCount();
            status.textContent=`Quick claim done: ${ok}/${selected.length} claimed${fail?` · ${fail} not confirmed (check LOG)`:''}`;
            if(ok)setTimeout(()=>renderDmBosses(dmLastDeadBosses),1500);
        };
        clearBtn.onclick=()=>{
            if(dmBossLootBusy||!dmSelectedBossKeys.size)return;
            const h=dmLoadHiddenBosses();
            for(const key of dmSelectedBossKeys)h.add(key);
            dmSaveHiddenBosses(h);dmSelectedBossKeys.clear();
            renderDmBosses(dmLastDeadBosses);
        };
        action.onclick=async()=>{
            if(dmBossLootBusy)return;
            dmBossLootBusy=true;refreshCount();
            const status=el.querySelector('#dm-dead-batch-status');
            const selected=list.filter(b=>b.eligible&&dmSelectedBossKeys.has(dmBossKey(b)));
            // One request at a time. Stop on first unsuccessful or ambiguous result.
            let done=0;
            resetManualLootBatch();
            for(const b of selected){
                if(!el.isConnected)break;
                const row=list.indexOf(b);
                const btn=el.querySelector(`.dm-dead-claim[data-row="${row}"]`);
                if(!btn)continue;
                status.textContent=`Claiming ${done+1}/${selected.length}: ${b.name}`;
                let ok=false;
                // World Boss loot uses /loot.php; Guild boss loot uses verified instance_id.
                try {
                    if(b.type==='WORLD')ok=await window.dmLootWorldBoss(b.dgmid,b.name,btn,true);
                    else ok=await window.dmLootBoss(b.instanceId,b.dgmid,btn,true);
                }catch(err){pfLog('Batch boss loot HOLD',String(err?.message||err));}
                if(!ok){status.textContent=`Stopped at ${b.name}: claim not confirmed. Check manually before retrying.`;break;}
                dmSelectedBossKeys.delete(dmBossKey(b));
                const p=picks.find(x=>Number(x.dataset.row)===row);
                if(p)p.checked=false;
                b.eligible=false;b.claimedNow=true;btn.textContent='Looted';btn.disabled=true;
                done++;
                status.textContent=`${done}/${selected.length} bosses claimed`;
                if(done<selected.length)await sleep(LOOT_DELAY);
            }
            dmBossLootBusy=false;refreshCount();
            if(done===selected.length)status.textContent=`Complete: ${done} boss(es) claimed.`;
            if(done)setTimeout(()=>renderDmBosses(dmLastDeadBosses),1500);
        };
        refreshCount();
        el.querySelectorAll('.dm-dead-claim').forEach(btn => btn.addEventListener('click', () => {
            const b = list[Number(btn.dataset.row)];
            if (!b?.eligible) return;
            if(dmBossLootBusy)return;
            const op=b.type==='WORLD'?window.dmLootWorldBoss(b.dgmid,b.name,btn):window.dmLootBoss(b.instanceId,b.dgmid,btn);
            Promise.resolve(op).then(ok=>{if(ok){b.eligible=false;b.claimedNow=true;btn.textContent='Looted';dmSelectedBossKeys.delete(dmBossKey(b));const p=picks[Number(btn.dataset.row)];if(p)p.checked=false;refreshCount();setTimeout(()=>renderDmBosses(dmLastDeadBosses),1500);}});
        }));
        el.querySelectorAll('.dm-dead-arise').forEach(btn => btn.addEventListener('click', () => {
            const b = list[Number(btn.dataset.row)];
            if ((b?.eligible || b?.claimedNow) && b.type === 'WORLD' && !b.shadowless) window.dmExtractShadow(b.dgmid,b.img || '',btn);
        }));
        startUniversalTimer();
    }

    // Read-only Wave boss discovery. The Wave 3 normal roster comes from the
    // Active Wave profile. Never show known normal mobs as mini-bosses.
    // The three Generals and Drakzareth are on GATE 3 / WAVE 8, not Wave 3.
    const DM_WAVE3_NORMAL_MOBS = new Set([
        'goblin skirmisher', 'goblin slinger', 'orc grunt',
        'orc bonecrusher', 'hobgoblin spearman'
    ]);
    const DM_GATE3_WAVE8_BOSSES = new Set([
        'general skarn the radiant bastion',
        'general vessir the sunfang duelist',
        'general hrazz the dawnflame oathkeeper',
        'drakzareth the tyrant lizard king'
    ]);
    const dmWaveNorm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const dmWaveInt = value => {
        const txt = String(value ?? '').replace(/,/g, '').trim();
        return /^\d+$/.test(txt) ? Number(txt) : 0;
    };
    function dmWaveBossCards(doc, gate, wave) {
        // Restrict Olympus to the exact bosses already verified in WORLD_BOSSES.
        // This excludes ordinary Olympus mobs from the Live Bosses tab.
        const sourcePath = `/active_wave.php?gate=${gate}&wave=${wave}`;
        const knownNames = new Set(Object.entries(WORLD_BOSSES)
            .filter(([_, path]) => path === sourcePath)
            .map(([name]) => dmWaveNorm(name)));
        const cards = Array.from(doc.querySelectorAll('.monster-container .monster-card[data-monster-id], .monster-card[data-monster-id]'));
        const unique = new Map();
        for (const card of cards) {
            const rawId = String(card.dataset.monsterId || '').trim();
            if (!/^\d+$/.test(rawId)) continue;
            if (card.dataset.dead === '1' || card.dataset.dead === 'true' || card.classList.contains('dead')) continue;
            const name = String(card.dataset.name || card.querySelector('h3,.monster-name,.name,h4')?.textContent || '').trim();
            if (!name) continue;
            const normalized = dmWaveNorm(name);
            const tag = [card.dataset.boss, card.dataset.isBoss, card.dataset.miniBoss, card.dataset.type,
                card.className, ...Array.from(card.querySelectorAll('.pill,.badge,.tag')).map(x=>x.textContent || '')].join(' ').toLowerCase();
            const markedBoss = /(?:^|\W)(?:mini[ -]?boss|world[ -]?boss|boss)(?:$|\W)/i.test(tag) ||
                card.dataset.boss === '1' || card.dataset.isBoss === '1' || card.dataset.miniBoss === '1';
            const hpMatch = String(card.dataset.hp || card.dataset.health || card.textContent || '')
                .replace(/,/g, '').match(/(?:\bHP\b\s*[:\-]?\s*)?(\d{1,18})\s*\/\s*(\d{1,18})/i);
            const hp = dmWaveInt(card.dataset.currentHp || card.dataset.hpCurrent || hpMatch?.[1]);
            const maxHp = dmWaveInt(card.dataset.maxHp || card.dataset.hpMax || hpMatch?.[2]);
            if (gate === 3 && wave === 8) {
                // The four Grakthar mini-bosses, not ordinary wave mobs.
                if (!DM_GATE3_WAVE8_BOSSES.has(normalized)) continue;
            } else if (gate === 3 && wave === 3) {
                if (DM_WAVE3_NORMAL_MOBS.has(normalized)) continue;
                if (!markedBoss && !(maxHp > 1_400_000)) continue;
            } else if (gate === 5 && wave >= 9 && wave <= 17) {
                // Olympus heralds and main bosses; exact name and wave required.
                if (!knownNames.has(normalized)) continue;
            } else continue;
            if (hpMatch && hp === 0) continue;
            const pillTexts = Array.from(card.querySelectorAll('.pill')).map(x=>dmWaveNorm(x.textContent));
            const damageDealt = dmWaveInt(card.dataset.userdmg || card.dataset.userDamage || card.dataset.personalDamage);
            const isJoined = damageDealt > 0 || pillTexts.some(x=>x.includes('joined') || x.includes('in battle')) || card.dataset.joined === '1';
            const isLocked = pillTexts.some(x=>x.includes('locked')) || card.dataset.locked === '1';
            unique.set(rawId, {
                type:'WAVE', dgmid:rawId, instanceId:null, name,
                img:card.querySelector('img')?.src || '',
                isLocked, isJoined, damageDealt,
                currentHp:hp, maxHp,
                sourceWave:`Gate ${gate} · Wave ${wave}`
            });
        }
        return [...unique.values()];
    }
    // Dead boss discovery uses the same waves as the live list, and extends
    // Olympus to Zeus (Gate 5, Waves 9-17). Source and death must be verified.
    function dmDeadWorldBossCards(doc, path) {
        const u = new URL(path, O);
        const gate = Number(u.searchParams.get('gate'));
        const wave = Number(u.searchParams.get('wave'));
        const source = `/active_wave.php?gate=${gate}&wave=${wave}`;
        const knownNames = new Set(Object.entries(WORLD_BOSSES)
            .filter(([_,p]) => p === source).map(([name]) => dmWaveNorm(name)));
        const result = [];
        for (const card of doc.querySelectorAll('.monster-card[data-monster-id]')) {
            const id = String(card.dataset.monsterId || '').trim();
            const dead = card.dataset.dead === '1' || card.dataset.dead === 'true' || card.classList.contains('dead');
            if (!dead || !/^\d+$/.test(id)) continue;
            const name = String(card.dataset.name || card.querySelector('h3,.monster-name,h4')?.textContent || '').trim();
            const norm = dmWaveNorm(name);
            if (!norm) continue;
            if (gate === 3 && wave === 3) {
                if (DM_WAVE3_NORMAL_MOBS.has(norm)) continue;
                const tags = [card.dataset.boss,card.dataset.isBoss,card.dataset.miniBoss,card.dataset.type,
                    card.className,...Array.from(card.querySelectorAll('.pill,.badge')).map(x=>x.textContent || '')].join(' ').toLowerCase();
                const marked = /(?:^|\W)(?:mini[ -]?boss|world[ -]?boss|boss)(?:$|\W)/i.test(tags) ||
                    card.dataset.boss === '1' || card.dataset.isBoss === '1' || card.dataset.miniBoss === '1';
                const hpMax = dmWaveInt(card.dataset.hpMax || card.dataset.maxHp ||
                    String(card.textContent || '').replace(/,/g,'').match(/\bHP\s*:?\s*\d+\s*\/\s*(\d+)/i)?.[1]);
                if (!marked && !(hpMax > 1_400_000)) continue;
            } else if (!knownNames.has(norm) && !(card.dataset.boss === '1' || card.dataset.isBoss === '1')) continue;  // v5.1.0: also any card the game marks as a boss (new forms)
            const eligible = card.dataset.eligible === '1' || card.dataset.eligible === 'true';
            result.push({type:'WORLD',isDead:true,eligible,
                dgmid:id,name,img:card.querySelector('img')?.src || '',
                instanceId:'World',category:eligible ? 'DEAD_LOOTABLE' : 'DEAD_UNJOINED',
                pageTitle:`Gate ${gate} · Wave ${wave}`,sourceWave:`Gate ${gate} · Wave ${wave}`,
                expire:dmWaveInt(card.dataset.expire)});
        }
        return result;
    }
    function dmDeadPages(doc, basePath) {
        const base = new URL(basePath,O), pages = new Set([1]);
        doc.querySelectorAll('a[href*="dead_page="]').forEach(link => {
            try {
                const u = new URL(link.getAttribute('href'),O);
                if (u.pathname !== base.pathname || u.searchParams.get('gate') !== base.searchParams.get('gate') ||
                    u.searchParams.get('wave') !== base.searchParams.get('wave')) return;
                const n = Number(u.searchParams.get('dead_page'));
                if (Number.isInteger(n) && n >= 1 && n <= 20) pages.add(n);
            } catch (_) {}
        });
        return [...pages].sort((a,b)=>a-b);
    }
    async function dmDiscoverDeadWaveBosses() {
        const paths = [...new Set([
            '/active_wave.php?gate=3&wave=3',
            ...Object.values(WORLD_BOSSES)
        ])];
        // v4.10.84 speed: every wave page, then every extra dead_page, read in parallel
        // (6 at a time) instead of one after another.
        let failures = 0;
        const limit = async (items, n, fn) => {
            const out = new Array(items.length);let next = 0;
            await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(next<items.length){const i=next++;out[i]=await fn(items[i]);}}));
            return out;
        };
        const first = await limit(paths, 6, async path => {
            try { return {path, doc: parseDoc(await getHTML(O + path))}; }
            catch (err) { failures++;console.warn('[Dagorath Dead Bosses] Failed wave',path,err);return null; }
        });
        const gathered = [], extra = [];
        for (const r of first) {
            if (!r) continue;
            gathered.push(...dmDeadWorldBossCards(r.doc,r.path));
            for (const page of dmDeadPages(r.doc,r.path)) if (page !== 1) extra.push({path:r.path,page});
        }
        const more = await limit(extra, 6, async ({path,page}) => {
            try {
                const u = new URL(path,O);u.searchParams.set('dead_page',String(page));
                return dmDeadWorldBossCards(parseDoc(await getHTML(u.toString())),path);
            } catch (err) { failures++;console.warn('[Dagorath Dead Bosses] Failed page',path,page,err);return []; }
        });
        more.forEach(x=>gathered.push(...x));
        return {bosses:gathered,failures};
    }

    async function dmDiscoverLiveWaveBosses() {
        // Live and Dead Bosses must cover the same world-boss sources.
        // Start with the current Olympus endgame and Grakthar, then earlier Olympus waves.
        // Use small batches to avoid the network request floods previously seen in Dungeon.
        const sources = [
            {gate:5,wave:17}, {gate:3,wave:8},
            ...Array.from({length:8},(_,i)=>({gate:5,wave:9+i})),
            {gate:3,wave:3}
        ];
        const oldHide = getCookie('hide_dead_monsters');
        const oldBoss = getCookie('show_dead_bosses_only');
        const result = [];
        let failures = 0;
        try {
            // Players may be on "Dead bosses only" view. Temporarily request
            // living monsters, then restore the original view preferences.
            setCookie('hide_dead_monsters','1');
            setCookie('show_dead_bosses_only','0');
            for (let i=0;i<sources.length;i+=3) {
                const batch = await Promise.all(sources.slice(i,i+3).map(async ({gate,wave}) => {
                    try {
                        const path = `/active_wave.php?gate=${gate}&wave=${wave}`;
                        const html = await getHTML(O + path);
                        if (!html || !html.trim()) throw new Error('Empty wave response');
                        return dmWaveBossCards(parseDoc(html),gate,wave);
                    } catch (err) {
                        failures++;
                        console.warn(`[Dagorath Live Bosses] Gate ${gate} Wave ${wave} unavailable:`,err);
                        return [];
                    }
                }));
                result.push(...batch.flat());
            }
        } finally {
            restoreCookie('hide_dead_monsters',oldHide);
            restoreCookie('show_dead_bosses_only',oldBoss);
        }
        return {bosses:result,failures};
    }

    function renderDmLiveBosses(bosses) {
        const el = document.getElementById('dm-livebosses-body');
        if (!bosses.length) { el.innerHTML = '<div style="color:#888;font-size:11px;text-align:center;">No alive boss</div>'; return; }
        bosses.sort((a, b) => (a.isLocked ? 2 : a.isJoined ? 0 : 1) - (b.isLocked ? 2 : b.isJoined ? 0 : 1));

        let html = `<table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="color:#666;border-bottom:1px solid #2a2a3a;font-size:10px;text-transform:uppercase;letter-spacing:.05em;">
            <th style="width:60px;padding:5px 10px;"></th><th style="text-align:left;padding:5px 10px;">Boss</th>
            <th style="text-align:center;padding:5px 10px;">Status</th><th style="text-align:center;padding:5px 10px;">HP left</th><th style="text-align:center;padding:5px 10px;">Damage</th>
        </tr></thead><tbody>`;

        bosses.forEach(b => {
            const isWave = b.type === 'WAVE';
            const url = isWave ? `${O}/battle.php?id=${encodeURIComponent(b.dgmid)}` : `${O}/battle.php?dgmid=${b.dgmid}&instance_id=${b.instanceId}`;
            const statusHtml = b.isLocked ? '<span style="color:#f44336;">🔒 Locked</span>' : (b.isJoined ? '<span style="color:#4caf50;font-weight:bold;">✅ Joined</span>' : '<span style="color:#2196f3;">Ready</span>');
            html += `<tr style="border-bottom:1px solid #1e1e2f;">
                <td style="padding:15px 10px;text-align:center;">${!b.isLocked ? `<a href="${url}">` : ''}
                    <img src="${b.img}" style="width:45px;height:45px;border-radius:8px;border:1px solid #FFD369;object-fit:cover;${!b.isLocked ? 'cursor:pointer;' : ''}">
                ${!b.isLocked ? '</a>' : ''}</td>
                <td style="padding:15px 15px;">${b.isLocked ? `<span style="color:#cfd4ff;font-weight:bold;font-size:13px;">${b.name}</span>` : `<a href="${url}" style="color:#2196f3;text-decoration:none;font-weight:bold;font-size:13px;">${b.name}</a>`}
                    <div style="color:#555;font-size:10px;margin-top:4px;">${isWave ? b.sourceWave + ' · World Wave' : `Inst #${b.instanceId} — ${LOC_NAMES[b.locId] || ''}`}</div></td>
                <td style="text-align:center;padding:15px 10px;">${statusHtml}</td>
                <td style="text-align:right;color:#ff6b6b;font-family:monospace;padding:15px 10px;font-size:12px;font-weight:bold;">${b.currentHp ? b.currentHp.toLocaleString() : '?'}</td>
                <td style="text-align:right;color:#ffd369;font-family:monospace;padding:15px 10px;font-size:12px;">${b.isJoined ? (b.damageDealt || 0).toLocaleString() : '—'}</td></tr>`;
        });
        html += '</tbody></table>';
        el.innerHTML = html;
    }

    // The Dungeon menu is NOT owned by the Stats userscript. Stats can load
    // after this script, or the game may replace the entire top bar at runtime.
    // Keep one initialized menu node and MOVE it back if its parent disappears.
    let dmMenuWrapper=null;
    let dmMenuPanel=null;
    // Prefer an ACTUALLY VISIBLE header. Hidden/replaced top bars can keep a
    // live DOM id while CSS prevents the native Dungeon menu from being shown.
    // In that case use the body's fixed-position fallback without cloning any
    // buttons, menu content, callbacks, or combat state.
    function dmHostVisible(el){
        if(!el?.isConnected)return false;
        for(let p=el;p&&p.nodeType===1;p=p.parentElement){
            const cs=window.getComputedStyle(p);
            if(cs.display==='none'||cs.visibility==='hidden'||cs.visibility==='collapse')return false;
        }
        const rect=el.getBoundingClientRect();
        return rect.width>0&&rect.height>0&&rect.right>0&&rect.bottom>0
            &&rect.left<window.innerWidth&&rect.top<window.innerHeight;
    }
    function dmMenuHost(){
        const top=document.getElementById('boss-top-bar');
        if(dmHostVisible(top))return top;
        const stats=document.getElementById('stats-dropdown-wrapper')?.parentElement;
        if(dmHostVisible(stats))return stats;
        return document.body;
    }
    function dmMountMenu(){
        if(!dmMenuWrapper||!document.body)return;
        const host=dmMenuHost();
        if(dmMenuWrapper.parentElement!==host)host.appendChild(dmMenuWrapper);
        dmMenuWrapper.style.cssText=host===document.body
            ? 'position:fixed;top:12px;right:12px;display:inline-block;z-index:2147483000;'
            : 'position:relative;display:inline-block;margin-left:2px;z-index:1001;';
        // A fixed dropdown inside a transformed/clipped game header is NOT
        // viewport-fixed and can become invisible behind page layers. Give the
        // existing, initialized menu its own document.body portal. We MOVE the
        // actual node, preserving every tab, progress counter and listener.
        const actualMenu=document.getElementById('Dungeon-dropdown-content') || dmMenuPanel;
        if(actualMenu && actualMenu.parentElement!==document.body){
            document.body.appendChild(actualMenu);
        }
        if(actualMenu){
            actualMenu.style.position='fixed';
            actualMenu.style.left='50%';
            actualMenu.style.transform='translateX(-50%)';
            actualMenu.style.top='min(9vh, 74px)';
            actualMenu.style.width='calc(100vw - 24px)';
            actualMenu.style.maxWidth='700px';
            actualMenu.style.maxHeight='calc(100dvh - 100px)';
            actualMenu.style.zIndex='2147483500';
        }
    }
    function attachBtn() {
        if(dmMenuWrapper){dmMountMenu();return;}
        // Do not create a duplicate if another installed Dungeon copy already
        // owns the menu. Only one version of this userscript should be enabled.
        if(document.getElementById('Dungeon-dropdown-wrapper'))return;
        if(!document.body)return;

        const wrapper = document.createElement('div');
        wrapper.id = 'Dungeon-dropdown-wrapper';
        wrapper.style.cssText = 'position:relative;display:inline-block;margin-left:2px;';
        wrapper.innerHTML = `
<style>
#Dungeon-dropdown-content { width:90vw; max-width:700px; }
#Dungeon-dropdown-content table { width:100%; border-collapse:collapse; }
#Dungeon-dropdown-content th, #Dungeon-dropdown-content td { padding:12px 15px !important; vertical-align:middle; }
#Dungeon-dropdown-content tr { border-bottom:1px solid rgba(255,255,255,0.05) !important; }
.dm-tab-content::-webkit-scrollbar { width:10px; }
.dm-tab-content::-webkit-scrollbar-track { background:#1a1a2e; }
.dm-tab-content::-webkit-scrollbar-thumb { background:#FFD369; border-radius:3px; min-height:40px; }
.dm-tab-content { scrollbar-width:thin; scrollbar-color:#FFD369 #1a1a2e; }
.dm-tab-wrapper { position:relative; }
.dm-scroll-arrow { display:none; position:absolute; bottom:4px; left:50%; transform:translateX(-50%); color:#FFD369; font-size:25px; pointer-events:none; animation:dmBounce 1s ease-in-out infinite; }
.dm-tab-wrapper.has-more .dm-scroll-arrow { display:block; }
@keyframes dmBounce { 0%,100%{transform:translateX(-50%) translateY(0)} 50%{transform:translateX(-50%) translateY(4px)} }
#Dungeon-menu-btn { background:rgba(20,22,30,0.90)!important; backdrop-filter:blur(12px)!important; -webkit-backdrop-filter:blur(12px)!important; border:1px solid rgba(255,255,255,0.15)!important; border-radius:8px!important; box-shadow:0 4px 16px rgba(0,0,0,0.4),inset 0 1px 0 rgba(255,255,255,0.1)!important; color:#FFD369!important; padding:8px!important; cursor:pointer!important; transition:all 0.2s ease!important; animation:DungeonBtnFlash 0.20s ease-out; }
#Dungeon-menu-btn:hover { background:rgba(30,32,40,0.85)!important; border-color:rgba(255,255,255,0.3)!important; }
@keyframes DungeonBtnFlash { 0%{filter:brightness(4)} 100%{filter:brightness(1)} }
.btn-arise-dead { position:relative; width:90px; min-width:90px; max-width:90px; box-sizing:border-box; padding:6px 14px; border:none; border-radius:6px; font-weight:900; font-size:10px; color:#f6eeff; background:radial-gradient(circle at 20% 30%,rgba(183,148,255,.32),transparent 28%),linear-gradient(135deg,#2b114a 0%,#5b21b6 45%,#7c3aed 100%); box-shadow:0 0 0 1px rgba(183,148,255,.22),0 0 22px rgba(124,58,237,.30),0 18px 36px rgba(43,17,74,.50),inset 0 1px 0 rgba(255,255,255,.10); overflow:hidden; isolation:isolate; cursor:pointer; flex-shrink:0; }
.btn-arise-dead::before { content:""; position:absolute; inset:-30% -10%; background:radial-gradient(circle,rgba(167,139,250,.26),transparent 45%),radial-gradient(circle at 70% 60%,rgba(76,29,149,.35),transparent 38%); filter:blur(18px); animation:riseDeadPulse 2.4s ease-in-out infinite; z-index:-1; }
.btn-arise-dead::after  { content:""; position:absolute; inset:0; background:linear-gradient(120deg,transparent 20%,rgba(255,255,255,.12) 50%,transparent 80%); transform:translateX(-120%); animation:riseDeadSweep 2.8s linear infinite; z-index:-1; }
.btn-arise-dead:hover   { transform:translateY(-2px) scale(1.01); filter:brightness(1.08); }
.btn-arise-dead:disabled { opacity:.55; cursor:not-allowed; transform:none; filter:none; box-shadow:none; }
@keyframes riseDeadPulse { 0%,100%{transform:scale(1);opacity:.75} 50%{transform:scale(1.08);opacity:1} }
@keyframes riseDeadSweep { to{transform:translateX(120%)} }

.dm-extract-modal{position:fixed;inset:0;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.85) url(https://demonicscans.org/images/classes/necromancer_class.webp) center/cover no-repeat;background-blend-mode:overlay;z-index:99999;overflow:auto;backdrop-filter:blur(10px);}
.dm-extract-modal.show{display:flex;animation:dmExtractFade .25s ease;}
.dm-extract-modal::before,.dm-extract-modal::after{content:"";position:absolute;border-radius:50%;pointer-events:none;filter:blur(48px);opacity:.35;animation:dmExtractPulse 3.2s ease-in-out infinite;}
.dm-extract-modal::before{width:260px;height:260px;background:rgba(139,92,246,.25);top:10%;left:12%;}
.dm-extract-modal::after{width:220px;height:220px;background:rgba(61,214,160,.12);right:12%;bottom:12%;animation-delay:.8s;}
.dm-extract-card{position:relative;width:min(480px,94vw);border-radius:24px;padding:22px;color:#fff;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.08);z-index:1;--accent:#7c3aed;}
.dm-extract-card.success{background:radial-gradient(circle at top,rgba(139,92,246,.22),transparent 38%),linear-gradient(180deg,rgba(11,13,20,.98),rgba(3,4,8,.99));box-shadow:0 0 0 1px rgba(139,92,246,.14),0 0 50px rgba(139,92,246,.22),0 30px 80px rgba(0,0,0,.55);}
.dm-extract-card.fail{background:radial-gradient(circle at top,rgba(255,107,122,.18),transparent 38%),linear-gradient(180deg,rgba(11,13,20,.98),rgba(3,4,8,.99));box-shadow:0 0 0 1px rgba(255,107,122,.14),0 0 40px rgba(255,107,122,.16),0 30px 80px rgba(0,0,0,.55);}
.dm-extract-close{position:absolute;top:12px;right:12px;width:40px;height:40px;border:none;border-radius:12px;cursor:pointer;color:#fff;background:rgba(255,255,255,.08);font-size:22px;}
.dm-extract-kicker{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#b794ff;margin-bottom:8px;font-weight:800;}
.dm-extract-title{margin:0;font-size:28px;line-height:1.05;letter-spacing:-.03em;}
.dm-extract-copy{margin:10px 0 0;color:#bfc8dd;line-height:1.6;font-size:14px;}
.dm-extract-unit{display:grid;grid-template-columns:140px minmax(0,1fr);gap:16px;align-items:center;margin-top:20px;}
.dm-extract-art{position:relative;width:140px;aspect-ratio:1/1;border-radius:20px;overflow:hidden;background:#080b12;border:1px solid rgba(255,255,255,.08);box-shadow:0 0 34px rgba(139,92,246,.24),inset 0 0 30px rgba(0,0,0,.18);}
.dm-extract-art img{width:100%;height:100%;object-fit:cover;display:block;animation:dmExtractArtPulse 2s ease-in-out infinite;}
.dm-extract-stars{position:absolute;right:8px;bottom:8px;padding:5px 9px;border-radius:999px;background:rgba(0,0,0,.72);border:1px solid rgba(255,255,255,.08);color:#ffd66b;font-size:12px;font-weight:800;}
.dm-extract-meta{display:grid;gap:10px;}
.dm-extract-name{font-size:22px;font-weight:800;line-height:1.15;}
.dm-extract-rank{display:inline-flex;width:max-content;max-width:100%;padding:7px 10px;border-radius:999px;background:rgba(139,92,246,.14);border:1px solid rgba(139,92,246,.26);color:#e9ddff;font-size:12px;font-weight:800;}
.dm-extract-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}
.dm-extract-stat{padding:10px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);}
.dm-extract-stat span{display:block;color:#98a7c8;font-size:11px;text-transform:uppercase;margin-bottom:4px;}
.dm-extract-stat strong{font-size:15px;font-weight:800;}
.dm-extract-note{margin-top:14px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);color:#dfe7fb;font-size:13px;line-height:1.5;}
@keyframes dmExtractFade{from{opacity:0}to{opacity:1}}
@keyframes dmExtractPulse{0%,100%{transform:scale(1);opacity:.45}50%{transform:scale(1.08);opacity:.7}}
@keyframes dmExtractArtPulse{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.04);filter:brightness(1.08)}}
@media(max-width:560px){.dm-extract-unit{grid-template-columns:1fr}.dm-extract-art{width:100%;max-width:220px;margin:0 auto}.dm-extract-meta{text-align:center}.dm-extract-rank{margin:0 auto}.dm-extract-stats{grid-template-columns:1fr}}
</style>
<button id="Dungeon-menu-btn">🏰</button>
<div id="Dungeon-dropdown-content" style="display:none;position:fixed;left:50%;transform:translateX(-50%);top:60px;width:95vw;max-width:700px;background:rgba(18,18,24,0.90);box-shadow:0 10px 40px rgba(0,0,0,0.9);max-height:calc(100vh - 150px);border-radius:12px;padding:0;z-index:1000;border: 1px solid rgba(255,255,255,0.15);overflow:hidden;backdrop-filter:blur(15px);font-family:sans-serif;">
    <div style="background:linear-gradient(90deg,rgba(255,211,105,0.15),rgba(0,0,0,0));padding:12px 15px;border-bottom:1px solid #FFD369;display:flex;align-items:center;position:relative;justify-content:center;">
        <span style="color:#FFD369;font-weight:800;font-size:14px;text-transform:uppercase;letter-spacing:1px;">⚔️ [DA] Dagorath Alliance ⚔️</span>
        <span style="font-size:10px;color:#666;position:absolute;right:15px;">V5.1.4.5</span>
    </div>
<div id="dm-auto-status" role="status" aria-live="polite" style="padding:8px 12px;background:#101820;border-bottom:2px solid #66bb6a;color:#66bb6a;font-size:11px;font-weight:800;text-align:center;white-space:normal;overflow-wrap:anywhere;">● AUTO: checking status...</div>
    <div id="dm-tabs-header" style="display:flex;justify-content:center;background:rgba(0,0,0,0.3);padding:0 5px;gap:2px;border-bottom:1px solid #222;">
        <button class="dm-tab active" data-tab="dm-tab-mobs"       style="flex:1;padding:12px 2px;background:transparent;color:#FFD369;border:none;border-bottom:2px solid #FFD369;cursor:pointer;font-size:13px;font-weight:800;text-transform:uppercase;white-space:nowrap;">🏰 Mobs</button>
        <button class="dm-tab"        data-tab="dm-tab-bosses"     style="flex:1;padding:12px 2px;background:transparent;color:#888;border:none;border-bottom:2px solid transparent;cursor:pointer;font-size:13px;font-weight:800;text-transform:uppercase;white-space:nowrap;">👑 Dead Bosses</button>
        <button class="dm-tab"        data-tab="dm-tab-dmg"        style="flex:1;padding:12px 2px;background:transparent;color:#888;border:none;border-bottom:2px solid transparent;cursor:pointer;font-size:13px;font-weight:800;text-transform:uppercase;white-space:nowrap;">⚙️ Settings</button>
    </div>
    <div id="dm-scan-indicator" style="display:none;padding:4px 10px;background:#151515;border-bottom:1px solid #2a2a2a;color:#FFD369;font-size:9px;text-align:center;pointer-events:none;">⏳ Refreshing dungeon data… existing controls remain available</div>
    <div class="dm-tab-wrapper"><div id="dm-tab-mobs"       class="dm-tab-content" style="display:block;max-height:350px;overflow-y:auto;overscroll-behavior:contain;padding:15px;"><div id="dm-mobs-body"       style="color:#888;font-size:11px;text-align:center;">Scanning Mobs...</div></div><div class="dm-scroll-arrow">▼</div></div>
    <div class="dm-tab-wrapper"><div id="dm-tab-bosses"     class="dm-tab-content" style="display:none;max-height:350px;overflow-y:auto;overscroll-behavior:contain;padding:15px;"><div id="dm-bosses-body"     style="color:#888;font-size:11px;text-align:center;">No dead boss found.</div></div><div class="dm-scroll-arrow">▼</div></div>
    <div class="dm-tab-wrapper"><div id="dm-tab-dmg" class="dm-tab-content" style="display:none;max-height:max(200px,min(620px,calc(100vh - 290px)));overflow-y:auto;overscroll-behavior:contain;padding:15px;"><div id="dm-dmg-body" style="color:#888;font-size:11px;"></div></div></div>
</div>`;

        dmMenuWrapper=wrapper;
        dmMenuPanel=wrapper.querySelector('#Dungeon-dropdown-content');
        dmMountMenu();

        if (!document.getElementById('dm-extract-modal')) {
            const modalEl = document.createElement('div');
            modalEl.id = 'dm-extract-modal';
            modalEl.className = 'dm-extract-modal';
            modalEl.innerHTML = `
                <div id="dm-extract-card" class="dm-extract-card success">
                    <button type="button" class="dm-extract-close" id="dm-extract-close-btn">×</button>
                    <div id="dm-extract-body"></div>
                </div>`;
            document.body.appendChild(modalEl);
        }

        const btn = document.getElementById('Dungeon-menu-btn');
        const menu = document.getElementById('Dungeon-dropdown-content');
        // Keep the original dropdown public for Shadow Loot's launcher across
        // pages. The Dungeon owns the scans, tabs and AUTO state; no duplicate UI.
        window.DagorathDungeonUI = {
            ensure: () => { attachBtn(); dmMountMenu(); return !!document.getElementById('Dungeon-dropdown-content'); },
            open: (tab = null) => {
                attachBtn(); dmMountMenu();
                const box=document.getElementById('Dungeon-dropdown-content');
                if(!box) return false;
                if(box.style.display==='none' || !box.style.display) btn.click();
                if(tab){
                    const tabBtn=box.querySelector('.dm-tab[data-tab="'+String(tab)+'"]');
                    if(tabBtn && !tabBtn.classList.contains('active'))tabBtn.click();
                }
                return box.style.display==='block';
            },
            close: () => { const box=document.getElementById('Dungeon-dropdown-content'); if(box)box.style.display='none'; },
        };
        window.dispatchEvent(new CustomEvent('dagorath:dungeon-menu-ready'));
        pfUiRender();

        btn.onclick = e => {
            e.stopPropagation();
            ['boss-dropdown-content', 'stats-dropdown-content', 'lootShadowPanel'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
            const show = menu.style.display === 'none' || !menu.style.display;
            menu.style.display = show ? 'block' : 'none';
            if (show) {
                const active = document.querySelector('.dm-tab-content[style*="display: block"]');
                const tabId = active?.id || 'dm-tab-mobs';
                if (TAB_SCAN[tabId] && !(tabId === 'dm-tab-mobs' && (gribbleActive || pfActive || gribbleMsgVisible))) {
                    if (tabId === 'dm-tab-mobs') scanMobs({force:true});
                    else TAB_SCAN[tabId]();
                }
            }
        };
        window.addEventListener('click', (e) => {
            const monitoringPanel = document.getElementById('dag-monitor-panel');
            const monitoringBtn = document.getElementById('dag-monitor-btn');
            if ((monitoringPanel && monitoringPanel.contains(e.target)) ||
                (monitoringBtn && monitoringBtn.contains(e.target))) {
                return;
            }
            menu.style.display = 'none';
        });
        menu.addEventListener('click', e => e.stopPropagation());
        window.addEventListener('dagorath:dungeon-menu-open', () => {
            window.DagorathDungeonUI?.open();
        });

        ['dm-tab-mobs', 'dm-tab-bosses', 'dm-tab-livebosses'].forEach(id => {
            const tab = document.getElementById(id);
            if (!tab) return;
            const check = () => tab.closest('.dm-tab-wrapper')?.classList.toggle('has-more', tab.scrollTop + tab.clientHeight < tab.scrollHeight - 10);
            tab.addEventListener('scroll', check);
            new MutationObserver(check).observe(tab, { childList: true, subtree: true });
            check();
        });

        let dmScanningMobs = false;
        let dmLastMobsScanAt = 0;
        let dmQueuedMobsScan = false;
        async function scanMobs({force=false} = {}) {
            // Heavy scans used to replace the entire Mobs panel with "Scanning…",
            // which removed every checkbox/button for several seconds. Keep the last
            // rendered controls alive and only show a passive progress strip.
            const now = Date.now();
            if (dmScanningMobs) { dmQueuedMobsScan = dmQueuedMobsScan || force; return; }
            if (!force && dmLastMobsScanAt && now - dmLastMobsScanAt < 5000) return;
            dmScanningMobs = true;
            const bodyEl = document.getElementById('dm-mobs-body');
            const indicator = document.getElementById('dm-scan-indicator');
            const hadRenderedControls = !!bodyEl?.querySelector('button,input,select');
            if (indicator) indicator.style.display = 'block';
            if (bodyEl && !hadRenderedControls && /scanning mobs|no dungeon|no active|error/i.test(bodyEl.textContent || '')) {
                bodyEl.innerHTML = '<div style="color:#FFD369;font-size:10px;text-align:center;">⏳ Initial scan…</div>';
            }
            try {
                const ids = await fetchDungeonIds();
                // v4.10.82 speed: an ENDED dungeon that had no lootable corpse last time
                // can never gain new ones, so don't re-read all its rooms on every scan.
                const doneEnded = dmLoadEndedDone();
                const keepEnded = list => list.filter(id => !doneEnded.has(String(id)));
                const allSB = [...ids.active.easy, ...keepEnded(ids.ended.easy)];
                const allCastle = [...ids.active.hard, ...keepEnded(ids.ended.hard)];
                const allPoly = [...ids.active.poly, ...keepEnded(ids.ended.poly)];
                const isEnded = id => !ids.active.easy.includes(id) && !ids.active.hard.includes(id) && !ids.active.poly.includes(id);
                const instMap = {}, seenBy = {};
                dmLootCache = {};

                const addInst = (id, name, isActive, type='other') => {
                    instMap[id] = { id, dungeonName: name, count: 0, isActive, img: ids.images[id] || '', gribble: null, cube: null, shadowNodes: null, castle:type==='castle' };
                    seenBy[id] = new Set();
                    dmLootCache[id] = [];
                };
                allSB.forEach(id => addInst(id, 'Shadowbridge Warrens', ids.active.easy.includes(id),'shadowbridge'));
                allCastle.forEach(id => addInst(id, 'Castle of the Fallen Prince', ids.active.hard.includes(id),'castle'));
                allPoly.forEach(id => addInst(id, 'The Polyhedral Crucible', ids.active.poly.includes(id),'poly'));

                const polyLocsByInstance = {};
                // v4.10.82 speed: all Cube state pages in parallel; ended Cubes just use all PvE rooms.
                await Promise.all(allPoly.map(async id => {
                    polyLocsByInstance[id] = isEnded(id) ? POLY_LOCS : await fetchPolyActiveLocs(id);
                    if(instMap[id])instMap[id].polyPveLocs=polyLocsByInstance[id];
                }));

                const mobTasks = [
                    ...allSB.flatMap(id => SB_LOCS.map(loc => ({ id, loc }))),
                    ...allCastle.flatMap(id => CASTLE_LOCS.map(loc => ({ id, loc }))),
                    ...allPoly.flatMap(id => (polyLocsByInstance[id] || POLY_LOCS).map(loc => ({ id, loc })))
                ];
                // v4.10.82 speed: Gribble rooms (2,4) are already Shadowbridge rooms; reuse those
                // results instead of downloading the same pages a second time.
                const mobResults = await Promise.all(mobTasks.map(t => fetchMonstersFromLocation(t.id, t.loc).then(m => ({ id: t.id, loc: t.loc, mons: m }))));
                const gribbleResults = mobResults.filter(r => allSB.includes(r.id) && !isEnded(r.id) && GRIBBLE_LOCS.includes(Number(r.loc)));

                const gribbleByInst = {};
                gribbleResults.forEach(r => {
                    if (!gribbleByInst[r.id]) gribbleByInst[r.id] = [];
                    r.mons.filter(m => m.name.toLowerCase() === GRIBBLE_NAME).forEach(m => gribbleByInst[r.id].push(m));
                });

                const dmgTasks = [];
                allSB.forEach(id => {
                    const gribbles = gribbleByInst[id] || [];
                    if (!gribbles.length) return;
                    const state = { img: '', countMillion: 0, countUnder: 0, countDead: 0, total: 15 };
                    gribbles.forEach(g => {
                        if (!state.img && g.img) state.img = g.img;
                        if (g.isDead) state.countDead++;
                        else if (g.isJoined && g.dgmid) dmgTasks.push(fetchBossDamage(id, g.dgmid).then(dmg => { if (dmg >= dmGribbleTarget()) state.countMillion++; else state.countUnder++; instMap[id].gribble = { ...state }; }));
                    });
                    instMap[id].gribble = { ...state };
                });
                await Promise.all(dmgTasks);

                // Persistent Priority Farm progress, like the Gribble counters.
                // We show the A-profile minimum because it is the baseline target set
                // regardless of whether AUTO later upgrades to B/C/D.
                const sbMonsByInst={};
                mobResults.forEach(r=>{
                    if(!allSB.includes(r.id))return;
                    if(!sbMonsByInst[r.id])sbMonsByInst[r.id]=[];
                    sbMonsByInst[r.id].push(...r.mons);
                });
                // v4.10.82 speed: progress (one battle page per mob) only for ACTIVE instances.
                await Promise.all(allSB.filter(id=>!isEnded(id)).map(async id=>{
                    try{
                        instMap[id].priority=await pfProgressAFromMonsters(id,sbMonsByInst[id]||[]);
                    }catch{
                        instMap[id].priority={total:0,capped:0,pending:0,deadEarly:0};
                    }
                }));

                const savedShadow = loadJSON(AUTOSHADOW_KEY);
                ids.active.poly.forEach(id => { if (!(id in savedShadow)) savedShadow[id] = true; autoShadowInst[id] = savedShadow[id]; });
                localStorage.setItem(AUTOSHADOW_KEY, JSON.stringify(savedShadow));

                purgeObsoleteInstanceCaches(ids.active.poly.map(String));

                const [cubeResults, shadowResults] = await Promise.all([
                    Promise.all(ids.active.poly.map(id => fetchCubeData(id).then(d => ({ id, ...d })))),
                    Promise.all(ids.active.poly.map(id => fetchShadowNodes(id).then(d => ({ id, nodes: d }))))
                ]);
                cubeResults.forEach(r => { if (instMap[r.id]) { instMap[r.id].cube = r.nodes; } });
                shadowResults.forEach(r => { if (instMap[r.id]) instMap[r.id].shadowNodes = r.nodes; });

                mobResults.forEach(r => {
                    r.mons.filter(m => m.category === 'DEAD_LOOTABLE' && m.dgmid && !seenBy[r.id]?.has(m.dgmid)).forEach(m => { seenBy[r.id].add(m.dgmid); dmLootCache[r.id].push({ dgmid: m.dgmid, name: m.name, locId: m.locId }); });
                    if (instMap[r.id]) instMap[r.id].count = dmLootCache[r.id].length;
                });

                // Remember ended dungeons with nothing left to loot (skipped on later scans).
                Object.values(instMap).forEach(inst => { if (isEnded(inst.id) && inst.count === 0) doneEnded.add(String(inst.id)); });
                dmSaveEndedDone(doneEnded);

                window.gribbleInstanceDataMap = instMap;
                renderDmMobs(Object.values(instMap));

                ids.active.poly.forEach(id => {
                    if (autoJoinInst[id] !== false && instMap[id]?.cube) scheduleCubeJoin(id);
                    if (autoShadowInst[id] !== false && instMap[id]?.shadowNodes) scheduleShadowScan(id, true);
                    if(polyPveCfg.autoJoin||polyPveCfg.autoAttack)setTimeout(polyPveWatcher,50);
                });
            } catch (err) {
                const bodyEl = document.getElementById('dm-mobs-body');
                // If we already had a usable panel, do not destroy it because one
                // background refresh failed. Surface the error in the passive strip.
                if (bodyEl && !bodyEl.querySelector('button,input,select')) {
                    bodyEl.innerHTML = `<div style="color:#f44336;font-size:11px;">Error: ${err.message}</div>`;
                }
                const indicator = document.getElementById('dm-scan-indicator');
                if (indicator) { indicator.textContent = `⚠️ Refresh failed: ${err.message}`; indicator.style.color = '#ff8a80'; }
            } finally {
                dmScanningMobs = false;
                dmLastMobsScanAt = Date.now();
                const indicator = document.getElementById('dm-scan-indicator');
                if (indicator) {
                    setTimeout(() => {
                        if (!dmScanningMobs && indicator) {
                            indicator.style.display = 'none';
                            indicator.textContent = '⏳ Refreshing dungeon data… existing controls remain available';
                            indicator.style.color = '#FFD369';
                        }
                    }, 450);
                }
                if (dmQueuedMobsScan) {
                    dmQueuedMobsScan = false;
                    setTimeout(() => scanMobs({force:true}), 250);
                }
            }
        }
        window.scanMobs = scanMobs;

        let dmScanningBosses = false;
        async function scanBosses(mode) {
            const bodyId = mode === 'dead' ? 'dm-bosses-body' : 'dm-livebosses-body';
            const bodyEl = document.getElementById(bodyId);
            if (!bodyEl || dmScanningBosses) return;
            dmScanningBosses = true;
            bodyEl.innerHTML = '<div style="color:#FFD369;font-size:10px;text-align:center;">⏳ Scanning...</div>';
            const origHide = mode === 'dead' ? getCookie('hide_dead_monsters') : null;
            const origBoss = mode === 'dead' ? getCookie('show_dead_bosses_only') : null;
            if (mode === 'dead') {
                setCookie('hide_dead_monsters','0');
                setCookie('show_dead_bosses_only','0');
            }
            try {
                // v4.10.84 speed: world-boss pages are read at the same time as the dungeons.
                const worldDeadP = mode === 'dead' ? dmDiscoverDeadWaveBosses() : null;
                const ids = await fetchDungeonIds();
                // v4.10.84 speed: ended dungeons already known to have nothing left
                // (no lootable corpse, or every boss cleared by you) are not re-read.
                const skipEnded = mode === 'dead' ? new Set([...dmLoadEndedDone(),...dmLoadDeadEndedDone()]) : new Set();
                const keepEnded = list => list.filter(id => !skipEnded.has(String(id)));
                const endedSkipped = mode === 'dead' ? (ids.ended.easy.length+ids.ended.hard.length+ids.ended.poly.length) - keepEnded(ids.ended.easy).length - keepEnded(ids.ended.hard).length - keepEnded(ids.ended.poly).length : 0;
                const allSB = mode === 'dead' ? [...ids.active.easy,...keepEnded(ids.ended.easy)] : [...ids.active.easy];
                const allCastle = mode === 'dead' ? [...ids.active.hard,...keepEnded(ids.ended.hard)] : [...ids.active.hard];
                const endedSet = new Set([...ids.ended.easy,...ids.ended.hard,...ids.ended.poly].map(String));
                const allCube = mode === 'dead' ? [...ids.active.poly,...keepEnded(ids.ended.poly)] : [...ids.active.poly];
                const tasks = [...allSB.map(id=>({id,loc:5})),
                    ...allCastle.flatMap(id=>CASTLE_LOCS.map(loc=>({id,loc}))),
                    ...allCube.map(id=>({id,loc:14}))];   // v5.1.0: Cube boss room was never scanned
                const results = await Promise.all(tasks.map(t=>fetchMonstersFromLocation(t.id,t.loc)));
                if (mode === 'live') {
                    const live=[],damageTasks=[];
                    for (const b of results.flat()) {
                        if (b.isDead) continue;
                        live.push(b);
                        if (b.isJoined && !b.isLocked && b.dgmid) damageTasks.push(
                            fetchBossDamage(b.instanceId,b.dgmid).then(d=>{b.damageDealt=d;}));
                        else b.damageDealt=0;
                    }
                    const [world] = await Promise.all([dmDiscoverLiveWaveBosses(),...damageTasks]);
                    live.push(...world.bosses);
                    renderDmLiveBosses(live);
                    if (world.failures) {
                        bodyEl.insertAdjacentHTML('beforeend',
                            `<div style="padding:8px;color:#ffbe71;font-size:11px;">⚠️ ${world.failures} wave page(s) unavailable. Live Bosses list may be incomplete.</div>`);
                    }
                } else {
                    const guild = results.flat().filter(b=>b.isDead && b.dgmid)
                        .map(b=>({...b,type:'GUILD',eligible:b.category==='DEAD_LOOTABLE'}));
                    const world = await worldDeadP;
                    const all = [...guild,...world.bosses];
                    // Remember ended dungeons with no claimable boss whose bosses you've all cleared.
                    {
                        const hidden=dmLoadHiddenBosses(),doneDead=dmLoadDeadEndedDone(),byInst={};
                        for(const b of guild){(byInst[b.instanceId]||(byInst[b.instanceId]=[])).push(b);}
                        for(const [id,bs] of Object.entries(byInst)){
                            if(endedSet.has(String(id))&&bs.every(b=>!b.eligible))doneDead.add(String(id));
                        }
                        dmSaveDeadEndedDone(doneDead);
                    }
                    // Read-only checks are useful for extraction, but a failed
                    // battle lookup must not erase dead bosses from the list.
                    // Read battle data in small batches to avoid the simultaneous
                    // request flood seen in earlier Dungeon network logs.
                    const hiddenNow=dmLoadHiddenBosses();
                    const eligibleWorld=all.filter(b=>b.type==='WORLD' && b.eligible && !hiddenNow.has(dmBossKey(b)));
                    for(let i=0;i<eligibleWorld.length;i+=8){
                        await Promise.all(eligibleWorld.slice(i,i+8).map(async b=>{
                            try {
                                const html=await getHTML(`${O}/battle.php?id=${encodeURIComponent(b.dgmid)}`);
                                b.shadowless=/shadowless/i.test(html);
                            } catch { b.shadowless=true; } // no Arise on uncertain data
                        }));
                    }
                    renderDmBosses(all);
                    if (endedSkipped) {
                        bodyEl.insertAdjacentHTML('beforeend',
                            `<div style="padding:6px;color:#777;font-size:10px;text-align:center;">${endedSkipped} finished dungeon(s) with nothing left were skipped for speed. <a href="#" id="dm-dead-full-rescan" style="color:#74baff;">Full rescan</a></div>`);
                        bodyEl.querySelector('#dm-dead-full-rescan')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();try{localStorage.removeItem(DM_ENDED_DONE_KEY);localStorage.removeItem(DM_DEAD_ENDED_DONE_KEY);}catch{}scanBosses('dead');});
                    }
                    if (world.failures) {
                        bodyEl.insertAdjacentHTML('beforeend',
                            `<div style="padding:8px;color:#ffbe71;font-size:11px;">⚠️ ${world.failures} wave page(s) unavailable. Boss list may be incomplete.</div>`);
                    }
                }
            } catch (err) {
                bodyEl.innerHTML = `<div style="color:#f44336;font-size:11px;">Error: ${dmEscHtml(err.message)}</div>`;
            } finally {
                if (mode === 'dead') {
                    restoreCookie('hide_dead_monsters',origHide);
                    restoreCookie('show_dead_bosses_only',origBoss);
                }
                dmScanningBosses=false;
            }
        }

        const scanDeadBosses = () => scanBosses('dead');
        const scanLiveBosses = () => scanBosses('live');

        const TAB_SCAN = { 'dm-tab-mobs': () => scanMobs({force:true}), 'dm-tab-bosses': scanDeadBosses, 'dm-tab-dmg': dmRenderDmgSettings };

        document.querySelectorAll('.dm-tab').forEach(btn => {
            btn.onclick = e => {
                e.stopPropagation();
                const target = btn.dataset.tab;
                document.querySelectorAll('.dm-tab').forEach(b => {
                    b.classList.toggle('active', b===btn);
                    b.style.color = b===btn ? '#FFD369' : '#888';
                    b.style.borderBottomColor = b===btn ? '#FFD369' : 'transparent';
                });
                document.querySelectorAll('.dm-tab-content').forEach(c => { c.style.display = 'none'; c.closest('.dm-tab-wrapper')?.classList.remove('has-more'); });
                const el = document.getElementById(target);
                if (el) { el.style.display = 'block'; el.closest('.dm-tab-wrapper')?.classList.add('has-more'); }
                if (TAB_SCAN[target] && !(target === 'dm-tab-mobs' && (gribbleActive || pfActive || gribbleMsgVisible))) TAB_SCAN[target]();
            };
        });
    }

    // Native manual Castle battles: mount the 1000-stamina button for every
    // Castle monster, normal rooms 6-9 and boss room 10. The live location
    // listing must confirm dungeon + monster identity; retain the existing
    // exact Grixkar fallback when the boss listing is temporarily unavailable.
    (function castleFireballManualButton(){
        if(location.pathname!=='/battle.php')return;
        const qs=new URLSearchParams(location.search);
        const instanceId=qs.get('instance_id'),dgmid=qs.get('dgmid');
        if(!/^\d+$/.test(instanceId||'')||!/^\d+$/.test(dgmid||''))return;
        const GRIXXKAR= /\bprince\s+grixkar\s+the\s+hybrid\b/i;
        let verifiedCastleMob=false, scheduled=false, matchedCastleLoc=null;
        let lastMountedRow=null;
        function hasGrixkarTitle(){
            // Only rendered page text, not fetched scripts/HTML source or history.
            const titleSelectors='.monster-name,.monster-header,.battle-monster,h1,h2,h3,.monster-card,.battle-card,.h';
            for(const el of document.querySelectorAll(titleSelectors)){
                if(GRIXXKAR.test(el.textContent||''))return true;
            }
            return GRIXXKAR.test(document.body?.innerText||'');
        }
        function actionRow(){
            const native=document.querySelector('.battle-actions-buttons');
            if(native)return native;
            // Site layouts may rename the wrapping container. Attach next to
            // the existing Legendary Slash button rather than to a guessed node.
            const legendary=Array.from(document.querySelectorAll('button'))
                .find(b=>/legendary\s+slash/i.test(b.textContent||'') && /200/.test(b.textContent||''));
            return legendary?.parentElement||null;
        }
        function mount(){
            // v5.0.3: only for players who ticked "Fireball (mage)" — other classes can't use it.
            if(!pfCfg.useFireball)return false;
            if(!verifiedCastleMob&&!hasGrixkarTitle())return false;
            verifiedCastleMob=true;
            const row=actionRow();
            if(!row)return false;
            if(row.querySelector('[data-skill-id="4"]')){lastMountedRow=row;return true;}
            const btn=document.createElement('button');
            btn.type='button';
            btn.className='attack-btn';
            btn.dataset.skillId='4';
            btn.dataset.dmFireball='1';
            btn.dataset.skillName='Fireball (200 STAMINA + 30 MANA)';
            // Game skill id 4 must validate the actual 200 STA / 30 MP requirement.
            btn.dataset.stamCost='200';
            btn.draggable=false;
            btn.textContent='Fireball (200 STAMINA + 30 MANA)';
            btn.title='Fireball: 200 stamina and 30 mana, subject to game validation on verified Castle battles.';
            const legendary=row.querySelector('[data-skill-id="-4"]');
            if(legendary)legendary.insertAdjacentElement('afterend',btn);
            else row.appendChild(btn);
            lastMountedRow=row;
            pfLog('Castle manual Fireball',`Fireball button mounted for ${matchedCastleLoc?'verified Castle loc '+matchedCastleLoc:'Prince Grixkar'} #${instanceId}/${dgmid}`);
            return true;
        }
        function scheduleMount(){
            if(scheduled)return;
            scheduled=true;
            setTimeout(()=>{scheduled=false;mount();},150);
        }
        // Immediate local detection, independent of room-listing availability.
        mount();
        // Read-only verification against all Castle room listings (6-10).
        // Parallel lookups minimize the time until the normal-mob button appears.
        if(!verifiedCastleMob){
            void Promise.all(CASTLE_LOCS.map(async loc=>({
                loc,mobs:await fetchMonstersFromLocation(instanceId,loc)
            }))).then(rows=>{
                const match=rows.find(row=>row.mobs.some(m=>String(m.dgmid)===dgmid));
                if(match){
                    matchedCastleLoc=match.loc;
                    verifiedCastleMob=true;
                    scheduleMount();
                }
            }).catch(e=>pfLog('Castle manual mob lookup',String(e?.message||e)));
        }
        // Reattach after SPA/UI redraw of the actions container; do not attach
        // new combat listeners, trigger clicks, or interfere with other scripts.
        const observer=new MutationObserver(()=>{
            if(!verifiedCastleMob&&!hasGrixkarTitle())return;
            const row=actionRow();
            if(row && (row!==lastMountedRow || !row.querySelector('[data-skill-id="4"]')))
                scheduleMount();
        });
        observer.observe(document.documentElement,{childList:true,subtree:true});
        setInterval(()=>{
            if(!verifiedCastleMob&&!hasGrixkarTitle())return;
            const row=actionRow();
            if(row && !row.querySelector('[data-skill-id="4"]'))scheduleMount();
        },2500);
    })();

    // Attach immediately even when Stats is absent; reattach on a top-bar
    // rebuild without recreating controls, callbacks, scan timers or listeners.
    attachBtn();
    let dmMenuMountScheduled=false;
    const dmMenuRecoveryObserver=new MutationObserver(()=>{
        if(dmMenuWrapper?.isConnected&&dmMenuWrapper.parentElement===dmMenuHost()&&dmMenuPanel?.parentElement===document.body)return;
        if(dmMenuMountScheduled)return;
        dmMenuMountScheduled=true;
        setTimeout(()=>{dmMenuMountScheduled=false;attachBtn();},150);
    });
    dmMenuRecoveryObserver.observe(document.documentElement,{childList:true,subtree:true});
    // Periodic fallback if a site script replaces the header outside a normal
    // mutation cycle; no extra network requests or battle mutations.
    setInterval(()=>{
        if(!dmMenuWrapper?.isConnected||dmMenuWrapper.parentElement!==dmMenuHost()||dmMenuPanel?.parentElement!==document.body)attachBtn();
    },2500);

    async function pfFastResumeAfterRefresh(reason='startup'){
        if(pfStartupResumeBusy||pfPageUnloading)return;
        pfStartupResumeBusy=true;
        try{
            // Shadowbridge always gets first refusal. Any active incomplete
            // Shadowbridge establishes a priority hold before Cube/Castle resume.
            // Only a fully completed Shadowbridge releases lower-priority work.
            pfLog('AUTO RESUME bootstrap',`${reason} | checking Shadowbridge first`);
            try{await pfWatchShadowbridgeOpen()}catch(e){pfLog('AUTO RESUME shadow check',String(e?.message||e));}

            if(pfPageUnloading||pfAutoBusy||pfActive||gribbleActive||pfPriorityRunning||gribbleRunning||pfShadowPriorityWaiting()||pfHigherPriorityReady('cube'))return;

            const saved=pfReadRefreshResume();
            const hint=saved||pfCurrentResumeHint();
            const canPve=!!(polyPveCfg.autoJoin||polyPveCfg.autoAttack);
            const canCastle=!!(castleCfg.autoJoin||castleCfg.autoAttack);

            if(hint?.type==='cube-pve'&&canPve){
                pfLog('AUTO RESUME Cube PvE',`#${hint.instanceId} | ${saved?'interrupted run':'current page'} | immediate restart after refresh`);
                const outcome=await polyPveRunInstance(hint.instanceId,{manual:false});
                polyPveScheduleWatcher(outcome||'other');
                return;
            }
            if(hint?.type==='castle'&&canCastle&&!pfHigherPriorityReady('castle')){
                pfLog('AUTO RESUME Castle',`#${hint.instanceId} | ${saved?'interrupted run':'current page'} | immediate restart after refresh`);
                const outcome=await castleRunInstance(hint.instanceId,{manual:false});
                castleScheduleWatcher(outcome||'other');
                return;
            }

            // No interrupted/current-page hint: prefer Cube PvE first, then Castle.
            // Both still share the same lease and Shadowbridge can preempt either.
            if(canPve){
                pfLog('AUTO RESUME Cube PvE watcher','no interrupted-run hint; immediate watcher pass');
                await polyPveWatcher();
            }
            if(!pfAutoBusy&&!pfActive&&!gribbleActive&&!pfPriorityRunning&&!gribbleRunning&&!polyPveBusy&&canCastle){
                pfLog('AUTO RESUME Castle watcher','immediate watcher pass after Cube check');
                await castleWatcher();
            }
        }finally{
            pfStartupResumeBusy=false;
        }
    }

    // A real page refresh necessarily destroys the in-flight JS execution, but
    // enabled automation now resumes almost immediately instead of waiting for the
    // 2.5s/3.2s startup timers or the next 5s watcher tick.
    setTimeout(()=>{void pfFastResumeAfterRefresh('page-load')},900);
    window.addEventListener('pageshow',e=>{
        if(e.persisted)setTimeout(()=>{void pfFastResumeAfterRefresh('pageshow-bfcache')},150);
    });

    // v4.10.89: background — no need to open the window. A Cube that opens while this tab
    // just sits on any game page gets PvP auto-join + Shadow Army armed within 2 minutes.
    const dmCubeArmed=new Set();
    async function dmBackgroundCubeCheck(){
        try {
            const ids = await fetchDungeonIds();
            for (const id of ids.active.poly) {
                if (dmCubeArmed.has(String(id))) continue;
                dmCubeArmed.add(String(id));
                if (autoJoinInst[id] !== false) {
                    const cube = await fetchCubeData(id);
                    if (!window.gribbleInstanceDataMap) window.gribbleInstanceDataMap = {};
                    if (!window.gribbleInstanceDataMap[id]) window.gribbleInstanceDataMap[id] = { id, cube: {}, shadowNodes: null };
                    window.gribbleInstanceDataMap[id].cube = cube.nodes;
                    scheduleCubeJoin(id);
                }
                if (autoShadowInst[id]) {
                    const nodes = await fetchShadowNodes(id);
                    if (!SHADOW_NODES.every(n => nodes[n]?.clear)) scheduleShadowScan(id, true);
                }
                if(polyPveCfg.autoJoin||polyPveCfg.autoAttack)setTimeout(polyPveWatcher,50);
                pfLog('Background Cube armed',`#${id} | PvP auto-join ${autoJoinInst[id]!==false?'ON':'off'} · Shadow Army ${autoShadowInst[id]?'ON':'off'}`);
            }
        } catch { }
    }
    setTimeout(dmBackgroundCubeCheck, 3500);
    dmWT.interval(()=>{ if(!pfPageUnloading) dmBackgroundCubeCheck(); }, 120000);

})();