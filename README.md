# Dagorath Alliance scripts for Veyra, both sites

**These scripts are written by the Dagorath Alliance, not by me.** This repo only hosts copies changed so they also run
on veyragame.com (most originals run on demonicscans.org only), with install links that update from here. It is
unofficial: if the Dagorath Alliance wants it taken down, it will be.

## What was changed

- **All five:** `@match` / `@exclude` cover demonicscans.org, www.demonicscans.org, veyragame.com and
  www.veyragame.com. `@updateURL` / `@downloadURL` point at this repo instead of the original source.
  Names are unchanged, so installing a copy replaces the original in Tampermonkey / Stay.
- **Dagorath-UI only:** 8 links written as `https://demonicscans.org/…` now point at the site you are on.
- **PvP-SkillPlayer (4.1.10.2):** on phones the panel sits above the bottom buttons and folds to one small row, and the
  "Hit taken" / "Last hit" cards are one line each. Nothing changes on a computer. The "Run solo matches" button and the Judgment Seal fix that were added here are
  part of the Dagorath Alliance's own version since 4.1.9.
- **Dungeon only (5.1.4.5):** it no longer runs inside the game's pop-up windows (expeditions etc.), so its menu button
  shows on the main page only. Shadowbridge fixes: option C hits ordinary mobs too, the boss starts sooner and tops up
  stamina (within your "Large pots" number) before joining, your own damage targets work for treat mobs and the boss,
  and mob names match the game. Mobs with less HP left than your loot target needs get a big enough last swing instead
  of being skipped (damage beyond the last HP counts), sized from your own recent hits.
  At 0 stamina, unclaimed Dragon Realm Wilderness loot now counts too when it claims loot for one level-up.
  The DMG tab is now a Settings tab: each dungeon's settings and monsters together, also when no dungeon is open.
- Nothing else. The rest of the code is exactly as released by the Dagorath Alliance.

## Install

Open a link with Tampermonkey (computer) or Stay (iPhone: Stay → + → install from link) installed.

| Script | Version | Install | Notes |
| --- | --- | --- | --- |
| Dagorath-Dungeon + Gribble Farmer + Auto-Join Cube + Auto Shadow Army Progression | 5.1.4.5 | [dagorath-dungeon.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-dungeon.user.js) | Dungeon menu (top right). Out of the box it farms an active Shadowbridge, auto-joins Polyhedral Crystal (Cube) PvP and turns Shadow Army on for each new Polyhedral: switch off what you don't want in its menu. |
| Dagorath-PvP-SkillPlayer | 4.1.10.2 | [dagorath-pvp-skillplayer.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-pvp-skillplayer.user.js) | Plays your PvP turns and plans each move itself (no build needed; "My own sequence" plays your build instead). On as soon as installed. Turns the game's AUTO PLAY off. "Run solo matches" queues and plays solo matches until your tokens run out (off until pressed). |
| Dagorath - Dragon Realm Expedition Auto (after manual start) | 0.1.56 | [dagorath-expedition-auto.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-expedition-auto.user.js) | Dragon Realm expedition runs, only after you start a run yourself. |
| Dagorath-UI | 5.2 | [dagorath-ui.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-ui.user.js) | Theme, side links, "∞ Select Visible", Strategic Attack and the Auto PvP button (settings drawer bottom right; everything can be switched off there). Auto PvP needs Loot-Shadow and Dungeon. |
| Dagorath-Loot-Shadow-Links + Quest Timer & AutoQuest | 5.2 | [dagorath-loot-shadow.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-loot-shadow.user.js) | Loot links, quest timer and AutoQuest (accepts and finishes adventurer quests by itself when the timer reads Ready; ⏸ pauses until the next page load). |

**PvP loop:** PvP-SkillPlayer on its own is enough ("Run solo matches"). Dagorath-UI has a loop too; it needs Dungeon + Loot-Shadow + Dagorath-UI (its Auto PvP button sits next to Loot-Shadow's, which sits next to
Dungeon's menu). Use one or the other, not both.

These scripts play and act for you. Check each script's settings after installing.
