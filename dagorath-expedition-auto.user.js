// ==UserScript==
// @name         Dagorath - Dragon Realm Expedition Auto (after manual start)
// @namespace    urn:dagorath:dragon-expedition-auto
// @version      0.1.56.7
// @updateURL    https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-expedition-auto.user.js
// @downloadURL  https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-expedition-auto.user.js
// @description  v0.1.56 - Guard on self Silence or a skill-blocking Interrupt. Yellow tile forecasts allow End turn after movement is resolved.
// @match        https://demonicscans.org/event_hunt.php*
// @match        https://www.demonicscans.org/event_hunt.php*
// @match        https://veyragame.com/event_hunt.php*
// @match        https://www.veyragame.com/event_hunt.php*
// @match        https://demonicscans.org/event_page.php*
// @match        https://www.demonicscans.org/event_page.php*
// @match        https://veyragame.com/event_page.php*
// @match        https://www.veyragame.com/event_page.php*
// @exclude      https://demonicscans.org/game_mail.php*
// @exclude      https://www.demonicscans.org/game_mail.php*
// @exclude      https://veyragame.com/game_mail.php*
// @exclude      https://www.veyragame.com/game_mail.php*
// @grant        none
// @run-at       document-end
// @noframes
// ==/UserScript==

(() => {
  'use strict';
  // Prevent simultaneous old/new engines if both userscripts were installed.
  // A page refresh is still required after replacing the Tampermonkey script.
  if (window.__dagExpeditionAutoV0113 || window.__dagExpeditionAutoV0114 || window.__dagExpeditionAutoV0115 || window.__dagExpeditionAutoV0116 || window.__dagExpeditionAutoV0117 || window.__dagExpeditionAutoV0118 || window.__dagExpeditionAutoV0119 || window.__dagExpeditionAutoV0120 || window.__dagExpeditionAutoV0121 || window.__dagExpeditionAutoV0122 || window.__dagExpeditionAutoV0123 || window.__dagExpeditionAutoV0124 || window.__dagExpeditionAutoV0125 || window.__dagExpeditionAutoV0126 || window.__dagExpeditionAutoV0127 || window.__dagExpeditionAutoV0128 || window.__dagExpeditionAutoV0129 || window.__dagExpeditionAutoV0130 || window.__dagExpeditionAutoV0131 || window.__dagExpeditionAutoV0132 || window.__dagExpeditionAutoV0133 || window.__dagExpeditionAutoV0134 || window.__dagExpeditionAutoV0135 || window.__dagExpeditionAutoV0136 || window.__dagExpeditionAutoV0137 || window.__dagExpeditionAutoV0138 || window.__dagExpeditionAutoV0139 || window.__dagExpeditionAutoV0140 || window.__dagExpeditionAutoV0141 || window.__dagExpeditionAutoV0142 || window.__dagExpeditionAutoV0143 || window.__dagExpeditionAutoV0144 || window.__dagExpeditionAutoV0145 || window.__dagExpeditionAutoV0146 || window.__dagExpeditionAutoV0147 || window.__dagExpeditionAutoV0148 || window.__dagExpeditionAutoV0149 || window.__dagExpeditionAutoV0150 || window.__dagExpeditionAutoV0151 || window.__dagExpeditionAutoV0152 || window.__dagExpeditionAutoV0153 || window.__dagExpeditionAutoV0154 || window.__dagExpeditionAutoV0155 || window.__dagExpeditionAutoV0156) return;
  window.__dagExpeditionAutoV0113 = true;
  window.__dagExpeditionAutoV0114 = true;
  window.__dagExpeditionAutoV0115 = true;
  window.__dagExpeditionAutoV0116 = true;
  window.__dagExpeditionAutoV0117 = true;
  window.__dagExpeditionAutoV0118 = true;
  window.__dagExpeditionAutoV0119 = true;
  window.__dagExpeditionAutoV0120 = true;
  window.__dagExpeditionAutoV0121 = true;
  window.__dagExpeditionAutoV0122 = true;
  window.__dagExpeditionAutoV0123 = true;
  window.__dagExpeditionAutoV0124 = true;
  window.__dagExpeditionAutoV0125 = true;
  window.__dagExpeditionAutoV0126 = true;
  window.__dagExpeditionAutoV0127 = true;
  window.__dagExpeditionAutoV0128 = true;
  window.__dagExpeditionAutoV0129 = true;
  window.__dagExpeditionAutoV0130 = true;
  window.__dagExpeditionAutoV0131 = true;
  window.__dagExpeditionAutoV0132 = true;
  window.__dagExpeditionAutoV0133 = true;
  window.__dagExpeditionAutoV0134 = true;
  window.__dagExpeditionAutoV0135 = true;
  window.__dagExpeditionAutoV0136 = true;
  window.__dagExpeditionAutoV0137 = true;
  window.__dagExpeditionAutoV0138 = true;
  window.__dagExpeditionAutoV0139 = true;
  window.__dagExpeditionAutoV0140 = true;
  window.__dagExpeditionAutoV0141 = true;
  window.__dagExpeditionAutoV0142 = true;
  window.__dagExpeditionAutoV0143 = true;
  window.__dagExpeditionAutoV0144 = true;
  window.__dagExpeditionAutoV0145 = true;
  window.__dagExpeditionAutoV0146 = true;
  window.__dagExpeditionAutoV0147 = true;
  window.__dagExpeditionAutoV0148 = true;
  window.__dagExpeditionAutoV0149 = true;
  window.__dagExpeditionAutoV0150 = true;
  window.__dagExpeditionAutoV0151 = true;
  window.__dagExpeditionAutoV0152 = true;
  window.__dagExpeditionAutoV0153 = true;
  window.__dagExpeditionAutoV0154 = true;
  window.__dagExpeditionAutoV0155 = true;
  window.__dagExpeditionAutoV0156 = true;
  // 0.1.56.7 (2026-12-31, Veyra userscripts copy): bosses of 3x3 tiles are recognised (nativeBossFootprints), also two
  // big bosses at once. Before, only 2x2 bosses were: in front of a 3x3 one Auto found no target and used Guard every
  // round (owner's log: 25 minutes, two accounts).
  // 0.1.56.6 (2026-12-30, Veyra userscripts copy): vault question "Three moons rose: gold first, silver second, copper
  // last" is known: The Silver Plate (seen to be right by the owner).
  // More loot (owner's choice): "Open the Ancient Vault" is always taken, only the storehouse comes first; Hunt the
  // Raider Captain (crafting materials) before Rescue the Dragon Egg Cart (a rescue supply).
  // 0.1.56.5 (2026-12-30, Veyra userscripts copy): room votes wait 5 seconds (time for a screenshot), at once when the
  // timer is nearly out. A room the player taps is left alone. Stat upgrades and loot stay instant.
  // 0.1.56.4 (2026-12-30, Veyra userscripts copy): The Root Tunnels / The Broken Watchroad take turns, one vote to the
  // next, also across runs (alternateRoute). Before, a class always voted for the same one.
  // 0.1.56.3 (2026-12-31, Veyra userscripts copy): route vote "Raid the Storehouse" always wins (ROUTE_ALWAYS).
  // 0.1.56.2 (2026-12-30, Veyra userscripts copy): clear the map first. While ordinary enemies are alive and can be
  // reached, a boss, Ward-Keeper, Raider Captain or barricade is not the objective: targets, skills and movement go to
  // the ordinary enemies (Archer, Healer, Mage, Assassin, Warrior, Tank), ranged classes stay off the tiles next to the
  // boss, and the objective is only hit when nothing else is in range. Under 5 minutes of run time: objective first.
  // 0.1.56.1 (2026-12-30, Veyra userscripts copy, not Dagorath): the vault question ("Decipher the vault
  // entrance") is recognised. A known question is answered once (VAULT_ANSWERS); any other one is left to the
  // player: sound, "VAULT QUESTION" in the tab title, question and options in the log. Before, it timed out.
  // 0.1.56: Guard on a current self-only Silence, or Interrupt with blocked
  // skill cards. Keep escape moves, native acknowledgements and red warnings.
  // Yellow markers elsewhere no longer delay a finished turn.

  // 0.1.47: The new normal expedition contains 10 sections (existing runs
  // can retain their original total), regular rounds are 12s and telegraphed
  // strikes retain a 15s warning. Read the LIVE total and countdown; never
  // hardcode a ten-section stop or a fixed turn duration. A game-visible
  // "End turn" may be pressed exactly once per VERIFIED round, but ONLY after
  // the game acknowledges skill use, optional tactical movement is completed
  // or not worthwhile/legal, no red warning exists on the board, and
  // no uncertain skill/rescue/choice is outstanding. Server confirmation of
  // ready status is not inferred from a click. We do not simulate Oathshield
  // duration or Berserker retaliation healing: those are server-owned rules.
  // 0.1.46: On red lethal or amber forecast tiles, prefer a verified in-range
  // skill BEFORE moving, but ONLY when a legal escape is already available
  // and the turn has enough time left for skill selection, confirmation and
  // the escape. Emergency low-time escape still takes priority. Normal moves
  // are deferred until after available attacks/cures, and optional moves
  // gently reconnect ranged classes to the visible party without overriding
  // low-HP support, mission objectives, or hazard safety. Never use an
  // unverified skill click or an unsafe destination to justify attack-first.
  // 0.1.45: Healer healing recognition uses scoped, validated HP metrics from
  // explicit tooltips and the game's visible HP bars. Friendly target highlights
  // no longer discard patients; healing movement outranks barricade pursuit.
  // Mend/Purify still require game-verified legal targets and ready skills.
  // 0.1.44: The live logs show five unacknowledged Warrior Armor Break clicks
  // on Reinforced Barricades; a separate Warrior confirmed Whirlwind damage.
  // Never choose Armor Break against a barricade. Prefer verified Cleave or
  // Whirlwind; remember unconfirmed obstacle attacks and change position or
  // skill instead of repeating from the same tile. During a live barricade
  // objective, never fall through to generic enemy/pack movement. Red/amber
  // escapes and mandatory emergency Healer support keep precedence.
  // 0.1.43: A Healer pursues a VERIFIED alive teammate below 50% HP even
  // when normal damage/barricade targets exist. Prefer a threat-free route;
  // if none exists, a Healer with independently verified >50% HP may cross
  // enemy-threatened but empty/game-legal tiles. Never enter red/amber impact
  // squares, occupied tiles, or guess movement. Mend and Purify still outrank
  // damage when their valid targets are available; otherwise attack en route.
  // 0.1.55: Give priority to live, verified <=30%-HP enemies within the
  // currently reachable target pool, so a near-defeated foe stops dealing
  // damage and using skills. Keep urgent healing, critical safety, objectives,
  // protected Clown mechanics and beneficial multi-target damage above this
  // normal-enemy preference. Unknown HP is never guessed. A melee/ranged
  // unit may pursue such a target only if it is reachable in at most one
  // safe movement step, not across the map. Avoid debuff-only Archer skills
  // and Tank Taunt if a direct-damage finisher is currently available.
  // 0.1.54: Activate Tank Taunt when at least two distinct living enemies are
  // adjacent, with a live game-verified target. Approach worthwhile packs via
  // the game's legal safe move markers while preserving attack-first, mission,
  // healing, hazard, per-round click dedupe and End turn behavior. Treat a 2x2
  // boss footprint as one mob; never assume a self-cast or enemy target unless
  // the game visibly marks it after the skill is selected.
  // 0.1.52: Recognize additional expedition bosses WITHOUT relying on their
  // names. The current 64-cell board must contain a single image-backed card
  // over exactly four separately marked, unoccupied hostile squares forming
  // an orthogonal 2x2 block. The selected ATTACK skill must still show the
  // game's live target marker on the footprint or that card. No attacks are
  // made on a mere large image or guessed tile. Existing named final-boss
  // recognition remains a restricted fallback for old layouts.
  // 0.1.51: End-of-run Giant Spider Champion and Troll Champion may be rendered
  // as an on-board overlay spanning 2x2 cells without conventional .unit
  // elements. Verify an exact named, image-backed, bounded card INSIDE the
  // current 64-cell board; identify its intersecting marked enemy footprint.
  // Only submit an attack if the game highlights a tile/card for the currently
  // selected attack skill. Click the verified visible card, not an empty tile.
  // Treat all footprint tiles as ONE enemy for Chain Bolt and Warrior AoE.
  // Keep persistent attack deduplication, no guesswork and all 0.1.50 behavior.
  // 0.1.50: Shared common expedition loot (multiple cards with the game's
  // exact 'Shared automatically among active hunters' label) is confirmed
  // once through native 'Confirm loot choices'. No second script needed.
  // The single attempt is journaled BEFORE the click, including after reload.
  // 0.1.49: Archer no longer always selects free Piercing Shot. Reserve Mark Prey
  // for worthwhile live foes, use Pinning Arrow to interrupt priority threats,
  // and avoid repeating specials on the same foe without game evidence.
  // Keep server-validated targets and fallback Piercing Shot intact.
  // 0.1.48: Confirm the updated native temporary power two-step modal
  // (card selected, then "Confirm powers") exactly once. Preserve old labels,
  // prevent accidental confirmation of a different selected power, and avoid
  // duplicate card clicks when the desired card is already selected.
  // 0.1.42: Prioritize live Reinforced Barricade obstacles for every class.
  // Move toward them ahead of ordinary enemy clusters/Warrior commitments,
  // attack them first when the game highlights a valid skill target, and
  // return to normal combat when they disappear. Emergency red/amber escape,
  // available critical healing and manual expedition start remain unchanged.
  // 0.1.41: A Warrior who hit a live foe stays committed briefly to the
  // same nearby foe, instead of crossing the map for a theoretical Cleave
  // cluster. A pre-attack cluster move may improve AoE only if it keeps the
  // currently adjacent priority enemy adjacent. Hazards and mission bosses
  // still override normal target commitment. Other classes unchanged.
  // 0.1.40: Final Troll Champion is an on-board overlay, not a 65th
  // board tile. Map only the 64 real cells, recognize a verified boss card
  // and its footprint, pursue that footprint without chasing secondary mobs,
  // and click the card only with the live game's attack marker. The Clown
  // red lethal and amber forecast escape logic is unchanged.
  // 0.1.39: Expedition is an independent race; it neither consumes nor
  // refills ordinary farming stamina. Do not publish shared Dungeon/PvP/Wave
  // attack leases or a priority intent. Running Expedition must not pause
  // those unrelated systems. Clean up only a legacy lease owned by THIS party
  // when replacing older versions, never touching other systems' owners.
  // IMPORTANT: This script NEVER creates/joins/restarts expeditions and NEVER chooses a class.
  // It activates only after the game exposes an ACTIVE party with an expedition section.
  // Unverified layout assumptions are kept fail-closed, with a diagnostics button.
  // 0.1.20: Healer > Archer > Mage > Assassin > Warrior > Tank;
  // recognizes numeric guild usernames (EDO99) as allies for Mend;
  // board detection adapts to browser zoom, including 120%.
  // 0.1.21: robust route vote cards (including titles in spans/divs), no
  // absolute card size dependence, and persisted vote DOM diagnostics.
  // 0.1.22: own/close Rescue details, cap failed attempts, keep combat moving.
  // 0.1.23: remove non-operational strategy/troubleshooting prose from the panel.
  // 0.1.24: prioritise retaining verified firing positions, prevent pointless
  // after-attack repositioning, and score blocked-target lateral moves.
  // Movement diagnostics now record focus, range, path steps and safety.
  // 0.1.25: safe route-card recognition, reliable recovery from genuinely
  // frozen grids, and retained vote/grid diagnostics in the full log.
  // Earlier movement and exclusivity fixes remain intact.
  // 0.1.27: Purify before Mend for allies below 90% with bleed/poison/burn,
  // prioritise multiple debuffs; Whirlwind first for 2+ adjacent enemies;
  // Chain Bolt when an enemy pair (or trio) is within three tiles and ready.
  // 0.1.28: require at least two distinct live enemies within 3 tiles for Chain Bolt.
  // Revalidate this gate immediately before targeting stale selected skills;
  // use Arcane Bolt/Frost Bind as the one-target fallback.
  // Also repair the diagnostic VERSION constant to match the script header.
  // 0.1.29: The Clown's Challenge survival profile (mode=clown) prioritises
  // escaping game-marked lethal-warning tiles before any skill. For this mode
  // parse exact 8x8 CSS grid-area coordinates; never click red move targets.
  // 0.1.30: Clown fight fix: a boss-occupied tile is an enemy target even
  // without a nested .unit, provided the selected skill produces the game's
  // live highlighted attack marker; prefer real Jack-in-the-Box objectives.
  // When no attack is available, advance via verified safe .move-target tiles
  // rather than defaulting to Guard from an unreachable position.
  // Avoid duplicate attacks and NEVER enter lethal-warning tiles.
  // Normal expeditions are unchanged.
  // 0.1.31: accept the newly introduced Hold the Beacons and Break the
  // Barricades route votes. Also discover two independent, native vote-option
  // route-choice buttons for future route names; never click unrelated UI.
  // Recover a genuinely frozen 1s vote dialog after a lengthy timeout, without
  // creating or rejoining expeditions; preserve normal timed-vote safeguards.
  // 0.1.38: Detect game-authored amber/orange incoming-strike forecasts via
  // semantic per-cell markers, or warning/danger markers plus a warm fill.
  // Use ONLY verified currently legal move-targets to evacuate, never choose
  // forecast squares for pathfinding, and log evidence for future refinements.
  // The pre-existing Clown red lethal-warning detector and escape path remain
  // untouched and always execute before forecast handling.
  // 0.1.37: When the game offers no legal attack, try a verified non-red
  // reposition with improved ranged line of sight before guarding; on Clown,
  // prioritize Jack-in-the-Box and never chase an invulnerable boss.
  // A temporarily missing PLAYER waits for revival/reappearance without
  // repeatedly reloading or taking control of another hunter. Diagnostic
  // summaries separate damage attacks, Mend/Purify/support, rescue and Guard.
  // 0.1.36: When escaping an explicitly marked lethal tile, prefer a
  // game-legal safe destination that advances toward the NEXT attack target,
  // rather than fleeing backwards solely for a lower hazard-adjacency score.
  // In Clown, pursue living Jack-in-the-Box protectors before the boss; when
  // no safe advancing step exists, choose lateral before retreat if possible.
  // Never step onto red, occupied or unverified movement cells.
  // 0.1.35: For all classes, if live Jack-in-the-Box targets remain, block
  // all attacks on the invulnerable Clown. Prioritise valid Jack targets,
  // advance toward them using game-legal safe moves, and do not count the
  // boss multi-tile footprint as multiple Warrior melee targets.
  // 0.1.34: When Clown boss occupies several tiles, reproduce the visible
  // player hit on its on-top portrait/card when it intercepts that grid square.
  // Detect live attack highlights on either the portrait or the footprint.
  // Verify the same combat board, boss text, a bounded card rectangle and
  // current game-selected skill before clicking. Never click arbitrary
  // overlays or use this fallback in ordinary expeditions. Log hit surface.
  // 0.1.33: Bounded recovery window with a persistent lifetime cap. Six
  // reloads in twenty minutes no longer permanently disable recovery for
  // an active expedition; no start/join/restart/class actions are introduced.
  // 0.1.32: Route votes prefer The Guarded Lowroad over The Scorched
  // Crossing, whose advertised tile burn is 35% of maximum HP. In unknown
  // native vote pairs, avoid a clearly named burning-ground choice if the
  // other verified choice lacks that warning. Also avoid any live game-marked
  // lethal-warning move tile in ordinary expeditions, not only Clown mode;
  // urgently escape a currently lethal tile when a verified safe move exists.
  // Preserve fail-closed target/skill, single-action and manual-start gates.
  // 0.1.26: Warrior prioritises verified Cleave opportunities involving 2-4
  // adjacent enemies, moving before attacking to create/improve a cluster.
  // With exactly one adjacent enemy, use ready Armor Break (subject to a
  // temporary safety cooldown after two unconfirmed requests), else Cleave.
  const VERSION = '0.1.56.7';
  const NS = 'dag-exp-auto-v01';
  const LEASE_KEY = 'dagorath_dungeon_mutation_owner_v422';
  const GLOBAL_OWNER = 'dagorath_global_attack_owner';
  const GLOBAL_HEARTBEAT = 'dagorath_global_attack_heartbeat';
  const LOG_LIMIT = 1200;
  const DECISION_HISTORY_LIMIT = 45;
  const ROUND_COVERAGE_LIMIT = 100;
  const END_TURN_STORE_SUFFIX = ':end-turn-v0147:'; // Preserve active-run End turn deduplication across upgrades.
  const TICK_MS = 250;
  const STALL_WARN_MS = 25000;
  const STALL_RECOVERY_MS = 90000;
  const CHOICE_STALL_WARN_MS = 6500;
  const CHOICE_STALL_RECOVERY_MS = 23000; // diagnostics only; never reload a running timer modal
  const UNVERIFIED_GRID_RECOVERY_MS = 40000; // active game, no live modal, frozen section/round
  const GRID_PROBE_INTERVAL_MS = 7000;
  const RECOVERY_COOLDOWN_MS = 90000;
  const RECOVERY_WINDOW_MS = 20*60*1000;
  const RECOVERY_MAX_PER_WINDOW = 6;
  const RECOVERY_MAX_PER_RUN = 18;
  const CLICK_GUARD_MS = 560;
  const STALE_PENDING_MS = 1600;
  // Pacing applies to COMBAT CLICKS, not the 250 ms DOM polling. A live
  // countdown overrides the delays during the closing seconds of each turn.
  const COMBAT_OPENING_SETTLE_MS = 380;
  const MODAL_SETTLE_MS = 420;
  const VOTE_PAUSE_MS = 5000; // room and vault votes only (0.1.56.5)
  const VOTE_PAUSE_MIN_SECONDS = 6; // this little left on the vote timer: vote now
  const COMBAT_CRITICAL_SECONDS = 3;
  const COMBAT_URGENT_SECONDS = 5;
  const STOP_PATTERNS = /expedition (has fallen|time expired|was completed|completed|succeeded)|the expedition ran out of time|return to lodge|victory(?:!|\b)/i;
  const isClownMode = () => location.pathname==='/event_hunt.php' &&
    new URLSearchParams(location.search).get('mode')==='clown';
  const PHASE_MARKERS = /(?:\bdepth\s*\d+\b|\brun level\s*\d+\b|\bsection\s*\d+\s*\/\s*\d+\b|\bact now\b|\benter battle\b|\ba stronger resolve\b|\bwhich passage will you take\b|\bdecipher the vault entrance\b|\bthe spoils of battle\b)/i;
  const clownNoEscapeRounds = new Set();
  const SKILLS = {
    Mage: ['Chain Bolt', 'Frost Bind', 'Arcane Bolt'],
    Tank: ['Taunt', 'Shield Guard', 'Slash'],
    Warrior: ['Cleave', 'Armor Break', 'Whirlwind'],
    Archer: ['Mark Prey', 'Pinning Arrow', 'Piercing Shot'],
    Healer: ['Purify', 'Mend', 'Radiant Bolt'],
    Assassin: ['Execute', 'Smoke Step', 'Backstab']
  };
  const ATTACK_SKILLS = new Set(['Chain Bolt','Frost Bind','Arcane Bolt','Whirlwind','Armor Break','Cleave','Mark Prey','Pinning Arrow','Piercing Shot','Radiant Bolt','Execute','Backstab','Slash']);
  const SUPPORT_SKILLS = new Set(['Purify','Mend','Shield Guard','Taunt','Smoke Step']);
  // The attack order is applied only to targets actually within skill range.
  const ENEMY_ROLE_ORDER = ['Healer','Archer','Mage','Assassin','Warrior','Tank'];
  const RANGED_CLASSES = new Set(['Mage','Archer','Healer']);
  // Healer is a SUPPORT class first. Mend is always preferred to damage when
  // an objectively wounded ally is eligible. Prioritise healing for allies below
  // 95% HP; the lower their HP percentage, the more urgent the target.
  // Never infer an HP value for a unit if the game does not expose it.
  const MEND_THRESHOLD = 0.95;
  const PURIFY_THRESHOLD = 0.90;
  const HARMFUL_STATUSES = ['BLEED','POISON','BURN'];
  const HEAL_CRITICAL_THRESHOLD = 0.80;
  const HEAL_EMERGENCY_APPROACH_THRESHOLD = 0.50;
  const HEALER_RISK_ALLOWED_ABOVE = 0.50;
  const WARRIOR_CLUSTER_MAX_STEPS = 5;
  const TANK_TAUNT_MIN_ENEMIES = 2; // Distinct live enemies touching the Tank; no boss-footprint inflation.
  const FINISH_HP_THRESHOLD = 0.30; // Conservative, observed proportion; not a damage/one-shot prediction.

  // Shared by all six classes, Rescue is a scarce party resource. Only
  // game-confirmed fallen hunters can trigger it. Human players first,
  // then healer NPCs, followed by the remaining NPC classes.
  const RESCUE_STAGE_TIMEOUT_MS = 3200;
  const RESCUE_CONFIRM_TIMEOUT_MS = 6500;
  const SCHEDULER_GAP_MS = 6500;
  const FOREGROUND_GRACE_MS = 30000;
  const RESCUE_FAILURE_COOLDOWN_MS = 120000;
  const RESCUE_DETAILS_GRACE_MS = 450;
  const RESCUE_MAX_ATTEMPTS_PER_SECTION = 2;
  const RESCUE_LOG_LIMIT = 30;

  const CART_OBJECTIVE_MARKER = /protect the dragon egg cart through five enemy turns/i;
  const CART_NAME_MARKER = /dragon egg cart|protect the eggs/i;
  // The game's "Hunt the Raider Captain" branch identifies its boss on the
  // battlefield as Vault Guardian. This is a special victory condition: the
  // ordinary role order must NOT drag us away from the objective.
  const CAPTAIN_MISSION_MARKER = /defeat the captain and its guards to secure a material cache/i;
  const CAPTAIN_UNIT_MARKER = /\b(?:vault guardian|raider captain)\b/i;
  // The Ward-Keeper mission disables a 20% HP/ATK protection on the last boss.
  // 'Lair Ward-Keeper' is a UNIQUE named enemy, NOT an ordinary Warrior.
  const WARD_MISSION_MARKER = /defeat the ward[- ]keeper and its guards to strip the final boss['’]s 20% hp and atk ward/i;
  const WARD_UNIT_MARKER = /\b(?:lair\s+)?ward[- ]keeper\b/i;
  // Recognize OBJECTS on the current board, not a historical vote name.
  // The live game names these targets "Reinforced Barricade / Obstacle".
  const BARRICADE_UNIT_MARKER = /\breinforced\s+barricades?\b/i;
  const BARRICADE_OBJECT_MARKER = /\bbarricades?\b[^\n]{0,45}\bobstacle\b/i;
  const FINAL_CHAMPION_NAMES = ['Troll Champion', 'Giant Spider Champion'];
  const FINAL_CHAMPION_MARKER = /\b(?:troll|giant spider)\s+champion\b/i;
  const CART_THREAT_RADIUS_MELEE = 2;
  const CART_THREAT_RADIUS_RANGED = 3;
  const RECOGNIZED_ENEMY = /\b(?:kobold|hobgoblin|basilisk|troll|minotaur|lesser drake|giant spider|living armor|orc|holy smite|sentinel|skeleton|goblin|shade|spider|wraith)\b/i;
  const KEY_TERMINALS = ['expedition has fallen','expedition time expired','the expedition ran out of time','expedition completed'];
  let partyId = null;
  let rememberedClass = null;
  // A previously verified PLAYER name can recover the self tile after a DOM
  // refresh drops the .unit.you class. Never guess the player from NPC classes.
  let rememberedPlayerName = null;
  let missingSelfSince = 0;
  let lastMissingSelfNote = 0;
  let lastPlayerReturnAt = 0;
  let playerAbsenceNoted = false;
  let completed = false;
  let paused = false;
  let phase = 'Idle — manual start required';
  let lastTick = 0;
  let lastActionAt = 0;
  let lastActionSig = '';
  let lastActionName = '';
  // Per-round clock for deliberate click spacing. Never carry its first-action
  // delay into the next confirmed round; the game is the authority on timing.
  let combatPace = {round:null,seenAt:0,remaining:null,lastAt:0,lastKind:null,clicks:0};
  let lastLegacyCleanupAt = 0;
  let lastUIUpdate = 0;
  let latestSection = '';
  const log = [];
  let panel, pill, detail, stopButton;
  let hadActiveRun = false;
  let activeSince = 0;
  let lastStallWarn = 0;
  // Browser throttling/suspension must not be mistaken for a frozen game.
  // These are diagnostic timing baselines only; no wake lock, heartbeat
  // traffic or extra UI is added.
  let resumedAt = 0;
  let hiddenAt = 0;
  let schedulerGaps = 0;
  let lastSchedulerGapMs = 0;
  let lastPhaseOrRound = '';
  let lastPhaseOrRoundAt = 0;
  let recoveriesThisSession = 0;
  let recoveryTimes = [];
  let lastRecoveredAt = 0;
  let lastRecoveryBudgetNoteAt = 0;
  const startKey = id => `${NS}:confirmed-start:${id}`;
  const recoveryKey = id => `${NS}:recovery:${id}`;
  const playerNameKey = id => `${NS}:verified-player-name:${id}`;
  let answeredModalKey = null;
  let choiceTracking = null;
  let lastChoiceFailureNote = 0;
  const seenAttempts = new Map();
  // One movement at most in a positively identified combat round. Avoid using
  // a guessed round key, which could prevent movement on following rounds.
  const movedRoundKeys = new Set();
  const requestedEndTurns = new Set(); // dedupe ready submissions per observed round
  // One optional alternate-skill switch per round. A selected skill with no
  // verified valid target must not hide another available attack.
  const skillSwitchRoundKeys = new Set();
  // The game is authoritative. A DOM click does not prove an attack was accepted.
  // Persist one in-flight target request per round so reloads cannot duplicate it.
  const pendingKey = id => `${NS}:combat-target:${id}`;
  let pendingAttack = null;
  // A short-lived focus from a server-CONFIRMED Warrior strike, not an
  // unverified click. Deliberately not persistent across reloads/sections.
  let warriorEngagement = null;
  // When the game's HUD fails to acknowledge Armor Break repeatedly,
  // prefer a verified Cleave rather than risking repeated empty turns.
  let armorBreakUnconfirmed = 0;
  // Two consecutive unconfirmed Armor Break requests trigger a temporary
  // backoff, not a permanent ban that would ignore a ready skill forever.
  let armorBreakRetryAfter = 0;
  const ARMOR_BREAK_BACKOFF_MS = 60000;
  const moveHistory = [];
  let rememberedSection = '';
  // Diagnostic-only history: why a round had no attackable target or chose Guard.
  // Keep it across reloads within the same run; never let this change decisions.
  const combatDecisions = [];
  const noTargetLoggedRounds = new Set();
  // Game-authoritative round observability. Helps distinguish a genuine skipped
  // turn from a turn where the server has not yet acknowledged our click.
  const roundCoverage = [];
  let currentCoverageRound = null;
  let lastPendingWarningRound = null;
  let lastObjectiveState = null;
  // Transient failures are evidence, not permission to guess a game action.
  // Clear on section changes; retain across same-party reloads for diagnostics.
  let barricadeAttackFailures=[];
  function recordBarricadeFailure(attempt){
    if(!attempt?.target?.barricade)return;
    barricadeAttackFailures.push({section:attempt.target.section,
      row:attempt.target.row,col:attempt.target.col,skill:attempt.skill,
      fromRow:attempt.from?.row,fromCol:attempt.from?.col,at:now()});
    barricadeAttackFailures=barricadeAttackFailures.filter(x=>now()-x.at<120000).slice(-12);
    note(`Barricade attack unconfirmed (${attempt.skill}); will seek a different legal skill/angle`);
  }
  function barricadeFailuresHere(grid,skill){
    if(!grid?.self)return 0;
    return barricadeAttackFailures.filter(x=>x.section===rememberedSection &&
      x.skill===skill && x.fromRow===grid.self.row &&
      x.fromCol===grid.self.col && now()-x.at<120000).length;
  }
  let rescueAttempt = null;
  const rescueHistory = [];
  const rescueUnverifiedUntil = new Map(); // one problematic fallen target cannot monopolize rounds
  let rescueExceptionCooldownUntil = 0; // a Rescue parser error must never stop normal combat
  let rescueGlobalCooldownUntil = 0; // failed card inspection must never monopolize combat
  let rescueDetailClosePending = null;
  let rescueModalFallbacks = 0;
  let rescueEmergencyReloads = 0;
  const rescueAttemptsBySection = new Map();
  let rescueEnabled = true;
  const rescueAttemptKey = id => `${NS}:rescue-pending:${id}`;
  let lastChoiceSnapshot = null;
  const choiceHistory=[];
  let lastVoteProbe = null;
  let lastVoteProbeAt = 0;
  let lastGridProbe = null;
  let lastGridProbeAt = 0;
  let lastGridProblemNoteAt = 0;
  const ROUTE_TITLES = ['The Broken Watchroad','The Root Tunnels',
    'Rescue the Dragon Egg Cart','Hunt the Raider Captain',
    'Hold the Beacons','Break the Barricades',
    'The Scorched Crossing','The Guarded Lowroad'];
  const RUN_LOG_SUFFIX = ':full-log:';
  const LAST_RUN_KEY = `${NS}:last-run`;
  const storedLogKey = id => `${NS}${RUN_LOG_SUFFIX}${id}`;
  const coverageKey = id => `${NS}:round-coverage:${id}`;
  const idleSeen = new Map();
  const decisionKey = id => `${NS}:combat-decisions:${id}`;
  // Archer utility tracking is scoped to a manually-started expedition party.
  // A server-acknowledged cast, not a selected card or a DOM click, counts.
  const archerHistoryKey = id => `${NS}:archer-special-history:${id}`;
  let archerSkillHistory = [];
  const stats = {targetRequests:0, skillConfirmed:0, guards:0, movementRequests:0, preventedDuplicates:0,
    rescueSelected:0,rescueRequests:0,rescueConfirmedByGame:0};

  const normalize = s => String(s || '').replace(/\s+/g, ' ').trim();
  const lower = s => normalize(s).toLowerCase();
  const now = () => Date.now();
  const safeJson = s => { try { return JSON.parse(s); } catch (_) { return null; } };
  const short = (s,n=90) => normalize(s).slice(0,n);
  const validRect = el => {
    if (!el || !el.getBoundingClientRect || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return null;
    return r;
  };
  const visible = el => !!validRect(el);
  const textOf = el => normalize(el?.innerText ?? el?.textContent ?? '');
  const nearest = (el, css) => { try { return el?.closest(css) || null; } catch (_) { return null; } };
  const enabled = el => !!el && visible(el) && !el.disabled && el.getAttribute('aria-disabled') !== 'true' && !el.matches?.('[disabled], [inert]');
  const inOurUI = el => !!nearest(el, '#dag-exp-auto-panel');

  function note(message) {
    const s = `${new Date().toLocaleTimeString()} | ${message}`;
    if (log[log.length - 1] !== s) log.push(s);
    while (log.length > LOG_LIMIT) log.shift();
    // Keep full diagnostic history in this tab through navigations and after
    // the expedition ends. A console export should no longer be necessary.
    if (partyId) try {
      sessionStorage.setItem(storedLogKey(partyId),JSON.stringify(log));
      sessionStorage.setItem(LAST_RUN_KEY,partyId);
    } catch (_) {}
    console.debug('[Dag Expedition]', message);
    updateUI();
  }

  function urlParty() {
    const u = new URL(location.href);
    if (!/^(?:\/event_hunt\.php|\/event_page\.php)$/.test(u.pathname)) return null;
    if (u.searchParams.get('event') !== '13') return null;
    const id = u.searchParams.get('party');
    return id && /^\d+$/.test(id) ? id : null;
  }

  function gameText() {
    // body text includes overlay; avoid displaying our own text in game detections
    const body = document.body;
    if (!body) return '';
    return Array.from(body.children).filter(el => el !== panel && !['SCRIPT','STYLE','NOSCRIPT','TEMPLATE'].includes(el.tagName)).map(el => normalize(el.innerText || '')).join(' ').slice(0, 45000);
  }

  function isRunContext() {
    const id = urlParty();
    if (!id) return false;
    const s = gameText();
    const hasCurrentSection = /\bdepth\s*\d+\b|\bsection\s*\d+\s*\/\s*\d+\b/i.test(s);
    const hasActiveBattle = /\b(?:act now|skill used|choose a skill|enter battle)\b/i.test(s) &&
      /\b(?:your hunter|your skill|arcane bolt|frost bind|guard)\b/i.test(s);
    const u=new URL(location.href);
    const previouslyStarted=sessionStorage.getItem(startKey(id))==='1';
    const hasSharedRewards=previouslyStarted && !!sharedLootButton();
    const hasStartedPage=previouslyStarted &&
      ((/\bevent_hunt\.php$/.test(u.pathname) &&
        /^(?:battle|map)$/.test(u.searchParams.get('view')||'')) ||
       (/\bevent_page\.php$/.test(u.pathname) && u.searchParams.get('hunt')==='1' &&
        u.searchParams.get('tab')==='expeditions' && PHASE_MARKERS.test(s)));
    // Never activate in the class selection or pre-departure lobby without
    // a positively observed section or an already verified start.
    if (/choose your expedition class/i.test(s) && !hasCurrentSection && !hasStartedPage) return false;
    return (hasCurrentSection && PHASE_MARKERS.test(s)) || hasActiveBattle || hasStartedPage || hasSharedRewards;
  }

  function isTerminal(s) {
    const t = lower(s);
    return KEY_TERMINALS.some(v => t.includes(v)) || (/\bfailed\b/.test(t) && t.includes('expedition')) || (t.includes('the expedition has been completed'));
  }

  function enterActiveContext() {
    const id = urlParty();
    if (!id) return false;
    if (sessionStorage.getItem(`${NS}:ended:${id}`) === '1') return false;
    if (!isRunContext()) return false;
    if (isTerminal(gameText()) && !sharedLootButton()) { finish('The game reports that the expedition has ended.', id); return false; }
    if (partyId !== id) {
      if (partyId) releaseLease();
      partyId = id;
      log.length = 0;
      const previousLog=safeJson(sessionStorage.getItem(storedLogKey(id)));
      if(Array.isArray(previousLog))log.push(...previousLog.slice(-LOG_LIMIT));
      lastChoiceSnapshot=safeJson(sessionStorage.getItem(`${NS}:last-choice:${id}`));
      lastVoteProbe=safeJson(sessionStorage.getItem(`${NS}:vote-probe:${id}`));
      lastVoteProbeAt=0;
      lastGridProbe=safeJson(sessionStorage.getItem(`${NS}:grid-probe:${id}`));
      lastGridProbeAt=0;
      lastGridProblemNoteAt=0;
      choiceHistory.length=0;
      const savedChoices=safeJson(sessionStorage.getItem(`${NS}:choice-history:${id}`));
      if(Array.isArray(savedChoices))choiceHistory.push(...savedChoices.slice(-30));
      rememberedClass=sessionStorage.getItem(`${NS}:class:${id}`)||null;
      rememberedPlayerName=sessionStorage.getItem(playerNameKey(id))||null;
      missingSelfSince=0;
      lastMissingSelfNote=0;
      lastPlayerReturnAt=0;
      playerAbsenceNoted=false;
      pendingAttack = safeJson(sessionStorage.getItem(pendingKey(id)));
      const savedArcherHistory=safeJson(sessionStorage.getItem(archerHistoryKey(id)));
      archerSkillHistory=Array.isArray(savedArcherHistory) ? savedArcherHistory.filter(h=>
        h && h.party===id && /^(?:Mark Prey|Pinning Arrow)$/.test(h.skill) &&
        Number.isFinite(h.at) && now()-h.at<12*60*1000).slice(-30) : [];
      armorBreakUnconfirmed = Number(sessionStorage.getItem(`${NS}:armor-unconfirmed:${id}`)) || 0;
      armorBreakRetryAfter = Number(sessionStorage.getItem(`${NS}:armor-retry-after:${id}`)) || 0;
      moveHistory.length = 0;
      requestedEndTurns.clear();
      rememberedSection = '';
      combatDecisions.length = 0;
      const restoredDecisions = safeJson(sessionStorage.getItem(decisionKey(id)));
      if (Array.isArray(restoredDecisions)) combatDecisions.push(...restoredDecisions.slice(-DECISION_HISTORY_LIMIT));
      noTargetLoggedRounds.clear();
      skillSwitchRoundKeys.clear();
      rescueExceptionCooldownUntil=0;
      rescueGlobalCooldownUntil=0;
      rescueDetailClosePending=null;
      rescueModalFallbacks=0;
      rescueEmergencyReloads=Number(sessionStorage.getItem(`${NS}:rescue-modal-reloads:${id}`))||0;
      rescueAttemptsBySection.clear();
      rescueEnabled=sessionStorage.getItem(`${NS}:rescue-off:${id}`)!=='1';
      roundCoverage.length=0;
      currentCoverageRound=null;
      lastPendingWarningRound=null;
      combatPace={round:null,seenAt:0,remaining:null,lastAt:0,lastKind:null,clicks:0};
      idleSeen.clear();
      lastObjectiveState=null;
      rescueAttempt=safeJson(sessionStorage.getItem(rescueAttemptKey(id)));
      rescueHistory.length=0;
      rescueUnverifiedUntil.clear();
      const savedCoverage=safeJson(sessionStorage.getItem(coverageKey(id)));
      if(Array.isArray(savedCoverage))roundCoverage.push(...savedCoverage.slice(-ROUND_COVERAGE_LIMIT));
      completed = false;
      hadActiveRun = true;
      activeSince = now();
      lastStallWarn = 0;
      lastPhaseOrRoundAt = now();
      lastPhaseOrRound = '';
      choiceTracking = null;
      answeredModalKey = null;
      const restoredRecovery=safeJson(sessionStorage.getItem(recoveryKey(id)));
      // Recovery attempts belong to the manually started party, not the page.
      // Keep the lifetime cap across reloads, even after the rolling window
      // expires. A v0.1.32 record has no timestamps; conservatively treat its
      // recent count as spent window slots until its last timestamp ages out.
      recoveriesThisSession=Math.max(0,Number(restoredRecovery?.count)||0);
      lastRecoveredAt=Math.max(0,Number(restoredRecovery?.at)||0);
      recoveryTimes=Array.isArray(restoredRecovery?.times)
        ? restoredRecovery.times.filter(v=>Number.isFinite(v)&&v>0)
        : Array(Math.min(recoveriesThisSession,RECOVERY_MAX_PER_WINDOW)).fill(lastRecoveredAt).filter(Boolean);
      recoveryTimes=recoveryTimes.filter(v=>v<=now()&&now()-v<RECOVERY_WINDOW_MS);
      lastRecoveryBudgetNoteAt=0;
      sessionStorage.setItem(startKey(id),'1');
      paused = sessionStorage.getItem(`${NS}:pause:${id}`) === '1';
      note(`Active expedition detected · party ${id} · manual start confirmed`);
      createUI();
    }
    return true;
  }

  // Expedition is independent of stamina-based farming and Solo PvP. It
  // must NEVER acquire, renew or overwrite any shared combat/priority lease.
  // Older Expedition versions did publish these keys; safely remove only a
  // record owned by the SAME manually started party, so that updating scripts
  // does not block unrelated farming for up to a minute.
  function releaseLease() {
    if (!partyId) return;
    const t = now();
    if (t - lastLegacyCleanupAt < 3000) return;
    lastLegacyCleanupAt = t;
    const legacyOwner = `dagorath-expedition:${partyId}`;
    try {
      const existing = safeJson(localStorage.getItem(LEASE_KEY));
      if (existing?.owner === legacyOwner) localStorage.removeItem(LEASE_KEY);
      if (localStorage.getItem(GLOBAL_OWNER) === legacyOwner) {
        localStorage.removeItem(GLOBAL_OWNER);
        localStorage.removeItem(GLOBAL_HEARTBEAT);
      }
    } catch (_) { /* Independent mode must continue if storage is unavailable. */ }
  }

  function finish(reason, id=partyId) {
    if (!id || completed) return;
    note(`Stopped · ${reason}`);
    completed = true;
    phase = `Finished · ${reason}`;
    sessionStorage.setItem(`${NS}:ended:${id}`, '1');
    try { sessionStorage.setItem(LAST_RUN_KEY,id); } catch (_) {}
    releaseLease();
    updateUI();
  }

  function getElements(query, root=document) {
    try { return Array.from(root.querySelectorAll(query)).filter(visible).filter(x=>!inOurUI(x)); }
    catch (_) { return []; }
  }

  function exactTextElements(text, root=document) {
    const desired = lower(text);
    const all = getElements('button,a,[role="button"],h1,h2,h3,h4,span,strong,label,div',root);
    return all.filter(el => lower(el.textContent) === desired && !Array.from(el.children).some(c => lower(c.textContent) === desired));
  }

  function pressableFor(el, maxHeight=420, maxWidth=900) {
    if (!el) return null;
    const clickable = nearest(el, 'button, a, [role="button"], [tabindex="0"], [onclick], [data-action], [data-choice]');
    if (clickable && enabled(clickable)) return clickable;
    let cur = el;
    while (cur && cur !== document.body) {
      const r = validRect(cur);
      if (r && r.width <= maxWidth && r.height <= maxHeight && cur !== el) {
        const s = getComputedStyle(cur);
        if (s.cursor === 'pointer' || /option|choice|route|skill|power|clickable|card/i.test(cur.className?.toString()||'')) return cur;
        if (parseFloat(s.borderTopWidth) >= 1 && r.height >= 55 && (cur.onclick || cur.getAttribute('tabindex') === '0')) return cur;
      }
      cur = cur.parentElement;
    }
    // The game may use event delegation on a bordered div card, not a <button>.
    cur = el.parentElement;
    for (let i=0; cur && i<4; i++,cur=cur.parentElement) {
      const r = validRect(cur);
      if (r && r.height>=55 && r.height<=maxHeight && r.width<=maxWidth) {
        const s=getComputedStyle(cur);
        if (parseFloat(s.borderTopWidth)>=1 && s.borderTopStyle!=='none') return cur;
      }
    }
    return null;
  }

  function buttonNamed(name, root=document) {
    const wanted = lower(name);
    const btns = getElements('button,a,[role="button"],input[type="submit"]',root);
    return btns.find(b => enabled(b) && (lower(b.textContent) === wanted || lower(b.value)===wanted || lower(b.getAttribute('aria-label'))===wanted)) || null;
  }

  function combatActionKind(name) {
    if(/^Target /i.test(name))return 'attack';
    if(/^(?:Select skill |Switch skill |Cancel .* for urgent Mend)/i.test(name))return 'skill';
    if(/^(?:Tactical move |Post-attack tactical move |Healer move toward injured ally|Healer emergency approach ally below 50%|Clown evade lethal tile|Expedition evade lethal tile|Expedition evade forecast strike|Clown evade forecast strike)/i.test(name))return 'move';
    if(/^Guard \(/i.test(name))return 'guard';
    if(name==='End turn (ready)')return 'endturn';
    if(/^(?:Rescue target |Rescue fallen hunter |Inspect fallen hunter for Rescue)/i.test(name))return 'rescue';
    return null;
  }

  // A brief delay between selecting a skill, clicking its target and moving
  // lets the game's DOM and server acknowledgements catch up. During the last
  // seconds we reduce, rather than increase, the wait to avoid lost turns.
  function combatSpacingMs(previousKind,nextKind,remaining) {
    if(remaining!==null && remaining<=COMBAT_CRITICAL_SECONDS)return 140;
    if(remaining!==null && remaining<=COMBAT_URGENT_SECONDS)return 270;
    if(previousKind==='skill' && nextKind==='attack')return 820;
    if(previousKind==='attack' && nextKind==='move')return 930;
    if(previousKind==='move' && (nextKind==='skill'||nextKind==='attack'))return 700;
    if(previousKind==='rescue'||nextKind==='rescue')return 650;
    return 680;
  }

  function pacedCombatAllowed(kind,t) {
    const p=combatPace;
    if(!p.round)return true;
    const closing=p.remaining!==null && p.remaining<=COMBAT_URGENT_SECONDS;
    // The opening grace is skipped for a late join or a short timer.
    if(!p.clicks && !closing && p.remaining!==null && p.remaining>=7 &&
       t-p.seenAt<COMBAT_OPENING_SETTLE_MS)return false;
    if(p.lastAt && t-p.lastAt<combatSpacingMs(p.lastKind,kind,p.remaining))return false;
    return true;
  }

  function actionOnce(target, name, signature, waitMs=CLICK_GUARD_MS) {
    if (!enabled(target)) return false;
    const t = now();
    const kind=combatActionKind(name);
    const urgent=kind && combatPace.remaining!==null && combatPace.remaining<=COMBAT_CRITICAL_SECONDS;
    if (t-lastActionAt < (urgent?Math.min(waitMs,140):waitMs)) return false;
    if(kind && !pacedCombatAllowed(kind,t))return false;
    const previous = seenAttempts.get(signature);
    // Avoid duplicate votes and permanent effects while awaiting the server.
    if (previous && t-previous < STALE_PENDING_MS) return false;
    try {
      seenAttempts.set(signature,t);
      if (seenAttempts.size > 250) for(const [k,v] of seenAttempts) if(t-v>60000)seenAttempts.delete(k);
      lastActionAt = t;
      lastActionSig = signature;
      lastActionName = name;
      target.click();
      if(kind && combatPace.round){
        combatPace.lastAt=t;
        combatPace.lastKind=kind;
        combatPace.clicks++;
      }
      note(`${name}`);
      return true;
    } catch (err) {
      note(`Click failed · ${name} · ${short(err.message)}`);
      return false;
    }
  }

  // A game's modal can contain a nested element named 'modal-header'.
  // The old finder selected the SMALLEST container containing the heading,
  // which could be only the header and omit ALL interactive choices.
  // Instead, find the exact visible heading, then climb until the choice cards
  // are inside the same container. Never return document as a fallback.
  // Shared common rewards use a different interface from the timed "Spoils of
  // Battle" Need/Greed screen. Confirm ONLY the exact native shared-loot
  // control after identifying at least two separately labelled loot cards.
  // The server result can be lost across a page refresh; never click twice.
  const SHARED_LOOT_ATTEMPT_KEY = `${NS}:shared-loot-confirm-v0150`;
  const SHARED_LOOT_TEXT = 'shared automatically among active hunters';
  const SHARED_LOOT_STABLE_MS = 550;
  let sharedLootSeen = {key:'',since:0};
  let sharedLootLastClick = null;

  function sharedLootButton() {
    const controls=getElements('button,input[type="button"],input[type="submit"],[role="button"]')
      .filter(el=>enabled(el) && lower(el.value || el.innerText || el.textContent ||
        el.getAttribute?.('aria-label'))==='confirm loot choices');
    return controls.length===1?controls[0]:null;
  }

  function sharedLootContainer(button) {
    for(let root=button?.parentElement, depth=0;
        root && root!==document.body && depth<14;root=root.parentElement,depth++){
      if(!visible(root))continue;
      const raw=lower(textOf(root));
      if(raw.length>12000)break;
      if(raw.split(SHARED_LOOT_TEXT).length-1<2)continue;
      const markers=getElements('small,span,p,div',root).filter(el=>
        lower(el.textContent)===SHARED_LOOT_TEXT);
      if(markers.length<2)continue;
      if(getElements('button,input[type="button"],input[type="submit"],[role="button"]',root)
        .some(el=>enabled(el) && /^(?:need|roll need|greed|roll greed)$/i.test(
          lower(el.value || el.innerText || el.textContent || el.getAttribute?.('aria-label')))))return null;
      const cards=markers.map(marker=>{
        let parent=marker.parentElement;
        for(let i=0;parent && parent!==root && i<6;i++,parent=parent.parentElement){
          const s=lower(textOf(parent));
          if(s.includes(SHARED_LOOT_TEXT) && /\b\d+\s*[x×]\s*[a-z]/i.test(s) && s.length<900)
            return s.slice(0,200);
        }
        return '';
      }).filter(Boolean);
      const distinct=[...new Set(cards)].sort();
      if(distinct.length<2)return null;
      return {root,cards:distinct};
    }
    return null;
  }

  function sharedLootFingerprint(text) {
    // A stable hash avoids storing potentially long item text as a dedupe key.
    let h=2166136261;
    for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
    return (h>>>0).toString(36);
  }

  function sharedLootAttempts() {
    const stored=safeJson(sessionStorage.getItem(SHARED_LOOT_ATTEMPT_KEY));
    return Array.isArray(stored)?stored.filter(x=>x && typeof x.key==='string'):[];
  }

  function handleSharedLootChoice(text) {
    const button=sharedLootButton();
    if(!button){sharedLootSeen={key:'',since:0};return false;}
    // A visible confirmation is an active choice even while the cards hydrate:
    // do not attack/move/End turn behind it.
    phase='Battle loot · waiting for shared rewards';
    if(!partyId || paused || completed)return true;
    const reward=sharedLootContainer(button);
    if(!reward){phase='Battle loot · shared cards not yet verified';return true;}
    const key=`${partyId}:${sectionKey(text)}:${sharedLootFingerprint(reward.cards.join('|'))}`;
    if(sharedLootSeen.key!==key){sharedLootSeen={key,since:now()};return true;}
    if(now()-sharedLootSeen.since<SHARED_LOOT_STABLE_MS)return true;
    if(sharedLootAttempts().some(row=>row.key===key)){
      phase='Battle loot · confirmation already requested; awaiting game';
      return true;
    }
    if(now()-lastActionAt<CLICK_GUARD_MS || !enabled(button) || !reward.root.contains(button))return true;
    const record={key,party:partyId,section:sectionKey(text),
      at:now(),items:reward.cards.slice(0,20),status:'confirmation requested'};
    const old=sharedLootAttempts();
    try {
      // Commit the journal BEFORE the native click. An uncertain outcome is
      // deliberately not retried, even after script update or page reload.
      sessionStorage.setItem(SHARED_LOOT_ATTEMPT_KEY,JSON.stringify([...old,record].slice(-80)));
      if(!sharedLootAttempts().some(row=>row.key===key))throw Error('journal not persisted');
      lastActionAt=now();lastActionSig=key;lastActionName='Confirm loot choices';
      sharedLootLastClick=record;
      button.click();
      phase='Battle loot · confirmation requested; awaiting game';
      note(`Shared loot: Confirm loot choices clicked once · party ${partyId} · section ${sectionKey(text)}`);
    } catch(err) {
      phase='Battle loot · confirm result unverified (manual review)';
      note(`Shared loot: confirmation was not retried · ${short(err?.message||String(err),130)}`);
    }
    return true;
  }

  // Vault question (0.1.56.1). Same two native vote buttons as a route vote, other heading, one right answer.
  // Add an entry only for an answer seen to open the vault: `is` checks heading + question + options,
  // `pick` must match exactly one of the two option titles.
  const VAULT_HEADING = /^decipher the vault entrance$/i;
  const VAULT_ANSWERS = [
    {name:'six wings', is:t=>/\bwing/i.test(t) && /\b(?:four|4)\b/i.test(t), pick:/\b(?:six|6)\b/i},
    // Only this order of the moons: with another one the plate in between would be another (0.1.56.6).
    {name:'silver plate', is:t=>/gold first,?\s+silver second,?\s+copper last/i.test(t) && /between the others/i.test(t), pick:/\bsilver\b/i}
  ];
  let vault = null;
  let vaultPageTitle = null;

  function vaultAlert(on) {
    if(on){
      if(vaultPageTitle!==null)return;
      vaultPageTitle=document.title;
      document.title='❗ VAULT QUESTION';
      try {
        const Ctx=window.AudioContext||window.webkitAudioContext,ctx=new Ctx();
        for(let i=0;i<3;i++){
          const o=ctx.createOscillator(),g=ctx.createGain();
          o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(ctx.destination);
          o.start(ctx.currentTime+i*.3);o.stop(ctx.currentTime+i*.3+.16);
        }
        setTimeout(()=>ctx.close().catch(()=>{}),1500);
      } catch(_) {}
    }else if(vaultPageTitle!==null){
      document.title=vaultPageTitle;vaultPageTitle=null;
    }
  }

  // The game keeps a hunter's latest vote, so voting after the player would overwrite their choice (0.1.56.5).
  document.addEventListener('click',e=>{
    if(!e.isTrusted || !e.target?.closest?.('.vote-option'))return;
    if(vault){vault.byHand=true;vaultAlert(false);note('Vault question: you voted, left alone');}
    else if(choiceTracking?.type==='vote' && answeredModalKey!==choiceTracking.key){
      answeredModalKey=choiceTracking.key;choiceTracking.submittedAt=now();
      note('Route vote: you voted, left alone');
    }
  },true);

  function votePauseLeft(since, root) {
    const s=(textOf(root).match(/(?:^|\s)(\d{1,2})\s*s(?:\b|$)/i)||[])[1];
    if(s!==undefined && Number(s)<=VOTE_PAUSE_MIN_SECONDS)return 0;
    return Math.max(0,VOTE_PAUSE_MS-(now()-since));
  }

  function handleVaultQuestion(text) {
    const open=getElements('h1,h2,h3,h4').some(h=>VAULT_HEADING.test(textOf(h)));
    if(!open){
      if(vault){note('Vault question: dialog closed');vault=null;vaultAlert(false);}
      return false;
    }
    choiceTracking=null;answeredModalKey=null;
    phase='Vault question · reading options';
    const modal=findDialog(VAULT_HEADING,'vault');
    const options=verifiedNativeRouteButtons(modal);
    if(options.length!==2)return true;
    const question=Array.from(modal.querySelectorAll('p')).map(textOf).filter(Boolean)[0]||'';
    const titles=options.map(o=>o.title);
    const key=`${partyId}:${sectionKey(text)}:vault:${lower(question+'|'+titles.join('|'))}`;
    if(!vault || vault.key!==key){
      vaultAlert(false);
      vault={key,since:now(),tries:0,counted:false,asked:false};
      note(`Vault question: "${short(question,300)}" · options: ${options.map(o=>short(textOf(o.target),160)).join(' / ')}`);
    }
    if(now()-vault.since<MODAL_SETTLE_MS)return true;
    if(vault.byHand){phase='Vault question · you voted';return true;}
    const all=[question,...titles].join(' ');
    const known=VAULT_ANSWERS.find(a=>a.is(all) && titles.filter(t=>a.pick.test(t)).length===1);
    if(!known){
      phase='Vault question · unknown, YOUR VOTE needed';
      if(!vault.asked){vault.asked=true;vaultAlert(true);note('Vault question: no known answer, please vote yourself');}
      return true;
    }
    // A tied vote is repeated with the counters back at 0: vote again then, never otherwise.
    const votes=options.reduce((n,o)=>n+Number((textOf(o.target).match(/(\d+)\s+votes?/i)||[])[1]||0),0);
    if(vault.tries && votes>0)vault.counted=true;
    if(vault.tries && !(vault.counted && votes===0)){phase=`Vault question · voted ${known.name}`;return true;}
    const pause=votePauseLeft(vault.since,modal);
    if(pause){phase=`Vault question · voting ${known.name} in ${Math.ceil(pause/1000)}s`;return true;}
    const pick=options.find(o=>known.pick.test(o.title));
    if(actionOnce(pick.target,`Vault question: ${pick.title}`,`${key}:${vault.tries}`,500)){
      vault.tries++;vault.counted=false;
      phase=`Vault question · voted ${known.name}`;
    }
    return true;
  }

  const MODAL_DEFINITIONS = [
    {type:'vote', pattern:/^which passage will you take\??$/i},
    {type:'vault',pattern:VAULT_HEADING},
    {type:'power',pattern:/^a stronger resolve$/i},
    {type:'loot', pattern:/^the spoils of battle$/i}
  ];

  function modalHasOptions(root,type) {
    if(!root || !visible(root))return false;
    const t=lower(textOf(root));
    const choiceCount=(names)=>names.filter(x=>t.includes(lower(x))).length;
    if(type==='vote') {
      const known=choiceCount(ROUTE_TITLES);
      const headings=Array.from(root.querySelectorAll('h2,h3,h4,strong,button,[role="button"]')).filter(x=>
        visible(x) && /\b\d+\s+votes?\b/i.test(textOf(x.parentElement)));
      const voteCounters=routeVoteCounters(textOf(root)).length;
      // Route cards with explicit native/semantic actions do not always
      // expose their numeric counters in the accessible text.
      return verifiedNativeRouteButtons(root).length===2 ||
        (known>=2 && routeCandidates(root).length>=2) ||
        (known>=2 && voteCounters>=2) || (known>=2 && headings.length>=2);
    }
    if(type==='vault')return verifiedNativeRouteButtons(root).length===2;
    if(type==='power')return choiceCount(['Sharpened Instinct','Deep Reserves','Steadfast'])>=2;
    if(type==='loot')return /\bchoose rare drops\b|\broll need\b|\broll greed\b/i.test(t) ||
      !!buttonNamed('Need',root) || !!buttonNamed('Greed',root);
    return false;
  }

  function findDialog(pattern,type) {
    const titles=getElements('h1,h2,h3,h4').filter(h=>
      pattern.test(textOf(h)) && textOf(h).length<=110);
    for(const title of titles) {
      let parent=title.parentElement;
      let depth=0;
      while(parent && parent!==document.body && depth++<12) {
        if(modalHasOptions(parent,type))return parent;
        parent=parent.parentElement;
      }
      // The game can render the heading and route cards as siblings inside a
      // native dialog before vote counters render. We can safely inspect that
      // dialog but will NOT click without two independently verified cards.
      const native=title.closest('dialog[open],[role="dialog"]');
      if(native && visible(native) && native.contains(title)) return native;
    }
    return null;
  }

  function activeChoiceModal() {
    for(const def of MODAL_DEFINITIONS){
      const visibleHeading=getElements('h1,h2,h3,h4').some(h=>
        def.pattern.test(textOf(h)) && textOf(h).length<=110);
      if(!visibleHeading)continue;
      const root=findDialog(def.pattern,def.type);
      // A visible timed choice remains modal even when its cards are not yet
      // verified. Never click a battle or navigation button behind that modal.
      return {type:def.type,root,verified:!!root};
    }
    return null;
  }

  function modalSnapshot(root,type) {
    if(!root)return {type,available:false};
    const names=type==='power'?['Sharpened Instinct','Deep Reserves','Steadfast']:
      type==='vote'?ROUTE_TITLES:
      ['Need','Greed','Roll need','Roll greed'];
    const cards=names.map(name=>{
      const labels=exactTextElements(name,root);
      const label=labels[0]||null;
      const selected=label?pressableFor(label,550):null;
      return {name,found:!!label,labelTag:label?.tagName||null,
        labelClass:short(label?.className?.toString()||'',100),
        actionTag:selected?.tagName||null,
        actionClass:short(selected?.className?.toString()||'',120),
        actionEnabled:!!(selected&&enabled(selected)),
        actionText:short(textOf(selected),135),
        selected:!!selected && (selected.getAttribute('aria-pressed')==='true' ||
          /\bselected|\bchosen|\bactive\b/i.test(String(selected.className||'')))};
    }).filter(item=>item.found);
    return {type,available:true,tag:root.tagName,
      rootClass:short(String(root.className||''),120),
      isNativeDialog:root.matches('dialog')||!!root.closest('dialog'),
title:short(textOf(root),250),cards,
      routeCards:type==='vote'?routeCandidates(root).map(x=>({title:x.title,actionTag:x.target.tagName,actionClass:short(String(x.target.className||''),90)})):[]};
  }

  function recordChoiceSnapshot(root,type) {
    lastChoiceSnapshot={at:new Date().toISOString(),party:partyId,section:latestSection,
      ...modalSnapshot(root,type)};
    const previous=choiceHistory[choiceHistory.length-1];
    if(!previous || previous.type!==type || previous.section!==latestSection) {
      choiceHistory.push(lastChoiceSnapshot);
      if(choiceHistory.length>30)choiceHistory.shift();
    }
    if(partyId)try{
      sessionStorage.setItem(`${NS}:last-choice:${partyId}`,JSON.stringify(lastChoiceSnapshot));
      sessionStorage.setItem(`${NS}:choice-history:${partyId}`,JSON.stringify(choiceHistory));
    }catch(_){}
  }

  // v0.1.48: The new native power dialog is a TWO-step form:
  // choose one of the three cards, THEN click "Confirm powers". Detect both
  // accessible selected flags and the game's gold selected-card border.
  // Look only at the chosen card and its immediate wrapper, NEVER at the
  // always-gold dialog headings/text or the enclosing modal frame.
  function selectedPowerCardEvidence(modal,name){
    if(!modal || !name)return null;
    const label=exactTextElements(name,modal)[0];
    if(!label)return null;
    const pressable=pressableFor(label,520);
    if(!pressable || !modal.contains(pressable))return null;
    const nodes=[];
    let cur=pressable;
    for(let i=0;cur && cur!==modal && i<3;i++,cur=cur.parentElement){
      nodes.push(cur);
      // Once we reached the visible power card, do not mistake a golden
      // modal-frame border for a selected individual choice.
      if(cur.matches?.('button.power-choice,[role="button"].power-choice'))break;
    }
    const state=nodes.some(el=>{
      const cls=String(el.className||'');
      if(/(?:^|[\s_-])(?:selected|chosen|active)(?:$|[\s_-])/i.test(cls))return true;
      return ['aria-pressed','aria-selected','data-selected','data-chosen','data-active']
        .some(key=>el.getAttribute?.(key)==='true');
    });
    if(state)return {name,via:'semantic selected marker'};
    const gold=s=>{
      const m=String(s||'').match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
      if(!m)return false;
      const r=+m[1],g=+m[2],b=+m[3];
      return r>=135 && g>=98 && r>g*1.04 && g>b*1.15;
    };
    for(const el of nodes){
      const style=getComputedStyle(el);
      if((parseFloat(style.borderTopWidth)>=1 && gold(style.borderTopColor)) ||
         (parseFloat(style.borderRightWidth)>=1 && gold(style.borderRightColor)) ||
         (parseFloat(style.outlineWidth)>=1 && gold(style.outlineColor)) ||
         gold(style.boxShadow))return {name,via:'selected gold card outline'};
    }
    return null;
  }

  function selectedPowerName(modal){
    const names=['Sharpened Instinct','Deep Reserves','Steadfast'];
    const selected=names.map(name=>selectedPowerCardEvidence(modal,name)).filter(Boolean);
    return selected.length===1?selected[0].name:null;
  }

  // The first attempt uses the game's recognised card/semantic click target.
  // A single fallback click on the actual title is permitted only when a timed
  // power dialog stays open with no explicit selection state. DOM click events
  // bubble to delegated card handlers. More retries could double-submit.
  // New shorter expeditions allow all hunters to confirm resolved loot and
  // power decisions early. Confirm only a literal action INSIDE the verified
  // game's currently open choice modal, and NEVER guess a missing choice.
  function confirmResolvedChoice(modal,track){
    if(!modal || !track || track.confirmClicked || !['power','loot'].includes(track.type))return false;
    const explicit=track.type==='power'
      ? ['Confirm powers','Confirm power','Confirm selection','Confirm choice','Confirm']
      : ['Confirm loot','Confirm selection','Confirm choice','Confirm'];
    const button=explicit.map(name=>buttonNamed(name,modal)).find(Boolean);
    if(!button)return false;
    if(track.type==='power'){
      if(!track.submittedAt || !track.selectedName)return false;
      const selected=selectedPowerName(modal);
      // If the game visibly selected a DIFFERENT power, never confirm it.
      if(selected && selected!==track.selectedName){
        if(!track.selectionConflictNoted){
          track.selectionConflictNoted=true;
          note(`Temporary power: selected ${selected}, expected ${track.selectedName}; not confirming a different power`);
        }
        return false;
      }
      if(!selected){
        // Some builds keep selection state solely in an internal framework
        // rather than aria/class/style attributes. After a successful DOM
        // click on our exact card, allow ONE confirmation of the game's own
        // enabled native button. Do not submit on the same render tick.
        if(now()-track.submittedAt<900 || !track.attempts)return false;
        if(!track.unmarkedSelectionNoted){
          track.unmarkedSelectionNoted=true;
          note(`Temporary power: selected card not exposed in DOM; confirming ${track.selectedName} once via native enabled button`);
        }
      }
    }else{
      const unresolved=!!(buttonNamed('Need',modal)||buttonNamed('Roll need',modal)||
        buttonNamed('Greed',modal)||buttonNamed('Roll greed',modal));
      if(unresolved && !track.submittedAt)return false;
      // When there was a rare-loot click, wait for its selectable controls
      // to disappear before claiming that the selection resolved.
      if(unresolved)return false;
    }
    if(!actionOnce(button,track.type==='power'?'Confirm powers':'Confirm loot choice',
      `${track.key}:confirm-native-choice`,450))return false;
    track.confirmClicked=true;
    track.confirmedAt=now();
    return true;
  }

  function retryPowerChoice(modal,track) {
    if(!modal || track.retryAttempted || !track.submittedAt || now()-track.submittedAt<3200) return false;
    const snapshot=modalSnapshot(modal,'power');
    recordChoiceSnapshot(modal,'power');
    if(selectedPowerName(modal) || track.confirmClicked){
      track.retryAttempted=true;
      note(track.confirmClicked
        ? 'Temporary power: Confirm powers was clicked; awaiting game acknowledgement without duplicate submission'
        : 'Temporary power: game shows a selected card; waiting for Confirm powers');
      return false;
    }
    const name=track.selectedName;
    const selectedCard=snapshot.cards.find(c=>c.name===name);
    // Never retry an actual button: the first click already targeted a
    // semantic control and its server response may simply be pending.
    if(selectedCard?.actionTag==='BUTTON' || selectedCard?.actionTag==='A'){
      track.retryAttempted=true;
      note('Temporary power: semantic button was clicked; no duplicate request');
      return false;
    }
    const label=exactTextElements(name,modal)[0];
    track.retryAttempted=true;
    if(!label || !enabled(label)){
      note('Temporary power: fallback title unavailable; no repeated click');
      return false;
    }
    // Unlike pressableFor, this clicks the exact heading so a delegated
    // handler receives a child-origin event. Never click other cards.
    const acted=actionOnce(label,`Power retry via exact label: ${name}`,
      `${track.key}:power:label-fallback`,500);
    if(acted){track.attempts++;note('Temporary power retry sent; acceptance remains unverified');}
    return acted;
  }

  function chooseCard(name, root, type, phaseSig) {
    const choices=exactTextElements(name,root);
    for(const c of choices) {
      const target=pressableFor(c, 520);
      if (target && enabled(target)) return actionOnce(target,`${type}: ${name}`,`${phaseSig}:${name}`,500);
    }
    return false;
  }

  // Identify the ACTUAL route card, not its heading, the modal itself or a
  // surrounding navigation container. The live game can delegate clicks to a
  // bordered DIV rather than a native button. One vote counter per card is
  // required; this explicitly excludes the modal containing both routes.
  function routeVoteCounters(text) {
    // Both "0 votes" and "Votes: 0" appear in common responsive widgets.
    return Array.from(String(text||'').matchAll(/\b(?:\d+\s+votes?|votes?\s*[:=]?\s*\d+)\b/gi));
  }

  function routeCardFor(label,modal) {
    if(!label || !modal || !modal.contains(label))return null;
    let el=label;
    for(let i=0;el && el!==modal && i<9;i++,el=el.parentElement){
      if(!enabled(el) || el.tagName==='A' || el.closest?.('#dag-exp-auto-panel'))continue;
      const t=textOf(el);
      // A correct card must contain ONE known route title, never the entire
      // dialog (which contains multiple titles, Reset, Disable, etc.).
      const titleCount=ROUTE_TITLES.filter(name=>lower(t).includes(lower(name))).length;
      if(titleCount!==1 || t.length>500 ||
         /\b(?:back to|return to|leave group|close|disable automation)\b|←/i.test(t))continue;
      const count=routeVoteCounters(t).length;
      if(count>1)continue;
      const r=validRect(el),dialogRect=validRect(modal);
      if(!r || !dialogRect || r.height<22 ||
         r.width>dialogRect.width*1.03 || r.height>dialogRect.height*.96)continue;
      const cls=String(el.className||'');
      const cs=getComputedStyle(el);
      const semantic=el.matches('button,[role="button"],[data-route],[data-vote],[data-choice],[data-action],[onclick],[tabindex="0"]');
      const cardLike=/\b(?:route|passage|choice|option|card|vote)\b/i.test(cls) ||
        cs.cursor==='pointer' || (parseFloat(cs.borderTopWidth)>=1 && cs.borderTopStyle!=='none');
      // A vote counter plus click evidence is strong; without a counter,
      // demand an EXPLICIT semantic action instead of guessing a div.
      if((count===1 && (semantic || cardLike)) || semantic)return el;
    }
    return null;
  }

  // Prefer the game's own semantic route buttons when exactly two distinct
  // choices are visible. Future route names may not occur in ROUTE_TITLES.
  // Requiring BOTH vote-option and route-choice classes AND an individual vote
  // counter prevents the historical bug of selecting Disable, Close or a modal
  // container instead of an actual route.
  function verifiedNativeRouteButtons(modal){
    if(!modal)return [];
    const buttons=getElements('button.vote-option.route-choice',modal).filter(btn=>{
      if(!enabled(btn) || !validRect(btn) || inOurUI(btn))return false;
      const t=textOf(btn);
      return t.length>6 && t.length<500 && routeVoteCounters(t).length===1 &&
        !/\b(?:disable automation|leave group|return to lodge|back to lobby)\b/i.test(t);
    });
    if(buttons.length!==2 || buttons[0]===buttons[1])return [];
    const signatures=buttons.map(b=>lower(textOf(b)));
    if(signatures[0]===signatures[1])return [];
    return buttons.map((target,i)=>{
      const txt=lower(textOf(target));
      const known=ROUTE_TITLES.find(name=>txt.startsWith(lower(name))) ||
        ROUTE_TITLES.find(name=>txt.includes(lower(name)));
      const strong=Array.from(target.querySelectorAll('strong,b,h3,h4'))
        .map(x=>normalize(textOf(x)))
        .find(x=>x.length>2 && x.length<100 && !/\b\d+\s*votes?\b/i.test(x));
      const title=known || strong || `Verified route choice ${i+1}`;
      return {title,target,verifiedNative:true};
    });
  }

  function routeCandidates(modal){
    if(!modal)return [];
    const native=verifiedNativeRouteButtons(modal);
    if(native.length===2)return native;
    const known=ROUTE_TITLES;
    // The actual route title can be a plain DIV or SPAN. Earlier versions
    // looked only at headings/buttons and failed to identify the choice.
    const found=[];
    for(const name of known){
      for(const label of exactTextElements(name,modal)){
        const target=routeCardFor(label,modal);
        if(!target || found.some(x=>x.target===target))continue;
        found.push({title:name,target});
      }
    }
    return found;
  }

  // Read-only diagnostics for route votes; retain across navigation so the
  // cause is visible even if the 15s vote countdown expires. Never attempt
  // to click a route inferred solely from these samples.
  function voteProbe(modal) {
    const title=getElements('h1,h2,h3,h4').find(h=>
      /^which passage will you take\??$/i.test(textOf(h)) && textOf(h).length<=110);
    const root=modal || title?.closest('dialog[open],[role="dialog"]') || title?.parentElement?.parentElement || null;
    if(!root)return {at:new Date().toISOString(),headingPresent:!!title,rootFound:false};
    const rect=validRect(root);
    const children=getElements('h2,h3,h4,strong,button,span,div,[role="button"]',root);
    const marked=children.filter(el=>{
      const t=textOf(el);
      return t.length<180 && routeVoteCounters(t).length>0;
    }).slice(0,10);
    const candidates=routeCandidates(root);
    const titleAncestors=ROUTE_TITLES.map(name=>{
      const label=exactTextElements(name,root)[0];
      if(!label)return null;
      const ancestors=[];let node=label;
      for(let i=0;node && node!==root && i<5;i++,node=node.parentElement){
        const r=validRect(node),t=textOf(node);
        ancestors.push({tag:node.tagName,cls:short(String(node.className||''),90),
          text:short(t,180),voteCounters:routeVoteCounters(t).length,
          semantic:node.matches?.('button,[role="button"],[data-route],[data-vote],[data-choice],[data-action],[onclick],[tabindex="0"]')||false,
          cursor:getComputedStyle(node).cursor,
          size:r?{w:Math.round(r.width),h:Math.round(r.height)}:null});
      }
      return {name,ancestors};
    }).filter(Boolean);
    return {at:new Date().toISOString(),headingPresent:!!title,
      rootFound:!!modal,rootTag:root.tagName,
      rootClass:short(String(root.className||''),100),
      rootSize:rect?{w:Math.round(rect.width),h:Math.round(rect.height)}:null,
      voteMarkers:routeVoteCounters(textOf(root)).length,
      titleAncestors,
      knownTitles:ROUTE_TITLES
        .filter(name=>exactTextElements(name,root).length>0),
      verifiedCards:candidates.map(x=>({title:x.title,tag:x.target.tagName,
        cls:short(String(x.target.className||''),90)})),
      voteElements:marked.map(el=>({tag:el.tagName,
        cls:short(String(el.className||''),90),text:short(textOf(el),125),
        parentTag:el.parentElement?.tagName||null,
        parentClass:short(String(el.parentElement?.className||''),90)}))};
  }

  function saveVoteProbe(modal) {
    if(now()-lastVoteProbeAt<3500)return;
    lastVoteProbeAt=now();
    lastVoteProbe=voteProbe(modal);
    if(partyId)try{sessionStorage.setItem(`${NS}:vote-probe:${partyId}`,
      JSON.stringify(lastVoteProbe));}catch(_){}
  }

  // Rooms to take whenever offered, before the class order below (0.1.56.3, owner's choice).
  // In this order; the Ancient Vault since 0.1.56.6.
  const ROUTE_ALWAYS = [/\braid\b.*\bstorehouse\b/i, /\bopen\b.*\bancient vault\b/i];

  // When exactly these two are offered, vote for the one not voted for last time (0.1.56.4, owner's choice: more
  // variety in enemies and loot). Remembered in localStorage, so it carries over to the next run. The pick stays the
  // same for the whole vote, also after a page reload or a tie.
  const ROUTE_TURNS = ['The Root Tunnels','The Broken Watchroad'];
  const ROUTE_TURN_KEY = `${NS}:route-turn`;
  const ROUTE_TURN_SAME_VOTE_MS = 90000;
  let routeTurn = null;

  function alternateRoute(candidates, section, first) {
    if(candidates.length!==2 || !ROUTE_TURNS.every(n=>candidates.some(c=>c.title===n)))return null;
    try{routeTurn=safeJson(localStorage.getItem(ROUTE_TURN_KEY))||routeTurn;}catch(_){}
    const last=ROUTE_TURNS.includes(routeTurn?.name)?routeTurn:null;
    const sameVote=!!last && last.party===partyId &&
      (last.section===section || Math.abs(Date.now()-last.at)<ROUTE_TURN_SAME_VOTE_MS);
    const name=!last ? first : sameVote ? last.name : ROUTE_TURNS.find(n=>n!==last.name);
    return {name,target:candidates.find(c=>c.title===name).target,voted(){
      if(sameVote)return;
      routeTurn={name,party:partyId,section,at:Date.now()};
      try{localStorage.setItem(ROUTE_TURN_KEY,JSON.stringify(routeTurn));}catch(_){}
    }};
  }

  function chooseRoute(text) {
    if (!/which passage will you take\?/i.test(text)) return false;
    phase='Route voting';
    const modal=findDialog(/^which passage will you take\??$/i,'vote');
    if(!modal){saveVoteProbe(null);recordChoiceSnapshot(null,'vote');phase='Route voting · choice cards not detected';return false;}
    const role=currentClass();
    const options = RANGED_CLASSES.has(role) ?
      ['The Broken Watchroad','The Root Tunnels','The Guarded Lowroad','Break the Barricades','Hold the Beacons','Hunt the Raider Captain','Rescue the Dragon Egg Cart','The Scorched Crossing'] :
      ['The Root Tunnels','The Broken Watchroad','The Guarded Lowroad','Break the Barricades','Hold the Beacons','Hunt the Raider Captain','Rescue the Dragon Egg Cart','The Scorched Crossing'];
    const key=`${partyId}:${sectionKey(text)}:route`;
    const modalHeading=Array.from(modal.querySelectorAll('h1,h2,h3'))
      .some(el=>/which passage will you take\?/i.test(textOf(el)));
    if(!modalHeading){saveVoteProbe(modal);recordChoiceSnapshot(modal,'vote');phase='Route voting · modal heading unverified';return false;}
    const candidates=routeCandidates(modal);
    recordChoiceSnapshot(modal,'vote');
    if(candidates.length<2)saveVoteProbe(modal);
    // Safeguard: without two separately detected cards we cannot prove a
    // target is a route choice rather than a nested modal/button.
    if(candidates.length<2){
      phase=`Route voting · ${candidates.length} safe card(s) detected, need two`;
      return false;
    }
    for(const always of ROUTE_ALWAYS){
      const wanted=candidates.filter(c=>always.test(c.title));
      if(wanted.length===1)
        return actionOnce(wanted[0].target,`Route vote: ${wanted[0].title} (always)`,`${key}:always`,500);
    }
    const turn=alternateRoute(candidates,sectionKey(text),options[0]);
    if(turn){
      if(!actionOnce(turn.target,`Route vote: ${turn.name} (taking turns)`,`${key}:turn`,500))return false;
      turn.voted();
      return true;
    }
    for(const name of options){
      const verified=candidates.find(c=>c.title===name);
      if(verified && actionOnce(verified.target,`Route vote: ${name}`,`${key}:${name}`,500))return true;
      const exact=exactTextElements(name,modal);
      for(const label of exact){
        const target=routeCardFor(label,modal);
        if(!target || !candidates.some(c=>c.target===target))continue;
        if(actionOnce(target,`Route vote: ${name}`,`${key}:${name}`,500))return true;
      }
    }
    // Future route titles: click the first of exactly TWO independent native
    // game vote controls, not arbitrary text or the enclosing dialog.
    const native=candidates.filter(c=>c.verifiedNative);
    if(candidates.length===2 && native.length===2){
      // An unknown route may have a dangerous environmental effect. Only
      // prefer the other card when the risk is advertised explicitly by the
      // game; do not speculate about route rewards or hidden encounters.
      const burnsGround=c=>/the scorched crossing|marked ground burns|burns? for\s*\d+%/i.test(textOf(c.target));
      const nonBurning=native.filter(c=>!burnsGround(c));
      const selected=nonBurning.length===1 ? nonBurning[0] : native[0];
      if(actionOnce(selected.target,`Route vote: verified native ${selected.title}`,
        `${key}:native:${lower(selected.title)}`,500))return true;
    }
    phase='Route voting · verified options unavailable; waiting for game';
    return false;
  }

  function choosePower(text) {
    if (!/a stronger resolve/i.test(text)) return false;
    phase='Temporary power';
    const modal = findDialog(/^a stronger resolve$/i,'power');
    if(!modal){phase='Temporary power · choice cards not detected';return false;}
    const role=currentClass();
    const order=role==='Tank' ? ['Deep Reserves','Steadfast','Sharpened Instinct']
      : role==='Healer' ? ['Sharpened Instinct','Deep Reserves','Steadfast']
      : ['Sharpened Instinct','Deep Reserves','Steadfast'];
    const key=`${partyId}:${sectionKey(text)}:power`;
    recordChoiceSnapshot(modal,'power');
    // A previously selected best-priority card (manual click, or DOM
    // rerender) should be CONFIRMED, not clicked again and possibly toggled.
    const selected=selectedPowerName(modal);
    if(selected===order[0]){
      if(choiceTracking){choiceTracking.selectedName=selected;choiceTracking.attempts=1;}
      note(`Temporary power: ${selected} already selected; preparing confirmation`);
      return true;
    }
    for(const name of order) if(chooseCard(name,modal,'Temporary power',key)) {
      if(choiceTracking){choiceTracking.selectedName=name;choiceTracking.attempts=(choiceTracking.attempts||0)+1;}
      return true;
    }
    return false;
  }

  function handleLoot(text) {
    if (!/the spoils of battle/i.test(text)) return false;
    phase='Battle loot';
    const modal=findDialog(/^the spoils of battle$/i,'loot');
    if(!modal){phase='Battle loot · controls not detected';return false;}
    // Common materials are allocated automatically. Only click a clearly visible
    // "Need"/"Greed" control on contested loot, never a guessed item/card.
    // Do NOT call this a stall when no buttons exist; the game resolves common
    // loot on its own timer.
    recordChoiceSnapshot(modal,'loot');
    const need=buttonNamed('Need',modal) || buttonNamed('Roll need',modal);
    if (need) return actionOnce(need,'Rare loot: Need',`${partyId}:${sectionKey(text)}:loot:${short(textOf(modal),140)}`);
    const greed=buttonNamed('Greed',modal) || buttonNamed('Roll greed',modal);
    if (greed) return actionOnce(greed,'Rare loot: Greed',`${partyId}:${sectionKey(text)}:loot:${short(textOf(modal),140)}`);
    return false;
  }

  function isBattlePhase(text) {
    if(!/\bact now\b|\bskill used\b|\bchoose a skill\b/i.test(text))return false;
    // Text flattened from adjacent flex/grid nodes can yield "9sArcane Bolt"
    // without whitespace, defeating word-boundary checks. Prefer the actual
    // visible skill cards and player board over a fragile body-text regex.
    if(getElements('.skill, [data-skill]').some(el=>
      Object.values(SKILLS).flat().some(name=>lower(textOf(el)).includes(lower(name)))))return true;
    // Some layouts hide all skill cards during Silence. Require our own
    // live unit and a native action control before accepting that layout.
    if(/\b(?:act now|skill used)\b/i.test(text) &&
       getElements('.unit.you, .unit[data-self="true"], .unit[data-player="self"]').length &&
       (buttonNamed('Guard') || buttonNamed('End turn')))return true;
    return /arcane bolt|frost bind|radiant bolt|piercing shot|cleave|backstab|slash|chain bolt/i.test(text);
  }

  function sectionKey(text) {
    const sec=String(text).match(/\bsection\s*(\d+)\s*\/\s*(\d+)/i);
    const depth=String(text).match(/\bdepth\s*(\d+)/i);
    const num=sec ? `${sec[1]}/${sec[2]}` : depth ? depth[1] : latestSection;
    if(num) latestSection=num;
    return num || 'unknown';
  }

  function roundKey(text) {
    // Timer is never used to distinguish rounds; it changes every second.
    const root = document.querySelector('[data-round]');
    const dataRound = root?.getAttribute('data-round') || null;
    const act = text.match(/\b(?:ACT NOW|Skill used)\s*(\d{1,3})\b(?!\s*s\b)/i);
    return `${sectionKey(text)}:${dataRound||act?.[1]||getRoundBadge()||'?'}`;
  }

  function getRoundBadge(){
    const candidates=getElements('[class*="round"], [class*="turn"]');
    for(const c of candidates){
      if(/timer|countdown|seconds/i.test(String(c.className||'')))continue;
      const txt=textOf(c);
      if(/^\d{1,3}$/.test(txt) && validRect(c).width<120) return txt;
    }
    return '';
  }

  function findGrid() {
    // DOM-based 8x8 board detection: browser zoom (including 120%) changes
    // CSS pixels and responsive widths. No absolute max-width for tiles.
    // We require game units / legal move cells, not just an arbitrary 8x8 UI.
    const list=getElements('div,section,table');
    const results=[];
    for (const el of list) {
      const children=Array.from(el.children);
      if(children.length<48 || children.length>96)continue;
      const style=getComputedStyle(el);
      const cls=String(el.className||'');
      if(style.display!=='grid' && !/battle|formation|combat|board|grid/i.test(cls))continue;
      const child=children.filter(visible);
      if(child.length<48 || child.length<children.length*.85)continue;
      const rects=child.map(validRect);
      const sized=rects.filter(r=>r && r.width>=8 && r.height>=8);
      if(sized.length<48 || sized.length<child.length*.85)continue;
      const widths=sized.map(r=>r.width).sort((a,b)=>a-b);
      const heights=sized.map(r=>r.height).sort((a,b)=>a-b);
      const medW=widths[Math.floor(widths.length/2)];
      const medH=heights[Math.floor(heights.length/2)];
      const regular=sized.filter(r=>r.width>=medW*.65 && r.width<=medW*1.35 &&
        r.height>=medH*.65 && r.height<=medH*1.35);
      if(regular.length<child.length*.8)continue;
      const unitCount=child.filter(c=>c.matches?.('.unit') || c.querySelector?.('.unit')).length;
      const moveCount=child.filter(c=>c.matches?.('.move-target') || c.querySelector?.('.move-target')).length;
      if(unitCount+moveCount<1)continue;
      const boardHint=/battle|formation|combat|board|grid/i.test(cls);
      const score=(child.length===64?160:0)+(boardHint?100:0)+regular.length+unitCount*2+moveCount;
      results.push({el,cells:child,score});
    }
    results.sort((a,b)=>b.score-a.score);
    const match=results[0];
    if(!match)return null;
    let cells=match.cells;
    // Normal encounters may append a large boss overlay as the 65th child.
    // It is NOT a board tile. Without filtering, it becomes a fictitious
    // (8,0) enemy and corrupts both attack distances and route planning.
    // Require exactly 64 verified .cell nodes before deriving coordinates.
    const actualTiles=cells.filter(el=>el.matches?.('.cell'));
    if(actualTiles.length===64){
      cells=actualTiles;
      if(!isClownMode()){
        // Use explicit CSS grid areas when ALL 64 are unique and valid;
        // otherwise preserve the DOM order of the actual tile elements.
        const explicit=cells.map(el=>{
          const area=String(el.style?.gridArea||el.style?.getPropertyValue('grid-area')||'');
          const m=area.match(/^\s*(\d+)\s*\/\s*(\d+)(?:\s*\/.*)?\s*$/);
          if(!m)return null;
          const row=Number(m[1])-1,col=Number(m[2])-1;
          return row>=0&&row<8&&col>=0&&col<8?{el,row,col}:null;
        });
        if(explicit.every(Boolean) && new Set(explicit.map(x=>`${x.row},${x.col}`)).size===64){
          explicit.sort((a,b)=>a.row-b.row || a.col-b.col);
          cells=explicit.map(x=>x.el);
        }
      }
    }else if(!isClownMode() && cells.length!==64){
      // Refuse to invent coordinates on an unverified mixed board.
      return null;
    }
    if(isClownMode()){
      // The Clown layout contains 64 actual .cell tiles PLUS overlay nodes.
      // Never treat overlay children as board tiles or derive coordinates by
      // array index until all 64 CSS grid positions are independently verified.
      const tiles=cells.filter(el=>el.matches?.('.cell'));
      const addressed=tiles.map(el=>{
        const area=String(el.style?.gridArea||el.style?.getPropertyValue('grid-area')||'');
        const m=area.match(/^\s*(\d+)\s*\/\s*(\d+)(?:\s*\/.*)?\s*$/);
        if(!m)return null;
        const row=Number(m[1])-1,col=Number(m[2])-1;
        return {el,row,col};
      });
      if(addressed.length!==64 || addressed.some(x=>!x || x.row<0 || x.row>=8 || x.col<0 || x.col>=8))return null;
      const addresses=new Set(addressed.map(x=>`${x.row},${x.col}`));
      if(addresses.size!==64)return null;
      addressed.sort((a,b)=>a.row-b.row || a.col-b.col);
      cells=addressed.map(x=>x.el);
    }
    const firstRect=validRect(cells[0]);
    const rowY=firstRect?.top;
    let cols=0;
    if(rowY!==undefined){
      const tolerance=Math.max(3,Math.min(12,(firstRect.height||40)*.18));
      for(const c of cells){
        const r=validRect(c);
        if(!r || Math.abs(r.top-rowY)>tolerance)break;
        cols++;
      }
    }
    if(isClownMode())cols=8; // CSS grid-area positions already verified above.
    else if(cols<4 || cols>20)cols=8;
    return {el:match.el,cells,cols};
  }

  function captureGridProbe() {
    if(!partyId || now()-lastGridProbeAt<GRID_PROBE_INTERVAL_MS)return lastGridProbe;
    lastGridProbeAt=now();
    const roots=getElements('div,section,table,[role="grid"]').filter(el=>{
      const n=el.children.length;
      return n>=48 && n<=96;
    });
    const observed=roots.slice(0,35).map(el=>{
      const c=Array.from(el.children),r=validRect(el);
      const units=c.filter(x=>x.matches?.('.unit')||x.querySelector?.('.unit')).length;
      const moves=c.filter(x=>x.matches?.('.move-target')||x.querySelector?.('.move-target')).length;
      return {tag:el.tagName,cls:short(String(el.className||''),110),
        display:getComputedStyle(el).display,children:c.length,visibleChildren:c.filter(visible).length,
        units,moves,boardText:short(textOf(el),135),
        size:r?{w:Math.round(r.width),h:Math.round(r.height)}:null,
        score:(c.length===64?100:0)+units*3+moves*2};
    }).sort((a,b)=>b.score-a.score).slice(0,8);
    lastGridProbe={at:new Date().toISOString(),party:partyId,
      section:latestSection,round:roundKey(gameText()),candidates:observed,
      visibleSkillCards:getElements('.skill,[data-skill]').slice(0,8)
        .map(el=>({name:short(textOf(el),90),class:short(String(el.className||''),90)})),
      visibleDialogs:getElements('dialog[open],[role="dialog"]').slice(0,4)
        .map(el=>({tag:el.tagName,cls:short(String(el.className||''),85),text:short(textOf(el),170)}))};
    try{sessionStorage.setItem(`${NS}:grid-probe:${partyId}`,JSON.stringify(lastGridProbe));}catch(_){}
    return lastGridProbe;
  }

  function tileTeam(el) {
    const s=textOf(el);
    const classes=String(el.className||'')+' '+String(el.dataset?.team||'')+' '+String(el.dataset?.type||'');
    // Live battle: the PLAYER marker is on the nested unit, class="unit you".
    // Its rendered text may be only "Sploft Mage POISON 3", without "YOU".
    const unit=el.matches?.('.unit') ? el : el.querySelector?.('.unit');
    const unitClasses=String(unit?.className||'');
    if(el.matches?.('.unit.you, .you') || el.querySelector?.('.unit.you, [data-self="true"], [data-player="self"]') || /\bself\b/i.test(classes) || (/\bunit\b/.test(unitClasses) && /\byou\b/.test(unitClasses)) || /\bYOU\b/i.test(s)) return 'self';
    if(/\benemy\b|\bhostile\b/i.test(classes+' '+unitClasses))return 'enemy';
    if(/\bparty\b|\bally\b|\bfriendly\b/i.test(classes+' '+unitClasses))return 'ally';
    // Vault Guardian is an enemy even though its name is absent from the
    // ordinary Kobold/Orc/etc recognizer. It must never become an ally merely
    // because its trailing class is "Assassin".
    if(CAPTAIN_UNIT_MARKER.test(s)||WARD_UNIT_MARKER.test(s))return 'enemy';
    // Destroyable barricades are objectives, not friendly hunters or walls.
    // Only a real tile with an enemy/obstacle unit can be promoted to enemy.
    if((BARRICADE_UNIT_MARKER.test(s)||BARRICADE_OBJECT_MARKER.test(s)) &&
       (unit || /\benemy\b|\bobstacle\b/i.test(classes+' '+unitClasses)))return 'enemy';
    if(RECOGNIZED_ENEMY.test(s))return 'enemy';
    if(/companion|\b[A-Z][a-z]+\s+\b(?:Mage|Warrior|Healer|Archer|Assassin|Tank)\b/i.test(s))return 'ally';
    // Guild hunters may have usernames like EDO99 (uppercase + digits),
    // which the old proper-name-only fallback classified as 'unknown'.
    // That excluded them from Mend and healer pathfinding. Only a real
    // .unit with a single-token hunter name and a trailing class is eligible;
    // explicit enemy markup, known enemy names and enemy action tags win.
    const hunter=s.match(/^(?:\[[^\]\n]{1,16}\]\s*)?([A-Za-z][A-Za-z0-9_-]{1,31})\s+(?:Mage|Warrior|Healer|Archer|Assassin|Tank)\b/i);
    if(unit && hunter && !/\b(?:MOVE|HIT|SUPPORT|CONE|ROW)\b/.test(s))return 'ally';
    return 'unknown';
  }

  function borderGreen(el) {
    // The live game highlights the child .unit or its tile, depending on phase.
    const parts=[el,...Array.from(el.querySelectorAll?.('.unit, [class*="target"], [class*="highlight"]')||[]).slice(0,12)];
    for(const part of parts){
      if(/targetable|highlight|in-range|valid-target/i.test(String(part.className||'')))return true;
      const style=getComputedStyle(part);
      for(const v of [style.borderTopColor,style.outlineColor,style.boxShadow]){
        const m=String(v).match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
        if(!m)continue;
        const r=+m[1],g=+m[2],b=+m[3];
        if(g>=92 && g>r*1.2 && g>=b*.85)return true;
      }
    }
    return false;
  }

  function getHPPercent(el) {
    // Healing decisions MUST use evidence from the specific unit tile, never
    // the page-wide tooltip (which can belong to a different hovered player).
    // The game can render HP as a tooltip, data attributes, or a thin health
    // bar whose fill has a generic class, depending on its battle layout.
    if(!el)return null;
    const unit=el.matches?.('.unit')?el:el.querySelector?.('.unit');
    const scope=unit||el;
    const boundedFraction=(current,maximum)=>{
      if(current===null || current===undefined || maximum===null || maximum===undefined ||
         String(current).trim()==='' || String(maximum).trim()==='')return null;
      const hp=Number(String(current).replace(/,/g,''));
      const max=Number(String(maximum).replace(/,/g,''));
      return Number.isFinite(hp) && Number.isFinite(max) && max>0 && hp>=0 && hp<=max
        ? hp/max : null;
    };
    const fractionFromText=value=>{
      const text=String(value||'');
      // Require an explicit HP/health label to avoid confusing HP with
      // 92/100 energy, cooldown timers or buffs on a character card.
      const after=text.match(/(?:^|[^\d])([\d,]+)\s*\/\s*([\d,]+)\s*(?:HP|health)\b/i);
      const before=text.match(/\b(?:HP|health)\s*[:=]?\s*([\d,]+)\s*\/\s*([\d,]+)/i);
      const m=after||before;
      return m?boundedFraction(m[1],m[2]):null;
    };
    const nodes=[unit,el,...Array.from(scope.querySelectorAll?.(
      '[title],[aria-label],[data-tooltip],[data-tippy-content],[data-original-title],'+
      '[data-hp],[data-max-hp],[data-current-hp],[data-health-percent],'+
      '[data-hp-percent],[data-hp-text]')||[]).slice(0,36)].filter(Boolean);
    for(const node of [...new Set(nodes)]){
      const strings=['title','aria-label','data-tooltip','data-tippy-content',
        'data-original-title','data-hp-text'].map(k=>node.getAttribute?.(k));
      for(const value of strings){
        const parsed=fractionFromText(value);
        if(parsed!==null)return parsed;
      }
      for(const [hpKey,maxKey] of [
        ['data-hp','data-max-hp'],['data-current-hp','data-max-hp'],
        ['data-health','data-max-health'],['data-current-health','data-max-health']]){
        if(!node.hasAttribute?.(hpKey)||!node.hasAttribute?.(maxKey))continue;
        const parsed=boundedFraction(node.getAttribute(hpKey),node.getAttribute(maxKey));
        if(parsed!==null)return parsed;
      }
      for(const key of ['data-hp-percent','data-health-percent']){
        const raw=node.getAttribute?.(key);
        if(raw===null || raw===undefined)continue;
        const p=Number(String(raw).replace('%','').trim());
        if(Number.isFinite(p) && p>=0 && p<=100)return p/100;
      }
    }
    // Some game views expose the exact HP fraction in a small unit label.
    // Never scan the parent board, which contains many different players.
    const localText=String(scope.textContent||'');
    if(localText.length<=300){
      const parsed=fractionFromText(localText);
      if(parsed!==null)return parsed;
    }
    const bars=Array.from(scope.querySelectorAll?.(
      '[role="progressbar"],[class*="hp"],[class*="health"],'+
      '[class*="life-bar"],[data-hp-percent]')||[]).slice(0,36);
    // Read explicit fill elements before their full-width outer containers.
    bars.sort((a,b)=>Number(/(?:fill|inner|value)/i.test(String(b.className||'')))-
      Number(/(?:fill|inner|value)/i.test(String(a.className||''))));
    const percentage=value=>{
      const s=String(value||'').trim();
      if(!/^\d+(?:\.\d+)?%$/.test(s))return null;
      const p=parseFloat(s);
      return p>=0 && p<=100 ? p/100 : null;
    };
    for(const bar of bars){
      const aria=boundedFraction(bar.getAttribute?.('aria-valuenow'),bar.getAttribute?.('aria-valuemax'));
      if(aria!==null)return aria;
      // A named HP fill often carries "width: 92%" while its parent is 100%.
      const classes=String(bar.className||'').toLowerCase();
      if(/(?:fill|value|inner)/.test(classes)){
        const pct=percentage(bar.style?.width);
        if(pct!==null)return pct;
        const ir=bar.getBoundingClientRect?.(),pr=bar.parentElement?.getBoundingClientRect?.();
        if(ir && pr && pr.width>=10 && ir.width>=0 && ir.width<=pr.width+1 &&
           /(?:hp|health|life)/i.test(String(bar.parentElement?.className||'')+' '+classes))
          return Math.max(0,Math.min(1,ir.width/pr.width));
      }
      if(/(?:hp|health|life)/.test(classes) && /(?:bar|meter|progress)/.test(classes)){
        for(const child of Array.from(bar.children||[]).slice(0,4)){
          if(!/(?:fill|progress|value|inner|meter)/i.test(String(child.className||'')))continue;
          const pct=percentage(child.style?.width);
          if(pct!==null)return pct;
          const ir=child.getBoundingClientRect?.(),pr=bar.getBoundingClientRect?.();
          if(ir && pr && pr.width>=10 && ir.width>=0 && ir.width<=pr.width+1)
            return Math.max(0,Math.min(1,ir.width/pr.width));
        }
      }
    }
    // Unknown HP is NOT authorization to cast Mend on a healthy player.
    return null;
  }

  function verifiedPlayerName(cell) {
    if(!cell || cell.team!=='self')return null;
    const unit=cell.el.matches?.('.unit')?cell.el:cell.el.querySelector?.('.unit');
    if(!unit)return null;
    // Username followed by a class label, followed optionally by statuses.
    const t=normalize(textOf(unit)).replace(/^YOU\s+/i,'');
    const m=t.match(/^(.{2,65}?)\s+(?:Mage|Tank|Warrior|Archer|Healer|Assassin)\b/i);
    if(!m)return null;
    const name=normalize(m[1]);
    if(/\bcompanion\b/i.test(name) || RECOGNIZED_ENEMY.test(name) || CAPTAIN_UNIT_MARKER.test(name))return null;
    return name;
  }

  function lethalTile(el){
    return !!el && (el.matches?.('.danger.lethal-warning') ||
      !!el.querySelector?.('.danger.lethal-warning'));
  }

  // Incoming strike zones are yellow/orange on SOME game maps. Different
  // battle modes may use different CSS classes or pseudo-element overlays.
  // A warm color ALONE is NOT enough: the game also colors valid targets,
  // rewards and terrain amber. Require explicit strike semantics, or a generic
  // danger/warning marker paired with a warm filled background. Never infer
  // danger from borders, outlines, attack targeting or arbitrary text.
  const FORECAST_MARKER = /\b(?:telegraph(?:ed)?|incoming\s+(?:attack|damage|strike|aoe)|(?:attack|strike|impact|damage|aoe|hazard|danger)\s+(?:warning|forecast|indicator|zone|preview|marker)|warning\s+(?:tile|zone|cell)|warn\s+(?:tile|zone|cell)|targeted\s+ground)\b/i;
  const FORECAST_GENERIC = /\b(?:danger|warning|hazard|warn|alert)\b/i;
  function forecastAmberPaint(part){
    if(!part || !part.isConnected)return false;
    const warm=raw=>{
      for(const match of String(raw||'').matchAll(/rgba?\(\s*(\d{1,3})[,\s]+(\d{1,3})[,\s]+(\d{1,3})/gi)){
        const r=+match[1],g=+match[2],b=+match[3];
        if(r>=170 && g>=75 && b<=145 && r-b>=70 && g-b>=40 && r>=g*.90)return true;
      }
      return false;
    };
    const inspect=style=>style && warm(`${style.backgroundColor||''} ${style.backgroundImage||''}`);
    try {
      if(inspect(getComputedStyle(part)))return true;
      // The preview overlay is often painted in ::before or ::after.
      if(inspect(getComputedStyle(part,'::before')))return true;
      if(inspect(getComputedStyle(part,'::after')))return true;
    }catch(_){}
    return false;
  }
  function forecastTileSource(el){
    if(!el || lethalTile(el))return null; // Never change red Clown warnings.
    const parts=[el,...Array.from(el.children||[])];
    for(const part of parts){
      // A unit's status or a highlighted attack/flight button is not a
      // warning about the floor, even when its name includes 'danger'.
      if(part!==el && (part.matches?.('.unit,.move-target,.skill,[data-skill]') ||
          part.closest?.('.unit,.move-target,.skill,[data-skill]')))continue;
      const marker=[String(part.className||''),
        part.getAttribute?.('data-hazard')||'',part.getAttribute?.('data-warning')||'',
        part.getAttribute?.('data-danger')||'',part.getAttribute?.('data-telegraph')||'',
        part.getAttribute?.('data-aoe')||'',part.getAttribute?.('title')||'',
        part.getAttribute?.('aria-label')||''].join(' ').replace(/[-_]/g,' ');
      if(FORECAST_MARKER.test(marker))return `marked:${marker.slice(0,95)}`;
      if(FORECAST_GENERIC.test(marker) &&
          (forecastAmberPaint(part)||(part!==el && forecastAmberPaint(el))))
        return `amber-marked:${marker.slice(0,95)}`;
    }
    return null;
  }

  // A Clown boss is rendered across multiple .cell.enemy-cell.boss-occupied
  // squares, with a separate overlay instead of nine nested .unit elements.
  // Only accept an identified boss square, never an ordinary empty cell.
  function clownBossCell(cell){
    return isClownMode() && cell?.team==='enemy' && !!cell.el?.matches?.('.cell.enemy-cell.boss-occupied');
  }

  // Live protection mechanism: named Jack-in-the-Box objectives must be
  // destroyed BEFORE the immortal Clown becomes a useful attack target.
  // Read only living named enemies on the current board, never historical
  // combat logs (which can mention destroyed Jacks for the entire battle).
  function isClownJack(cell){
    return !!cell && cell.team==='enemy' &&
      /\bJack[\s-]*in[\s-]*the[\s-]*Box\b/i.test(String(cell.text||'')) &&
      (!Number.isFinite(cell.hp) || cell.hp>0);
  }
  function clownActiveJacks(grid){
    return isClownMode() && Array.isArray(grid?.enemies)
      ? grid.enemies.filter(isClownJack) : [];
  }
  function clownBossProtectedLive(cell){
    if(!isClownMode() || !cell?.el?.isConnected)return false;
    const board=cell.el.parentElement;
    if(!board)return false;
    return Array.from(board.children).some(el=>
      el.matches?.('.cell.enemy-cell') &&
      isClownJack({team:'enemy',text:textOf(el),hp:getHPPercent(el)}));
  }

  // A live Clown boss card can be visually superimposed over the grid's
  // .cell.enemy-cell.boss-occupied squares. Identify only the small on-board
  // card that the pointer actually hits at the square's centre.
  function clownVisibleBossCard(cell){
    const tile=cell?.el;
    if(!clownBossCell(cell) || !tile?.isConnected)return null;
    const rect=tile.getBoundingClientRect();
    if(!(rect.width>0 && rect.height>0))return null;
    const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
    if(x<0 || x>=innerWidth || y<0 || y>=innerHeight)return null;
    const hit=document.elementFromPoint(x,y);
    if(!hit || tile===hit || tile.contains(hit))return null;
    const board=tile.parentElement;
    if(!board || !board.contains(hit))return null;
    for(let candidate=hit,steps=0;candidate && candidate!==board && steps<8;
        steps++,candidate=candidate.parentElement){
      const content=normalize(candidate.innerText||candidate.textContent||'');
      if(!/\bthe clown\b/i.test(content) ||
         !(/\bimmortal\b/i.test(content) || /boss|clown/i.test(String(candidate.className||''))))continue;
      const box=candidate.getBoundingClientRect();
      if(!(box.width>=rect.width*.8 && box.width<=rect.width*4.6 &&
           box.height>=rect.height*.7 && box.height<=rect.height*4.6))continue;
      if(x<box.left || x>box.right || y<box.top || y>box.bottom)continue;
      return candidate;
    }
    return null;
  }

  // The live game's attack highlight can sit on the boss card, not the
  // underlying 3x3 footprint. A portrait without a current highlight is
  // NOT sufficient to submit an attack.
  function clownBossTargetable(cell,skill){
    if(!clownBossCell(cell) || !ATTACK_SKILLS.has(skill) ||
       !cell.el?.isConnected || lethalTile(cell.el))return false;
    if(clownBossProtectedLive(cell))return false; // Invulnerable while a Jack is alive.
    if(borderGreen(cell.el))return true;
    // A skill must actually be selected before trusting the overlay border;
    // this is Clown-only and never weakens ordinary expedition target gates.
    if(selectedSkillName(gameText())!==skill)return false;
    const card=clownVisibleBossCard(cell);
    return !!card && borderGreen(card);
  }

  // A .click() on a covered .cell does not match the element a player clicks.
  // Use a verified Clown card surface when it intercepts the footprint;
  // otherwise keep the original .cell as the target.
  function clownVisibleAttackSurface(cell,skill){
    const tile=cell?.el;
    if(!clownBossTargetable(cell,skill))return {el:tile,surface:'tile'};
    const card=clownVisibleBossCard(cell);
    return card ? {el:card,surface:'visible-boss-card'} : {el:tile,surface:'tile'};
  }

  // End-of-run Champions can use a separate portrait/card covering a multi-tile
  // footprint, with no nested .unit in the enemy cells. The event heading or
  // historical battle log is NOT evidence of an attackable on-board boss.
  function normalFinalSection(text=null) {
    const match=sectionKey(typeof text==='string'?text:gameText()).match(/^(\d+)\/(\d+)$/);
    return !!match && Number(match[1])===Number(match[2]) &&
      [10,13].includes(Number(match[2]));
  }

  // Four cells must form a COMPLETE, edge-adjacent 2x2 rectangle. Image
  // dimensions alone are not proof of an enemy or of attack legality.
  function exactBoss2x2(cells){
    if(!Array.isArray(cells) || cells.length!==4)return false;
    const rows=[...new Set(cells.map(c=>c.row))].sort((a,b)=>a-b);
    const cols=[...new Set(cells.map(c=>c.col))].sort((a,b)=>a-b);
    return rows.length===2 && cols.length===2 && rows[1]===rows[0]+1 &&
      cols[1]===cols[0]+1 && new Set(cells.map(c=>`${c.row},${c.col}`)).size===4;
  }

  function onBoardBossLabel(card){
    const raw=short(textOf(card),110);
    const known=FINAL_CHAMPION_NAMES.find(n=>lower(raw).includes(lower(n)));
    if(known)return known;
    // Only a label INSIDE the card is displayed. It is not an identity gate.
    const heading=Array.from(card.querySelectorAll?.('h2,h3,h4,strong,[class*="boss-name"],[class*="boss-title"]')||[])
      .map(el=>short(textOf(el),70)).find(t=>t.length>=3 && t.length<=70 &&
        !/^(?:hit|attack|target|hp|close|cancel)$/i.test(t));
    return heading || raw.replace(/^HIT\s+/i,'').replace(/\s+(?:Mage|Tank|Warrior|Healer|Assassin|Archer)\b.*$/i,'').slice(0,70) || 'Boss';
  }

  // ---- Bosses of 2x2 and 3x3 tiles (0.1.56.7) ----
  // The game draws a large enemy as one button.unit.boss-unit on top of the board, with its place and size in the inline
  // style (grid-row: 1 / span 3); a side is 2 or 3 tiles (footprint() in hunt.js). The tiles below are empty
  // .cell.enemy-cell.boss-occupied. The egg cart is drawn the same way with .objective-neutral and is no target.
  function nativeBossFootprints(board,cells){
    const at=new Map(cells.map(c=>[`${c.row},${c.col}`,c]));
    const line=value=>String(value||'').match(/^\s*(\d+)\s*\/\s*span\s+([23])\s*$/);
    const found=[];
    for(const card of board.querySelectorAll('.unit.boss-unit:not(.dead):not(.objective-neutral)')){
      const row=line(card.style?.gridRow),col=line(card.style?.gridColumn);
      if(!row || !col || row[2]!==col[2])continue;
      const size=Number(row[2]),marked=[];
      for(let r=0;r<size;r++)for(let c=0;c<size;c++)marked.push(at.get(`${Number(row[1])-1+r},${Number(col[1])-1+c}`));
      // Every tile must be on the board, hostile and empty: never the player, an ally or an ordinary unit.
      if(marked.some(c=>!c || !c.el.matches('.enemy-cell,.boss-occupied') || c.team==='self' || c.team==='ally' ||
        c.el.querySelector('.unit')))continue;
      found.push({card,marked,size,name:short(textOf(card.querySelector('.unit-name')),70)||onBoardBossLabel(card)});
    }
    return found;
  }

  function markBossTiles(marked,card,name,bossKey,verified){
    for(const c of marked){
      c.team='enemy';
      c.isFinalChampion=true;
      c.bossGeometryVerified=verified;
      c.bossCard=card;
      c.bossName=name;
      c.bossKey=bossKey;
      c.text=name;
    }
  }

  function locateFinalChampionFootprint(grid,info){
    if(isClownMode() || !grid?.el)return [];
    const cells=info.filter(c=>c.el?.matches?.('.cell'));
    if(cells.length!==64)return [];
    const native=nativeBossFootprints(grid.el,cells);
    if(native.length){
      for(const b of native)markBossTiles(b.marked,b.card,b.name,
        `${b.size}x${b.size}:${b.marked[0].row},${b.marked[0].col}`,true);
      return native.flatMap(b=>b.marked);
    }
    const sample=validRect(cells[0].el);
    if(!sample)return [];
    const board=grid.el;
    const final=normalFinalSection();
    const nativeHostile=cell=>
      !!cell?.el?.matches?.('.cell.enemy-cell,.cell.boss-occupied') || cell?.team==='enemy';
    const bareHostile=cells.filter(c=>nativeHostile(c) && c.team!=='self' && c.team!=='ally' &&
      !c.el.matches?.('.unit') && !c.el.querySelector?.('.unit'));
    // A normal battle with no footprint doesn't need costly portrait checks.
    if(bareHostile.length<4 && !final)return [];
    const candidates=Array.from(board.querySelectorAll('div,button,section'))
      .filter(el=>el!==board && !el.matches?.('.cell') &&
        !el.querySelector?.('.cell') && !!el.querySelector?.('img'))
      .map(el=>({el,rect:validRect(el)}))
      .filter(x=>x.rect && x.rect.width>=sample.width*.75 &&
        x.rect.width<=sample.width*4.9 && x.rect.height>=sample.height*.7 &&
        x.rect.height<=sample.height*4.9)
      .sort((a,b)=>a.rect.width*a.rect.height-b.rect.width*b.rect.height);
    const footprintFor=box=>cells.filter(c=>{
      // A boss must NEVER replace a living .unit, the player, or an ally.
      if(!nativeHostile(c) || c.team==='self' || c.team==='ally' ||
         c.el.matches?.('.unit') || c.el.querySelector?.('.unit'))return false;
      const r=validRect(c.el);
      if(!r)return false;
      const w=Math.max(0,Math.min(r.right,box.right)-Math.max(r.left,box.left));
      const h=Math.max(0,Math.min(r.bottom,box.bottom)-Math.max(r.top,box.top));
      return w*h/(r.width*r.height)>=.30;
    });
    // Every unknown-name boss must be geometrically proven to occupy precisely
    // four distinct native enemy squares forming a 2x2. Refuse ambiguity.
    const geometry=candidates.map(x=>({...x,marked:footprintFor(x.rect)}))
      .filter(x=>exactBoss2x2(x.marked));
    const groups=new Set(geometry.map(x=>x.marked.map(c=>`${c.row},${c.col}`).sort().join('|')));
    let chosen=groups.size===1?geometry[0]:null;
    let isGeometry=!!chosen;
    // Preserve the v0.1.51 named-card fallback in FINAL sections ONLY; its
    // original 1..9 marked squares still require a current server target mark.
    if(!chosen && final){
      const named=candidates.map(x=>({...x,
        name:FINAL_CHAMPION_NAMES.find(n=>lower(textOf(x.el)).includes(lower(n)))||null,
        marked:footprintFor(x.rect)})).filter(x=>x.name && x.marked.length>=1 && x.marked.length<=9);
      if(named.length && new Set(named.map(x=>x.name)).size===1)chosen=named[0];
    }
    if(!chosen)return [];
    const {el:card,marked}=chosen;
    const name=chosen.name || onBoardBossLabel(card);
    const topRow=Math.min(...marked.map(c=>c.row));
    const leftCol=Math.min(...marked.map(c=>c.col));
    const bossKey=`${isGeometry?'2x2':'named'}:${topRow},${leftCol}`;
    markBossTiles(marked,card,name,bossKey,isGeometry);
    return marked;
  }

  function normalFinalChampionCell(cell){
    return !isClownMode() && !!cell?.isFinalChampion &&
      (cell?.bossGeometryVerified===true || FINAL_CHAMPION_NAMES.includes(cell?.bossName)) &&
      !!cell?.bossCard?.isConnected && !!cell?.el?.isConnected;
  }

  function normalFinalChampionTargetable(cell,skill){
    if(!normalFinalChampionCell(cell) || !ATTACK_SKILLS.has(skill) ||
       selectedSkillName(gameText())!==skill)return false;
    // The server's CURRENT skill highlight is mandatory: visible portrait or
    // Manhattan distance alone cannot authorize an attack click.
    return !!(borderGreen(cell.el) || borderGreen(cell.bossCard) ||
      cell.el.matches?.('.targetable,.valid-target,.attack-target,[data-targetable="true"]') ||
      cell.bossCard.matches?.('.targetable,.valid-target,.attack-target,[data-targetable="true"]'));
  }

  function gridState(){
    const grid=findGrid();
    if(!grid)return null;
    const {cells,cols}=grid;
    const info=cells.map((el,i)=>({el,i,row:Math.floor(i/cols),col:i%cols,
      lethal:lethalTile(el),forecast:forecastTileSource(el),team:tileTeam(el),text:short(textOf(el),110),
      hp:getHPPercent(el),green:borderGreen(el)}));
    locateFinalChampionFootprint(grid,info);
    let self=info.find(c=>c.team==='self');
let selfSource=self?'game-player-marker':null;
    if(!self && rememberedPlayerName){
      // A race during re-render sometimes strips .unit.you from the PLAYER.
      // Recover only from an exact username+role match on a real unit, and
      // only when exactly one such card exists. Never infer from NPC icons.
      const matcher=new RegExp('^'+rememberedPlayerName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+
        '\\s+(?:Mage|Tank|Warrior|Archer|Healer|Assassin)\\b','i');
      const matches=info.filter(c=>c.team!=='enemy' && c.el.querySelector?.('.unit') &&
        matcher.test(normalize(c.text).replace(/^YOU\s+/i,'')) && !/\bcompanion\b/i.test(c.text));
      if(matches.length===1){
        self=matches[0];self.team='self';selfSource='verified-name-fallback';
      }
    }
    if(self){
      if(missingSelfSince && playerAbsenceNoted && partyId){
        const absence=Math.max(0,Math.floor((now()-missingSelfSince)/1000));
        missingSelfSince=0; // clear before logging; diagnostics may read the board
        playerAbsenceNoted=false;
        lastPlayerReturnAt=now();
        note(`Player marker restored after ${absence}s · normal combat resumes`);
      }else{
        missingSelfSince=0;
        playerAbsenceNoted=false;
      }
      if(selfSource==='game-player-marker'){
        const name=verifiedPlayerName(self);
        if(name && name!==rememberedPlayerName){
          rememberedPlayerName=name;
          if(partyId)try{sessionStorage.setItem(playerNameKey(partyId),name);}catch(_){}
        }
      }
    }else{
      if(!missingSelfSince)missingSelfSince=now();
      // Combat tiles often re-render for a few hundred milliseconds. Do not
      // emit a false KO/revival event for every brief DOM disappearance.
      if(!playerAbsenceNoted && partyId && now()-missingSelfSince>=1500){
        playerAbsenceNoted=true;
        note('Player missing from verified board · waiting for revival or player marker restoration; no combat or stall reload');
      }
    }
    const state={...grid,info,self,selfSource,enemies:info.filter(c=>c.team==='enemy'),
      allies:info.filter(c=>c.team==='ally')};
    markClearFirst(state);
    return state;
  }

  const dist=(a,b)=>Math.abs(a.row-b.row)+Math.abs(a.col-b.col);

  // ---- Clear first (0.1.56.2) ----
  // gridState() sets grid.clearFirst; barricadeObjective() and specialBossObjective() then report no objective, so the
  // ordinary combat rules run. movementGrid() gives those rules a board without the objective, which stays in
  // .threats as something to keep away from.
  const CLEAR_FIRST_MIN_SECONDS = 300;
  const CLEAR_FIRST_ORDER = ['Archer','Healer','Mage','Assassin','Warrior','Tank'];
  let clearingNow = false;
  let clearFirstNoted = '';

  function isObjectiveCell(c) {
    return !!c && (isBarricadeCell(c) || normalFinalChampionCell(c) || c.missionBoss===true);
  }

  function clearingFoes(grid) {
    return (grid?.enemies||[]).filter(c=>!isObjectiveCell(c) &&
      (!Number.isFinite(c.hp) || c.hp>0) && !/\bobstacle\b/i.test(c.text) &&
      (c.el?.matches?.('.unit') || !!c.el?.querySelector?.('.unit:not(.dead):not(.objective-neutral)')));
  }

  function runSecondsLeft() {
    const clock=document.getElementById('battleRunClock');
    const m=clock && !clock.hidden && String(clock.textContent||'').match(/(\d+):(\d{2})/);
    return m ? Number(m[1])*60+Number(m[2]) : null;
  }

  function markClearFirst(grid) {
    grid.clearFirst=false;clearingNow=false;
    if(!grid.self || !grid.enemies.length || isClownMode())return;
    const named=grid.enemies.filter(c=>CAPTAIN_UNIT_MARKER.test(c.text) || WARD_UNIT_MARKER.test(c.text) ||
      FINAL_CHAMPION_MARKER.test(c.text));
    if(named.length){
      const text=gameText();
      const captain=CAPTAIN_MISSION_MARKER.test(text),ward=WARD_MISSION_MARKER.test(text),final=normalFinalSection(text);
      for(const c of named)c.missionBoss=captain && CAPTAIN_UNIT_MARKER.test(c.text) ||
        ward && WARD_UNIT_MARKER.test(c.text) || final && FINAL_CHAMPION_MARKER.test(c.text);
    }
    if(!grid.enemies.some(isObjectiveCell))return;
    const left=runSecondsLeft();
    if(left!==null && left<CLEAR_FIRST_MIN_SECONDS)return;
    // No currentClass() here: it reads the grid itself.
    const role=(grid.self.text.match(/\b(Mage|Tank|Warrior|Archer|Healer|Assassin)\b/i)||[])[1]||rememberedClass||'';
    const range=RANGED_CLASSES.has(role.charAt(0).toUpperCase()+role.slice(1).toLowerCase())?3:1;
    grid.clearFirst=clearingNow=clearingFoes(grid).some(e=>Number.isFinite(pathToAttackRange(grid,grid.self,e,range)));
  }

  function movementGrid(grid) {
    if(!grid?.clearFirst || grid.threats)return grid;
    return {...grid,enemies:clearingFoes(grid),threats:grid.enemies.filter(c=>!isBarricadeCell(c))};
  }

  // Only on the board pickMove() makes for ranged classes (offBoss).
  function besideBoss(grid,cell) {
    return !!grid?.offBoss && !!grid.threats?.some(e=>isObjectiveCell(e) && dist(cell,e)===1);
  }

  function noteClearFirst(grid) {
    const state=`${rememberedSection}:${grid.clearFirst}`;
    if(state===clearFirstNoted || !grid.clearFirst && !clearFirstNoted.endsWith('true'))return;
    clearFirstNoted=state;
    note(grid.clearFirst ? `Clear first: ${clearingFoes(grid).length} ordinary enemies before the objective` :
      'Clear first: over, objective next');
  }

  function captainObjective(grid,text) {
    const mission=CAPTAIN_MISSION_MARKER.test(String(text||''));
    const boss=mission && grid?.enemies?.find(c=>CAPTAIN_UNIT_MARKER.test(c.text));
    return {type:'raider-captain',active:!!boss,missionVisible:mission,
      verifiedTarget:!!boss,target:boss||null,
      position:boss?{row:boss.row,col:boss.col}:null};
  }

  function wardObjective(grid,text) {
    const mission=WARD_MISSION_MARKER.test(String(text||''));
    const boss=mission && grid?.enemies?.find(c=>WARD_UNIT_MARKER.test(c.text));
    return {type:'ward-keeper',active:!!boss,missionVisible:mission,
      verifiedTarget:!!boss,target:boss||null,
      position:boss?{row:boss.row,col:boss.col}:null};
  }

  function isBarricadeCell(c) {
    if(!c || c.team!=='enemy' || !c.el?.isConnected)return false;
    if(!BARRICADE_UNIT_MARKER.test(c.text) && !BARRICADE_OBJECT_MARKER.test(c.text))return false;
    if(Number.isFinite(c.hp) && c.hp<=0)return false;
    if(/\b(?:destroyed|defeated|dead)\b/i.test(c.text) ||
       c.el.matches?.('.dead,.destroyed,[data-dead="1"]') ||
       c.el.querySelector?.('.unit.dead,.unit.destroyed,[data-dead="1"]'))return false;
    // A labeled tile alone is insufficient: require the game's enemy
    // classification plus an actual unit/obstacle DOM anchor.
    return !!(c.el.matches?.('.unit,.obstacle,[data-type="obstacle"]') ||
      c.el.querySelector?.('.unit,.obstacle,[data-type="obstacle"]') ||
      c.el.matches?.('.enemy-cell') || c.el.querySelector?.('[data-objective="barricade"]'));
  }

  function barricadeObjective(grid) {
    const targets=(grid?.enemies||[]).filter(isBarricadeCell);
    if(!grid?.self || grid.clearFirst || !targets.length)return {type:'reinforced-barricades',active:false,targets:[]};
    const range=RANGED_CLASSES.has(currentClass())?3:1;
    // Nearest REACHABLE objective, not the last mob struck or the largest pack.
    const ranked=[...targets].sort((a,b)=>{
      const sa=pathToAttackRange(grid,grid.self,a,range);
      const sb=pathToAttackRange(grid,grid.self,b,range);
      return (Number.isFinite(sa)?sa:99)-(Number.isFinite(sb)?sb:99) ||
        dist(grid.self,a)-dist(grid.self,b) || a.i-b.i;
    });
    return {type:'reinforced-barricades',active:true,verifiedTarget:true,
      target:ranked[0],targets:ranked,
      position:{row:ranked[0].row,col:ranked[0].col}};
  }

  function barricadeDebug(grid){
    const o=barricadeObjective(grid);
    return {active:o.active,targets:(o.targets||[]).map(t=>({row:t.row,col:t.col,
      name:short(t.text,75),distance:grid?.self?dist(grid.self,t):null})),
      nearest:o.target?{row:o.target.row,col:o.target.col}:null};
  }

  function pickBarricadeMove(grid,afterAttack=false,forcePursuit=false){
    const objective=barricadeObjective(grid);
    if(!objective.active)return null;
    // Re-use legal, hazard-safe boss pursuit; never chase a healer or an
    // AoE pack while objective barricades remain. Attack range is class-aware.
    // Multiple barricades are evaluated together for distance/pathfinding.
    if(afterAttack)return null; // Preserve the attack position for the next turn.
    return pickCaptainMove(grid,false,{...objective,footprint:objective.targets},forcePursuit);
  }

  function specialBossObjective(grid,text) {
    if(grid?.clearFirst)return null;
    // Any CURRENT 2x2 or 3x3 boss is an objective even if the game changes its name
    // or encounters it before the final section. Named conventional units
    // retain their v0.1.51 final-section restriction.
    if(!isClownMode() && grid?.self){
      const footprint=grid.enemies.filter(c=>normalFinalChampionCell(c) ||
        (normalFinalSection(text) && FINAL_CHAMPION_MARKER.test(c.text) &&
         c.el?.querySelector?.('.unit')));
      if(footprint.length){
        const target=[...footprint].sort((a,b)=>dist(grid.self,a)-dist(grid.self,b) || a.i-b.i)[0];
        const name=target.bossName || FINAL_CHAMPION_NAMES.find(n=>
          lower(target.text).includes(lower(n))) || 'Boss';
        return {type:'final-champion',name,active:true,verifiedTarget:true,
          target,footprint,position:{row:target.row,col:target.col}};
      }
    }
    // An actual named unit MUST be on the current 8x8 board. A mission
    // banner by itself is not evidence that a target remains alive.
    const ward=wardObjective(grid,text);
    if(ward.active)return ward;
    const captain=captainObjective(grid,text);
    return captain.active?captain:null;
  }

  function combatObjective(grid,text) {
    if(grid?.clearFirst)return {type:'clear-first',active:true,foes:clearingFoes(grid).length};
    return barricadeObjective(grid).active ? barricadeObjective(grid) :
      specialBossObjective(grid,text) || eggCartObjective(grid,text);
  }

  // Special battle objective. The progress/banner comes from the current
  // battle UI, NOT from a saved expedition choice or a prior run.
  // Cart geometry is inferred only from an identified cart tile; an unknown
  // anchor retains normal movement instead of guessing where the cart is.
  function eggCartObjective(grid,text) {
    const source=String(text||'');
    let active=CART_OBJECTIVE_MARKER.test(source) &&
      !/dragon egg cart (?:destroyed|lost)|cart has been destroyed/i.test(source);
    const turn=source.match(/\b([0-5])\s*\/\s*5\s*turns\b/i);
    const hp=source.match(/\bcart\s*hp\s*:\s*([\d, .]+)\s*\/\s*([\d, .]+)/i);
    if(turn && Number(turn[1])>=5) active=false;
    if(hp && Number(hp[1].replace(/[, ]/g,''))<=0) active=false;
    const result={type:'dragon-egg-cart',active,turns:turn?Number(turn[1]):null,
      turnsNeeded:5, hp:hp?Number(hp[1].replace(/[, ]/g,'')):null,
      maxHp:hp?Number(hp[2].replace(/[, ]/g,'')):null,
      anchor:null,cells:[],verifiedAnchor:false};
    if(!active || !grid?.info?.length)return result;
    const anchor=grid.info.find(c=>CART_NAME_MARKER.test(c.text) ||
      /(?:egg[-_ ]?cart|dragon[-_ ]?cart)/i.test(String(c.el?.className||'')) ||
      !!c.el?.querySelector?.('[class*="egg-cart"], [class*="egg_cart"], [data-objective="dragon-egg-cart"]'));
    if(!anchor)return result;
    result.anchor={row:anchor.row,col:anchor.col};
    result.verifiedAnchor=true;
    const rows=Math.ceil(grid.info.length/grid.cols);
    // The game describes a fragile 2x2 cart. Compute the 2x2 footprint from
    // the observed top-left tile, never based on an assumed fixed map position.
    for(let dr=0;dr<2;dr++)for(let dc=0;dc<2;dc++) {
      if(anchor.row+dr<rows && anchor.col+dc<grid.cols)
        result.cells.push({row:anchor.row+dr,col:anchor.col+dc});
    }
    return result;
  }

  function cartDistance(objective,unit) {
    if(!unit || !objective?.cells?.length)return Infinity;
    return Math.min(...objective.cells.map(c=>dist(c,unit)));
  }

  function cartThreat(objective,enemy) {
    if(!objective?.active || !objective.cells.length || !enemy)return {threat:false,distance:null};
    const d=cartDistance(objective,enemy);
    const role=ENEMY_ROLE_ORDER[enemyRank(enemy)]||'Unknown';
    const radius=(role==='Archer'||role==='Mage')?CART_THREAT_RADIUS_RANGED:CART_THREAT_RADIUS_MELEE;
    return {threat:d<=radius,distance:d,assumedThreatRadius:radius};
  }

  // Use only the player's unit, never an ally's or enemy's status. INTERRUPT
  // is an observed status; it is NOT by itself proof that all skills are blocked.
  function playerConditionState(grid) {
    const cell=grid?.self;
    const own='.unit.you, .unit[data-self="true"], .unit[data-player="self"]';
    const unit=cell?.el?.matches?.(own)?cell.el:cell?.el?.querySelector?.(own) ||
      (grid?.selfSource==='verified-name-fallback'?cell?.el?.querySelector?.('.unit'):null);
    const parts=[unit?.innerText||unit?.textContent||cell?.text||''];
    const markers='[title],[aria-label],[data-status],[data-effect],[class*="status"],[class*="debuff"],[class*="effect"]';
    if(unit)for(const node of [unit,...Array.from(unit.querySelectorAll?.(markers)||[]).slice(0,24)]) {
      if(node!==unit && (node.hidden || node.getAttribute('aria-hidden')==='true'))continue;
      parts.push(String(node.className||''),node.getAttribute('title')||'',
        node.getAttribute('aria-label')||'',node.getAttribute('data-status')||'',node.getAttribute('data-effect')||'');
    }
    // Never use the battle feed, an opponent's attack label, or immunity as an active effect.
    const raw=normalize(parts.join(' ').replace(/[-_]/g,' ')
      .replace(/\b(?:immune to|resist(?:ant to|ed)?|no longer|not|cannot be|cleansed|removed)\s+(?:silenc(?:e|ed)|interrupt(?:ed)?)\b/gi,' ')
      .replace(/\b(?:silenc(?:e|ed)|interrupt(?:ed)?)\s*(?:immun(?:e|ity)|resist(?:ance)?|expired|ended|removed|cleansed|0\b)\b/gi,' '));
    const statusPatterns=[['INTERRUPT',/\binterrupt(?:ed)?\b/i],['STUN',/\bstun(?:ned)?\b/i],
      ['SILENCE',/\bsilenc(?:e|ed)\b/i],['POISON',/\bpoison\b/i],
      ['BURN',/\bburn\b/i],['ROOT',/\broot(?:ed)?\b/i],['BLEED',/\bbleed(?:ing)?\b/i]];
    return {statuses:statusPatterns.filter(([,rx])=>rx.test(raw)).map(([name])=>name),
      raw:short(raw,180),playerUnitFound:!!unit};
  }

  function skillReadinessState(grid,player=playerConditionState(grid)) {
    const cards=getElements('.skill, [data-skill]').slice(0,12).map(el=>{
      const label=textOf(el);
      const blockReason=/\bused this round\b/i.test(label)?'used-this-round':
        /\bnext round\b/i.test(label)?'next-round':
        /\bready in \d+ rounds?\b/i.test(label)?'cooldown':
        /this battle has ended/i.test(label)?'battle-ended':
        /insufficient energy/i.test(label)?'insufficient-energy':
        /\b(?:silenced|interrupted)\b/i.test(label)?'control-blocked':
        /\b(?:blocked|locked)\b/i.test(label)?'locked-or-blocked':
        !enabled(el)?'disabled-dom':null;
      return {text:short(label,100),enabled:enabled(el),reason:blockReason,
        disabledAttribute:!!el.disabled||el.getAttribute('aria-disabled')==='true'};
    });
    const usable=cards.filter(c=>!c.reason).length;
    let classification = !cards.length?'skill-cards-unavailable':
      cards.some(c=>c.reason==='used-this-round')?'skill-already-used':
      usable?'some-skills-available':
      player.statuses.some(x=>['INTERRUPT','STUN','SILENCE'].includes(x))?
        'all-skills-unavailable-with-control-status-visible-cause-unverified':
        'all-skills-unavailable-no-control-status-visible';
    return {player,cards,usable,classification};
  }
  function earlyGuardReason(grid) {
    const player=playerConditionState(grid);
    if(!player.playerUnitFound)return null;
    if(player.statuses.includes('SILENCE'))return 'Silence';
    if(!player.statuses.includes('INTERRUPT'))return null;
    // Expedition logs show INTERRUPT on Mage and Healer with all cards disabled.
    // The word alone can also appear while a skill is still usable.
    const state=skillReadinessState(grid,player);
    return state.cards.length && !state.usable &&
      state.cards.every(c=>c.reason!=='used-this-round' && c.reason!=='battle-ended') &&
      state.cards.some(c=>c.disabledAttribute || ['disabled-dom','locked-or-blocked','control-blocked'].includes(c.reason))
      ? 'Interrupt - skills blocked' : null;
  }

  function roundUsed(text) {
    // Read current skill cards FIRST, and the current "YOUR SKILL" HUD second.
    // A stale toast / battle log must never mark a new turn as already used.
    const cards=getElements('.skill, [data-skill]');
    const relevant=cards.filter(el=>Object.values(SKILLS).flat().some(name=>
      lower(textOf(el))===lower(name)||lower(textOf(el)).startsWith(lower(name)+' ')));
    if(relevant.some(el=>/used this round/i.test(textOf(el))))return true;
    const heads=getElements('[class*="your-skill"], [class*="skill-status"], [class*="skill-summary"], [class*="player-status"]');
    if(heads.some(el=>/\bused:\s*(?:guard|arcane bolt|frost bind|chain bolt|slash|cleave|piercing shot|radiant bolt|backstab|mend|shield guard|armor break|execute|taunt|mark prey|purify|pinning arrow|whirlwind|smoke step|rescue)\b/i.test(textOf(el))))return true;
    // The live header explicitly says "YOUR SKILL / Used: Guard" after Guard.
    // Don't treat an old toast as current if available cards are visible.
    if(/\byour skill\b[\s\S]{0,100}?\bused:\s*(?:arcane bolt|frost bind|chain bolt|slash|cleave|piercing shot|radiant bolt|backstab|mend|shield guard|armor break|execute|taunt|mark prey|purify|pinning arrow|whirlwind|smoke step|rescue|guard)\b/i.test(text) &&
      !relevant.some(el=>enabled(el) && !/ready in|next round|used this round/i.test(textOf(el))))return true;
    if(relevant.length)return false;
    return /skill used\. your next skill|used:\s*(?:arcane bolt|frost bind|chain bolt|slash|cleave|piercing shot|radiant bolt|backstab|mend|shield guard|armor break|execute|taunt|mark prey|purify|pinning arrow|whirlwind|smoke step|rescue|guard)/i.test(text);
  }

  function currentClass() {
    const store=role=>{
      if(role){rememberedClass=role;if(partyId)try{sessionStorage.setItem(`${NS}:class:${partyId}`,role);}catch(_){}}
      return role;
    };
    const page=gameText();
    // Prefer the actual player class on the current battle grid. In vote / power
    // screens the board disappears, so retain the already-verified class.
    const grid=gridState();
    const player=grid?.self?.text||'';
    const own=player.match(/\b(Mage|Tank|Warrior|Archer|Healer|Assassin)\b/i);
    if(own)return store(own[1]);
    const explicit=page.match(/\byour (?:hunter|expedition class)\b[\s\S]{0,70}?\b(Mage|Tank|Warrior|Archer|Healer|Assassin)\b/i);
    if(explicit)return store(explicit[1]);
    if(rememberedClass)return rememberedClass;
    const unique=[['Arcane Bolt','Mage'],['Radiant Bolt','Healer'],['Piercing Shot','Archer'],['Cleave','Warrior'],['Backstab','Assassin'],['Shield Guard','Tank']];
    for(const [skill,role] of unique){if(exactTextElements(skill).some(e=>skillCard(e)))return store(role);}
    return null;
  }

  function skillCard(label) {
    if(!visible(label))return null;
    let n=label;
    for(let i=0;i<5&&n;i++,n=n.parentElement){
      const r=validRect(n);
      const s=textOf(n);
      if(r && r.width>90&&r.width<780 && r.height>=35&&r.height<=245 && /(?:\d+\s*energy|used this round|next round|ready in)/i.test(s)){
        if(s.length<400)return n;
      }
    }
    return null;
  }

  function skillOptions(text) {
    const role=currentClass();
    const names=role?SKILLS[role]:Object.values(SKILLS).flat();
    const found=[];
    // The live game exposes each skill as a single .skill card (not necessarily
    // a separate heading with exactly the skill name as its textContent).
    const cards=getElements('.skill, [class~="skill"], [data-skill]');
    for(const card of cards){
      if(!enabled(card))continue;
      const label=lower(textOf(card));
      const name=names.find(n=>label===lower(n) || label.startsWith(lower(n)+' ') || lower(card.dataset?.skill)===lower(n));
      if(!name)continue;
      if(/used this round|next round|ready in \d+ round|this battle has ended|\blocked\b|\locked\b|insufficient energy/i.test(label))continue;
      if(!found.some(x=>x.name===name))found.push({name,el:card});
    }
    // Keep support for earlier layout versions using a separately labelled skill.
    for(const name of names){
      if(found.some(x=>x.name===name))continue;
      for(const el of exactTextElements(name)){
        const card=skillCard(el);
        if(!card || inOurUI(card) || !enabled(card))continue;
        const label=lower(textOf(card));
        if(/used this round|next round|ready in \d+ round|this battle has ended|\blocked\b|\locked\b|insufficient energy/i.test(label))continue;
        found.push({name,el:card});break;
      }
    }
    return found;
  }

  function optionByName(options,name){return options.find(x=>x.name===name)||null;}

  // Detect status only on the unit itself and its explicit status markers;
  // never use a tile's neighboring text or the page-wide combat log.
  function harmfulStatuses(cell) {
    const root=cell?.el?.matches?.('.unit')?cell.el:cell?.el?.querySelector?.('.unit');
    if(!root)return [];
    const statusNodes=[root,...Array.from(root.querySelectorAll(
      '[class*="status"], [class*="effect"], [class*="debuff"], [title], [aria-label], [data-status], [data-effect]')).slice(0,32)];
    const labels=statusNodes.map(n=>[
      n.textContent,n.getAttribute?.('title'),n.getAttribute?.('aria-label'),
      n.getAttribute?.('data-status'),n.getAttribute?.('data-effect')].filter(Boolean).join(' '));
    // Some game layouts place the visible status (e.g. POISON 3) on the tile.
    labels.push(String(cell.text||''));
    const joined=labels.join(' ').toUpperCase();
    return HARMFUL_STATUSES.filter(name=>new RegExp('\\b'+name+'\\b','i').test(joined));
  }
  function purifyCandidates(grid) {
    if(!grid?.self)return [];
    return [...grid.allies,grid.self].filter(c=>
      Number.isFinite(c.hp) && c.hp>=0 && c.hp<PURIFY_THRESHOLD &&
      dist(c,grid.self)<=3 && harmfulStatuses(c).length>0)
      .sort((a,b)=>harmfulStatuses(b).length-harmfulStatuses(a).length ||
        a.hp-b.hp || a.i-b.i);
  }


  // Chain Bolt is an AoE resource skill: using it against a lone in-range
  // target wastes its additional hits. Count distinct, living enemy UNIT
  // squares inside the Mage's three-tile Manhattan radius. Do not count the
  // generic battle roster, dead portraits, or enemies beyond attack range.
  function chainBoltEnemies(grid){
    if(!grid?.self || !Array.isArray(grid.enemies))return [];
    const counted=new Set();
    return grid.enemies.filter(c=>{
      if(!c || c.team!=='enemy' || !c.el?.isConnected ||
         (!c.el.querySelector?.('.unit') && !normalFinalChampionCell(c)))return false;
      if(Number.isFinite(c.hp) && c.hp<=0)return false;
      if(dist(c,grid.self)>3)return false;
      // One boss can occupy several grid squares, especially the Clown.
      // Those squares are not distinct Chain Bolt enemies.
      const boss=c.el.classList?.contains('boss-occupied') ||
        /\bthe clown\b/i.test(c.text);
      const key=normalFinalChampionCell(c)?`boss:champion:${c.bossKey}`:
        isClownMode() && boss ? 'boss:clown' :
        (Number.isInteger(c.i)?`i:${c.i}`:`rc:${c.row},${c.col}`);
      if(counted.has(key))return false;
      counted.add(key);
      return true;
    });
  }


  // These are conservative heuristics, not claims about undocumented
  // server-side durations or damage. The game still controls energy, cooldown
  // and target validity. Never apply a status found elsewhere on the page.
  function archerUnitStatus(cell) {
    const unit=cell?.el?.matches?.('.unit')?cell.el:cell?.el?.querySelector?.('.unit');
    if(!unit)return '';
    const labels=[unit.innerText||unit.textContent||'',unit.getAttribute?.('title')||'',
      unit.getAttribute?.('aria-label')||'',unit.getAttribute?.('data-status')||''];
    for(const node of Array.from(unit.querySelectorAll?.('[title],[aria-label],[data-status],[data-effect]')||[]).slice(0,12)){
      labels.push(node.getAttribute?.('title')||'',node.getAttribute?.('aria-label')||'',
        node.getAttribute?.('data-status')||'',node.getAttribute?.('data-effect')||'');
    }
    return normalize(labels.join(' '));
  }

  function archerRecentlyCast(skill,cell,ms,global=false) {
    return archerSkillHistory.some(h=>h.party===partyId && h.section===rememberedSection &&
      h.skill===skill && now()-h.at>=0 && now()-h.at<ms &&
      (global || (h.signature===warriorEnemySignature(cell) &&
         Math.abs(h.row-cell.row)+Math.abs(h.col-cell.col)<=3)));
  }

  function rememberArcherSpecial(attempt,section) {
    if(!partyId || !attempt?.target || !['Mark Prey','Pinning Arrow'].includes(attempt.skill))return;
    if(archerSkillHistory.some(h=>h.party===partyId && h.round===attempt.round &&
       h.skill===attempt.skill))return;
    archerSkillHistory.push({party:partyId,section,round:attempt.round,
      skill:attempt.skill,signature:attempt.target.signature||'',
      row:attempt.target.row,col:attempt.target.col,at:now()});
    archerSkillHistory=archerSkillHistory.filter(h=>now()-h.at<12*60*1000).slice(-30);
    try{sessionStorage.setItem(archerHistoryKey(partyId),JSON.stringify(archerSkillHistory));}
    catch(_){/* Optional analytics cannot stop combat. */}
  }

  function archerSpecialScore(state,skill,cell) {
    if(state?.clearFirst && isObjectiveCell(cell))return 0;
    if(!cell || cell.team!=='enemy' || !Number.isInteger(cell.row) ||
       !Number.isInteger(cell.col) || (Number.isFinite(cell.hp)&&cell.hp<=0) ||
       isBarricadeCell(cell))return 0;
    const status=archerUnitStatus(cell);
    const boss=!!specialBossObjective(state,gameText())?.active &&
      (CAPTAIN_UNIT_MARKER.test(cell.text||'') || WARD_UNIT_MARKER.test(cell.text||'')) ||
      !!normalFinalChampionCell(cell) || !!clownBossCell(cell);
    const role=ENEMY_ROLE_ORDER[enemyRank(cell)]||'Unknown';
    const hp=Number.isFinite(cell.hp)?cell.hp:null;
    const d=dist(state.self,cell);
    if(skill==='Mark Prey'){
      if(/\b(?:marked|mark prey|prey marked|prey mark|vulnerable)\b/i.test(status) ||
         archerRecentlyCast(skill,cell,70000) ||
         archerRecentlyCast(skill,cell,40000,true))return 0;
      // Set up damage against durable targets. Very low-HP fodder is better
      // finished with the free shot; unknown HP needs a named priority role.
      if(hp!==null && hp<0.56)return 0;
      if(hp===null && !boss && !['Healer','Mage','Tank'].includes(role))return 0;
      const value=boss?110:role==='Healer'?82:role==='Mage'?72:
        role==='Archer'?64:role==='Tank'?58:role==='Assassin'?47:35;
      return value+(hp===null?0:hp*12)+(d===1?2:0);
    }
    if(skill==='Pinning Arrow'){
      if(/\b(?:pinned|rooted|immobili[sz]ed|snared|pinning)\b/i.test(status) ||
         archerRecentlyCast(skill,cell,40000) ||
         archerRecentlyCast(skill,cell,20000,true))return 0;
      if(hp!==null && hp<0.33)return 0;
      // Do not waste a control skill on the protected Clown or durable boss.
      if(boss)return 0;
      const objective=eggCartObjective(state,gameText());
      const cartRisk=objective?.active && objective.verifiedAnchor &&
        cartThreat(objective,cell).threat;
      const urgent=d<=2 && ['Assassin','Warrior','Tank'].includes(role);
      const priority=['Healer','Archer','Mage','Assassin'].includes(role);
      if(!cartRisk && !urgent && !priority)return 0;
      return (cartRisk?95:0)+(urgent?45:0)+
        (role==='Healer'?60:role==='Assassin'?55:role==='Archer'?50:
         role==='Mage'?48:role==='Warrior'?30:25)+(hp===null?0:hp*8);
    }
    return 0;
  }

  function archerSpecialTargets(state,skill) {
    if(!state?.self)return [];
    return targetOptions(state,skill).map(cell=>({cell,score:archerSpecialScore(state,skill,cell)}))
      .filter(item=>item.score>0)
      .sort((a,b)=>b.score-a.score || a.cell.i-b.cell.i);
  }

  // A Champion overlay occupies several tiles but represents exactly ONE mob.
  // Never count barricades, dead units or the four tiles of one boss as a pack.
  function tankMobsNear(state,origin,radius=1){
    if(!state?.enemies || !origin)return [];
    const seen=new Set();
    return state.enemies.filter(e=>{
      if(!e || e.team!=='enemy' || isBarricadeCell(e) ||
         (Number.isFinite(e.hp) && e.hp<=0) || dist(origin,e)>radius)return false;
      const id=normalFinalChampionCell(e) ? ('champion:'+String(e.bossKey||'one')) :
        ('tile:'+String(e.i));
      if(seen.has(id))return false;
      seen.add(id);
      return true;
    });
  }

  function chooseSkill(opts,state,text){
    const role=currentClass();
    // If an attack card can reach a live barricade, do not choose a card
    // whose only candidates are ordinary mobs. Healer Mend/Purify still
    // wins at urgent thresholds, as handled by the combat routine.
    if(barricadeObjective(state).active){
      const objectiveSkills=opts.filter(o=>ATTACK_SKILLS.has(o.name) &&
        targetOptions(state,o.name).some(isBarricadeCell));
      if(objectiveSkills.length)opts=objectiveSkills;
    }
    // Clear first: a card that reaches an ordinary enemy beats one that only reaches the objective.
    if(state?.clearFirst){
      const reach=o=>targetOptions(state,o.name).some(c=>c.team==='enemy' && !isObjectiveCell(c));
      if(opts.some(o=>ATTACK_SKILLS.has(o.name) && reach(o)))
        opts=opts.filter(o=>!ATTACK_SKILLS.has(o.name) || reach(o));
    }
    if(role==='Mage'){
      const cart=eggCartObjective(state,text);
      if(cart.active && cart.verifiedAnchor){
        const frost=optionByName(opts,'Frost Bind');
        const threats=state.enemies.filter(e=>cartThreat(cart,e).threat && dist(state.self,e)<=3);
        // Defensive debuff while the cart is threatened. Use a currently
        // available skill, never unlock it or assume the enemy can be targeted.
        if(frost && threats.length && targetOptions(state,'Frost Bind').some(e=>cartThreat(cart,e).threat))return frost;
      }
      const chain=optionByName(opts,'Chain Bolt');
      const bolt=optionByName(opts,'Arcane Bolt');
      // A normal near-dead enemy gets a direct hit when an AoE cannot reach it.
      // If Chain Bolt can ALSO hit that finisher, preserve multi-target damage.
      // The mandatory egg-cart defensive Frost Bind decision above still wins.
      if(bolt && normalFinishSkillAllowed(state,text) &&
         finishingTargetsForSkill(state,'Arcane Bolt').length){
        if(chain && chainBoltEnemies(state).length>=2 &&
           finishingTargetsForSkill(state,'Chain Bolt').length)return chain;
        return bolt;
      }
      // Reserve Chain Bolt for two or three distinct living enemies in the
      // three-tile attack radius; one target is better served by Arcane Bolt.
      // The game still decides how many hits land, so this is a planning gate.
      if(chain && chainBoltEnemies(state).length>=2 &&
         targetOptions(state,'Chain Bolt').length>0)return chain;
      const frost=optionByName(opts,'Frost Bind');
      if(frost && state?.self){
        const near=chainBoltEnemies(state); // Same live-unit filter; ignore dead/duplicate portraits.
        if(near.some(e=>near.filter(other=>dist(e,other)<=1).length>=2))return frost;
      }
      return optionByName(opts,'Arcane Bolt')||frost||null;
    }
    if(role==='Healer'){
      // The skill list is already restricted to currently usable cards and
      // valid in-range recipients. Never pick Radiant Bolt over a real Mend.
      const purify=optionByName(opts,'Purify');
      if(purify && targetOptions(state,'Purify').length)return purify;
      const mend=optionByName(opts,'Mend');
      if(mend && targetOptions(state,'Mend').length)return mend;
      // An attack is only a fallback when no heal can be performed now.
      return optionByName(opts,'Radiant Bolt') || null;
    }
    if(role==='Tank'){
      // Taunt is a crowd-control skill, not a single-target Slash substitute.
      // Its selected target still must be independently highlighted by game.
      const taunt=optionByName(opts,'Taunt');
      const slash=optionByName(opts,'Slash');
      // An adjacent kill takes precedence over crowd-control; otherwise
      // Taunt still wins when it covers two or more separate living mobs.
      if(slash && normalFinishSkillAllowed(state,text) &&
         finishingTargetsForSkill(state,'Slash').length)return slash;
      if(taunt && state?.self &&
         tankMobsNear(state,state.self,1).length>=TANK_TAUNT_MIN_ENEMIES)
        return taunt;
      return optionByName(opts,'Slash')||optionByName(opts,'Shield Guard')||null;
    }
    if(role==='Warrior'){
      const barriers=barricadeObjective(state);
      if(barriers.active){
        const options=opts.filter(o=>(o.name==='Cleave'||o.name==='Whirlwind') &&
          targetOptions(state,o.name).some(isBarricadeCell));
        if(options.length){
          // A prior unconfirmed click at this exact position makes a second
          // skill (if ready) preferable; do not keep trying a broken angle.
          const viable=options.filter(o=>barricadeFailuresHere(state,o.name)<2);
          const pool=viable.length?viable:options;
          const adjacent=state?.self?warriorAdjacentCount(state,state.self):0;
          return adjacent>=2 ? (optionByName(pool,'Whirlwind')||optionByName(pool,'Cleave')) :
            (optionByName(pool,'Cleave')||optionByName(pool,'Whirlwind'));
        }
      }
      const adjacent=state?.self ? warriorAdjacentCount(state,state.self) : 0;
      const cleave=optionByName(opts,'Cleave');
      const armor=(armorBreakUnconfirmed<2 || now()>=armorBreakRetryAfter)
        ? optionByName(opts,'Armor Break') : null;
      const whirlwind=optionByName(opts,'Whirlwind');
      // Unlocked and ready Whirlwind hits every adjacent enemy; at 2+ targets
      // it takes precedence over Cleave (which hits at most two).
      if(adjacent>=2)return whirlwind || cleave || armor || null;
      // Only ONE adjacent enemy: Armor Break off cooldown, else Cleave.
      // A temporary safety backoff prevents repeated unconfirmed requests.
      if(adjacent===1)return armor || cleave || whirlwind || null;
      return cleave || armor || whirlwind || null;
    }
    if(role==='Archer'){
      const piercing=optionByName(opts,'Piercing Shot');
      const pinning=optionByName(opts,'Pinning Arrow');
      const mark=optionByName(opts,'Mark Prey');
      // Barricades are destroyed, not marked or pinned; retain the working
      // direct-damage path for this mandatory objective.
      if(barricadeObjective(state).active)return piercing||pinning||mark||null;
      // Do damage instead of Mark Prey/Pinning Arrow when the next hit can
      // remove an already weakened enemy from the battlefield.
      if(piercing && normalFinishSkillAllowed(state,text) &&
         finishingTargetsForSkill(state,'Piercing Shot').length)return piercing;
      // Value takes precedence over the order of the visual skill cards.
      if(mark && archerSpecialTargets(state,'Mark Prey').length)return mark;
      if(pinning && archerSpecialTargets(state,'Pinning Arrow').length)return pinning;
      // Reliable free shot whenever a tactical special is unnecessary,
      // unavailable, already active, or cannot reach a verified live target.
      return piercing||pinning||mark||null;
    }
    if(role==='Assassin'){
      const execute=optionByName(opts,'Execute');
      const finishing=execute && targetOptions(state,'Execute').some(e=>e.hp!==null && e.hp<.3);
      return (finishing&&execute) || optionByName(opts,'Backstab') ||
        optionByName(opts,'Smoke Step') || execute || null;
    }
    return opts.find(x=>ATTACK_SKILLS.has(x.name)) || opts[0] || null;
  }

  function selectedSkillName(text) {
    // The prompt "Select a skill and click a highlighted target" is generic;
    // it must not be mistaken for a selected skill.
    const names=Object.values(SKILLS).flat();
    for(const card of getElements('.skill, [data-skill]')){
      const label=lower(textOf(card));
      const name=names.find(n=>label===lower(n)||label.startsWith(lower(n)+' ')||lower(card.dataset?.skill)===lower(n));
      if(!name)continue;
      if(card.matches('.selected, .active, [aria-pressed="true"], [data-selected="true"]') || getComputedStyle(card).borderTopColor==='rgb(202, 170, 104)') return name;
    }
    if(!/click the selected skill again to cancel/i.test(text))return null;
    const match=text.match(/\b(Arcane Bolt|Frost Bind|Chain Bolt|Cleave|Armor Break|Whirlwind|Slash|Shield Guard|Taunt|Piercing Shot|Pinning Arrow|Mark Prey|Radiant Bolt|Mend|Purify|Backstab|Smoke Step|Execute)\b[\s\S]{0,220}?click a highlighted target/i);
    return match?.[1]||null;
  }

  function enemyRole(cell) {
    // Prefer the LAST class label: the card name may itself contain a role.
    const roles=Array.from(String(cell?.text||'').matchAll(/\b(healer|mage|archer|assassin|warrior|tank)\b/gi));
    const name=roles.length?roles[roles.length-1][1].toLowerCase():'';
    return ENEMY_ROLE_ORDER.findIndex(r=>r.toLowerCase()===name);
  }
  function enemyRank(cell) {
    const idx=enemyRole(cell);
    return idx<0?ENEMY_ROLE_ORDER.length:idx;
  }

  // Order for choosing a target or a direction. enemyRank() also names roles, so it keeps its own order.
  function targetRank(cell) {
    if(!clearingNow)return enemyRank(cell);
    const at=CLEAR_FIRST_ORDER.indexOf(ENEMY_ROLE_ORDER[enemyRank(cell)]);
    return at<0?CLEAR_FIRST_ORDER.length:at;
  }

  // A nearly defeated enemy can be disabled permanently by one further hit.
  // Only a verified, living normal enemy with an explicit HP fraction qualifies.
  // Keep mandatory objectives and invulnerable boss mechanics outside this rule.
  function isFinisherEnemy(cell){
    return !!cell && cell.team==='enemy' && Number.isFinite(cell.hp) &&
      cell.hp>0 && cell.hp<=FINISH_HP_THRESHOLD && !isBarricadeCell(cell) &&
      !normalFinalChampionCell(cell) && !clownBossCell(cell);
  }

  function compareFinishPriority(a,b){
    const af=isFinisherEnemy(a), bf=isFinisherEnemy(b);
    if(af!==bf)return af?-1:1;
    // Between two nearly dead enemies, finish the one closest to zero first.
    return af ? a.hp-b.hp || targetRank(a)-targetRank(b) : 0;
  }

  function finishingTargetsForSkill(state,skill){
    return targetOptions(state,skill).filter(isFinisherEnemy);
  }

  function normalFinishSkillAllowed(state,text){
    // A nearly dead side mob must not cause a change of ability when the
    // game demands a named boss, barricades or live cart protection first.
    return !barricadeObjective(state).active &&
      !specialBossObjective(state,text)?.active &&
      !eggCartObjective(state,text)?.active;
  }

  function woundedAllies(grid) {
    if(!grid?.self)return [];
    return [...grid.allies,grid.self].filter(c=>Number.isFinite(c?.hp) &&
      c.hp>=0 && c.hp<MEND_THRESHOLD).sort((a,b)=>a.hp-b.hp ||
      dist(a,grid.self)-dist(b,grid.self) || a.i-b.i);
  }

  // Only other LIVE allies count as emergency destination patients. A dead
  // hunter requires the separate game-verified Rescue flow; a missing HP
  // reading is not permission to invent a medical emergency.
  function emergencyHealerAllies(grid){
    if(!grid?.self)return [];
    return grid.allies.filter(c=>c.el?.isConnected && Number.isFinite(c.hp) &&
      c.hp>0 && c.hp<HEAL_EMERGENCY_APPROACH_THRESHOLD)
      .sort((a,b)=>a.hp-b.hp || dist(a,grid.self)-dist(b,grid.self) || a.i-b.i);
  }

  function healerHealingState(grid,text) {
    const wounded=woundedAllies(grid);
    const inRange=wounded.filter(a=>dist(a,grid.self)<=3);
    const mendReady=skillOptions(text).some(s=>s.name==='Mend');
    return {wounded,inRange,mendReady};
  }

  function explicitGameTarget(cell,skill) {
    if(!cell?.el?.isConnected || !['enemy','ally','self'].includes(cell.team))return false;
    if(normalFinalChampionCell(cell))return normalFinalChampionTargetable(cell,skill);
    // A Reinforced Barricade may be a destructible .obstacle instead of a
    // conventional .unit. Its exact name AND the game's live attack marker
    // are both required; an unhighlighted wall cannot be attacked.
    if(isBarricadeCell(cell) && !cell.el.querySelector?.('.unit') &&
       !cell.el.matches?.('.unit')){
      if(!ATTACK_SKILLS.has(skill) || selectedSkillName(gameText())!==skill)return false;
      return borderGreen(cell.el) ||
        !!cell.el.matches?.('.targetable,.valid-target,.attack-target,[data-targetable="true"]') ||
        !!cell.el.querySelector?.('.targetable,.valid-target,.attack-target,[data-targetable="true"]');
    }
    // Clown boss target markers belong to the footprint tile, not .unit.
    // Reject unhighlighted footprints and all non-attack skill requests.
    if(clownBossCell(cell))return clownBossTargetable(cell,skill);
    const unit=cell.el.matches?.('.unit')?cell.el:cell.el.querySelector?.('.unit');
    if(!unit || !enabled(unit))return false;
    // A clickable unit is NOT necessarily attackable. Generic unit clicks
    // open 'Adventurer details' when a skill is not actually targeting it.
    const markers=[unit,cell.el];
    const css=/(?:^|[\s_-])(?:targetable|valid-target|skill-target|attack-target|heal-target|in-range)(?:$|[\s_-])/i;
    const dataAttrs=['data-targetable','data-valid-target','data-skill-target','data-attack-target','data-can-target'];
    if(markers.some(el=>css.test(String(el.className||'')) ||
        dataAttrs.some(attr=>el.getAttribute?.(attr)==='true' || el.getAttribute?.(attr)==='1')))
      return true;
    // Some layouts mark the attackable enemies by a live green border/shadow.
    // ALLIED unit frames are green by default, so color alone is NEVER a
    // sufficient reason to click a friendly card (especially for Mend).
    if(cell.team==='enemy' && borderGreen(cell.el))return true;
    return false;
  }

  function targetOptions(grid,skill) {
    if(!grid?.self)return [];
    // Check again immediately before clicking a target: a Chain Bolt card
    // selected on a previous tick/turn must not fire after the second enemy
    // moves away or dies. The ordinary skill-switch fallback remains active.
    if(skill==='Chain Bolt' && chainBoltEnemies(grid).length<2)return [];
    const support=SUPPORT_SKILLS.has(skill);
    // Taunt varies across live layouts: the game may expose a self target or
    // an enemy target. Inspect both, but NEVER click either without a genuine
    // selected-skill target highlight. Other support skills are unchanged.
    let possible=(skill==='Taunt' ? grid.allies.concat([grid.self],grid.enemies) :
      (support ? grid.allies.concat([grid.self]) : grid.enemies))
      .filter(c=>c!==undefined && (c.team!=='enemy' || !Number.isFinite(c.hp) || c.hp>0));
    // The party-7330 Warrior log submitted Armor Break to barricades five
    // times without game acknowledgement. Whirlwind DID receive confirmation.
    // Treat Armor Break as unverified for these destructible objects only;
    // attacking ordinary enemies with Armor Break is unchanged.
    if(skill==='Taunt'){
      // Do not cast Taunt with one enemy; avoid dead/duplicated boss tiles.
      if(tankMobsNear(grid,grid.self,1).length<TANK_TAUNT_MIN_ENEMIES)return [];
      possible=possible.filter(c=>c.team!=='enemy' ||
        (Number.isFinite(c.hp)?c.hp>0:true));
    }
    if(skill==='Armor Break' && !support)
      possible=possible.filter(c=>!isBarricadeCell(c));
    // Never target the invulnerable Clown while any live Jack remains, even
    // if the boss is highlighted and the Jack is outside this skill's range.
    if(isClownMode() && !support && clownActiveJacks(grid).length)
      possible=possible.filter(c=>!clownBossCell(c));
    const range=/Slash|Cleave|Armor Break|Shield Guard|Taunt|Backstab|Whirlwind|Execute/.test(skill)?1:3;
    possible=possible.filter(c=>dist(c,grid.self)<=range);
    // Only use currently displayed targets, never click through an obstacle.
    // A named boss overlay may carry the game's attack highlight on its
    // visible card, while its underlying .cell lacks a green border. Do not
    // discard a verified Champion target because a minor mob has a green tile.
    // Generic green allied portraits are not an attack outline. Filtering
    // supportive options by their border can silently remove a wounded ally.
    // For Mend/Purify retain every in-range ally until the game's selected
    // skill explicitly validates each target below.
    if(!support){
      const outlined=possible.filter(c=>c.green ||
        (normalFinalChampionCell(c) && normalFinalChampionTargetable(c,skill)));
      if(outlined.length)possible=outlined;
    }
    const foesOnly=list=>{
      const foes=grid.clearFirst&&!support?list.filter(c=>!isObjectiveCell(c)):[];
      return foes.length?foes:list;
    };
    if(skill==='Execute')possible=foesOnly(possible);
    if(skill==='Execute' && possible.some(e=>e.hp!==null && e.hp<.3))
      possible=possible.filter(e=>e.hp!==null && e.hp<.3);
    // The script may estimate range BEFORE skill selection to decide which
    // skill to activate. Once selected, a target click is allowed ONLY with
    // a game-provided target marker; distance and role are not enough.
    const skillIsSelected=selectedSkillName(gameText())===skill;
    if(skillIsSelected)possible=possible.filter(c=>explicitGameTarget(c,skill));
    possible=foesOnly(possible);
    if(support){
      if(skill==='Mend'){
        possible=possible.filter(c=>Number.isFinite(c.hp) && c.hp<MEND_THRESHOLD);
        // When Mend is selected, a game's explicit targetable marker is
        // authoritative even if a particular ally's HP tooltip is missing.
        // Never infer an unknown HP from the unit's portrait or background.
        if(selectedSkillName(gameText())==='Mend'){
          const validated=(grid.allies.concat([grid.self])).filter(c=>
            dist(c,grid.self)<=3 && c.el?.querySelector?.('.unit.targetable, .unit.valid-target, .unit.in-range, [data-targetable="true"], [data-valid-target="true"]'));
          for(const c of validated)if(explicitGameTarget(c,skill) && !possible.includes(c))possible.push(c);
        }
      } else if(skill==='Purify'){
        // User rule: bleed/poison/burn + below 90% HP, including self.
        possible=possible.filter(c=>Number.isFinite(c.hp) &&
          c.hp<PURIFY_THRESHOLD && harmfulStatuses(c).length>0);
      }
      possible.sort((a,b)=>skill==='Taunt'
        ? (a.team==='self'?-2:a.team==='enemy'?-1:0)-
          (b.team==='self'?-2:b.team==='enemy'?-1:0) || a.i-b.i
        : skill==='Purify'
        ? harmfulStatuses(b).length-harmfulStatuses(a).length ||
          (a.hp??1)-(b.hp??1) || a.i-b.i
        : (a.hp??1)-(b.hp??1) || a.i-b.i);
    } else {
      const text=gameText();
      const barricade=barricadeObjective(grid);
      const boss=specialBossObjective(grid,text);
      const cart=eggCartObjective(grid,text);
      const committed=!boss && !barricade.active && currentClass()==='Warrior'?warriorCommittedTarget(grid):null;
      possible.sort((a,b)=>{
        if(barricade.active){
          const ab=isBarricadeCell(a),bb=isBarricadeCell(b);
          if(ab!==bb)return ab?-1:1;
        }
        // Named Jacks have top target priority in every class; the boss is
        // ineligible while ANY Jack remains, even if none are in range.
        if(isClownMode()){
          const aj=isClownJack(a), bj=isClownJack(b);
          if(aj!==bj)return aj?-1:1;
          const ab=clownBossCell(a), bb=clownBossCell(b);
          if(ab!==bb)return ab?1:-1;
        }
        if(boss?.active){
          const marker=boss.type==='final-champion'?FINAL_CHAMPION_MARKER:
            boss.type==='ward-keeper'?WARD_UNIT_MARKER:CAPTAIN_UNIT_MARKER;
          const aBoss=(boss.type==='final-champion' && normalFinalChampionCell(a)) || marker.test(a.text);
          const bBoss=(boss.type==='final-champion' && normalFinalChampionCell(b)) || marker.test(b.text);
          if(aBoss!==bBoss)return aBoss?-1:1;
        }
        if(cart.active && cart.verifiedAnchor){
          const ta=cartThreat(cart,a),tb=cartThreat(cart,b);
          if(ta.threat!==tb.threat)return ta.threat?-1:1;
          if(ta.threat && tb.threat && ta.distance!==tb.distance)return ta.distance-tb.distance;
        }
        // Normal fighting: kill a nearby low-HP enemy before swapping to a
        // healthier priority-role mob or the Warrior's previous engagement.
        const finish=compareFinishPriority(a,b);
        if(finish)return finish;
        if(committed){
          if(a===committed && b!==committed)return -1;
          if(b===committed && a!==committed)return 1;
        }
        return targetRank(a)-targetRank(b) || (a.hp??1)-(b.hp??1) ||
          dist(a,grid.self)-dist(b,grid.self) || a.i-b.i;
      });
      if(currentClass()==='Archer' && (skill==='Mark Prey'||skill==='Pinning Arrow')){
        // Preserve game-highlight checks above; only rank already eligible
        // enemies, do not invent a legal shot from the tactical estimate.
        possible.sort((a,b)=>archerSpecialScore(grid,skill,b)-
          archerSpecialScore(grid,skill,a) || a.i-b.i);
      }
    }
    return possible;
  }

  // The battle's "Fallen hunters" tray is the ONLY source of resurrection
  // candidates. Fallen hunters disappear from grid.info and their former
  // squares are ordinary walkable tiles; the board alone cannot locate them.
  function remainingSharedRescues(text) {
    const m=String(text||'').match(/\b(\d+)\s*(?:\/\s*\d+\s*)?shared\s+rescues?\b/i);
    return m ? Number(m[1]) : null;
  }

  function fallenHunterRoster() {
    // Never scan arbitrary ally/skill buttons: a false positive could spend
    // one of only three shared Rescues. Require the live Fallen hunters heading
    // AND its descriptive text in a small, visible container.
    const headings=Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,strong,b,span,div,p'))
      .filter(el=>/^fallen hunters\b:?$/i.test(normalize(el.textContent)) && visible(el));
    for (const h of headings) {
      let root=h;
      for(let depth=0;root && depth<6;root=root.parentElement,depth++) {
        const rect=validRect(root);
        if(!rect || rect.height>600 || rect.width>1500 || root===document.body)break;
        const body=textOf(root);
        if(!/\b(?:their tiles are free|select a hunter to inspect)\b/i.test(body))continue;
        // A container that also encloses the battle grid is NOT the Fallen
        // hunters tray. Clicking its living .unit buttons opens their details.
        if(root.querySelector?.('.unit, .move-target') || root.matches?.('.unit'))continue;
        const buttons=getElements('button,[role="button"]',root)
          .filter(el=>enabled(el)&&!inOurUI(el));
        if(!buttons.length || buttons.length>16)continue;
        const members=buttons.map(el=>{
          if(el.closest?.('.unit, .battle-grid, [data-board], [data-grid]'))return null;
          const name=short(textOf(el)||el.getAttribute('aria-label')||'',85);
          if(name.length<2 || name.length>85 ||
             /^(?:rescue|guard|close|dismiss|cancel|back|details|inspect|fallen hunters|need|greed|\u00d7|\u2715)$/i.test(name) ||
             /^(?:select a hunter|their tiles are free)/i.test(name))return null;
          // A hunter's name need not contain a class, but the button must be
          // located IN the Fallen hunters container, never elsewhere.
          const npc=/\bcompanion\b/i.test(name);
          const priority=!npc?0:/\bhealer\b/i.test(name)?1:
            /\btank\b/i.test(name)?2:/\bmage\b/i.test(name)?3:
            /\barcher\b/i.test(name)?4:/\bwarrior\b/i.test(name)?5:6;
          return {name,el,priority,npc};
        }).filter(Boolean).sort((a,b)=>a.priority-b.priority||a.name.localeCompare(b.name));
        if(members.length)return {root,members};
      }
    }
    return {root:null,members:[]};
  }

  function rescueControls() {
    // A selected fallen-hunter card may open a native <dialog> with a Rescue
    // confirmation. Prefer that control to the generic toolbar button.
    const all=getElements('button,[role="button"],input[type="submit"]')
      .filter(el=>lower(el.textContent||el.value||el.getAttribute('aria-label'))==='rescue');
    const preferred=all.sort((a,b)=>{
      const aModal=!!nearest(a,'dialog[open], [role="dialog"], .modal');
      const bModal=!!nearest(b,'dialog[open], [role="dialog"], .modal');
      return Number(bModal)-Number(aModal);
    });
    return {found:preferred.length>0,enabled:preferred.find(enabled)||null,
      disabledCount:preferred.filter(el=>!enabled(el)).length};
  }

  function rescueSnapshot(text) {
    const roster=fallenHunterRoster(),controls=rescueControls();
    return {remaining:remainingSharedRescues(text),
      fallen:roster.members.map(m=>({name:m.name,npc:m.npc,priority:m.priority})),
      availableControl:controls.found,controlEnabled:!!controls.enabled,
      pending:rescueAttempt?{...rescueAttempt,ageMs:now()-rescueAttempt.at}:null};
  }

  function saveRescueAttempt() {
    if(!partyId)return;
    try {
      if(rescueAttempt)sessionStorage.setItem(rescueAttemptKey(partyId),JSON.stringify(rescueAttempt));
      else sessionStorage.removeItem(rescueAttemptKey(partyId));
    } catch(_) { /* Combat must not depend on storage quota. */ }
  }

  function rescueEvent(text,round) {
    rescueHistory.push({at:new Date().toISOString(),round,detail:text});
    while(rescueHistory.length>RESCUE_LOG_LIMIT)rescueHistory.shift();
    note(text);
  }

  function adventurerDetailsDialog() {
    // An adventurer detail is informational, NOT a combat target. It can be a
    // native dialog or a role=dialog; identify the specific visible title.
    return getElements('dialog[open],[role="dialog"]')
      .find(root=>getElements('h1,h2,h3,h4',root).some(h=>
        /^adventurer details$/i.test(textOf(h))) ||
        /^adventurer details\b/i.test(textOf(root).slice(0,85))) || null;
  }

  function detailsCloseControl(root) {
    if(!root)return null;
    return getElements('button,[role="button"],input[type="button"]',root)
      .find(el=>enabled(el) && (/^(?:close|dismiss|×|✕|✖|x)$/i.test(textOf(el)) ||
        /^(?:close|dismiss)(?:\s+dialog|\s+details|\s+panel)?$/i.test(
          normalize(el.getAttribute('aria-label')||el.getAttribute('title')||''))));
  }

  function suppressRescueTarget(name,reason,round,seconds=RESCUE_FAILURE_COOLDOWN_MS) {
    rescueUnverifiedUntil.set(name,now()+seconds);
    rescueGlobalCooldownUntil=Math.max(rescueGlobalCooldownUntil,now()+Math.min(seconds,30000));
    rescueEvent(`Rescue skipped · ${name}: ${reason}; combat resumes`,round);
  }

  function abandonRescue(reason,round) {
    const current=rescueAttempt;
    if(!current)return;
    if(current.stage!=='confirmed' && current.stage!=='abandoned')
      suppressRescueTarget(current.name,reason,round);
    current.stage='abandoned';current.at=now();
    saveRescueAttempt();
  }

  // A fallen-hunter button sometimes opens an Adventurer details dialog.
  // Older versions returned from runCombat as soon as this dialog appeared,
  // so they could never click/close it. Handle ONLY dialogs attributable to
  // this script, close them deterministically and continue battle afterwards.
  function settleAdventurerDetails(root,text) {
    if(!root)return false;
    const current=rescueAttempt;
    const recentUnitClick=/^(?:Inspect fallen hunter for Rescue|Rescue target|Target )/i.test(lastActionName) &&
      now()-lastActionAt<6000;
    const owned=!!current?.openedByScript &&
      now()-(current.openedAt||current.at)<30000 || recentUnitClick;
    if(!owned){
      phase='Battle · manually opened Adventurer details (close to resume)';
      return true; // Never dismiss a dialog deliberately opened by the user.
    }
    const round=`${partyId}:${roundKey(text)}`;
    phase='Battle · resolving script-opened Adventurer details';
    if(current?.openedByScript && current.stage==='selected' &&
       current.round===round && now()-current.openedAt>=RESCUE_DETAILS_GRACE_MS &&
       !roundUsed(text) && remainingSharedRescues(text)>0 && rescueEnabled){
      // Only act on a game-native Rescue control INSIDE the inspected dialog.
      // Verify the inspected person's name before spending the shared resource.
const matching=lower(textOf(root)).includes(lower(current.name));
      const rescueButton=matching?buttonNamed('Rescue',root):null;
      if(rescueButton && enabled(rescueButton)){
        if(actionOnce(rescueButton,`Rescue fallen hunter · ${current.name}`,
          `${round}:rescue-dialog:${current.name}`,420)){
          current.stage='requested';current.at=now();saveRescueAttempt();
          stats.rescueRequests++;coverageEvent(round,'rescueRequested',current.name);
          return true;
        }
      }
    }
    // Never wait indefinitely for a disabled/nonexistent Rescue button.
    // If it was sent, give a short time for the game to close the dialog.
    const age=now()-(current?.openedAt||lastActionAt);
    const shouldClose=!current || current.stage==='abandoned' ||
      (current.stage==='requested' && now()-current.at>950) ||
      (current.stage==='selected' && age>900) ||
      (current.stage==='selecting' && age>1400) ||
      (recentUnitClick && age>900);
    if(!shouldClose)return true;
    const close=detailsCloseControl(root);
    if(close && actionOnce(close,'Close script-opened Adventurer details',
        `${partyId}:${round}:close-details:${current?.name||'unit'}`,280)){
      rescueDetailClosePending={at:now(),name:current?.name||null,round};
      if(current?.stage==='selected') {
        // The dialog may need to close before a toolbar Rescue button becomes
        // available; permit just one short follow-up before abandonment.
        current.closedDetailsAt=now();saveRescueAttempt();
      }
      return true;
    }
    // Final bounded recovery: if the game has no usable Close control, the
    // native dialog can be dismissed locally (script-originated dialogs ONLY).
    // This is a UI recovery, not a Rescue confirmation.
    if(age>3200 && root.tagName==='DIALOG' && root.open &&
       rescueModalFallbacks<2){
      try{
        root.close();rescueModalFallbacks++;
        rescueDetailClosePending={at:now(),name:current?.name||null,round};
        note('Rescue details: native dialog closed after missing game Close button; not a Rescue acknowledgement');
        if(current && current.stage==='selected') abandonRescue('details lacked a working Close/Rescue sequence',round);
      }catch(err){note(`Rescue details close failed: ${short(err.message)}`);}
    }
    if(age>5200 && current && current.stage!=='confirmed'){
      abandonRescue('details could not be resolved promptly',round);
    }
    // A non-native/React dialog without a working Close button must not
    // consume the rest of the expedition. Recover ONCE by reloading the
    // already-active run, with Rescue disabled until the player re-enables it.
    // Never do this for a manually opened dialog or an active timed choice.
    if(age>8000 && rescueEmergencyReloads<1 &&
       partyId && sessionStorage.getItem(startKey(partyId))==='1' &&
       !paused && !completed){
      rescueEmergencyReloads++;
      rescueEnabled=false;
      sessionStorage.setItem(`${NS}:rescue-modal-reloads:${partyId}`,String(rescueEmergencyReloads));
      sessionStorage.setItem(`${NS}:rescue-off:${partyId}`,'1');
      note('Rescue details unclosable for 8s: disable Rescue and reload active party once; no new expedition started');
      location.reload();
    }
    return true;
  }

  // Return true when a safe rescue interaction is in progress OR a Rescue was
  // already submitted in this round. This prevents an accidental second skill
  // use on the same round while the server is responding.
  function tryRescue(text,key,hasUsed) {
    // On ordinary rounds (no fallen hunters), avoid the expensive board-wide
    // heading scan entirely. The battle tick runs every 250 ms.
    if(!rescueAttempt && !/\bfallen hunters\b/i.test(text))return false;
    // CRITICAL: optional chaining alone does not protect the branch. When
    // rescueAttempt is null, undefined !== key is true; dereferencing
    // rescueAttempt.name then throws on EVERY tick while fallen hunters
    // are visible, blocking all attacks and movement.
    if(rescueAttempt && rescueAttempt.round!==key) {
      if(!['confirmed','abandoned'].includes(rescueAttempt.stage)){
        suppressRescueTarget(rescueAttempt.name,'no game acknowledgement on previous round',key);
      }
      rescueAttempt=null;
      saveRescueAttempt();
    }
    const roster=fallenHunterRoster();
    const remaining=remainingSharedRescues(text);
    const current=rescueAttempt;
    // These are game-state acknowledgements, NOT just successful DOM clicks.
    if(current && current.stage!=='confirmed' && current.stage!=='abandoned') {
      const stillPresent=roster.members.some(m=>m.name===current.name);
      const countDropped=Number.isInteger(remaining) && Number.isInteger(current.beforeRemaining) &&
        remaining<current.beforeRemaining;
      const gameUsedRescue=/\bused\s*:\s*rescue\b/i.test(text);
      if(countDropped || gameUsedRescue) {
        current.stage='confirmed';current.at=now();saveRescueAttempt();
        stats.rescueConfirmedByGame++;
        coverageEvent(key,'rescueConfirmed',true);
        rescueEvent(`Rescue confirmed by game · ${current.name} (${countDropped?'shared count decreased':'HUD reports Used: Rescue'})`,key);
        return true;
      }
    }
    if((current?.stage==='requested'||current?.stage==='target-requested') &&
        now()-current.at>RESCUE_CONFIRM_TIMEOUT_MS){
      abandonRescue('game did not confirm Rescue within '+(RESCUE_CONFIRM_TIMEOUT_MS/1000).toFixed(1)+'s',key);
      return false;
    }
    if(current?.stage==='confirmed' || current?.stage==='requested' || current?.stage==='target-requested') {
      // When the game explicitly requests a target after pressing Rescue,
      // click only the already confirmed fallen-hunter card once. Never guess
      // a former grid position; those tiles are free after a hunter falls.
      const prompt=/\b(?:select|choose|click)\b[^.]{0,80}\b(?:fallen|rescue target|hunter to rescue)\b/i.test(text);
      const modeSelected=getElements('button,[role="button"]').some(el=>
        lower(textOf(el))==='rescue' &&
        el.matches('.selected,.active,[aria-pressed="true"],[data-selected="true"]'));
      if(current.stage==='requested' && (prompt||modeSelected) && now()-current.at>350){
        const target=roster.members.find(m=>m.name===current.name);
        if(target && actionOnce(target.el,`Rescue target ${target.name}`,
            `${key}:rescue-target:${target.name}`,400)){
          current.stage='target-requested';current.at=now();saveRescueAttempt();
          rescueEvent(`Rescue target selected after game requested it · ${target.name}`,key);
        }
      }
      return true;
    }
    if(hasUsed || remaining===0 || remaining===null || !rescueEnabled ||
       now()<rescueGlobalCooldownUntil || (timerSeconds(text)??99)<=6)return false;
    const section=sectionKey(text);
    if((rescueAttemptsBySection.get(section)||0)>=RESCUE_MAX_ATTEMPTS_PER_SECTION && !current)return false;
    // Require a visible Rescue action in the current game. Disabled controls
    // may become enabled AFTER the fallen hunter is selected for inspection.
    const controls=rescueControls();
    if(!controls.found && !current)return false;
    const eligibleFallen=roster.members.filter(m=>now()>=(rescueUnverifiedUntil.get(m.name)||0));
    const target=current?.stage==='selected' ? eligibleFallen.find(m=>m.name===current.name) : eligibleFallen[0];
    if(!target && !current)return false;
    if(!current){
      const created={round:key,name:target.name,stage:'selecting',at:now(),
        beforeRemaining:remaining,beforeFallen:roster.members.length};
      rescueAttempt=created;saveRescueAttempt();
      if(actionOnce(target.el,`Inspect fallen hunter for Rescue · ${target.name}`,
          `${key}:rescue-select:${target.name}`,420)){
        created.stage='selected';created.at=now();
        created.openedByScript=true;created.openedAt=now();
        rescueAttemptsBySection.set(section,(rescueAttemptsBySection.get(section)||0)+1);
        saveRescueAttempt();
        stats.rescueSelected++;
        coverageEvent(key,'rescueSelected',target.name);
        return true;
      }
      rescueAttempt=null;saveRescueAttempt();return false;
    }
    if(current.stage==='selected'){
      // Allow live game UI to update after selecting the fallen hunter.
      if(now()-current.at<400)return true;
      // A details dialog is resolved by settleAdventurerDetails BEFORE combat
      // can proceed. Never click the toolbar through a native modal.
      if(adventurerDetailsDialog())return true;
      const button=rescueControls().enabled;
      if(button){
        current.stage='requesting';current.at=now();saveRescueAttempt();
        if(actionOnce(button,`Rescue fallen hunter · ${current.name}`,
            `${key}:rescue-action:${current.name}`,400)){
          current.stage='requested';current.at=now();saveRescueAttempt();
          stats.rescueRequests++;
          coverageEvent(key,'rescueRequested',current.name);
          return true;
        }
        current.stage='selected';saveRescueAttempt();
      }
      if(now()-current.at>RESCUE_STAGE_TIMEOUT_MS){
        abandonRescue('no enabled game Rescue control after inspection',key);
        return false;
      }
      return true;
    }
    if(current.stage==='selecting' && now()-current.at>RESCUE_STAGE_TIMEOUT_MS){
      abandonRescue('fallen-hunter card could not be selected',key);return false;
    }
    if((current.stage==='requested'||current.stage==='target-requested') &&
       now()-current.at>RESCUE_CONFIRM_TIMEOUT_MS){
      abandonRescue('game did not confirm Rescue within '+(RESCUE_CONFIRM_TIMEOUT_MS/1000).toFixed(1)+'s',key);
      return false;
    }
    return current.stage!=='abandoned';
  }

  // Rescue is optional support behavior, not a prerequisite for all combat.
  // Isolate future Rescue parsing errors so one malformed fallen-hunter tray
  // cannot steal every turn from attacking/moving. Fail safe for 30 seconds.
  function safeTryRescue(text,key,hasUsed) {
    if(now()<rescueExceptionCooldownUntil)return false;
    try {return tryRescue(text,key,hasUsed);}
    catch(err){
      rescueExceptionCooldownUntil=now()+30000;
      if(rescueAttempt)abandonRescue('parser exception',key);
      rescueGlobalCooldownUntil=Math.max(rescueGlobalCooldownUntil,now()+30000);
      note(`Rescue error isolated for 30s; combat continues · ${short(err?.name||'Error',35)}: ${short(err?.message||String(err),160)}`);
      return false;
    }
  }

  function getMoveTiles(grid) {
    if(!grid?.self)return [];
    // Live game: an empty highlighted tile has a nested .move-target element;
    // the plus sign may be CSS-only and its textContent is empty.
    // Never move to an ordinary empty or occupied tile.
    return grid.info.filter(c=>{
      if(c.el===grid.self.el || dist(c,grid.self)>2 || !validRect(c.el))return false;
      if(besideBoss(grid,c))return false;
      if(c.lethal)return false; // Explicit game lethal-warning, all expedition modes.
      if(c.forecast)return false; // Never step into a confirmed incoming strike forecast.
      // A legal move tile is empty. Even a stale/stray '.move-target'
      // inside a living unit must never turn an inspection card into a move.
      if(c.team!=='unknown' || c.el.matches?.('.unit') || c.el.querySelector?.('.unit'))return false;
      const target=c.el.matches?.('.move-target') ? c.el : c.el.querySelector?.('.move-target');
      if(target && enabled(target)) {c.actionEl=target;return true;}
      if(/^\+$/.test(c.text) && enabled(c.el)) {c.actionEl=c.el;return true;}
      return false;
    });
  }

  // Amber/yellow floor forecasts are lower priority than lethal red, but
  // requires a safe exit; a confirmed, timely skill may precede it. The
  // score favours preserving range and advancing to live priority targets
  // (Clown Jacks first) while escaping to a game-verified, unmarked square.
  function pickForecastEscapeMove(grid){
    if(!grid?.self?.forecast || grid.self.lethal)return null;
    const moves=getMoveTiles(grid);
    if(!moves.length)return null;
    const role=currentClass()||'Mage';
    const range=RANGED_CLASSES.has(role)?3:1;
    const jacks=isClownMode()?clownActiveJacks(grid):[];
    const targets=jacks.length?jacks:grid.enemies.filter(c=>
      !isClownMode() || !clownBossProtectedLive(c));
    const distance=at=>targets.length?Math.min(...targets.map(c=>dist(at,c))):Infinity;
    const here=distance(grid.self);
    const ranked=moves.map(tile=>{
      const d=distance(tile);
      const nearHazards=grid.info.filter(c=>c.forecast && dist(c,tile)===1).length;
      const inRange=targets.filter(c=>dist(c,tile)<=range).length;
      const exposure=grid.enemies.filter(c=>dist(c,tile)===1 &&
        !(isClownMode()&&clownBossCell(c))).length;
      const forward=Number.isFinite(here)&&Number.isFinite(d)?here-d:0;
      return {tile,nearHazards,exposure,inRange,forward,
        cohesion:partyFormationPenalty(grid,tile,role),
        safety:movementSafety(grid,tile,role),recent:recentlyVisited(tile),
        reverse:isImmediateReverse(grid,tile)};
    });
    ranked.sort((a,b)=>a.nearHazards-b.nearHazards ||
      a.exposure-b.exposure || b.inRange-a.inRange ||
      b.forward-a.forward || a.cohesion-b.cohesion ||
      Number(a.reverse)-Number(b.reverse) ||
      Number(a.recent)-Number(b.recent) || b.safety-a.safety ||
      a.tile.i-b.tile.i);
    return ranked[0]?.tile||null;
  }

  // On red, choose the legal exit either immediately or after a safe, timely skill.
  // Choose among ONLY the live game's legal, non-red movement destinations.
  // A safe step TOWARD the next attack is better than an automatic retreat;
  // retreat is still allowed when there is no forward/lateral safe exit.
  function pickMarkedLethalEscapeMove(grid){
    if(!grid?.self?.lethal)return null;
    const safe=getMoveTiles(grid).filter(t=>!t.lethal);
    if(!safe.length)return null;
    const dangers=grid.info.filter(t=>t.lethal);
    const enemies=grid.enemies||[];
    const role=currentClass()||'Mage';
    const range=RANGED_CLASSES.has(role)?3:1;
    let targets=enemies;
    if(isClownMode()){
      const jacks=clownActiveJacks(grid);
      // The boss is invulnerable while a Jack remains. We must NOT
      // path toward its large footprint instead of the real priority target.
      const other=enemies.filter(c=>!clownBossCell(c));
      targets=jacks.length?jacks:(other.length?other:enemies.filter(clownBossCell));
    }
    // Fail safe when target coordinates cannot be verified: prefer the least
    // exposed legal escape rather than inventing a direction of travel.
    const targetsKnown=targets.filter(c=>Number.isInteger(c.row)&&Number.isInteger(c.col));
    const nearest=at=>targetsKnown.length?Math.min(...targetsKnown.map(c=>dist(at,c))):Infinity;
    const fromDistance=nearest(grid.self);
    const ranked=safe.map(tile=>{
      const nextDistance=nearest(tile);
      const progress=Number.isFinite(fromDistance)?fromDistance-nextDistance:null;
      const redAdjacent=dangers.filter(c=>dist(tile,c)===1).length;
      const enemiesAdjacent=enemies.filter(c=>dist(tile,c)===1).length;
      const safety=movementSafety(grid,tile,role);
      return {tile,nextDistance,progress,
        attackRange:targetsKnown.some(c=>dist(tile,c)<=range),
        redAdjacent,enemiesAdjacent,safety,
        cohesion:partyFormationPenalty(grid,tile,role),
        reverse:isImmediateReverse(grid,tile),recent:recentlyVisited(tile)};
    });
    // Approach first, then sidestep, only then retreat. Every candidate is
    // already safe and verified by the game. Reduce exposure, revisits and
    // immediate backtracking when the amount of progress is equivalent.
    ranked.sort((a,b)=>
      (b.progress??-Infinity)-(a.progress??-Infinity) ||
      Number(b.attackRange)-Number(a.attackRange) ||
      a.redAdjacent-b.redAdjacent ||
      a.enemiesAdjacent-b.enemiesAdjacent ||
      a.cohesion-b.cohesion ||
      Number(a.reverse)-Number(b.reverse) ||
      Number(a.recent)-Number(b.recent) ||
      b.safety-a.safety || a.tile.i-b.tile.i);
    return ranked[0]?.tile||null;
  }

  // On a SAFE square, do not Guard indefinitely while enemies are out of
  // range. Move one verified, currently offered, non-red tile closer to a
  // named enemy/objective; approach the boss footprint only as a fallback.
  // Every turn re-evaluates the board, skills and lethal zones from scratch.
  // Approximate LOS is ONLY a positional heuristic; NEVER authorizes a
  // target click. Every actual attack still requires the game's live marker.
  // A ray crosses intervening grid squares; friendly units and blocked tiles
  // may obstruct a shot. We do not assume that diagonal attacks are legal.
  function inferredLineBlockers(grid,from,to){
    if(!grid || !from || !to)return Infinity;
    const dr=to.row-from.row,dc=to.col-from.col;
    const steps=Math.max(Math.abs(dr),Math.abs(dc));
    if(!steps)return 0;
    let blocked=0;
    for(let n=1;n<steps;n++){
      const row=Math.round(from.row+dr*n/steps);
      const col=Math.round(from.col+dc*n/steps);
      const cell=grid.info.find(c=>c.row===row && c.col===col);
      if(!cell)return Infinity;
      if(cell.team==='ally'||cell.team==='enemy'||
         cell.el?.matches?.('.wall,.blocked,.impassable,[data-blocked="true"]') ||
         cell.el?.querySelector?.('.unit,.wall,.blocked,.impassable'))blocked++;
    }
    return blocked;
  }

  // A missing legal target despite geometric range can mean an obstructed
  // line of sight. Search a DIFFERENT angle from an offered, non-red game
  // move cell. Never oscillate or move into new melee exposure to chase a
  // hypothetical target, and preserve explicit escort mission priorities.
  function pickBlockedShotMove(grid,preferredTargets=null){
    if(!grid?.self)return null;
    if(!preferredTargets)grid=movementGrid(grid);
    const role=currentClass()||'Mage';
    const range=RANGED_CLASSES.has(role)?3:1;
    const targets=Array.isArray(preferredTargets)?preferredTargets:
      isClownMode()?(clownActiveJacks(grid).length?clownActiveJacks(grid):
        grid.enemies.filter(c=>!clownBossCell(c)).length?
          grid.enemies.filter(c=>!clownBossCell(c)):grid.enemies.filter(clownBossCell)):
        grid.enemies;
    if(!targets.length)return null;
    const legal=getMoveTiles(grid);
    if(!legal.length)return null;
    const exposed=at=>(grid.threats||grid.enemies).filter(e=>dist(at,e)===1 &&
      !(isClownMode()&&clownBossCell(e))).length;
    const threatsHere=exposed(grid.self);
    const ranged=RANGED_CLASSES.has(role);
    const evalAt=at=>{
      const within=targets.filter(e=>dist(at,e)<=range);
      const clear=within.filter(e=>inferredLineBlockers(grid,at,e)===0).length;
      const minDistance=Math.min(...targets.map(e=>dist(at,e)));
      const angle=within.reduce((best,e)=>Math.max(best,
        3-Math.min(3,inferredLineBlockers(grid,at,e))),0);
      return {score:clear*8+angle*2+within.length*1.2-
        Math.min(8,minDistance)*.8,clear,within:within.length,minDistance};
    };
    const baseline=evalAt(grid.self);
    // In range but without a server-highlighted target: try a new angle.
    // Out of range: make forward progress; do not wander sideways without
    // a demonstrable positional benefit.
    const options=legal.filter(tile=>!tile.lethal &&
        !recentlyVisited(tile) && !isImmediateReverse(grid,tile))
      .map(tile=>({tile,...evalAt(tile),safety:movementSafety(grid,tile,role),
        exposed:exposed(tile)}))
      .filter(x=>x.exposed <= Math.max(threatsHere, ranged?0:1) &&
        (!ranged || x.exposed===0 || x.exposed<threatsHere));
    const objective=!isClownMode()?eggCartObjective(grid,gameText()):null;
    const safe=options.filter(x=>!objective?.active || !objective.verifiedAnchor ||
      cartDistance(objective,x.tile)<=Math.max(3,cartDistance(objective,grid.self)));
    safe.sort((a,b)=>b.score-a.score || b.clear-a.clear ||
      b.safety-a.safety || a.tile.i-b.tile.i);
    const best=safe[0];
    if(!best)return null;
    const newAngle=best.clear>baseline.clear ||
      (best.within>0 && baseline.within>0 && best.score>=baseline.score+2.5);
    const forward=best.minDistance<baseline.minDistance &&
      (best.within>baseline.within || baseline.within===0);
    if(!newAngle && !forward)return null;
    if(best.score<baseline.score+1.5)return null;
    return best.tile;
  }

  function pickClownApproachMove(grid,afterAttack=false){
    if(!isClownMode() || !grid?.self || grid.self.lethal || afterAttack)return null;
    const moves=getMoveTiles(grid).filter(c=>!c.lethal);
    if(!moves.length)return null;
    const jacks=clownActiveJacks(grid);
    const actual=grid.enemies.filter(c=>!clownBossCell(c) &&
      (c.el?.querySelector?.('.unit') || normalize(c.text)));
    // Pursue protective Jack objectives first even when other enemies or
    // the boss are closer; every proposed step must be game-marked and safe.
    const targets=jacks.length?jacks:(actual.length?actual:grid.enemies.filter(c=>clownBossCell(c)));
    if(!targets.length)return null;
    const role=currentClass()||'Mage';
    const range=RANGED_CLASSES.has(role)?3:1;
    // Prefer a legal move creating or improving attack range. In this mode,
    // only the live .move-target is clicked; unsafe cells are NEVER options.
    const distance=at=>Math.min(...targets.map(e=>dist(at,e)));
    const here=distance(grid.self);
    const hazards=grid.info.filter(c=>c.lethal);
    const ranked=moves.map(tile=>{
      const next=distance(tile);
      const progress=here-next;
      const dangerNeighbours=hazards.filter(c=>dist(c,tile)===1).length;
      const adjacent=grid.enemies.filter(c=>dist(c,tile)===1).length;
      return {tile,next,progress,dangerNeighbours,adjacent,
        recent:recentlyVisited(tile),reverse:isImmediateReverse(grid,tile)};
    }).filter(x=>x.progress>0 && (!RANGED_CLASSES.has(role) || x.adjacent<3));
    if(!ranked.length)return pickBlockedShotMove(grid,targets);
    // If geometric range already covers the Jack but no highlighted target
    // was legal, a fresh firing angle may be better than closing into melee.
    if(jacks.length && here<=range){
      const angle=pickBlockedShotMove(grid,targets);
      if(angle)return angle;
    }
    // Revisited tiles are a last resort; never block a necessary legal step
    // solely because a previous round passed through it.
    const fresh=ranked.filter(x=>!x.recent&&!x.reverse);
    const candidates=fresh.length?fresh:ranked.filter(x=>!x.reverse);
    const options=candidates.length?candidates:ranked;
    options.sort((a,b)=>
      Number(b.next<=range)-Number(a.next<=range) ||
      b.progress-a.progress || a.dangerNeighbours-b.dangerNeighbours ||
      a.adjacent-b.adjacent || a.tile.i-b.tile.i);
    return options[0]?.tile||null;
  }

  function moveRoundId(text) {
    const id=roundKey(text);
    // A missing round badge must not be treated as the same round forever.
    return /:\d+$/.test(id)?`${partyId}:${id}`:null;
  }
  function saveCoverage() {
    try {if(partyId)sessionStorage.setItem(coverageKey(partyId),JSON.stringify(roundCoverage.slice(-ROUND_COVERAGE_LIMIT)));}catch(_){}
  }
  function coverageEvent(round,field,value=true) {
    let record=roundCoverage.find(x=>x.round===round);
    if(!record){record={round,firstSeen:new Date().toISOString(),enteredAt:now(),skillConfirmed:false,guardRequested:false,targetRequested:false,movementRequested:false};roundCoverage.push(record);}
    record[field]=value;
    record.updatedAt=now();
    while(roundCoverage.length>ROUND_COVERAGE_LIMIT)roundCoverage.shift();
    saveCoverage();
    return record;
  }
  function watchRoundCoverage(round,hasUsed) {
    if(currentCoverageRound && currentCoverageRound!==round){
      const old=roundCoverage.find(x=>x.round===currentCoverageRound);
      if(old && !old.finishedAt){
        old.finishedAt=now();
        old.result=old.guardConfirmed ? 'guard-confirmed' : old.skillConfirmed ? 'skill-confirmed' : old.guardRequested ? 'guard-requested-unconfirmed' : old.targetRequested ? 'skill-request-unconfirmed' : old.movementRequested ? 'movement-only' : 'no-action-observed';
        if((old.result==='no-action-observed'||old.result==='movement-only'||old.result==='skill-request-unconfirmed') && now()-old.enteredAt>2500)
          note(`Round review ${old.round}: ${old.result} (check game battle log)`);
        saveCoverage();
      }
      idleSeen.delete(currentCoverageRound);
    }
    currentCoverageRound=round;
    coverageEvent(round,'observed',true);
    if(hasUsed){
      const record=roundCoverage.find(x=>x.round===round);
      coverageEvent(round,record?.guardRequested?'guardConfirmed':'skillConfirmed',true);
    }
  }

  function combatRoundState(text, hasUsed) {
    const key = `${partyId}:${roundKey(text)}`;
    const section=sectionKey(text);
    if(section !== rememberedSection) {
      rememberedSection=section;
      moveHistory.length=0;
      barricadeAttackFailures=[];
    }
    if (pendingAttack && pendingAttack.round !== key) {
      if(!pendingAttack.confirmed)recordBarricadeFailure(pendingAttack);
      if(pendingAttack.skill==='Armor Break' && !pendingAttack.confirmed){
        armorBreakUnconfirmed=Math.min(3,armorBreakUnconfirmed+1);
        try{sessionStorage.setItem(`${NS}:armor-unconfirmed:${partyId}`,String(armorBreakUnconfirmed));}catch(_){}
        if(armorBreakUnconfirmed>=2){
          armorBreakRetryAfter=now()+ARMOR_BREAK_BACKOFF_MS;
          try{sessionStorage.setItem(`${NS}:armor-retry-after:${partyId}`,String(armorBreakRetryAfter));}catch(_){}
          if(armorBreakUnconfirmed===2)
            note('Armor Break unconfirmed twice: temporarily prefer Cleave, retry in 60s');
        }
      }
      pendingAttack=null;
      try {sessionStorage.removeItem(pendingKey(partyId));} catch (_) {}
    }
    watchRoundCoverage(key,hasUsed);
    if (pendingAttack && pendingAttack.round===key && hasUsed && !pendingAttack.confirmed) {
      pendingAttack.confirmed=true;
      if(pendingAttack.skill==='Armor Break'){
        armorBreakUnconfirmed=0;
        armorBreakRetryAfter=0;
        try{sessionStorage.setItem(`${NS}:armor-unconfirmed:${partyId}`,'0');
          sessionStorage.removeItem(`${NS}:armor-retry-after:${partyId}`);}catch(_){}
      }
      stats.skillConfirmed++;
      if(pendingAttack.skill==='Mark Prey' || pendingAttack.skill==='Pinning Arrow')
        rememberArcherSpecial(pendingAttack,section);
      if(currentClass()==='Warrior' && !isClownMode() &&
         ATTACK_SKILLS.has(pendingAttack.skill) &&
         pendingAttack.target?.signature && !pendingAttack.target.objective &&
         !specialBossObjective(gridState(),text)?.active &&
         !barricadeObjective(gridState()).active){
        warriorEngagement={party:partyId,section,at:now(),
          row:pendingAttack.target.row,col:pendingAttack.target.col,
          signature:pendingAttack.target.signature};
      }
      note(`Attack acknowledged by game · ${pendingAttack.skill}`);
      try {sessionStorage.setItem(pendingKey(partyId),JSON.stringify(pendingAttack));} catch (_) {}
    }
    return key;
  }

  function requestTarget(target,skill,key,cell) {
    // A previous version occasionally clicked an empty cell after a route
    // transition ("Target  with Frost Bind" / server 409). Require a live,
    // named unit at the moment of submission rather than an old DOM snapshot.
    const liveText=normalize(cell?.el?.innerText || cell?.el?.textContent || '');
    // The Clown's 3x3 boss footprint has no .unit and no text in its
    // individual .cell. It is still a valid attack target with a current
    // game highlight; every other empty/unnamed target remains rejected.
    const verifiedClownBoss=clownBossTargetable(cell,skill) && target===cell.el;
    const verifiedFinalBoss=normalFinalChampionTargetable(cell,skill) && target===cell.el;
    const clownSurface=verifiedClownBoss?clownVisibleAttackSurface(cell,skill):null;
    if(clownSurface?.el)target=clownSurface.el;
    if(verifiedFinalBoss)target=cell.bossCard; // the verified on-board portrait receives the click
    if(!cell?.el?.isConnected || !target?.isConnected || (!liveText && !verifiedClownBoss && !verifiedFinalBoss) ||
       cell.team==='unknown' || cell.team===undefined){
      if(!noTargetLoggedRounds.has(key)){
        noTargetLoggedRounds.add(key);
        note(`Target skipped: stale or unnamed unit (skill ${skill}, round ${key})`);
      }
      return false;
    }
    // The skill can disappear/resolve between DOM reads. A green outline
    // alone is not proof that a click is an ATTACK after the round ended.
    const freshText=gameText();
    if(roundUsed(freshText) || selectedSkillName(freshText)!==skill)return false;
    if(!explicitGameTarget(cell,skill)){
      if(!noTargetLoggedRounds.has(key)){
        noTargetLoggedRounds.add(key);
        note(`Inspection prevented: ${short(cell.text,45)} has no verified game target marker for ${skill}`);
      }
      return false;
    }
    if (pendingAttack?.round===key) {
      stats.preventedDuplicates++;
      return false;
    }
    // Set this BEFORE click: a game navigation or synchronous reload must not
    // lose the guard, nor should a second target be clicked on a stale UI.
    const isBarrier=isBarricadeCell(cell);
    const actor=isBarrier?gridState()?.self:null;
    const record={round:key,skill,target:{row:cell.row,col:cell.col,
      signature:warriorEnemySignature(cell),barricade:isBarrier,objective:isObjectiveCell(cell),
      section:rememberedSection},
      ...(actor?{from:{row:actor.row,col:actor.col}}:{}),
      at:now(),confirmed:false};
    pendingAttack=record;
    try {sessionStorage.setItem(pendingKey(partyId),JSON.stringify(record));} catch (_) {}
    const label=verifiedFinalBoss?`${cell.bossName} boss tile ${cell.row},${cell.col}`:
      verifiedClownBoss?`Clown boss tile ${cell.row},${cell.col}`:short(cell.text,30);
    const surfaceNote=verifiedFinalBoss?' via visible boss card':
      clownSurface?.surface==='visible-boss-card'?' via visible boss card':'';
    const finishNote=isFinisherEnemy(cell)?` [finish ${Math.round(cell.hp*100)}% HP]`:'';
    const sent=actionOnce(target,`Target ${label} with ${skill}${surfaceNote}${finishNote}`,`${key}:target-request`,420);
    if(sent){stats.targetRequests++;coverageEvent(key,'targetRequested',true);return true;}
    pendingAttack=null;
    try {sessionStorage.removeItem(pendingKey(partyId));} catch (_) {}
    return false;
  }

  function rememberMove(grid,tile,round) {
    const role=currentClass()||'Mage';
    const range=RANGED_CLASSES.has(role)?3:1;
    const focus=pickFocusEnemy(grid,role);
    const record={section:rememberedSection,from:`${grid.self.row},${grid.self.col}`,to:`${tile.row},${tile.col}`,round,at:now(),
      focus:focus?{row:focus.row,col:focus.col,role:ENEMY_ROLE_ORDER[enemyRole(focus)]||'Unknown'}:null,
      pathBefore:focus?pathToAttackRange(grid,grid.self,focus,range):null,
      pathAfter:focus?pathToAttackRange(grid,tile,focus,range):null,
      targetsBefore:grid.enemies.filter(e=>dist(grid.self,e)<=range).length,
      targetsAfter:grid.enemies.filter(e=>dist(tile,e)<=range).length,
      ...(role==='Warrior'?{cleaveAdjacentBefore:warriorAdjacentCount(grid,grid.self),
        cleaveAdjacentAfter:warriorAdjacentCount(grid,tile)}:{}),
      safetyBefore:movementSafety(grid,grid.self,role),safetyAfter:movementSafety(grid,tile,role)};
    moveHistory.push(record);
    if(moveHistory.length>20)moveHistory.shift();
    stats.movementRequests++;
    coverageEvent(round,'movementRequested',true);
  }

  function recentlyVisited(tile) {
    const destination=`${tile.row},${tile.col}`;
    return moveHistory.slice(-12).some(x=>x.section===rememberedSection && now()-x.at<90000 && (x.from===destination||x.to===destination));
  }

  function isImmediateReverse(grid,tile) {
    const last=moveHistory[moveHistory.length-1];
    return !!last && last.section===rememberedSection && now()-last.at<45000 &&
      last.from===`${tile.row},${tile.col}` && last.to===`${grid.self.row},${grid.self.col}`;
  }

  function timerSeconds(text) {
    const m=String(text).match(/\bACT NOW\b[\s\S]{0,260}?\b(\d{1,2})\s*s\b/i) ||
      String(text).match(/\bSKILL USED\b[\s\S]{0,100}?\b(\d{1,2})\s*s\b/i);
    return m ? Number(m[1]) : null;
  }

  function appendCombatDecision(snapshot) {
    const item = {at:new Date().toISOString(),...snapshot};
    combatDecisions.push(item);
    while (combatDecisions.length > DECISION_HISTORY_LIMIT) combatDecisions.shift();
    try { if (partyId) sessionStorage.setItem(decisionKey(partyId), JSON.stringify(combatDecisions)); }
    catch (_) { /* Diagnostics must never interfere with the battle. */ }
    return item;
  }

  // The distance/range classification below is the SCRIPT'S ESTIMATE, not a
  // server-validated list of legal targets. CSS highlights may be absent before
  // skill selection. Record that uncertainty explicitly rather than calling a
  // target "blocked" based only on a screenshot or Manhattan distance.
  function combatDecisionSnapshot(text, grid, selected, canMove, round, kind) {
    const role = currentClass() || 'Unknown';
    const opts = skillOptions(text);
    const skillNames = [...new Set(opts.map(o=>o.name))];
    const skillSelected = selected || null;
    const candidates = skillSelected ? [skillSelected] : skillNames;
    const skillDetails = candidates.map(name=>{
      const support=SUPPORT_SKILLS.has(name);
      const range=/Slash|Cleave|Armor Break|Shield Guard|Taunt|Backstab|Whirlwind|Execute/.test(name)?1:3;
      const eligible = targetOptions(grid,name);
      const inRange = (support ? grid.allies.concat([grid.self]) : grid.enemies)
        .filter(c=>dist(c,grid.self)<=range);
      return {skill:name,support,assumedRange:range,inAssumedRange:inRange.length,
        scriptEligible:eligible.length, highlightedInRange:inRange.filter(c=>c.green).length,
        firstScriptTarget:eligible[0]?{row:eligible[0].row,col:eligible[0].col,role:enemyRole(eligible[0])>=0?ENEMY_ROLE_ORDER[enemyRole(eligible[0])]:null}:null};
    });
    const availableCards = getElements('.skill, [data-skill]').slice(0,8).map(el=>({text:short(textOf(el),100),disabled:!enabled(el)}));
    const tiles = getMoveTiles(grid);
const suggested = canMove ? pickMove(grid) : null;
    const movementUsed = /movement used this turn|movement used\b/i.test(text);
    const hasUsed = roundUsed(text);
    const readiness=skillReadinessState(grid);
    const objective=eggCartObjective(grid,text);
    const enemies = grid.enemies.map(e=>{
      const d=dist(grid.self,e);
      const assumedRange=RANGED_CLASSES.has(role)?3:1;
      const anyHighlight=grid.enemies.some(c=>c.green && dist(grid.self,c)<=assumedRange);
      return {row:e.row,col:e.col,role:ENEMY_ROLE_ORDER[enemyRank(e)]||'Unknown',
        name:short(e.text,45),hpPercent:Number.isFinite(e.hp)?Math.round(e.hp*100):null,
        finishingPriority:isFinisherEnemy(e),distance:d,withinBasicRange:d<=assumedRange,
        highlightedByDOM:e.green,
        cartThreat:objective.active&&objective.verifiedAnchor?cartThreat(objective,e):null,
        reason:d>assumedRange?'outside_script_basic_range':anyHighlight&&!e.green?'not_highlighted_while_another_enemy_is':
          d<=assumedRange?'within_estimated_range_server_not_verified':'unverified'};
    }).sort((a,b)=>a.distance-b.distance || ENEMY_ROLE_ORDER.indexOf(a.role)-ENEMY_ROLE_ORDER.indexOf(b.role)).slice(0,25);
    const pending = pendingAttack?.round===round;
    let reason = '';
    if(hasUsed) reason='skill_already_used_this_round';
    else if(pending)reason='attack_request_pending_confirmation';
    else if(!skillSelected && !skillNames.length)reason='no_available_skill_card:'+readiness.classification;
    else if(!skillDetails.some(x=>x.scriptEligible>0))reason='no_script_eligible_target_for_selected_or_available_skills';
    else reason='eligible_target_exists_recheck_before_guard';
    return {kind,round,section:sectionKey(text),timerSeconds:timerSeconds(text),
      class:role,position:{row:grid.self.row,col:grid.self.col},skillUsed:hasUsed,
      selectedSkill:skillSelected,skillCards:availableCards,skills:skillDetails,
      skillReadiness:readiness,objective,
      movement:{canMove,movementUsed,legalTiles:tiles.map(t=>({row:t.row,col:t.col})),
        suggestedMove:suggested?{row:suggested.row,col:suggested.col}:null},
      pendingAttack:pending?{skill:pendingAttack.skill,at:pendingAttack.at,confirmed:pendingAttack.confirmed}:null,
      reason,enemies};
  }

  // Attack planning uses the live game's available .move-target cells for the
  // NEXT step, and a conservative BFS over empty grid cells for future steps.
  // Manhattan-only movement could strand ranged characters behind allies or
  // in the corner: a correct detour sometimes initially increases distance.
  function pathWalkable(cell) {
    if (!cell || (cell.team !== 'unknown' && cell.team !== 'self')) return false;
    if(cell.lethal || cell.forecast)return false; // Do not route through currently marked impact squares.
    const el=cell.el;
    if (!el || el.querySelector?.('.unit') || el.matches?.('.unit')) return false;
    if (el.matches?.('[disabled], [aria-disabled="true"], [data-blocked="true"], .wall, .blocked, .impassable') ||
        el.querySelector?.('.wall, .blocked, .impassable')) return false;
    return true;
  }

  function adjacentCells(grid,cell) {
    const cols=grid.cols||8;
    return grid.info.filter(other=>Math.abs(other.row-cell.row)+Math.abs(other.col-cell.col)===1 &&
      other.row>=0 && other.col>=0 && other.col<cols);
  }

  function pathToAttackRange(grid,origin,enemy,range) {
    if (!grid || !origin || !enemy) return Infinity;
    if (dist(origin,enemy)<=range) return 0;
    const seen=new Set([origin.i]);
    const queue=[{cell:origin,steps:0}];
    for (let qi=0;qi<queue.length;qi++) {
      const {cell,steps}=queue[qi];
      for (const next of adjacentCells(grid,cell)) {
        if (seen.has(next.i) || !pathWalkable(next) || besideBoss(grid,next)) continue;
        if (dist(next,enemy)<=range) return steps+1;
        seen.add(next.i);
        queue.push({cell:next,steps:steps+1});
      }
    }
    return Infinity;
  }

  // Walk toward a verified teammate <50% without assuming the game has
  // authorized a heal. We evaluate paths on the 64 real cells for planning,
  // but the only click targets are live enabled .move-target tiles.
  function healerThreatAt(grid,cell){
    const adjacent=grid.enemies.filter(e=>e.team==='enemy' &&
      (!Number.isFinite(e.hp)||e.hp>0) && dist(cell,e)===1).length;
    const near=grid.enemies.filter(e=>e.team==='enemy' &&
      (!Number.isFinite(e.hp)||e.hp>0) && dist(cell,e)===2).length;
    return {adjacent,near};
  }

  // Shortest path to a tile within Mend's estimated range. Strict mode never
  // passes next to enemies. Relaxed mode does, but penalizes such exposure.
  // This metric chooses movement only; it NEVER authorizes casting Mend.
  function healerPathCost(grid,origin,patient,strict){
    if(!grid || !origin || !patient)return Infinity;
    const originCell=grid.info.find(c=>c.row===origin.row&&c.col===origin.col);
    if(!originCell)return Infinity;
    const costs=new Map([[originCell.i,0]]);
    const visited=new Set();
    // 64-cell board: bounded Dijkstra, no external dependencies or requests.
    for(let iteration=0;iteration<64;iteration++){
      let current=null,best=Infinity;
      for(const cell of grid.info){
        if(visited.has(cell.i))continue;
        const score=costs.get(cell.i)??Infinity;
        if(score<best){best=score;current=cell;}
      }
      if(!current || !Number.isFinite(best))break;
      const blockers=inferredLineBlockers(grid,current,patient);
      if(dist(current,patient)<=3 && blockers===0)return best;
      visited.add(current.i);
      for(const next of adjacentCells(grid,current)){
        if(visited.has(next.i) || !pathWalkable(next))continue;
        const {adjacent,near}=healerThreatAt(grid,next);
        if(strict && adjacent>0)continue;
        const cost=best+1+(strict ? near*0.35 : adjacent*5+near*0.75);
        if(cost<(costs.get(next.i)??Infinity))costs.set(next.i,cost);
      }
    }
    return Infinity;
  }
// At low/unknown personal HP, a Healer must not deliberately cross into
  // enemy adjacency simply to shorten a path. Above 50% it may do so only
  // when no usable strictly safe route exists. Existing red/amber escapes
  // remain separate and take precedence over this routine.
  function pickEmergencyHealerMove(grid,patients){
    const moves=getMoveTiles(grid);
    if(!moves.length || !patients.length)return null;
    const safeHP=Number.isFinite(grid.self.hp) &&
      grid.self.hp>HEALER_RISK_ALLOWED_ABOVE;
    const routeToPatient=(at,strict)=>{
      let best=Infinity;
      for(const patient of patients){
        const path=healerPathCost(grid,at,patient,strict);
        if(!Number.isFinite(path))continue;
        // Prioritise the lowest HP among similarly reachable patients; do
        // not chase an entirely unreachable patient across the board.
        const urgency=(HEAL_EMERGENCY_APPROACH_THRESHOLD-patient.hp)*3;
        best=Math.min(best,path-urgency);
      }
      return best;
    };
    const build=(strict)=>{
      const base=routeToPatient(grid.self,strict);
      return moves.map(tile=>{
        const threat=healerThreatAt(grid,tile);
        return {tile,score:routeToPatient(tile,strict),
          safety:movementSafety(grid,tile,'Healer'),
          threat,reverse:isImmediateReverse(grid,tile),
          recent:recentlyVisited(tile)};
      }).filter(c=>Number.isFinite(c.score) && (!strict || c.threat.adjacent===0))
        .filter(c=>!Number.isFinite(base) || 1+c.score<base+0.15)
        .sort((a,b)=>(a.score+Number(a.recent)*0.45+Number(a.reverse)*0.35)-
          (b.score+Number(b.recent)*0.45+Number(b.reverse)*0.35) ||
          a.threat.adjacent-b.threat.adjacent ||
          b.safety-a.safety || a.tile.i-b.tile.i);
    };
    // A safe detour can initially look like a backwards move on the screen.
    // Only relax the enemy-adjacency constraint if no safe advancing step is
    // currently available and own HP is verified strictly above 50%.
    const safe=build(true);
    if(safe.length)return safe[0].tile;
    if(safeHP){
      const exposed=build(false);
      if(exposed.length)return exposed[0].tile;
    }
    return null;
  }

  // Emergency (teammate <50%) dominates ordinary enemy/barricade pursuit.
  // Other wounded allies keep the old within-range Mend support behavior.
  function pickHealerSupportMove(grid,afterAttack=false){
    if(!grid?.self || currentClass()!=='Healer')return null;
    const emergencies=emergencyHealerAllies(grid);
    const wounded=woundedAllies(grid);
    if(!wounded.length)return null;
    const moves=getMoveTiles(grid);
    if(!moves.length)return null;
    const inMendRange=emergencies.filter(c=>dist(c,grid.self)<=3 &&
      inferredLineBlockers(grid,grid.self,c)===0);
    // Do not abandon a patient who can be healed from this position.
    if(emergencies.length && !inMendRange.length){
      return pickEmergencyHealerMove(grid,emergencies);
    }
    const within=wounded.filter(c=>dist(c,grid.self)<=3 &&
      inferredLineBlockers(grid,grid.self,c)===0);
    const safetyHere=movementSafety(grid,grid.self,'Healer');
    if(within.length){
      if(!afterAttack)return null;
      // After Mend or a damage skill, reposition only for a strong safety
      // improvement while remaining in Mend range of the current patient.
      const patients=emergencies.length?inMendRange:within;
      const choices=moves.filter(tile=>patients.some(a=>dist(tile,a)<=3) &&
        !recentlyVisited(tile) && !isImmediateReverse(grid,tile))
        .map(tile=>({tile,safety:movementSafety(grid,tile,'Healer')}))
        .filter(x=>x.safety>=safetyHere+15)
        .sort((a,b)=>b.safety-a.safety || a.tile.i-b.tile.i);
      return choices[0]?.tile||null;
    }
    // Legacy: modest support approach for non-emergency wounded allies.
    const pathScore=at=>{
      let best=Infinity;
      for(const patient of wounded){
        const path=pathToAttackRange(grid,at,patient,3);
        const urgency=patient.hp<HEAL_CRITICAL_THRESHOLD?1.25:0.25;
        const score=Number.isFinite(path)?path-urgency:dist(at,patient)+9-urgency;
        best=Math.min(best,score);
      }
      return best;
    };
    const base=pathScore(grid.self);
    const ranked=moves.map(tile=>({tile,score:pathScore(tile),
      safety:movementSafety(grid,tile,'Healer'),
      danger:grid.enemies.filter(e=>dist(tile,e)===1).length,
      reverse:isImmediateReverse(grid,tile),recent:recentlyVisited(tile)}));
    const safe=ranked.filter(x=>x.danger<=Math.max(1,grid.enemies.filter(e=>dist(grid.self,e)===1).length));
    const advancing=safe.filter(x=>x.score<base-.1);
    const fresh=advancing.filter(x=>!x.recent && !x.reverse);
    const pool=fresh.length?fresh:advancing;
    pool.sort((a,b)=>a.score-b.score || b.safety-a.safety || a.tile.i-b.tile.i);
    return pool[0]?.tile||null;
  }

  // Enemy names are stable across HIT/MOVE/SUPPORT status changes. A unit's
  // coordinates alone are not a reliable identity because enemies can move.
  function warriorEnemySignature(cell){
    return normalize(cell?.text||'').toLowerCase()
      .replace(/\b(?:hit|move|support|regeneration|regenera|row|cone|poison|burn|bleed|stun|interrupt)\b[\s\S]*$/i,'')
      .replace(/\s+/g,' ').trim();
  }

  function warriorCommittedTarget(grid){
    grid=movementGrid(grid);
    const focus=warriorEngagement;
    if(!grid?.self || !focus || isClownMode() || currentClass()!=='Warrior' ||
       focus.party!==partyId || focus.section!==rememberedSection ||
       now()-focus.at>90000)return null;
    // A named mandatory boss is higher priority than an ordinary engagement.
    if(specialBossObjective(grid,gameText())?.active || barricadeObjective(grid).active)return null;
    const matches=grid.enemies.filter(c=>
      warriorEnemySignature(c)===focus.signature &&
      (!Number.isFinite(c.hp) || c.hp>0) &&
      Math.abs(c.row-focus.row)+Math.abs(c.col-focus.col)<=2);
    matches.sort((a,b)=>
      (Math.abs(a.row-focus.row)+Math.abs(a.col-focus.col))-
      (Math.abs(b.row-focus.row)+Math.abs(b.col-focus.col)) || a.i-b.i);
    const target=matches[0];
    if(!target || dist(grid.self,target)>4 ||
       pathToAttackRange(grid,grid.self,target,1)>3)return null;
    // Track a moving foe, but expire if we stop actually hitting it.
    focus.row=target.row;focus.col=target.col;
    return target;
  }

  function pickWarriorCommitmentMove(grid,moves,enemy){
    if(!grid?.self || !enemy || !moves?.length || dist(grid.self,enemy)<=1)return null;
    const here=pathToAttackRange(grid,grid.self,enemy,1);
    if(!Number.isFinite(here) || here>3)return null;
    const options=moves.map(tile=>({tile,
        steps:pathToAttackRange(grid,tile,enemy,1),
        reverse:isImmediateReverse(grid,tile),recent:recentlyVisited(tile),
        safety:movementSafety(grid,tile,'Warrior')}))
      .filter(x=>x.steps<here && Number.isFinite(x.steps));
    const fresh=options.filter(x=>!x.reverse&&!x.recent);
    const pool=fresh.length?fresh:options.filter(x=>!x.reverse);
    pool.sort((a,b)=>a.steps-b.steps || b.safety-a.safety || a.tile.i-b.tile.i);
    return pool[0]?.tile||null;
  }

  function pickFocusEnemy(grid,role) {
    grid=movementGrid(grid);
    if(!grid?.self || !grid.enemies.length)return null;
    const barricade=barricadeObjective(grid);
    if(barricade.active)return barricade.target;
    const boss=specialBossObjective(grid,gameText());
    if(boss?.active)return boss.target;
    const range=RANGED_CLASSES.has(role)?3:1;
    const targets=grid.enemies.filter(enemy=>!Number.isFinite(enemy.hp)||enemy.hp>0)
      .map(enemy=>({enemy,
        steps:pathToAttackRange(grid,grid.self,enemy,range)}));
    const reachable=targets.filter(x=>Number.isFinite(x.steps));
    const available=reachable.length?reachable:targets;
    // Always prefer enemies in present weapon range; otherwise avoid wasting
    // Assassin melee turns pursuing a distant high-priority enemy while a
    // lower-priority reachable one is beside us. A nearby Healer/Mage still
    // wins when costs are similar.
    const inRange=available.filter(x=>x.steps===0);
    const pool=inRange.length?inRange:available;
    // Do not chase a finishing target through an entire 8x8 map. Prefer
    // one already attackable or reachable by a single legal short path.
    const finishers=pool.filter(x=>isFinisherEnemy(x.enemy) &&
      (inRange.length>0 || (Number.isFinite(x.steps)&&x.steps<=1)));
    if(finishers.length)return finishers.sort((a,b)=>
      compareFinishPriority(a.enemy,b.enemy)||a.steps-b.steps||a.enemy.i-b.enemy.i)[0].enemy;
    // The Warrior stays on its recently struck opponent if there is no
    // nearby easy kill, preserving the established anti-chasing policy.
    if(role==='Warrior'){const committed=warriorCommittedTarget(grid);if(committed)return committed;}
    return pool.sort((a,b)=>{
      const sa=Number.isFinite(a.steps)?a.steps:dist(grid.self,a.enemy)+3;
      const sb=Number.isFinite(b.steps)?b.steps:dist(grid.self,b.enemy)+3;
      if(inRange.length)return targetRank(a.enemy)-targetRank(b.enemy) ||
        (a.enemy.hp??1)-(b.enemy.hp??1) || a.enemy.i-b.enemy.i;
      const wa=sa+targetRank(a.enemy)*.7;
      const wb=sb+targetRank(b.enemy)*.7;
      return wa-wb || sa-sb || targetRank(a.enemy)-targetRank(b.enemy) ||
        (a.enemy.hp??1)-(b.enemy.hp??1) || a.enemy.i-b.enemy.i;
    })[0]?.enemy||null;
  }

  function warriorAdjacentCount(grid,cell){
    const clownBlocked=isClownMode()&&clownActiveJacks(grid).length>0;
    const seen=new Set();
    let count=0;
    for(const enemy of grid.enemies){
      if((Number.isFinite(enemy.hp)&&enemy.hp<=0) || dist(enemy,cell)!==1)continue;
      const oneBoss=normalFinalChampionCell(enemy)?`final:${enemy.bossKey}`:
        clownBossCell(enemy)?'boss:clown':null;
      if(oneBoss){
        if((clownBlocked && clownBossCell(enemy)) || seen.has(oneBoss))continue;
        seen.add(oneBoss);
      }
      count++;
    }
    return count;
  }

  // A legal move within the CURRENT turn can convert a one-target attack into
  // 2/3/4-target Cleave, or improve a 2-target position to 3/4. Never invent
  // a tile: callers supply only the game's live .move-target cells.
  function pickWarriorImmediateClusterMove(grid,moves,afterAttack=false){
    grid=movementGrid(grid);
    if(!grid?.self || !moves?.length)return null;
    const here=warriorAdjacentCount(grid,grid.self);
    const adjacentFocus=warriorCommittedTarget(grid) ||
      [...grid.enemies].filter(e=>dist(e,grid.self)===1)
        .sort((a,b)=>targetRank(a)-targetRank(b) || (a.hp??1)-(b.hp??1) || a.i-b.i)[0];
    const retainTarget=adjacentFocus && dist(grid.self,adjacentFocus)===1;
    const options=moves.map(tile=>({tile,adjacent:warriorAdjacentCount(grid,tile),
      safety:movementSafety(grid,tile,'Warrior'),
      recent:recentlyVisited(tile),reverse:isImmediateReverse(grid,tile)}))
      .filter(x=>x.adjacent>=2 && x.adjacent>here &&
        (!retainTarget || dist(x.tile,adjacentFocus)===1));
    if(!options.length)return null;
    // Avoid oscillation unless there is a genuinely better multi-target tile.
    // After the skill has been used, also avoid undoing the previous move
    // merely for an additional target that might disappear next turn.
    const fresh=options.filter(x=>!x.reverse && !x.recent);
    const valid=fresh.length?fresh:options.filter(x=>!x.reverse &&
      (!afterAttack || x.adjacent>=here+2));
    if(!valid.length)return null;
    valid.sort((a,b)=>b.adjacent-a.adjacent || b.safety-a.safety || a.tile.i-b.tile.i);
    return valid[0].tile;
  }

  // Reachable 2-target Cleave square, including detours around occupied tiles.
  // Every real movement still uses a live .move-target; this BFS never clicks
  // an inferred location. Recomputed from scratch as enemies move each turn.
  function warriorClusterSteps(grid,origin){
    if(warriorAdjacentCount(grid,origin)>=2)return 0;
    const visited=new Set([origin.i]);
    const queue=[{cell:origin,steps:0}];
    for(let qi=0;qi<queue.length;qi++){
      const {cell,steps}=queue[qi];
      if(steps>=WARRIOR_CLUSTER_MAX_STEPS)continue;
      for(const next of adjacentCells(grid,cell)){
        if(visited.has(next.i)||!pathWalkable(next))continue;
        visited.add(next.i);
        if(warriorAdjacentCount(grid,next)>=2)return steps+1;
        queue.push({cell:next,steps:steps+1});
      }
    }
    return Infinity;
  }

  function pickWarriorClusterMove(grid,moves,afterAttack){
    if(!grid?.self || !moves.length)return null;
    const hereEnemies=warriorAdjacentCount(grid,grid.self);
    // An immediately available 3/4-target position is better than remaining
    // on 2, and an immediately available 2+ target position is better than 1.
    const improved=pickWarriorImmediateClusterMove(grid,moves,afterAttack);
    if(improved)return improved;
    // Do not abandon an already-adjacent foe for a distant 2+ target pack.
    // A one-step AoE improvement retaining this foe was checked above.
    if(hereEnemies>=1)return null;
    if(warriorCommittedTarget(grid))return null;
    const startSteps=warriorClusterSteps(grid,grid.self);
    if(!Number.isFinite(startSteps)||startSteps===0)return null;
    const candidates=moves.map(tile=>({tile,steps:warriorClusterSteps(grid,tile),
      adjacent:warriorAdjacentCount(grid,tile),
      safety:movementSafety(grid,tile,'Warrior'),
      reverse:isImmediateReverse(grid,tile),recent:recentlyVisited(tile)}))
      .filter(c=>Number.isFinite(c.steps) && c.steps<startSteps);
    if(!candidates.length)return null;
    // After using a skill, do not abandon an adjacent foe just to chase a
    // theoretical distant cluster. Move only when a cluster is near.
    if(afterAttack && hereEnemies===1 && startSteps>2)return null;
    const fresh=candidates.filter(c=>!c.recent&&!c.reverse);
    const pool=fresh.length?fresh:candidates;
    pool.sort((a,b)=>a.steps-b.steps || b.adjacent-a.adjacent ||
      b.safety-a.safety || a.tile.i-b.tile.i);
    return pool[0]?.tile||null;
  }

  // Party cohesion is an OPTIONAL positional preference. It must never
  // override emergency healing, objectives, verified attack targets or
  // escape from red/yellow danger tiles. Allied positions are only as fresh
  // as the current visible board; no cross-client assumptions are made.
  function partyFormationMetrics(grid,at){
    if(!grid?.self || !at)return null;
    const members=grid.allies.filter(a=>a && a.el?.isConnected && a.team==='ally' &&
      Number.isInteger(a.row) && Number.isInteger(a.col) && a.hp!==0);
    if(members.length<2)return null;
    const median=values=>{const a=values.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)];};
    const anchor={row:median(members.map(a=>a.row)),col:median(members.map(a=>a.col))};
    const nearest=Math.min(...members.map(a=>dist(at,a)));
    const support=members.filter(a=>/\b(?:warrior|tank)\b/i.test(a.text||''));
    const frontline=support.length?Math.min(...support.map(a=>dist(at,a))):null;
    return {nearest,anchorDistance:dist(at,anchor),frontline,
      friendsNear:members.filter(a=>dist(at,a)<=3).length,allies:members.length};
  }

  function partyFormationPenalty(grid,at,role){
    const m=partyFormationMetrics(grid,at);
    if(!m)return 0;
    const ranged=RANGED_CLASSES.has(role);
    // Do not collapse all classes on the same tile; only penalize isolation.
    const nearestPenalty=Math.max(0,m.nearest-(ranged?3:4))*(ranged?6:2);
    const centerPenalty=Math.max(0,m.anchorDistance-(ranged?4:6))*(ranged?3.5:1);
    const frontlinePenalty=ranged && m.frontline!==null ?
      Math.max(0,m.frontline-5)*2 : 0;
    return nearestPenalty+centerPenalty+frontlinePenalty;
  }

  function pickPartyRegroupMove(grid){
    if(!grid?.self || grid.self.lethal || grid.self.forecast)return null;
    const role=currentClass()||'Mage';
    if(!RANGED_CLASSES.has(role))return null;
    if(currentClass()==='Healer' && emergencyHealerAllies(grid).length)return null;
    if(isClownMode() && clownActiveJacks(grid).length)return null;
    if(barricadeObjective(grid).active || specialBossObjective(grid,gameText())?.active ||
       eggCartObjective(grid,gameText()).active)return null;
    const before=partyFormationMetrics(grid,grid.self);
    if(!before || (before.nearest<=3 && before.anchorDistance<=4 &&
       (before.frontline===null || before.frontline<=5)))return null;
    const riskHere=grid.enemies.filter(e=>dist(e,grid.self)===1).length;
    const base=partyFormationPenalty(grid,grid.self,role);
    const ranked=getMoveTiles(grid).filter(c=>!recentlyVisited(c) &&
       !isImmediateReverse(grid,c)).map(tile=>({tile,
         gain:base-partyFormationPenalty(grid,tile,role),
         exposure:grid.enemies.filter(e=>dist(e,tile)===1).length,
         safety:movementSafety(grid,tile,role)}))
      .filter(x=>x.gain>=3 && x.exposure<=riskHere);
    ranked.sort((a,b)=>b.gain-a.gain || a.exposure-b.exposure ||
      b.safety-a.safety || a.tile.i-b.tile.i);
    return ranked[0]?.tile||null;
  }

  function movementSafety(grid,tile,role) {
    const ranged=RANGED_CLASSES.has(role);
    // A four-cell Champion is one enemy, not four independent threats.
    const threatsAtDistance=steps=>{
      const seen=new Set();
      return (grid.threats||grid.enemies).filter(e=>{
        if(dist(tile,e)!==steps)return false;
        if(!normalFinalChampionCell(e))return true;
        const key=e.bossKey;
        if(seen.has(key))return false;
        seen.add(key);
        return true;
      }).length;
    };
    const adjacent=threatsAtDistance(1);
    const near=threatsAtDistance(2);
    const allyDistance=grid.allies.length?Math.min(...grid.allies.map(a=>dist(tile,a))):0;
    const freeNeighbors=adjacentCells(grid,tile).filter(pathWalkable).length;
    // An isolated corner is a bad destination even if its Euclidean distance
    // looks good. Pathing is still subordinate to the game's legal move cells.
    // New 10-section main route: ordinary enemy ATK increased by 15% at
    // equivalent depth. Apply a conservative positional threat multiplier,
    // not a fabricated HP/damage estimate or extra hazard telegraphs.
    const enemyThreatMultiplier=/^\d+\/10$/.test(latestSection) && !isClownMode()?1.15:1;
    return -(ranged?30:7)*adjacent*enemyThreatMultiplier -(ranged?6:2)*near*enemyThreatMultiplier -
      (ranged&&allyDistance>4?9:0) -
      partyFormationPenalty(grid,tile,role) + Math.min(freeNeighbors,3)*2;
  }

  function pickCartDefenseMove(grid, afterAttack, objective) {
    const moves=getMoveTiles(grid);
    if(!moves.length)return null;
    const role=currentClass()||'Mage';
    if(role==='Tank'){
      const packMove=pickTankPackMove(grid);
      if(packMove)return packMove;
    }
    const ranged=RANGED_CLASSES.has(role);
    const range=ranged?3:1;
    const threats=grid.enemies.filter(e=>cartThreat(objective,e).threat);
    const at=grid.self;
    const nearestEnemyAt=grid.enemies.filter(e=>dist(at,e)<=range).length;
    const currentCartD=cartDistance(objective,at);
    const nearestThreat=(point)=>threats.length?Math.min(...threats.map(e=>dist(point,e))):Infinity;
    const score=(point)=>{
      const cartD=cartDistance(objective,point);
      const inRange=threats.filter(e=>dist(point,e)<=range).length;
      const anyInRange=grid.enemies.filter(e=>dist(point,e)<=range).length;
      const danger=grid.enemies.filter(e=>dist(point,e)===1).length;
      // The cart, not a distant healer, is the positional objective here.
      return inRange*13+Math.min(anyInRange,2)*2-
        Math.max(0,cartD-2)*19 - danger*(ranged?16:5) -
        Math.min(nearestThreat(point),8)*(threats.length?1.5:0);
    };
    if(currentCartD<=3 && !threats.length)return null;
    const baseline=score(at);
    const ranked=moves.filter(c=>!isImmediateReverse(grid,c)&&!recentlyVisited(c)).map(tile=>({
      tile,cartD:cartDistance(objective,tile),score:score(tile)
    })).filter(item=>Number.isFinite(item.cartD));
    ranked.sort((a,b)=>b.score-a.score||a.cartD-b.cartD||a.tile.i-b.tile.i);
    const best=ranked[0];
    if(!best)return null;
    // If already protecting the cart and able to attack, move only for a
    // meaningful tactical improvement, not for minor score fluctuations.
    const minimumGain=afterAttack||nearestEnemyAt?8:3;
    return best.score>=baseline+minimumGain?best.tile:null;
  }

  function pickCaptainMove(grid, afterAttack, objective, forcePursuit=false) {
    if(!grid?.self || !objective?.active || !objective.target)return null;
    const moves=getMoveTiles(grid);
    if(!moves.length)return null;
    const role=currentClass()||'Mage';
    const range=RANGED_CLASSES.has(role)?3:1;
    const boss=objective.target;
    const bossTiles=Array.isArray(objective.footprint)&&objective.footprint.length?
      objective.footprint:[boss];
    const bossDistance=at=>Math.min(...bossTiles.map(t=>dist(at,t)));
    const bossSteps=at=>Math.min(...bossTiles.map(t=>pathToAttackRange(grid,at,t,range)));
    const here=grid.self;
    const currentDistance=bossDistance(here);
    // When already in firing range, preserve the position for the next shot.
    // This objective must not be abandoned for ordinary Healers or Archers.
    if(currentDistance<=range && !forcePursuit)return null;
    if(currentDistance<=range && forcePursuit){
      // No attack marker despite being geometrically close to the Champion.
      // Look for a genuinely better firing angle; never take a pointless
      // scenic route around the board to chase a secondary mob.
      if(objective.type==='final-champion')
        return pickBlockedShotMove(grid,bossTiles);
      const valid=moves.filter(tile=>bossDistance(tile)<=range &&
        !(RANGED_CLASSES.has(role) && grid.enemies.filter(e=>dist(tile,e)===1).length>=2));
      const fresh=valid.filter(tile=>!isImmediateReverse(grid,tile)&&!recentlyVisited(tile));
      const pool=fresh.length?fresh:valid.filter(tile=>!isImmediateReverse(grid,tile));
      const choices=pool.length?pool:valid;
      choices.sort((a,b)=>movementSafety(grid,b,role)-movementSafety(grid,a,role) ||
        Math.abs(dist(a,boss)-(range===3?2:1))-Math.abs(dist(b,boss)-(range===3?2:1)) || a.i-b.i);
      return choices[0]||null;
    }
    const currentSteps=bossSteps(here);
    const ranked=moves.map(tile=>{
      const steps=bossSteps(tile);
      const distance=bossDistance(tile);
      const pathProgress=Number.isFinite(currentSteps)&&Number.isFinite(steps)
        ? currentSteps-steps : -Infinity;
      // If occupied cells temporarily make BFS impossible, accept only a
      // strictly closer legal tile. Never move toward a corner instead.
      const advancing=pathProgress>0 ||
        (!Number.isFinite(currentSteps) && distance<currentDistance);
      const adjacent=grid.enemies.filter(e=>dist(tile,e)===1 &&
        (!normalFinalChampionCell(e) || e===bossTiles.find(b=>dist(tile,b)===1))).length;
      return {tile,steps,distance,pathProgress,adjacent,
        safety:movementSafety(grid,tile,role),
        recent:recentlyVisited(tile),reverse:isImmediateReverse(grid,tile),advancing};
    }).filter(x=>x.advancing);
    if(!ranked.length)return null;
    // Reject needlessly exposed steps whenever another advancing path exists.
    const nonExposed=ranked.filter(x=>x.adjacent<2);
    const safe=nonExposed.length?nonExposed:ranked;
    const fresh=safe.filter(x=>!x.recent&&!x.reverse);
    const pool=fresh.length?fresh:safe;
    pool.sort((a,b)=>
      (Number.isFinite(a.steps)?a.steps:999)-(Number.isFinite(b.steps)?b.steps:999) ||
      a.distance-b.distance || a.adjacent-b.adjacent || b.safety-a.safety || a.tile.i-b.tile.i);
    return pool[0].tile;
  }

  // Safer-than-centre-of-mass approach to mobs for the Tank. A highlighted
  // EMPTY move tile is mandatory. Do not go to a red/amber tile, flank away
  // from an objective or push into a mob pack when HP is critically low.
  function pickTankPackMove(grid){
    grid=movementGrid(grid);
    if(!grid?.self || isClownMode() || !grid.enemies?.length)return null;
    const hp=grid.self.hp;
    const maxAdjacent=Number.isFinite(hp) ? (hp<0.50?1:hp<0.75?2:4) : 2;
    if(tankMobsNear(grid,grid.self,1).length>=TANK_TAUNT_MIN_ENEMIES)return null;
    const live=tankMobsNear(grid,grid.self,99);
    if(live.length<TANK_TAUNT_MIN_ENEMIES)return null;
    const closePack=live.some(e=>live.some(other=>other!==e && dist(e,other)<=3));
    if(!closePack)return null;
    const moves=getMoveTiles(grid).filter(t=>
      !t.lethal && !t.forecast && !recentlyVisited(t) && !isImmediateReverse(grid,t));
    if(!moves.length)return null;
    const evaluate=pos=>{
      const adjacent=tankMobsNear(grid,pos,1).length;
      const near=tankMobsNear(grid,pos,2).length;
      const broad=tankMobsNear(grid,pos,3).length;
      const nearest=Math.min(...live.map(e=>dist(pos,e)));
      // When an ally is far behind, avoid pulling the Tank far away from
      // support for a marginal adjacency gain.
      const nearestAlly=grid.allies.length ? Math.min(...grid.allies.map(a=>dist(pos,a))) : 0;
      const isolation=Math.max(0,nearestAlly-4);
      return {adjacent,near,broad,nearest,score:adjacent*12+near*4+broad*1.2-
        nearest*2-isolation*5+movementSafety(grid,pos,'Tank')*.15};
    };
    const baseline=evaluate(grid.self);
    const options=moves.map(tile=>({tile,...evaluate(tile)}))
      .filter(x=>x.adjacent<=maxAdjacent && x.near>=2 &&
        (x.adjacent>baseline.adjacent || x.score>=baseline.score+2.8));
    options.sort((a,b)=>
      (b.adjacent>=TANK_TAUNT_MIN_ENEMIES?1:0)-(a.adjacent>=TANK_TAUNT_MIN_ENEMIES?1:0) ||
      b.score-a.score || a.nearest-b.nearest || a.tile.i-b.tile.i);
    return options[0]?.tile||null;
  }

  function pickMove(grid,afterAttack=false,forcePursuit=false) {
    if(!grid?.self)return null;
    if(grid.self.lethal)return pickMarkedLethalEscapeMove(grid);
    if(grid.self.forecast)return pickForecastEscapeMove(grid);
    if(currentClass()==='Healer' && emergencyHealerAllies(grid).length){
      // A mandatory low-HP patient stays the movement objective even when
      // no currently safe route exists. Attacks can still happen this turn,
      // but do not wander away toward a barricade or an enemy cluster.
      return pickHealerSupportMove(grid,afterAttack);
    }
    if(isClownMode())return pickClownApproachMove(grid,afterAttack);
    if(barricadeObjective(grid).active)return pickBarricadeMove(grid,afterAttack,forcePursuit);
    if(currentClass()==='Healer' && woundedAllies(grid).length){
      // Staying to heal is more important than pursuing an enemy.
      return pickHealerSupportMove(grid,afterAttack);
    }
    if(!grid.enemies.length)return null;
    if(grid.clearFirst && grid.offBoss===undefined){
      // Ranged classes: tiles beside the boss only when nothing else leads to an ordinary enemy.
      const board=movementGrid(grid);
      const away=RANGED_CLASSES.has(currentClass()||'Mage')?pickMove({...board,offBoss:true},afterAttack,forcePursuit):null;
      return away || (afterAttack && RANGED_CLASSES.has(currentClass()||'Mage') ? null :
        pickMove({...board,offBoss:false},afterAttack,forcePursuit));
    }
    const threats=grid.threats||grid.enemies;
    const text=gameText();
    const boss=specialBossObjective(grid,text);
    if(boss?.active)return pickCaptainMove(grid,afterAttack,boss,forcePursuit);
    const objective=eggCartObjective(grid,text);
    if(objective.active && objective.verifiedAnchor)
      return pickCartDefenseMove(grid,afterAttack,objective);
    const moves=getMoveTiles(grid);
    if(!moves.length)return null;
    const role=currentClass()||'Mage';
    const ranged=RANGED_CLASSES.has(role);
    const range=ranged?3:1;
    const focus=pickFocusEnemy(grid,role);
    if(!focus)return null;
    // Prefer efficient Cleave positioning for Warriors. Only after a cluster
    // fails to yield a legal advancing step do we chase a role-priority enemy.
    if(role==='Warrior'){
      const committed=warriorCommittedTarget(grid);
      if(committed){
        // After striking an adjacent enemy, hold melee position for the next
        // turn instead of drifting toward a pack that may move away.
        if(dist(grid.self,committed)===1)return null;
        const pursuit=pickWarriorCommitmentMove(grid,moves,committed);
        if(pursuit)return pursuit;
        // A live nearby focus exists but no verified advancing step does.
        return null;
      }
      const clusterMove=pickWarriorClusterMove(grid,moves,afterAttack);
      if(clusterMove)return clusterMove;
    }
    const currentSteps=pathToAttackRange(grid,grid.self,focus,range);
    const currentlyInRange=grid.enemies.some(e=>dist(grid.self,e)<=range);
    const threatNow=threats.filter(e=>dist(grid.self,e)===1).length;

    // After using a skill, optional regrouping can close a large gap to the
    // party. This is intentionally not a pre-attack movement: a valid attack
    // from the current position must be executed first. Hazards and missions
    // were already resolved before reaching this ordinary-combat branch.
    if(afterAttack && ranged && threatNow===0){
      const regroup=pickPartyRegroupMove(grid);
      if(regroup)return regroup;
    }
    // Holding a good firing position is better than moving for marginal gain.
    if(afterAttack && ranged && currentlyInRange && threatNow===0)return null;

    const ranked=moves.map(tile=>{
      const steps=pathToAttackRange(grid,tile,focus,range);
      const safety=movementSafety(grid,tile,role);
      const protectedTargets=grid.enemies.filter(e=>dist(tile,e)<=range).length;
      return {tile,steps,safety,protectedTargets,
        progress:Number.isFinite(steps)&&Number.isFinite(currentSteps)
          ? currentSteps-steps : dist(grid.self,focus)-dist(tile,focus),
        adjacent:warriorAdjacentCount(grid,tile),
        recent:recentlyVisited(tile),reverse:isImmediateReverse(grid,tile)};
    }).filter(item=>Number.isFinite(item.steps) || !Number.isFinite(currentSteps));
    if(!ranked.length && !forcePursuit)return null;

    if(forcePursuit || !currentlyInRange) {
      // We can already reach a foe geometrically, yet the game did not mark
      // any target as legal (line of sight, status, or a temporarily stale
      // skill state). Do not blindly chase another target down the board.
      // Instead reposition laterally only if it retains at least one foe in
      // attack range, creates a useful new angle or reduces actual exposure.
      // This branch never invents a legal movement tile; all choices come
      // from the current game's .move-target markers.
      if(forcePursuit && currentlyInRange && currentSteps===0){
        const coverage=at=>grid.enemies.filter(e=>dist(at,e)<=range).length;
        const score=at=>coverage(at)*4 + movementSafety(grid,at,role)*.23 +
          Math.min(adjacentCells(grid,at).filter(pathWalkable).length,3)*1.2;
        const baseline=score(grid.self);
        const options=moves.map(tile=>({tile,coverage:coverage(tile),
          score:score(tile),recent:recentlyVisited(tile),
          reverse:isImmediateReverse(grid,tile),
          danger:threats.filter(e=>dist(tile,e)===1).length}))
          .filter(o=>o.coverage>0 && (!ranged || o.danger<=Math.max(1,threatNow)));
        const fresh=options.filter(o=>!o.recent&&!o.reverse);
        const pool=fresh.length?fresh:options.filter(o=>!o.reverse);
        pool.sort((a,b)=>b.score-a.score || b.coverage-a.coverage ||
          a.danger-b.danger || a.tile.i-b.tile.i);
        const best=pool[0];
        // Require a meaningful benefit, except for a fresh lateral step when
        // the current square has no verified target despite geometric reach.
        if(best && (best.score>=baseline+1.5 ||
          (!best.recent && !best.reverse && best.score>=baseline-.5)))
          return best.tile;
        return null;
      }
      // A nearby geometric target is not necessarily a legal game target.
      // When no skill can be cast, pursue/reposition rather than standing idle.
      // First choose legal forward progress. Only backtrack if there is NO
      // non-revisited advancing tile; this avoids a 4,3 <-> 5,3 loop while
      // still allowing necessary detours around occupied tiles.
      const advancing=ranked.filter(item=>item.progress>0 &&
        !(ranged && threats.filter(e=>dist(item.tile,e)===1).length>=2));
      const fresh=advancing.filter(item=>!item.recent);
      const pool=fresh.length?fresh:advancing.filter(item=>!item.reverse || item.progress>=2);
      pool.sort((a,b)=>b.progress-a.progress || b.safety-a.safety ||
        b.protectedTargets-a.protectedTargets || a.tile.i-b.tile.i);
      if(pool.length)return pool[0].tile;
      // When the preferred enemy is surrounded by allies or retreats,
      // recompute a legal step toward ANY currently reachable enemy. This
      // permits a detour (or changing target) instead of waiting in place.
      const alternatives=moves.map(tile=>{
        const all=grid.enemies.map(e=>({e,steps:pathToAttackRange(grid,tile,e,range)}))
          .filter(x=>Number.isFinite(x.steps));
        const best=all.sort((a,b)=>a.steps+targetRank(a.e)*.7-b.steps-targetRank(b.e)*.7)[0];
        const base=grid.enemies.map(e=>({e,steps:pathToAttackRange(grid,grid.self,e,range)}))
          .filter(x=>Number.isFinite(x.steps))
          .sort((a,b)=>a.steps+targetRank(a.e)*.7-b.steps-targetRank(b.e)*.7)[0];
        return {tile,steps:best?.steps??Infinity,
          progress:base?base.steps-(best?.steps??Infinity):0,
          inRange:best?.steps===0,reverse:isImmediateReverse(grid,tile),
          recent:recentlyVisited(tile),safety:movementSafety(grid,tile,role)};
      }).filter(x=>Number.isFinite(x.steps) && (!ranged || threats.filter(e=>dist(x.tile,e)===1).length<2));
      // If temporarily blocked by occupied cells, do not manufacture illegal
      // moves; the game offers the only authoritative move tiles.
      if(!alternatives.length)return null;
      const freshAlt=alternatives.filter(x=>!x.reverse&&!x.recent);
      const alt=freshAlt.length?freshAlt:alternatives.filter(x=>!x.reverse);
      const finalPool=alt.length?alt:alternatives;
      finalPool.sort((a,b)=>b.progress-a.progress || b.inRange-a.inRange ||
        a.steps-b.steps || b.safety-a.safety || a.tile.i-b.tile.i);
      // Do not step away from the nearest reachable enemy solely because a
      // tile is free. The old unconditional finalPool[0] caused aimless
      // movement and revisits when the target changed across rounds.
      const best=finalPool[0];
      if(!best)return null;
      if(best.progress>0 || best.inRange && !currentlyInRange)return best.tile;
      // A forced detour is allowed only when the present square is unsafe
      // and the destination demonstrably improves exposure. Otherwise stay
      // put and let the game advance or produce a new valid target marker.
      if(forcePursuit && best.safety>=movementSafety(grid,grid.self,role)+12 &&
         !best.reverse && !best.recent)return best.tile;
      return null;
    }

    // Preserve a usable attack position. Mage, Archer and Healer should
    // normally fight from 2-3 tiles away, not adjacent to a hostile.
    const staySafety=movementSafety(grid,grid.self,role);
    const currentReach=grid.enemies.filter(e=>dist(grid.self,e)<=range).length;
    const safer=ranked.filter(item=>item.protectedTargets>0 &&
      item.safety>=staySafety+8 && !item.reverse && !item.recent &&
      !(ranged && item.protectedTargets<currentReach && threatNow===0));
    if(ranged && threatNow>0){
      const retreat=ranked.filter(item=>!item.reverse&&!item.recent &&
        item.protectedTargets>0 && threats.filter(e=>dist(item.tile,e)===1).length<threatNow);
      if(retreat.length){
        retreat.sort((a,b)=>b.safety-a.safety || b.protectedTargets-a.protectedTargets ||
          a.steps-b.steps || a.tile.i-b.tile.i);
        return retreat[0].tile;
      }
    }
    if(role==='Warrior'){
      // Stay on a two-target Cleave position; otherwise only move to create
      // an actual extra adjacent target, not to chase a distant healer.
      const stayAdj=warriorAdjacentCount(grid,grid.self);
      if(stayAdj>=2)return null;
      const better=ranked.filter(item=>item.adjacent>stayAdj && !item.reverse && !item.recent);
      better.sort((a,b)=>b.adjacent-a.adjacent || b.safety-a.safety || a.tile.i-b.tile.i);
      if(better.length)return better[0].tile;
      return null;
    }
    safer.sort((a,b)=>b.safety-a.safety || b.protectedTargets-a.protectedTargets ||
      a.steps-b.steps || a.tile.i-b.tile.i);
    return safer[0]?.tile||null;
  }

  function pickRecoveryMove(grid) {
    if(!grid?.self)return null;
    if(grid.self.lethal)return pickMarkedLethalEscapeMove(grid);
    if(grid.self.forecast)return pickForecastEscapeMove(grid);
    if(currentClass()==='Healer' && emergencyHealerAllies(grid).length){
      return pickHealerSupportMove(grid,false);
    }
    if(isClownMode())return pickClownApproachMove(grid,false);
    if(barricadeObjective(grid).active)return pickBarricadeMove(grid,false,true);
    if(currentClass()==='Healer' && woundedAllies(grid).length)
      return pickHealerSupportMove(grid,false);
    if(!grid.enemies.length)return null;
    grid=movementGrid(grid);
    const boss=specialBossObjective(grid,gameText());
    // Never chase generic Healers/Mages when the live board contains the
    // mandatory Ward-Keeper or Raider Captain mission target.
    if(boss?.active)return pickCaptainMove(grid,false,boss);
    const moves=getMoveTiles(grid);
    if(!moves.length)return null;
    const role=currentClass()||'Mage';
    if(role==='Warrior'){
      const committed=warriorCommittedTarget(grid);
      if(committed)return pickWarriorCommitmentMove(grid,moves,committed);
      // There is already a live enemy within melee range: do not head to
      // the far side of the board for a speculative cluster.
      if(warriorAdjacentCount(grid,grid.self)>0)return null;
      const cluster=pickWarriorClusterMove(grid,moves,false);
      if(cluster)return cluster;
    }
    const range=RANGED_CLASSES.has(role)?3:1;
    const threats=(at)=>(grid.threats||grid.enemies).filter(e=>dist(at,e)===1).length;
    const objective=eggCartObjective(grid,gameText());
    // No target is confirmed attackable. A legal reposition may still save
    // the turn, particularly when all skill cards are disabled by the game.
    // Avoid adjacent threats, oscillation and cart abandonment.
    const evalPosition=at=>{
      const targets=grid.enemies.map(e=>({e,d:dist(at,e)})).sort((a,b)=>
        targetRank(a.e)-targetRank(b.e)||a.d-b.d);
      const best=targets[0];
      const reachable=grid.enemies.filter(e=>dist(at,e)<=range);
      const closeness=best?Math.min(9,best.d):9;
      const cartPenalty=objective.active&&objective.verifiedAnchor ?
        Math.max(0,cartDistance(objective,at)-3)*5 : 0;
      return reachable.length*3-closeness*2 + movementSafety(grid,at,role)*.45 -cartPenalty;
    };
    const baseline=evalPosition(grid.self);
    const candidates=moves.filter(tile=>!recentlyVisited(tile)&&!isImmediateReverse(grid,tile))
      .map(tile=>({tile,score:evalPosition(tile),danger:threats(tile)}))
      .filter(x=>x.danger <= Math.max(1,threats(grid.self)));
    candidates.sort((a,b)=>b.score-a.score||a.danger-b.danger||a.tile.i-b.tile.i);
    return candidates.length && candidates[0].score>baseline+.5 ? candidates[0].tile : null;
  }

  // A red lethal/amber forecast marker resolves at round end in the observed
  // fights. A skill can precede an escape if both actions can finish before
  // the timer expires. This routine never clicks anything: it only decides
  // whether to let the ordinary class-specific skill chooser run first.
  function canActBeforeHazardEscape(grid,text,selected,canMove,hasUsed,seconds,escape){
    if(!grid?.self || !canMove || !escape || hasUsed)return false;
    if(!Number.isFinite(seconds))return false; // Unknown timer -> escape first.
    if(pendingAttack?.round===combatRoundState(text,hasUsed)){
      // A pending request should not be overwritten; allow a brief window
      // for acknowledgement, but escape if the safe-movement window closes.
      return seconds>=3;
    }
    // Selecting a skill normally adds an extra click and DOM settle. Leave
    // more time when the right card is not already selected.
    const minimum=selected?5:7;
    if(seconds<minimum)return false;
    const choices=skillOptions(text).filter(o=>targetOptions(grid,o.name).length>0);
    if(selected && targetOptions(grid,selected).length)return true;
    // Some games retain a selected but untargetable skill. The combat routine
    // can switch to a usable alternative only if the live skill card exists.
    return choices.length>0;
  }

  // A ready click can end the current player's opportunity. It is NOT a
  // substitute for an unconfirmed attack, rescue, pending movement, or a live
  // lethal warning. The game decides when everybody is ready.
  function expeditionEndTurnReady(grid,text,key,moveId,hasUsed,canMove,seconds){
    if(!partyId || completed || paused || !grid?.self || !hasUsed)return {ok:false,why:'skill-not-verified'};
    if(!moveId || moveId!==key || !/^\d+\/\d+:\d+$/.test(moveId.slice(String(partyId).length+1)))
      return {ok:false,why:'round-id-unverified'};
    if(!Number.isFinite(seconds) || seconds<=1)return {ok:false,why:'countdown-unverified-or-expiring'};
    if(choiceTracking || activeChoiceModal())return {ok:false,why:'choice-open'};
    if(pendingAttack?.round===key && !pendingAttack.confirmed)return {ok:false,why:'attack-pending'};
    if(rescueAttempt?.round===key && rescueAttempt.stage!=='confirmed')return {ok:false,why:'rescue-pending'};
    // A yellow forecast is a movement constraint. On our own tile the escape
    // is evaluated first by runCombat and by pickMove below. An unconfirmed
    // escape is still a pending move. Preserve the existing red-board stop.
    if(grid.self.lethal)return {ok:false,why:'self-hazard'};
    if(grid.info?.some(c=>!!c.lethal))return {ok:false,why:'strike-warning-active'};
    // A previously sent movement is NOT proof of server acceptance. A delayed
    // render or refused move must not make the script skip a possible move.
    const movementRequest=[...moveHistory].reverse().find(m=>m.round===key);
    if(movementRequest && movementRequest.to!==`${grid.self.row},${grid.self.col}`)
      return {ok:false,why:'movement-awaiting-position-confirmation'};
    // If movement is still available, give the existing tactics one chance
    // first. If it deliberately returns null, there is nothing useful to do.
    if(canMove && pickMove(grid,true))return {ok:false,why:'beneficial-move-pending'};
    const button=buttonNamed('End turn');
    if(!button)return {ok:false,why:'native-button-unavailable'};
    if(/\b(?:ready|waiting|submitted|ended)\b/i.test(String(button.className||'')+' '+
       String(button.getAttribute('aria-label')||'')+' '+String(button.getAttribute('data-state')||'')))
      return {ok:false,why:'already-marked-ready'};
    const persisted=`${NS}${END_TURN_STORE_SUFFIX}${partyId}`;
    let previous=null;
    try{previous=safeJson(sessionStorage.getItem(persisted));}catch(_){}
    if(previous?.key===key && Number(previous.at)>0 && now()-Number(previous.at)<120000)
      return {ok:false,why:'already-sent-this-round'};
    if(requestedEndTurns.has(key))return {ok:false,why:'already-sent-this-round'};
    return {ok:true,button,storeKey:persisted,why:'skill-confirmed-movement-resolved'};
  }

  function tryExpeditionEndTurn(grid,text,key,moveId,hasUsed,canMove,seconds){
    const eligibility=expeditionEndTurnReady(grid,text,key,moveId,hasUsed,canMove,seconds);
    if(!eligibility.ok)return false;
    // Only mark the round after actionOnce accepts the click.
    if(!actionOnce(eligibility.button,'End turn (ready)',`${key}:end-turn`,450))return false;
    requestedEndTurns.add(key);
    try{sessionStorage.setItem(eligibility.storeKey,JSON.stringify({key,at:now()}));}catch(_){}
    coverageEvent(key,'endTurnRequested',true);
    return true;
  }

  // The neutral Guard button is separate from the Tank skill Shield Guard.
  // Both early and late Guard use one click path and the same round record.
  function requestGuard(text,grid,selected,canMove,key,reason=null) {
    if(!partyId || paused || completed || pendingAttack?.round===key ||
       rescueAttempt?.round===key || choiceTracking ||
       roundCoverage.some(r=>r.round===key && (r.guardRequested || r.skillConfirmed || r.targetRequested || r.endTurnRequested)))return false;
    const guard=buttonNamed('Guard');
    if(!guard || roundUsed(text) || activeChoiceModal())return false;
    if(!pacedCombatAllowed('guard',now()))return false;
    const snap=combatDecisionSnapshot(text,grid,selected,canMove,key,'guard-attempt');
    if(reason)snap.reason=reason;
    if(!actionOnce(guard,`Guard (${snap.reason}; ${grid.enemies.length} enemies)`,`${key}:guard`,400))return false;
    coverageEvent(key,'guardRequested',true);
    if(reason){
      coverageEvent(key,'earlyGuardReason',reason);
      coverageEvent(key,'observedStatuses',snap.skillReadiness.player.statuses);
    }
    stats.guards++;
    snap.guardClicked=true;
    appendCombatDecision(snap);
    return true;
  }

  function runCombat(text) {
    phase='Battle';
    // A real details modal is informational. Combat clicks behind it may be
    // intercepted or routed to another living unit. Leave a user-opened
    // modal alone instead of closing or clicking it without permission.
    const inspectOpen=getElements('dialog[open], [role="dialog"]',document).some(el=>
      /\badventurer details\b/i.test(textOf(el)));
    if(inspectOpen){phase='Battle · Adventurer details open (close to resume)';return false;}
    if(/(?:this battle has ended|time expired)/i.test(text)) return false;
    const grid=gridState();
    if(!grid){
      phase='Battle · grid selector unverified';
      captureGridProbe();
      if(now()-lastGridProblemNoteAt>20000){
        lastGridProblemNoteAt=now();
        note('Battle grid unverified: retaining game-only target safety; checking for frozen state');
      }
      return false;
    }
    if(!grid.self){
      phase='Battle · player absent (awaiting revival or render)';
      // The verified board lacks our player; do not control any other unit.
      // A return of the same verified player marker resumes combat normally.
      return false;
    }
    lastObjectiveState=combatObjective(grid,text);
    const hasUsed=roundUsed(text);
    const key=combatRoundState(text,hasUsed);
    const seconds=timerSeconds(text);
    noteClearFirst(grid);
    if(combatPace.round!==key){
      combatPace={round:key,seenAt:now(),remaining:seconds,lastAt:0,lastKind:null,clicks:0};
    }else combatPace.remaining=seconds;
    const selected=selectedSkillName(text);
    const moveId=moveRoundId(text);
    const canMove=(!moveId || !movedRoundKeys.has(moveId)) &&
      !/movement used this turn|movement used\b/i.test(text);

    const guardPending=!hasUsed && !!moveId && roundCoverage.some(r=>r.round===key && r.guardRequested);
    const guardReason=!hasUsed && !guardPending && !pendingAttack && moveId && moveId===key
      ? earlyGuardReason(grid) : null;

    // Red lethal: prepare an immediately usable skill first only when the
    // game already offers a verified safe exit AND the clock leaves time for
    // both actions. Otherwise escape first; never gamble on a late cast.
    // Once a skill has been used, the escape is always attempted immediately.
    if(grid.self.lethal){
      const escape=canMove?pickMarkedLethalEscapeMove(grid):null;
      const hazardLabel=isClownMode()?'Clown':'Expedition';
      const skillFirst=!guardReason && !guardPending && canActBeforeHazardEscape(grid,text,selected,canMove,hasUsed,seconds,escape);
      if(escape && !skillFirst && actionOnce(escape.actionEl||escape.el,
          `${hazardLabel} evade lethal tile (${escape.row},${escape.col})`,
          `${key}:lethal-escape:${escape.i}`,280)){
        rememberMove(grid,escape,key);
        coverageEvent(key,isClownMode()?'clownEscape':'hazardEscape',
          {from:[grid.self.row,grid.self.col],to:[escape.row,escape.col],secondsLeft:seconds});
        if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
        return true;
      }
      if(!escape && !clownNoEscapeRounds.has(key)){
        clownNoEscapeRounds.add(key);
        if(clownNoEscapeRounds.size>120)clownNoEscapeRounds.clear();
        note(`${hazardLabel} lethal-warning at ${grid.self.row},${grid.self.col}: ${canMove?'no verified legal safe exit':'movement unavailable this round'}; do not guess a tile`);
      }
    }

    // Amber/yellow incoming strikes follow the same skill-before-escape
    // rule when both actions fit in the remaining turn. A verified red or
    // amber marked destination is NEVER considered safe.
    if(grid.self.forecast && !grid.self.lethal){
      const escape=canMove?pickForecastEscapeMove(grid):null;
      const hazardLabel=isClownMode()?'Clown':'Expedition';
      const skillFirst=!guardReason && !guardPending && canActBeforeHazardEscape(grid,text,selected,canMove,hasUsed,seconds,escape);
      if(escape && !skillFirst && actionOnce(escape.actionEl||escape.el,
          `${hazardLabel} evade forecast strike (${escape.row},${escape.col})`,
          `${key}:forecast-escape:${escape.i}`,280)){
        rememberMove(grid,escape,key);
        coverageEvent(key,'forecastEscape',{
          from:[grid.self.row,grid.self.col],to:[escape.row,escape.col],
          warning:grid.self.forecast,secondsLeft:seconds});
        if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
        return true;
      }
      const noteKey=`${key}:forecast-stuck`;
      if(!escape && !seenAttempts.has(noteKey)){
        seenAttempts.set(noteKey,now());
        note(`${hazardLabel} incoming-strike warning at ${grid.self.row},${grid.self.col}: ${canMove?'no verified unmarked legal exit':'movement unavailable'}; no guessed move`);
      }
    }

    if(hasUsed && rescueAttempt?.round===key && rescueAttempt.stage!=='confirmed')
      safeTryRescue(text,key,true);
    if(!hasUsed){
      // A target request was submitted this round. Await explicit game
      // acknowledgement, do NOT click another target or Guard in this round.
      if(pendingAttack?.round===key){
        if(!pendingAttack.confirmed && now()-pendingAttack.at>1700 && lastPendingWarningRound!==key){
          lastPendingWarningRound=key;
          coverageEvent(key,'uncertainSkill',true);
          note(`Round ${key}: target click not yet acknowledged; no duplicate attack or Guard will be sent`);
        }
        return false;
      }
      // A Guard click does not prove acceptance. Wait for the live skill HUD
      // before post-action movement or End turn, even if the debuff disappears.
      if(guardPending)return false;
      if(guardReason){
        // Finish a Rescue already in flight. Do not open another inspection
        // or act on a stale selected card while the player is silenced.
        if(rescueAttempt?.round===key)return safeTryRescue(text,key,false);
        return requestGuard(text,grid,selected,canMove,key,guardReason);
      }
      const immediateSkillAvailable=!!(selected && targetOptions(grid,selected).length) ||
        skillOptions(text).some(o=>targetOptions(grid,o.name).length>0);
      const standingInHazard=!!(grid.self.lethal || grid.self.forecast);
      // Rescue stays higher priority in ordinary combat. On a marked impact
      // tile with a usable skill, postpone Rescue inspections that could
      // consume the remaining seconds needed for skill + safe movement.
      if(!(standingInHazard && immediateSkillAvailable) &&
         safeTryRescue(text,key,hasUsed))return true;
      // HEAL FIRST: if Mend can reach a wounded teammate, select/cast it even
      // if a damage skill was already selected. No class-specific attack may
      // take precedence over a valid healing opportunity.
      if(currentClass()==='Healer'){
        const need=healerHealingState(grid,text);
        const purifyReady=skillOptions(text).some(o=>o.name==='Purify');
        const purifyTargets=purifyReady?targetOptions(grid,'Purify'):[];
        // Purify before Mend when an ally (including self) is under 90% HP
        // and has bleed, poison or burn. Multiple debuffs rank first.
        if(purifyTargets.length){
          if(selected==='Purify'){
            const patient=purifyTargets[0];
            return requestTarget(patient.el.querySelector('.unit')||patient.el,'Purify',key,patient);
          }
          if(selected && selected!=='Purify'){
            const selectedCard=getElements('.skill, [data-skill]').find(el=>
              lower(textOf(el)).startsWith(lower(selected)+' '));
            if(selectedCard && actionOnce(selectedCard,`Cancel ${selected} for urgent Purify`,
                `${key}:cancel-for-purify`,400))return true;
          }else if(!selected){
            const purify=skillOptions(text).find(o=>o.name==='Purify');
            if(purify && actionOnce(purify.el,'Select skill Purify (cleanse priority)',
                `${key}:skill:Purify`,420))return true;
          }
          return false;
        }
        const healingTargets=targetOptions(grid,'Mend');
        const criticalPatients=emergencyHealerAllies(grid);
        const criticalCanHeal=healingTargets.some(c=>
          criticalPatients.some(p=>p.i===c.i));
        const ownCriticalHeal=need.mendReady && healingTargets.some(c=>
          c.team==='self' && Number.isFinite(c.hp) && c.hp<=HEALER_RISK_ALLOWED_ABOVE);
        if(criticalPatients.length && !criticalCanHeal && !ownCriticalHeal &&
           canMove && !standingInHazard && (seconds===null || seconds>2)){
          const toward=pickHealerSupportMove(grid,false);
          if(toward && actionOnce(toward.actionEl||toward.el,
              `Healer emergency approach ally below 50% (${toward.row},${toward.col})`,
              `${key}:urgent-heal-move:${toward.i}`,400)){
            rememberMove(grid,toward,key);
            coverageEvent(key,'emergencyHealerApproach',{
              to:[toward.row,toward.col],patientCount:criticalPatients.length,
              ownHP:Number.isFinite(grid.self.hp)?grid.self.hp:null});
            if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
            return true;
          }
        }
        if(need.mendReady && healingTargets.length){
          if(selected==='Mend'){
const patient=healingTargets[0];
            return requestTarget(patient.el.querySelector('.unit')||patient.el,'Mend',key,patient);
          }
          if(selected && selected!=='Mend'){
            const damageCard=getElements('.skill, [data-skill]').find(el=>
              lower(textOf(el)).startsWith(lower(selected)+' '));
            if(damageCard && actionOnce(damageCard,`Cancel ${selected} for urgent Mend`,`${key}:cancel-for-mend`,400))return true;
          }else if(!selected){
            const mend=skillOptions(text).find(o=>o.name==='Mend');
            if(mend && actionOnce(mend.el,'Select skill Mend (healing priority)',`${key}:skill:Mend`,420))return true;
          }
          // No enemy attack until the live game offers another safe decision.
          return false;
        }
        // Healer role comes before the barricade objective: if a wounded ally
        // cannot be healed from this tile, find a legal route toward them.
        // Movement is not guessed and does not override red/amber escapes.
        if(need.wounded.length && !healingTargets.length && canMove &&
           !immediateSkillAvailable && !standingInHazard){
          const toward=pickHealerSupportMove(grid,false);
          if(toward && actionOnce(toward.actionEl||toward.el,
              `Healer move toward injured ally (${toward.row},${toward.col})`,
              `${key}:heal-move:${toward.i}`,400)){
            rememberMove(grid,toward,key);
            if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
            return true;
          }
        }
      }
      // Clown protection phase: move toward living Jacks before spending a
      // round attacking unrelated enemies. Never move blindly; require the
      // game's highlighted safe movement tile. Emergency fleeing above wins.
      if(isClownMode() && canMove && !standingInHazard && (seconds===null || seconds>2)){
        const jacks=clownActiveJacks(grid);
        const range=RANGED_CLASSES.has(currentClass())?3:1;
        if(jacks.length && !jacks.some(c=>dist(c,grid.self)<=range)){
          const toward=pickClownApproachMove(grid,false);
          if(toward && actionOnce(toward.actionEl||toward.el,
              `Clown approach Jack-in-the-Box (${toward.row},${toward.col})`,
              `${key}:approach-jack:${toward.i}`,400)){
            rememberMove(grid,toward,key);
            if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
            return true;
          }
        }
      }
      // Break the Barricades is a MANDATORY objective for all six classes.
      // First approach a currently visible barricade using the game's legal
      // safe move targets, even when other mobs/pack attacks are available.
      // Once it is in range, try a live, game-validated skill before moving.
      if(!isClownMode() && canMove && !standingInHazard && (seconds===null || seconds>3)){
        const barriers=barricadeObjective(grid);
        if(barriers.active){
          const role=currentClass()||'Mage';
          const range=RANGED_CLASSES.has(role)?3:1;
          const anyNear=barriers.targets.some(c=>dist(c,grid.self)<=range);
          const selectedCanHit=!!selected && targetOptions(grid,selected).some(isBarricadeCell);
          // If every currently usable barricade skill was clicked twice from
          // this very tile without an acknowledgement, change angle before
          // issuing another unproductive request. Never change to a generic
          // pack/Healer position while a live barricade remains.
          const obstacleCards=currentClass()==='Warrior'?skillOptions(text).filter(o=>
            (o.name==='Cleave'||o.name==='Whirlwind') &&
            targetOptions(grid,o.name).some(isBarricadeCell)):[];
          const blockedAngle=obstacleCards.length>0 &&
            obstacleCards.every(o=>barricadeFailuresHere(grid,o.name)>=2);
          if(!anyNear || (selected && !selectedCanHit) || blockedAngle){
            const toward=pickBarricadeMove(grid,false,true);
            if(toward && actionOnce(toward.actionEl||toward.el,
                `Approach Reinforced Barricade (${toward.row},${toward.col})`,
                `${key}:barricade-move:${toward.i}`,400)){
              rememberMove(grid,toward,key);
              if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
              coverageEvent(key,'barricadePursuit',true);
              return true;
            }
          }
        }
      }
      // Clear first: only the objective is in reach, but one legal step brings an ordinary enemy into range. Step first,
      // then attack that enemy. Without such a step the objective is hit for free and the move comes afterwards.
      if(grid.clearFirst && canMove && !standingInHazard && (seconds===null || seconds>3) &&
         !(currentClass()==='Healer' && woundedAllies(grid).length)){
        const hitsFoe=skillOptions(text).some(o=>targetOptions(grid,o.name).some(c=>c.team==='enemy' && !isObjectiveCell(c)));
        const step=hitsFoe?null:pickMove(grid,false,true);
        const range=RANGED_CLASSES.has(currentClass()||'Mage')?3:1;
        if(step && clearingFoes(grid).some(e=>dist(step,e)<=range) &&
           actionOnce(step.actionEl||step.el,`Clear first: approach (${step.row},${step.col})`,`${key}:clear-first:${step.i}`,400)){
          rememberMove(grid,step,key);
          if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
          return true;
        }
      }
      // Tank: when no skill can currently hit, move toward an actual cluster
      // so a future Taunt can cover several distinct mobs. Never sacrifice
      // an immediately available attack, urgent Rescue or a mission objective.
      if(!isClownMode() && currentClass()==='Tank' &&
         !specialBossObjective(grid,text)?.active &&
         !barricadeObjective(grid).active &&
         !eggCartObjective(grid,text)?.active &&
         canMove && !immediateSkillAvailable && !standingInHazard &&
         (seconds===null || seconds>3)){
        const pack=pickTankPackMove(grid);
        if(pack && actionOnce(pack.actionEl||pack.el,
            `Tactical move (${pack.row},${pack.col}) · Tank approach Taunt pack`,
            `${key}:tank-pack:${pack.i}`,400)){
          rememberMove(grid,pack,key);
          if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
          return true;
        }
      }
      // Warrior: a legal immediate cluster move can precede a skill, since
      // the game permits movement plus one attack in the same turn. Skip the
      // optional step in the last three seconds to protect the attack timer.
      if(!isClownMode() && currentClass()==='Warrior' &&
         !specialBossObjective(grid,text)?.active && !barricadeObjective(grid).active &&
         canMove && !immediateSkillAvailable && !standingInHazard &&
         (seconds===null || seconds>3)){
        const cluster=pickWarriorImmediateClusterMove(grid,getMoveTiles(grid),false);
        if(cluster && actionOnce(cluster.actionEl||cluster.el,
            `Tactical move (${cluster.row},${cluster.col}) · Warrior Cleave ${warriorAdjacentCount(grid,cluster)} targets`,
            `${key}:warrior-cluster:${cluster.i}`,400)){
          rememberMove(grid,cluster,key);
          if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
          return true;
        }
      }
      if(selected){
        // Re-evaluate the BEST verified in-range skill before attacking.
        // Previously only Warrior corrected a stale selected card: Mage might
        // keep Arcane Bolt despite a viable two-target Chain Bolt. Healer
        // urgent Mend/Purify are already handled in the higher-priority block.
        // A marked danger tile needs more clock time to switch + attack +
        // escape, otherwise cast the already-legal selected skill first.
        if((seconds===null || seconds>(standingInHazard?7:2)) &&
           !skillSwitchRoundKeys.has(key)){
          const options=skillOptions(text).filter(o=>targetOptions(grid,o.name).length>0);
          const desired=chooseSkill(options,grid,text);
          const settled=!(lastActionName===`Select skill ${selected}` && now()-lastActionAt<950);
          if(desired && desired.name!==selected && settled &&
             actionOnce(desired.el,`Switch skill ${selected} -> ${desired.name}`,
               `${key}:optimal-switch:${selected}:${desired.name}`,420)){
            skillSwitchRoundKeys.add(key);
            if(skillSwitchRoundKeys.size>120)skillSwitchRoundKeys.clear();
            return true;
          }
        }
        const targets=targetOptions(grid,selected);
        if(targets.length){
          // Persist the live target count for future Chain Bolt diagnostics.
          if(selected==='Chain Bolt')
            coverageEvent(key,'chainEnemiesInRange',chainBoltEnemies(grid).length);
          const t=targets[0];
          return requestTarget(t.el.querySelector('.unit')||t.el,selected,key,t);
        }
        // A selected ability may lose its target when enemies move. Without
        // this fallback the older engine ignores other usable skill cards and
        // spends the turn moving/Guarding even when a different skill can hit.
        // Only one switch per round; never invent a target or retry a skill
        // request before the game's selected-card state has settled.
        const otherSkills=skillOptions(text).filter(o=>o.name!==selected &&
          targetOptions(grid,o.name).length>0);
        const alternative=chooseSkill(otherSkills,grid,text);
        const settled=!(lastActionName===`Select skill ${selected}` &&
          now()-lastActionAt<950);
        if(alternative && settled && !skillSwitchRoundKeys.has(key) &&
            (seconds===null || seconds>2)){
          if(actionOnce(alternative.el,
              `Switch skill ${selected} -> ${alternative.name}`,
              `${key}:switch:${selected}:${alternative.name}`,420)){
            skillSwitchRoundKeys.add(key);
            if(skillSwitchRoundKeys.size>120)skillSwitchRoundKeys.clear();
            return true;
          }
        }
      } else {
        const opts=skillOptions(text);
        // Do not activate Frost Bind or any support skill when there is no
        // valid recipient. Move first, then re-evaluate the fresh board.
        const viable=opts.filter(o=>targetOptions(grid,o.name).length>0);
        const choice=chooseSkill(viable,grid,text);
        if(choice && actionOnce(choice.el,`Select skill ${choice.name}`,`${key}:skill:${choice.name}`,420)){
          if(choice.name==='Chain Bolt')
            coverageEvent(key,'chainEnemiesInRange',chainBoltEnemies(grid).length);
          return true;
        }
      }
      const finalBoss=specialBossObjective(grid,text);
      const holdWarrior= currentClass()==='Warrior' && !barricadeObjective(grid).active &&
        !!warriorCommittedTarget(grid) &&
        dist(grid.self,warriorCommittedTarget(grid))===1;
      // A null barricade move means hold the objective position, NOT "try
      // anything". The old generic blocked-shot fallback could send the
      // Warrior chasing a mob pack away from the reinforced barricades.
      const barrierActive=barricadeObjective(grid).active;
      const move=canMove && !holdWarrior?(barrierActive
        ? pickMove(grid,false,true)
        : (pickMove(grid,false,true) ||
          (finalBoss?.type==='final-champion'
            ? pickBlockedShotMove(grid,finalBoss.footprint)
            : (pickBlockedShotMove(grid)||pickRecoveryMove(grid))))):null;
      if(move && actionOnce(move.actionEl||move.el,`Tactical move (${move.row},${move.col})`,`${key}:move:${move.i}`,400)){
        rememberMove(grid,move,key);
        if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
        return true;
      }
      // Diagnostic trace is taken AFTER attempting a legal move. At most one
      // idle snapshot per round, so 250 ms polling cannot flood diagnostics.
      const remaining=timerSeconds(text);
      if(!idleSeen.has(key))idleSeen.set(key,now());
      const canTargetSelected=!!(selected && targetOptions(grid,selected).length>0);
      const unselectedViable=!selected && skillOptions(text).some(o=>targetOptions(grid,o.name).length>0);
      if(!canTargetSelected && !unselectedViable && !noTargetLoggedRounds.has(key)){
        noTargetLoggedRounds.add(key);
        if(noTargetLoggedRounds.size>100)noTargetLoggedRounds.clear();
        const unavailable=combatDecisionSnapshot(text,grid,selected,canMove,key,'no-target-after-move-check');
        appendCombatDecision(unavailable);
        coverageEvent(key,'unavailableSkills',unavailable.skillReadiness.classification);
        if(unavailable.skillReadiness.player.statuses.length)
          coverageEvent(key,'observedStatuses',unavailable.skillReadiness.player.statuses);
      }
      // Ordinary fallback Guard waits until the final seconds with no
      // valid selected-skill target and no advancing safe move.
      const fallbackDue = (remaining!==null && remaining<=2) ||
        (remaining===null && now()-idleSeen.get(key)>7500);
      if(fallbackDue && !canTargetSelected && !unselectedViable)
        return requestGuard(text,grid,selected,canMove,key);
    } else {
      const move=canMove?pickMove(grid,true):null;
      if(move && actionOnce(move.actionEl||move.el,`Post-attack tactical move (${move.row},${move.col})`,`${key}:postmove:${move.i}`,400)){
        rememberMove(grid,move,key);
        if(moveId){movedRoundKeys.add(moveId);if(movedRoundKeys.size>100)movedRoundKeys.clear();}
        return true;
      }
      // The native End turn is only considered AFTER skill confirmation and
      // the already existing post-attack move policy has been evaluated.
      if(tryExpeditionEndTurn(grid,text,key,moveId,hasUsed,canMove,seconds))return true;
    }
    return false;
  }

  function activePhase(text) {
    if(isTerminal(text)) return 'Finished';
    if(/which passage will you take/i.test(text)) return 'Route voting';
    if(/decipher the vault entrance/i.test(text)) return 'Vault question';
    if(/a stronger resolve/i.test(text)) return 'Temporary power';
    if(sharedLootButton())return 'Battle loot · shared rewards';
    if(/the spoils of battle/i.test(text)) return 'Battle loot';
    if(/\btravelling\.\.\.|the party advances/i.test(text)) return 'Travelling';
    if(isBattlePhase(text)) return 'Battle';
    if(/\benter battle\b/i.test(text)) return 'Enter battle';
    return 'Waiting for game state';
  }

  function proceed(text) {
    // Information panels from the script are NOT phase changes. Resolve
    // script-owned details before inspecting votes/loot or combat controls.
    const details=adventurerDetailsDialog();
    if(details){settleAdventurerDetails(details,text);return;}
    if(rescueDetailClosePending){
      note(`Rescue details closed · combat may continue${rescueDetailClosePending.name?' · '+rescueDetailClosePending.name:''}`);
      rescueDetailClosePending=null;
    }
    // The updated shared-reward confirmation is an independent native choice
    // within THIS engine (not an external companion script).
    if(handleSharedLootChoice(text))return;
    if(handleVaultQuestion(text))return;
    // Re-evaluate the LIVE modal DOM on every tick. Body text is deliberately
    // not an authority for the active phase; a completed dialog's title may
    // remain in background content or in the last battle/loot log.
    const choice=activeChoiceModal();
    if(choice){
      const type=choice.type;
      const modalKey=`${partyId}:${sectionKey(text)}:${type}`;
      if(!choiceTracking || choiceTracking.key!==modalKey){
        choiceTracking={key:modalKey,type,since:now(),submittedAt:0,
          attempts:0,retryAttempted:false,selectedName:null,
          confirmClicked:false,confirmedAt:0};
        lastChoiceFailureNote=0;
      }
      if(answeredModalKey===modalKey){
        phase=type==='vote'?'Route vote requested · waiting for game':
          type==='power'?'Temporary power requested · verifying game':'Loot choice requested · waiting for game';
        if(choice.verified && confirmResolvedChoice(choice.root,choiceTracking))return;
        if(type==='power' && choice.verified && choiceTracking.submittedAt)
          retryPowerChoice(choice.root,choiceTracking);
        return;
      }
      // The first render can expose the heading before buttons/card handlers
      // become usable. Settle for 420 ms unless a timed choice is expiring.
      // Never hold a vote/power/loot choice until the last seconds.
      const modalTime=(textOf(choice.root).match(/(?:^|\s)(\d{1,2})\s*s(?:\b|$)/i)||[])[1];
      const secondsLeft=modalTime===undefined?null:Number(modalTime);
      if(choice.verified && now()-choiceTracking.since<MODAL_SETTLE_MS &&
         (secondsLeft===null || secondsLeft>3)){
        phase=`${type} choice · settling live controls`;
        return;
      }
      if(choice.verified && type==='vote'){
        const pause=votePauseLeft(choiceTracking.since,choice.root);
        if(pause){phase=`Route voting · voting in ${Math.ceil(pause/1000)}s`;return;}
      }
      if(choice.verified && type==='loot' && confirmResolvedChoice(choice.root,choiceTracking))return;
      const acted=choice.verified && (type==='vote'?chooseRoute(text):type==='power'?choosePower(text):handleLoot(text));
      if(!choice.verified){
        phase=`${type} choice · dialog heading visible, options unverified`;
        if(type==='vote'){
          saveVoteProbe(null);
          if(!lastChoiceSnapshot || lastChoiceSnapshot.type!=='vote' ||
             lastChoiceSnapshot.section!==latestSection)
            recordChoiceSnapshot(null,'vote');
        }
      }
      if(acted){
        answeredModalKey=modalKey;
        choiceTracking.submittedAt=now();
        return;
      }
      // The game distributes common drops automatically; it is NOT an error
      // to see a loot modal without any interactive Need/Greed button.
      if(type==='loot' && choice.verified && !buttonNamed('Need',choice.root) &&
        !buttonNamed('Roll need',choice.root) && !buttonNamed('Greed',choice.root) &&
        !buttonNamed('Roll greed',choice.root)){
        phase='Battle loot · automatic distribution (no action required)';
        return;
      }
      if(now()-choiceTracking.since>1700+(type==='vote'?VOTE_PAUSE_MS:0) &&
         now()-lastChoiceFailureNote>(now()-choiceTracking.since>30000?15000:3000)){
        lastChoiceFailureNote=now();
        note(`Choice ${type}: visible dialog, but no verified clickable option. Retrying DOM scan.`);
      }
      return;
    }
    if(choiceTracking){
      const elapsed=choiceTracking.submittedAt ? Math.round((now()-choiceTracking.submittedAt)/1000) : null;
      if(choiceTracking.submittedAt)note(`Choice ${choiceTracking.type}: dialog closed after ${elapsed}s (game accepted or timer expired; not independently verified)`);
      choiceTracking=null;
    }
    answeredModalKey=null;

    // Actionable game controls outrank any stale 'Travelling...' or old modal
    // sentence that remains in the page after a choice has completed.
    if(isBattlePhase(text)) {runCombat(text);return;}
    const enter=buttonNamed('Enter battle');
    if(enter){
      phase='Enter battle';
      actionOnce(enter,'Enter battle',`${partyId}:${sectionKey(text)}:enter`,380);
      return;
    }
    if(/travelling\.\.\.|the party advances/i.test(text)) {phase='Travelling';return;}
    phase='Waiting for the next section';
  }

  function recoveryBudget(t,explain=false) {
    recoveryTimes=recoveryTimes.filter(v=>Number.isFinite(v)&&v<=t&&t-v<RECOVERY_WINDOW_MS);
    if(recoveriesThisSession>=RECOVERY_MAX_PER_RUN){
      if(explain && t-lastRecoveryBudgetNoteAt>120000){
        lastRecoveryBudgetNoteAt=t;
        note(`Recovery stopped after ${RECOVERY_MAX_PER_RUN} reloads in this expedition; manual inspection needed`);
      }
      return false;
    }
    if(recoveryTimes.length>=RECOVERY_MAX_PER_WINDOW){
      if(explain && t-lastRecoveryBudgetNoteAt>120000){
        lastRecoveryBudgetNoteAt=t;
        const wait=Math.max(1,Math.ceil((recoveryTimes[0]+RECOVERY_WINDOW_MS-t)/1000));
        note(`Recovery rate limited: ${recoveryTimes.length}/${RECOVERY_MAX_PER_WINDOW} reloads in 20m; next slot in ~${wait}s`);
      }
      return false;
    }
    return true;
  }

  function recordRecovery(t,reason) {
    if(!recoveryBudget(t))return false;
    recoveriesThisSession++;
    recoveryTimes.push(t);
    lastRecoveredAt=t;
    sessionStorage.setItem(recoveryKey(partyId),JSON.stringify({
      at:t,count:recoveriesThisSession,times:recoveryTimes,reason
    }));
    return true;
  }

  function watchForStall(text,active) {
    if(!partyId || paused || completed)return;
    const t=now();
    // A hidden tab is explicitly NOT evidence of a frozen server battle.
    // Wait for the user to return and observe a fresh uninterrupted window.
    if(document.hidden){
      hiddenAt=hiddenAt||t;
      resumedAt=t;
      lastPhaseOrRoundAt=t;
      return;
    }
    if(t-resumedAt<FOREGROUND_GRACE_MS)return;
    const signature=`${phase}|${sectionKey(text)}|${roundKey(text)}`;
    if(signature!==lastPhaseOrRound){lastPhaseOrRound=signature;lastPhaseOrRoundAt=t;}
    // A fallen/temporarily hidden player cannot act. When the battle grid is
    // verified, leave the page intact and await the exact player's return.
    // Never spend stall-reload budget merely because we cannot click.
    if(/^Battle · player absent \(awaiting revival or render\)/.test(phase))return;
    const choiceAge=choiceTracking?t-choiceTracking.since:0;
    const automaticLoot=choiceTracking?.type==='loot' && !choiceTracking.submittedAt &&
      (()=>{const modal=findDialog(/^the spoils of battle$/i,'loot');return !!modal &&
        !buttonNamed('Need',modal) && !buttonNamed('Roll need',modal) &&
        !buttonNamed('Greed',modal) && !buttonNamed('Roll greed',modal);})();
    if(choiceTracking && !automaticLoot && choiceAge>=CHOICE_STALL_WARN_MS &&
      t-lastStallWarn>CHOICE_STALL_WARN_MS){
      lastStallWarn=t;
      note(`Choice stall: ${choiceTracking.type} open for ${Math.round(choiceAge/1000)}s; action=${choiceTracking.submittedAt?'submitted':'not submitted'}`);
    }else if(active && !choiceTracking && t-Math.max(activeSince,lastActionAt,resumedAt)>STALL_WARN_MS &&
      t-lastStallWarn>STALL_WARN_MS){
      lastStallWarn=t;
      note(`Stall monitor: no game action for ${Math.round((t-Math.max(activeSince,lastActionAt,resumedAt))/1000)}s; phase=${short(phase,55)}; round=${short(roundKey(text),24)}`);
    }
    // A frozen 0-1s NATIVE route vote or temporary power dialog can hold the
    // entire expedition, as observed for 301s in party 6935. Never reload a
    // countdown that is still running, a loot distribution, or an unverified
    // modal. The same bounded recovery limits and manual-start gate apply.
    if(['vote','power'].includes(choiceTracking?.type) && choiceAge>=100000 &&
       t-lastPhaseOrRoundAt>=90000 &&
       t-lastRecoveredAt>=RECOVERY_COOLDOWN_MS && recoveryBudget(t,true) &&
       sessionStorage.getItem(startKey(partyId))==='1' &&
       sessionStorage.getItem(`${NS}:ended:${partyId}`)!=='1'){
      const type=choiceTracking.type;
      const modal=type==='vote'?findDialog(/^which passage will you take\??$/i,'vote'):
        findDialog(/^a stronger resolve$/i,'power');
      const match=modal && textOf(modal).match(/(?:^|\s)(\d{1,2})\s*s(?:\b|$)/i);
      if(modal && match && Number(match[1])<=1){
        if(!recordRecovery(t,`stale ${type} countdown`))return;
        note(`Stall recovery ${recoveriesThisSession}/${RECOVERY_MAX_PER_RUN}: reload frozen ${type} dialog (${Math.round(choiceAge/1000)}s, countdown ${match[1]}s; rolling ${recoveryTimes.length}/${RECOVERY_MAX_PER_WINDOW})`);
        location.reload();
        return;
      }
    }
    // Do not reload a running vote, power or loot timer.
    const recoverable=/^(?:Battle|Enter battle|Waiting for)/i.test(phase) || !active;
    const stalledFor=t-Math.max(activeSince,lastActionAt,resumedAt);
    const noGameProgressFor=t-lastPhaseOrRoundAt;
    // A moving round counter is proof the game is continuing, even if the
    // player is incapacitated and cannot issue an action. Reload only when
    // BOTH our action clock and the game's own round/phase are frozen.
    const gridUnavailable=/^Battle · grid selector unverified/i.test(phase);
    const minFrozen=gridUnavailable?UNVERIFIED_GRID_RECOVERY_MS:STALL_RECOVERY_MS;
    if(choiceTracking || !recoverable || stalledFor<minFrozen ||
       noGameProgressFor<minFrozen ||
       t-lastRecoveredAt<RECOVERY_COOLDOWN_MS || !recoveryBudget(t,true))return;
    // Game logs retain old loot/vote/travel sentences long after the modal
    // closes. Never suppress recovery on historical body text. The LIVE DOM
    // decides whether a timed choice is actually open.
    if(activeChoiceModal() || phase==='Travelling')return;
    if(getElements('dialog[open],[role="dialog"]').some(el=>
      /which passage will you take|decipher the vault entrance|a stronger resolve|the spoils of battle/i.test(textOf(el))))return;
    if(pendingAttack && !pendingAttack.confirmed && t-pendingAttack.at<15000)return;
    if(sessionStorage.getItem(startKey(partyId))!=='1' ||
      sessionStorage.getItem(`${NS}:ended:${partyId}`)==='1')return;
    if(gridUnavailable)captureGridProbe();
    if(!recordRecovery(t,phase))return;
    note(`Stall recovery ${recoveriesThisSession}/${RECOVERY_MAX_PER_RUN}: reload active expedition (${short(phase,50)}; frozen ${Math.round(noGameProgressFor/1000)}s; rolling ${recoveryTimes.length}/${RECOVERY_MAX_PER_WINDOW})`);
    location.reload();
  }

  function tick() {
    const tickAt=now();
    if(tickAt-lastTick<130)return;
    const gap=lastTick?tickAt-lastTick:0;
    lastTick=tickAt;
    if(gap>SCHEDULER_GAP_MS){
      schedulerGaps++;
      lastSchedulerGapMs=gap;
      resumedAt=tickAt;
      lastPhaseOrRoundAt=tickAt;
      lastStallWarn=tickAt;
      // A single large delayed callback is not proof the game froze.
      if(partyId && !paused && !completed && gap>=12000)
        note(`Browser scheduling gap ${Math.round(gap/1000)}s: deferring stall recovery until fresh game evidence`);
    }
    try {
      if(!enterActiveContext()) {
        const id=urlParty();
        const preserved=id&&sessionStorage.getItem(`${NS}:ended:${id}`)==='1';
        // Restore the read-only diagnostics panel after a finished expedition,
        // even following a full navigation. This must NEVER restart auto play.
        if(!panel && preserved){
          partyId=id;completed=true;hadActiveRun=true;
          phase='Finished · saved diagnostics available';
          log.length=0;
          const old=safeJson(sessionStorage.getItem(storedLogKey(id)));
          if(Array.isArray(old))log.push(...old.slice(-LOG_LIMIT));
          lastChoiceSnapshot=safeJson(sessionStorage.getItem(`${NS}:last-choice:${id}`));
          lastVoteProbe=safeJson(sessionStorage.getItem(`${NS}:vote-probe:${id}`));
          lastGridProbe=safeJson(sessionStorage.getItem(`${NS}:grid-probe:${id}`));
          const oldChoices=safeJson(sessionStorage.getItem(`${NS}:choice-history:${id}`));
          choiceHistory.length=0;
          if(Array.isArray(oldChoices))choiceHistory.push(...oldChoices.slice(-30));
          createUI();
        }
        if(hadActiveRun && partyId && !completed && !isRunContext()) {
          // This run has no shared priority lease. Transitional pages must
          // neither acquire nor block unrelated farming automations.
          if(now()-lastActionAt>12000){releaseLease();phase='Waiting for active expedition page';}
        }
        if(hadActiveRun && partyId)watchForStall(gameText(),false);
        updateUI();return;
      }
      const t=gameText();
      if(isTerminal(t) && !sharedLootButton()){finish('The game reports the expedition finished');return;}
      if(paused){releaseLease();phase='Emergency stop (manual resume)';updateUI();return;}
      // Cleanup is scoped to legacy Expedition ownership; no shared lock.
      releaseLease();
      proceed(t);
      watchForStall(t,true);
      updateUI();
    } catch(err) {
      const type=short(err?.name||'Error',35);
      const reason=short(err?.message||String(err),200);
      const source=short(err?.stack||'',140);
      note(`Engine error: ${type}: ${reason}${source?` · ${source}`:''}`);
    }
  }

  const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function createUI() {
    if(panel)return;
    panel=document.createElement('div');
    panel.id='dag-exp-auto-panel';
    panel.style.cssText='position:fixed;bottom:16px;right:14px;z-index:2147483500;max-width:min(355px,calc(100vw - 24px));font:12px/1.35 system-ui,Arial,sans-serif;color:#e4e7eb;';
    panel.innerHTML=`<style>
      #dag-exp-auto-panel button{cursor:pointer;background:#172a30;border:1px solid #647a73;border-radius:5px;color:#edf0e9;padding:6px 8px;font-size:11px}
      #dag-exp-auto-panel button:hover{background:#25414a}
      #dag-exp-auto-panel .de-wrap{background:#101d22;border:1px solid #9f8b65;border-radius:9px;box-shadow:0 3px 20px #000b;padding:8px;max-height:min(76vh,650px);overflow-y:auto;}
      #dag-exp-auto-panel .de-status{color:#d3e4a8;margin:4px 0 7px}
      #dag-exp-auto-panel pre{max-height:150px;overflow:auto;white-space:pre-wrap;word-break:break-word;background:#0b141a;padding:7px;border:1px solid #27353c;border-radius:5px;font-size:10px}

      #dag-exp-auto-panel .de-buttons{display:flex;gap:5px;flex-wrap:wrap}
    </style><div class="de-wrap">
      <div style="display:flex;gap:6px;align-items:center;justify-content:space-between"><strong>Expedition Auto v${VERSION}</strong><button id="de-expand" type="button">Details</button></div>
      <div class="de-status" id="de-status">Manual expedition start required</div>
      <div id="de-detail" style="display:none"><div class="de-buttons"><button id="de-stop" type="button">Emergency stop</button><button id="de-rescue-toggle" type="button">Rescue: ON</button><button id="de-copy" type="button">Copy diagnostics</button><button id="de-copy-log" type="button">Copy full log</button></div>

      <pre id="de-log"></pre></div>
      </div>`;
    document.body.appendChild(panel);
    pill=panel.querySelector('#de-status');
    detail=panel.querySelector('#de-detail');
    stopButton=panel.querySelector('#de-stop');
    const rescueToggle=panel.querySelector('#de-rescue-toggle');
    rescueToggle.onclick=()=>{
      rescueEnabled=!rescueEnabled;
      if(partyId)sessionStorage.setItem(`${NS}:rescue-off:${partyId}`,rescueEnabled?'0':'1');
      if(!rescueEnabled && rescueAttempt && rescueAttempt.stage!=='confirmed')
        abandonRescue('Rescue disabled in settings',`${partyId}:${roundKey(gameText())}`);
      rescueToggle.textContent=`Rescue: ${rescueEnabled?'ON':'OFF'}`;
      note(`Rescue attempts ${rescueEnabled?'enabled':'disabled'}; combat remains active`);
    };
    panel.querySelector('#de-expand').onclick=()=>{detail.style.display=detail.style.display==='none'?'block':'none';};
    stopButton.onclick=()=>{
      if(!partyId || completed)return;
      paused=!paused;
      sessionStorage.setItem(`${NS}:pause:${partyId}`,paused?'1':'0');
      if(paused)releaseLease();
      note(paused?'Emergency stop activated':'Expedition automation resumed');
    };
    panel.querySelector('#de-copy-log').onclick=()=>{
      // Counters in `stats` are process-local and reset on page reload. These
      // totals are reconstructed from the retained per-party log, making a
      // finished run understandable even after automatic recovery reloads.
      const observedLogTotals=summarizeCombatLog(log);
      const payload=JSON.stringify({version:VERSION,partyId,log,choiceHistory,
        lastChoiceSnapshot,lastVoteProbe,lastGridProbe,rescueHistory,
        roundCoverage:roundCoverage.slice(-ROUND_COVERAGE_LIMIT),
        decisionHistory:combatDecisions.slice(-DECISION_HISTORY_LIMIT),
        recovery:{count:recoveriesThisSession,lastRecoveredAt,phase,
          windowCount:recoveryTimes.filter(v=>now()-v<RECOVERY_WINDOW_MS).length,
          maxPerWindow:RECOVERY_MAX_PER_WINDOW,maxPerRun:RECOVERY_MAX_PER_RUN},
        stats,observedLogTotals,
        incomingStrikeForecast:(()=>{const g=gridState();return {
          playerOnMarkedTile:!!g?.self?.forecast,
          markedTiles:g?.info.filter(c=>!!c.forecast).map(c=>({row:c.row,col:c.col,
            source:c.forecast,className:short(String(c.el?.className||''),80)}))||[]};})()},null,2);
      if(navigator.clipboard?.writeText)navigator.clipboard.writeText(payload)
        .then(()=>note('Full log copied')).catch(()=>copyFallback(payload));
      else copyFallback(payload);
    };
    panel.querySelector('#de-copy').onclick=()=>{
      const snap=diagnostics();
      const payload=JSON.stringify(snap,null,2);
      if(navigator.clipboard?.writeText) navigator.clipboard.writeText(payload).then(()=>note('Diagnostics copied')).catch(()=>copyFallback(payload));
      else copyFallback(payload);
    };
    updateUI();
  }

  function summarizeCombatLog(lines){
    const totals={confirmedSkills:0,offensiveAttacks:0,heals:0,
      cleanses:0,otherSupport:0,unclassifiedSkills:0,
      unconfirmedRoundReviews:0,guardActions:0,tacticalMoves:0,
      lethalEscapes:0,forecastEscapes:0,rescuesConfirmed:0,autoReloads:0,
      playerMissingEvents:0,playerRestorations:0,
      logTruncated:lines.length>=LOG_LIMIT};
    for(const line of lines){
      const skill=line.match(/Attack acknowledged by game · (.+)$/);
      if(skill){
        totals.confirmedSkills++;
        const name=normalize(skill[1]);
        if(ATTACK_SKILLS.has(name))totals.offensiveAttacks++;
        else if(name==='Mend')totals.heals++;
        else if(name==='Purify')totals.cleanses++;
        else if(SUPPORT_SKILLS.has(name))totals.otherSupport++;
        else totals.unclassifiedSkills++;
      }
      if(/Round review .*skill-request-unconfirmed/.test(line))totals.unconfirmedRoundReviews++;
      if(/\bGuard \(/.test(line))totals.guardActions++;
      if(/\b(?:Tactical move |Post-attack tactical move |Healer move toward injured ally |Healer emergency approach ally below 50% |Clown approach Jack-in-the-Box )/.test(line))totals.tacticalMoves++;
      if(/(?:Clown|Expedition) evade lethal tile \(/.test(line))totals.lethalEscapes++;
      if(/(?:Clown|Expedition) evade forecast strike \(/.test(line))totals.forecastEscapes++;
      if(/Rescue confirmed by game/.test(line))totals.rescuesConfirmed++;
      if(/Stall recovery \d+\/\d+: reload/.test(line))totals.autoReloads++;
      if(/Player missing from verified board/.test(line))totals.playerMissingEvents++;
      if(/Player marker restored after/.test(line))totals.playerRestorations++;
    }
    // Historical field retained with its clarified meaning for consumers.
    totals.confirmedAttacks=totals.offensiveAttacks;
    return totals;
  }

  function copyFallback(payload) {
    const input=document.createElement('textarea'); input.value=payload; input.style.cssText='position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(input);input.select();try{document.execCommand('copy');note('Diagnostics copied');}catch(_){note('Copy failed; open DevTools to inspect the console.');}input.remove();
  }

  function diagnostics() {
    const grid=gridState();
    const t=gameText();
    const moveTiles=getMoveTiles(grid);
    return {version:VERSION,priorityMode:'independent-no-shared-lease',usesFarmingStamina:false,url:location.pathname+location.search,partyId,active:isRunContext(),phase,paused,completed,section:sectionKey(t),round:roundKey(t),class:currentClass(),lastAction:lastActionName,
      choice:choiceTracking?{...choiceTracking,ageSeconds:Math.round((now()-choiceTracking.since)/1000)}:null,
      sharedLoot:{buttonVisible:!!sharedLootButton(),verifiedCards:(()=>{const btn=sharedLootButton();return btn?sharedLootContainer(btn)?.cards||[]:[];})(),
        seen:sharedLootSeen,lastAttempt:sharedLootLastClick,attemptCount:sharedLootAttempts().length},
      lastChoiceSnapshot,choiceHistory:choiceHistory.slice(-30),lastVoteProbe,lastGridProbe,runLogLength:log.length,
      recovery:{confirmedManualStart:!!partyId && sessionStorage.getItem(startKey(partyId))==='1',
        schedulerGaps,
        lastSchedulerGapSeconds:Math.round(lastSchedulerGapMs/1000),
        tabHidden:document.hidden,
        foregroundGraceSecondsRemaining:Math.max(0,Math.ceil((FOREGROUND_GRACE_MS-(now()-resumedAt))/1000)),
        lastActionAgeSeconds:Math.round((now()-Math.max(activeSince,lastActionAt))/1000),
        phaseRound: lastPhaseOrRound,phaseRoundAgeSeconds:Math.round((now()-lastPhaseOrRoundAt)/1000),
        refreshes:recoveriesThisSession,lastRecoveredAt,
        windowCount:recoveryTimes.filter(v=>now()-v<RECOVERY_WINDOW_MS).length,
        maxPerWindow:RECOVERY_MAX_PER_WINDOW,maxPerRun:RECOVERY_MAX_PER_RUN},
      rescue:{...rescueSnapshot(t),enabled:rescueEnabled,cooldownSeconds:Math.max(0,Math.ceil((rescueGlobalCooldownUntil-now())/1000)),
        sectionAttempts:rescueAttemptsBySection.get(sectionKey(t))||0,detailsModalOpen:!!adventurerDetailsDialog(),
        detailsClosePending:rescueDetailClosePending,modalFallbacks:rescueModalFallbacks,emergencyReloads:rescueEmergencyReloads},rescueHistory:rescueHistory.slice(-RESCUE_LOG_LIMIT),
      pacing:{round:combatPace.round,secondsLeft:combatPace.remaining,
        firstObservedMsAgo:combatPace.seenAt?now()-combatPace.seenAt:null,
        lastCombatAction:combatPace.lastKind,msSinceCombatClick:combatPace.lastAt?now()-combatPace.lastAt:null,
        combatClicksThisRound:combatPace.clicks,
        normalSelectToAttackMs:820,normalAttackToMoveMs:930,
openingSettleMs:COMBAT_OPENING_SETTLE_MS,modalSettleMs:MODAL_SETTLE_MS},
      combatSafety:{pendingAttack:pendingAttack?.round?.startsWith(`${partyId}:`)?pendingAttack:null,
        barricadeAttackFailures:barricadeAttackFailures.slice(-12),
        barricadeObjective:barricadeDebug(grid),armorBreakUnconfirmed,
        armorBreakRetrySeconds:Math.max(0,Math.ceil((armorBreakRetryAfter-now())/1000)),
        moveHistory:moveHistory.slice(-12),warriorEngagement:warriorEngagement?{...warriorEngagement,
          liveTarget:(()=>{const e=warriorCommittedTarget(grid);return e?{row:e.row,col:e.col,name:e.text}:null;})()}:null,...stats,
        lastPlayerName:rememberedPlayerName,selfSource:grid?.selfSource||null,
        playerPresence:grid?.self?'present':grid?'absent-awaiting-return':'grid-unverified',
        lastPlayerReturnSeconds:lastPlayerReturnAt?Math.floor((now()-lastPlayerReturnAt)/1000):null,
        missingSelfSeconds:grid?.self?0:Math.round((now()-(missingSelfSince||now()))/1000)},
      observedLogTotals:summarizeCombatLog(log),
      pacingUpdate:{newMainSections:10,normalTurnSeconds:12,strikeWarningSeconds:15,
        actualSection:sectionKey(t),actualTimer:timerSeconds(t),
        endTurnReady:(()=>{const id=moveRoundId(t);const k=`${partyId}:${roundKey(t)}`;return grid?.self?
          expeditionEndTurnReady(grid,t,k,id,roundUsed(t),!!id&&!movedRoundKeys.has(id)&&
          !/movement used this turn|movement used\b/i.test(t),timerSeconds(t)).why:'no-player';})(),
        endTurnRequests:requestedEndTurns.size,
        earlyGuardReason:grid?.self?earlyGuardReason(grid):null,
        yellowForecastPolicy:'escape if possible, verify movement, then allow ready',
        oathshield:'two turns - game/server owned',berserkerRetaliationHeal:false},
      hazardActionOrder:{policy:'skill-first-if-verified-safe-exit-and-time',
        location:grid?.self?{lethal:!!grid.self.lethal,forecast:!!grid.self.forecast}:null,
        seconds:timerSeconds(t),selectedSkill:selectedSkillName(t),
        legalSafeMoves:moveTiles.length,
        skillBeforeEscapePossible:grid?.self?canActBeforeHazardEscape(grid,t,selectedSkillName(t),
          !/movement used this turn|movement used\b/i.test(t),roundUsed(t),timerSeconds(t),
          grid.self.lethal?pickMarkedLethalEscapeMove(grid):
            grid.self.forecast?pickForecastEscapeMove(grid):null):false},
      partyFormation:grid?.self?partyFormationMetrics(grid,grid.self):null,
      incomingStrikeForecast:{
        playerOnMarkedTile:!!grid?.self?.forecast,source:grid?.self?.forecast||null,
        markedTiles:grid?.info.filter(c=>!!c.forecast).map(c=>({row:c.row,col:c.col,
          source:c.forecast,className:short(String(c.el?.className||''),100)}))||[],
        suggestedEscape:(()=>{const m=pickForecastEscapeMove(grid);return m?{row:m.row,col:m.col}:null;})(),
        // Capture marker candidates even when the game uses unknown classes;
        // send these in diagnostics if yellow/orange warnings are missed.
        candidateTileClasses:grid?.info.filter(c=>!c.lethal &&
          /warn|danger|telegraph|impact|strike|incoming|aoe|hazard/i.test(String(c.el?.className||'')))
          .slice(0,25).map(c=>({row:c.row,col:c.col,className:String(c.el.className),
            inlineStyle:c.el.getAttribute?.('style')||'',
            background:getComputedStyle(c.el).backgroundColor,
            image:short(getComputedStyle(c.el).backgroundImage,120)}))||[]
      },
      roundCoverage:roundCoverage.slice(-ROUND_COVERAGE_LIMIT),
      combatDecision: grid?.self ? combatDecisionSnapshot(t,grid,selectedSkillName(t),
        !/movement used this turn|movement used\b/i.test(t),`${partyId}:${roundKey(t)}`,'diagnostics-now') : null,
      decisionHistory: combatDecisions.slice(-DECISION_HISTORY_LIMIT),
      objective:combatObjective(grid,t),
      clown:isClownMode()?{
        active:true,boardVerified:!!grid && grid.info.length===64,
        player:grid?.self?{row:grid.self.row,col:grid.self.col,onLethalTile:grid.self.lethal}:null,
        lethalTiles:grid?.info.filter(c=>c.lethal).map(c=>({row:c.row,col:c.col}))||[],
        safeLegalMoves:moveTiles.map(c=>({row:c.row,col:c.col})),
        bossFootprint: grid?.info.filter(c=>clownBossCell(c)).length||0,
        highlightedBossTiles: grid?.info.filter(c=>clownBossTargetable(c,'Arcane Bolt')).map(c=>({row:c.row,col:c.col}))||[],
        namedEnemyTargets: grid?.enemies.filter(c=>!clownBossCell(c)).map(c=>({row:c.row,col:c.col,name:c.text}))||[],
        suggestedEscape:(()=>{const m=pickMarkedLethalEscapeMove(grid);return m?{row:m.row,col:m.col}:null;})(),
        suggestedSafeApproach:(()=>{const m=pickClownApproachMove(grid,false);return m?{row:m.row,col:m.col}:null;})()
      }:null,
      skillReadiness:skillReadinessState(grid),
      captainMission:captainObjective(grid,t),wardMission:wardObjective(grid,t),
      trollChampion:!isClownMode()?{
        verified:!!grid?.enemies?.some(c=>normalFinalChampionCell(c)&&c.bossName==='Troll Champion'),
        footprint:grid?.enemies.filter(c=>normalFinalChampionCell(c)&&c.bossName==='Troll Champion')
          .map(c=>({row:c.row,col:c.col,highlighted:!!(borderGreen(c.el)||borderGreen(c.bossCard))}))||[]
      }:null,
      finalChampion:!isClownMode()?{
        name:grid?.enemies.find(normalFinalChampionCell)?.bossName||null,
        detection:grid?.enemies.find(normalFinalChampionCell)?.bossGeometryVerified?'native-geometry':
          grid?.enemies.some(normalFinalChampionCell)?'legacy-named-final':'not-verified',
        verified:!!grid?.enemies?.some(normalFinalChampionCell),
        footprint:grid?.enemies.filter(normalFinalChampionCell).map(c=>({row:c.row,col:c.col,
          highlighted:!!(borderGreen(c.el)||borderGreen(c.bossCard)),
          clickableSkill:selectedSkillName(t)||null}))||[],
        boardTiles:grid?.info?.length||0,
        cards:grid?.el?Array.from(grid.el.querySelectorAll('div,section'))
          .filter(el=>!!el.querySelector?.('img') && !el.querySelector?.('.cell'))
          .slice(-4).map(el=>({text:short(textOf(el),70),cls:short(String(el.className||''),90),
            size:(()=>{const r=validRect(el);return r?{w:Math.round(r.width),h:Math.round(r.height)}:null;})()})):[]
      }:null,
      healer:currentClass()==='Healer' && grid?.self ? (()=>{
        const h=healerHealingState(grid,t);
        return {threshold:MEND_THRESHOLD,mendReady:h.mendReady,
          selectedSkill:selectedSkillName(t),
          allies:[...grid.allies,grid.self].map(a=>({row:a.row,col:a.col,
            name:short(a.text,65),team:a.team,
            hpPercent:Number.isFinite(a.hp)?Math.round(a.hp*1000)/10:null,
            inRange:dist(a,grid.self)<=3,
            losClear:dist(a,grid.self)<=3?inferredLineBlockers(grid,grid.self,a)===0:null,
            healingCandidate:Number.isFinite(a.hp) && a.hp<MEND_THRESHOLD})),
          wounded:h.wounded.map(a=>({row:a.row,col:a.col,name:short(a.text,65),
            hpPercent:Math.round(a.hp*100),inRange:dist(a,grid.self)<=3})),
          mendTargets:targetOptions(grid,'Mend').map(a=>({row:a.row,col:a.col})),
          suggestedSupportMove:(()=>{const m=pickHealerSupportMove(grid,false);return m?{row:m.row,col:m.col}:null;})()};
      })():null,
      tactical: grid?.self && grid.enemies.length ? {self:{row:grid.self.row,col:grid.self.col},focus:(()=>{const f=pickFocusEnemy(grid,currentClass()||'Mage');return f?{role:ENEMY_ROLE_ORDER[enemyRole(f)]||'Unknown',row:f.row,col:f.col,dist:dist(grid.self,f),pathSteps:pathToAttackRange(grid,grid.self,f,RANGED_CLASSES.has(currentClass()||'Mage')?3:1)}:null;})(),suggestedMove:(()=>{const m=pickMove(grid);return m?{row:m.row,col:m.col}:null;})(),moveTargets:moveTiles.map(m=>({row:m.row,col:m.col})),enemiesInRange:grid.enemies.filter(e=>dist(grid.self,e)<=(RANGED_CLASSES.has(currentClass()||'Mage')?3:1)).length,canMoveInGame:!(/movement used this turn|movement used\b/i.test(t))} : null,
      grid:grid?{rows:Math.ceil(grid.cells.length/grid.cols),cols:grid.cols,hasSelf:!!grid.self,enemies:grid.enemies.length,allies:grid.allies.length,
        tileCssPixels:(()=>{const r=validRect(grid.cells[0]);return r?{width:+r.width.toFixed(1),height:+r.height.toFixed(1)}:null;})(),
        tiles:grid.info.filter(c=>c.text||c.lethal).slice(0,80).map(c=>({row:c.row,col:c.col,team:c.team,lethal:c.lethal,text:c.text,green:c.green,
          hpPercent:Number.isFinite(c.hp)?Math.round(c.hp*100):null}))}:null,
      viewport:{cssWidth:window.innerWidth,devicePixelRatio:window.devicePixelRatio||null,
        visualScale:window.visualViewport?.scale||null},
      visibleControls:getElements('button,[role="button"]').slice(0,35).map(el=>({text:short(textOf(el),80),class:short(el.className,100)})),
      skillCards:getElements('.skill').map(el=>({text:short(textOf(el),100),class:String(el.className||'')})).slice(0,6),
      skillCandidates:skillOptions(t).map(s=>s.name),
      textMarkers:{enterBattle:/enter battle/i.test(t),actNow:/act now/i.test(t),skillUsed:roundUsed(t),vote:/which passage will you take/i.test(t),power:/a stronger resolve/i.test(t),loot:/the spoils of battle/i.test(t)},log:log.slice(-30)};
  }

  function updateUI(){
    if(!panel || now()-lastUIUpdate<250)return;
    lastUIUpdate=now();
    pill.textContent=completed?'Finished · no restart':paused?'EMERGENCY STOP · click Resume':(partyId?`Party ${partyId} · ${phase}`:'Waiting for manual start');
    stopButton.disabled=!partyId||completed;
    stopButton.textContent=paused?'Resume expedition':'Emergency stop';
    const rt=panel.querySelector('#de-rescue-toggle');if(rt)rt.textContent=`Rescue: ${rescueEnabled?'ON':'OFF'}`;
    const output=panel.querySelector('#de-log');
    if(output && detail.style.display!=='none'){
      const lastGuard = [...combatDecisions].reverse().find(x=>x.kind==='guard-attempt');
      const explain = lastGuard ? `Last Guard: ${lastGuard.reason} · ${lastGuard.enemies.length} enemies · ${lastGuard.timerSeconds ?? '?'}s` : 'No Guard decisions recorded';
      const objective=lastObjectiveState||{active:false};
      const clownGrid=isClownMode()?gridState():null;
      const clownLine=isClownMode()?`Clown survival: ${clownGrid?.info?.filter(c=>c.lethal).length??'?'} lethal tiles · player ${clownGrid?.self?.lethal?'ON RED TILE':clownGrid?.self?'safe':'unverified'} · movement ${clownGrid?.self?.lethal?'urgent escape':'safe approach when no target'}\n`:'';
      const objectiveLine=objective.active && objective.type==='clear-first' ? `Clear first: ${objective.foes} ordinary enemies, objective last` : objective.active && objective.type==='reinforced-barricades' ? `Reinforced Barricades: ${objective.targets?.length||0} live · priority for all classes` : objective.active && objective.type==='final-champion' ? `${objective.name}: verified ${objective.footprint?.length||1}-tile boss · focus at (${objective.position?.row},${objective.position?.col})` : objective.active && objective.type==='ward-keeper' ? `Ward-Keeper objective: at (${objective.position?.row},${objective.position?.col}) · defeat keeper and remaining guards to strip final-boss ward` : objective.active && objective.type==='raider-captain' ? `Captain objective: Vault Guardian at (${objective.position?.row},${objective.position?.col}) · prioritise boss until defeated` : objective.active ? `Egg Cart: ${objective.turns??'?'} / 5 turns · ${objective.hp??'?'} / ${objective.maxHp??'?'} HP · anchor ${objective.verifiedAnchor?`${objective.anchor.row},${objective.anchor.col}`:'unverified'}` : 'Normal battle';
      const healerState=currentClass()==='Healer' && gridState()?.self ? healerHealingState(gridState(),gameText()) : null;
      const healLine=healerState ? `Healer: ${healerState.wounded.length} wounded under ${Math.round(MEND_THRESHOLD*100)}% HP · ${healerState.inRange.length} in Mend range · Mend ${healerState.mendReady?'ready':'on cooldown/unavailable'}` : '';
      const rescue=rescueSnapshot(gameText());
      const rescueLine=`Rescue ${rescueEnabled?'ON':'OFF'}: ${rescue.remaining??'?'} shared · ${rescue.fallen.length} fallen · control ${rescue.controlEnabled?'enabled':'not enabled'}${rescue.pending?' · '+rescue.pending.stage:''}${rescueGlobalCooldownUntil>now()?' · retry cooldown '+Math.ceil((rescueGlobalCooldownUntil-now())/1000)+'s':''}`;
      const totals=summarizeCombatLog(log);
      const totalsLine=`Confirmed: ${totals.offensiveAttacks} attacks / ${totals.heals} Mend / ${totals.cleanses} Purify / ${totals.otherSupport} support · ${totals.rescuesConfirmed} rescues · ${totals.guardActions} Guards · ${totals.unconfirmedRoundReviews} unconfirmed reviews`;
      output.textContent='Independent Expedition · no shared farming/PvP priority lock\n'+clownLine+objectiveLine+'\n'+rescueLine+'\n'+(healLine?healLine+'\n':'')+totalsLine+'\n'+explain+'\n'+log.slice(-13).join('\n');
    }
  }

  // The game's native modal may live in the browser top layer, which can
  // cover our diagnostics panel regardless of z-index. DevTools can still
  // retrieve these read-only diagnostic snapshots without any gameplay click.
  window.DagorathExpeditionAuto=Object.freeze({
    version:VERSION,
    diagnostics:()=>diagnostics(),
    fullLog:()=>({version:VERSION,partyId,log:log.slice(),choiceHistory:choiceHistory.slice(),rescueHistory:rescueHistory.slice()}),
    lastSavedLog:()=>{
      const id=partyId||urlParty()||sessionStorage.getItem(LAST_RUN_KEY);
      return id ? safeJson(sessionStorage.getItem(storedLogKey(id))) : null;
    }
  });
  // Do not even show the control panel before the player starts a run.
  setInterval(tick,TICK_MS);
  // React quickly to 3–10s timed choices; don't let our own panel updates
  // create a self-sustaining MutationObserver tick loop.
  let scheduled=false;
  new MutationObserver(mutations=>{
    if(mutations.every(m=>inOurUI(m.target)))return;
    if(scheduled)return;
    scheduled=true;
    setTimeout(()=>{scheduled=false;tick();},70);
  }).observe(document.body,{childList:true,subtree:true,characterData:true});
  window.addEventListener('visibilitychange',()=>{
    if(document.hidden){hiddenAt=now();return;}
    if(!hiddenAt)return;
    const hiddenFor=now()-hiddenAt;
    hiddenAt=0;
    resumedAt=now();
    lastPhaseOrRoundAt=resumedAt;
    lastStallWarn=resumedAt;
    if(partyId && !paused && !completed)
      note(`Tab visible after ${Math.round(hiddenFor/1000)}s hidden: deferring stall reload for ${FOREGROUND_GRACE_MS/1000}s`);
  });
  window.addEventListener('pagehide',()=>{if(completed||paused)releaseLease();});
  tick();
})();