# Dagorath Alliance scripts for Veyra, both sites

**These scripts are written by the Dagorath Alliance, not by me.** This repo only hosts copies changed so they also run
on veyragame.com (the originals run on demonicscans.org only), with install links that update from here. It is
unofficial: if the Dagorath Alliance wants it taken down, it will be.

## What was changed

- **All five:** `@match` / `@exclude` cover demonicscans.org, www.demonicscans.org, veyragame.com and
  www.veyragame.com. `@updateURL` / `@downloadURL` point at this repo instead of the original source.
  Names and versions are unchanged, so installing a copy replaces the original in Tampermonkey / Stay.
- **Dagorath-UI only:** 8 links written as `https://demonicscans.org/…` now point at the site you are on.
- Nothing else. The rest of the code is exactly as released by the Dagorath Alliance.

## Install

Open a link with Tampermonkey (computer) or Stay (iPhone: Stay → + → install from link) installed.

| Script | Version | Install | Notes |
| --- | --- | --- | --- |
| Dagorath-Dungeon + Gribble Farmer + Auto-Join Cube + Auto Shadow Army Progression | 5.1.1 | [dagorath-dungeon.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-dungeon.user.js) | Dungeon menu (top right). Out of the box it farms an active Shadowbridge, auto-joins Polyhedral Crystal (Cube) PvP and turns Shadow Army on for each new Polyhedral: switch off what you don't want in its menu. |
| Dagorath-PvP-SkillPlayer | 3.0 | [dagorath-pvp-skillplayer.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-pvp-skillplayer.user.js) | Plays your PvP turns with the build you set in the PvP lobby (Slash if none). On as soon as installed. Turns the game's AUTO PLAY off. |
| Dagorath - Dragon Realm Expedition Auto (after manual start) | 0.1.56 | [dagorath-expedition-auto.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-expedition-auto.user.js) | Dragon Realm expedition runs, only after you start a run yourself. |
| Dagorath-UI | 5.2 | [dagorath-ui.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-ui.user.js) | Theme, side links, "∞ Select Visible", Strategic Attack and the Auto PvP button (settings drawer bottom right; everything can be switched off there). Auto PvP needs Loot-Shadow and Dungeon. |
| Dagorath-Loot-Shadow-Links + Quest Timer & AutoQuest | 5.2 | [dagorath-loot-shadow.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-loot-shadow.user.js) | Loot links, quest timer and AutoQuest (accepts and finishes adventurer quests by itself when the timer reads Ready; ⏸ pauses until the next page load). |

**PvP loop:** Dungeon + Loot-Shadow + Dagorath-UI (its Auto PvP button sits next to Loot-Shadow's, which sits next to
Dungeon's menu), plus PvP-SkillPlayer to play the turns.

These scripts play and act for you. Check each script's settings after installing.
