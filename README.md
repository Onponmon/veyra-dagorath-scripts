# Dagorath Alliance scripts for Veyra, both sites

**These scripts are written by the Dagorath Alliance, not by me.** This repo only hosts copies changed so they also run
on veyragame.com (most originals run on demonicscans.org only), with install links that update from here. It is
unofficial: if the Dagorath Alliance wants it taken down, it will be.

**You don't need all five.** Pick what you want below and leave the rest alone. These scripts play for you, so check each
one's settings after installing.

## Which ones do I need?

| I want to... | Install |
| --- | --- |
| Farm guild dungeons, or auto-join Cube PvP | Dungeon |
| Have my PvP turns played, or run solo matches until my tokens are gone | PvP-SkillPlayer |
| Have my Dragon Realm expedition played after I start it | Expedition Auto |
| Get themes, select more monsters at once, or use Strategic Attack on waves | UI |
| See loot to claim, shadows to extract and boss links in one place | Loot-Shadow **and** Dungeon |
| Use the Auto PvP button in UI | UI **and** Loot-Shadow **and** Dungeon. PvP-SkillPlayer alone does the same job. |

## Install

You need Tampermonkey (computer) or Stay (iPhone: Stay → + → install from link). Then open a link:

| Script | Version | Use on | Link |
| --- | --- | --- | --- |
| Dungeon | 5.1.4.5 | Computer | [dagorath-dungeon.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-dungeon.user.js) |
| PvP-SkillPlayer | 4.1.10.4 | Computer, iPhone | [dagorath-pvp-skillplayer.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-pvp-skillplayer.user.js) |
| Expedition Auto | 0.1.56.7 | Computer, iPhone | [dagorath-expedition-auto.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-expedition-auto.user.js) |
| UI | 5.2 | Computer | [dagorath-ui.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-ui.user.js) |
| Loot-Shadow | 5.2 | Computer | [dagorath-loot-shadow.user.js](https://raw.githubusercontent.com/Onponmon/veyra-dagorath-scripts/main/dagorath-loot-shadow.user.js) |

## What each script does

| Script | What it does | Acts by itself once installed? |
| --- | --- | --- |
| Dungeon | Guild dungeon menu (top right): farms Shadowbridge, Castle and Polyhedral (Cube), auto-joins Cube PvP, runs Shadow Army. | **Yes.** Farms an active Shadowbridge, auto-joins Cube PvP, and turns Shadow Army on for each new Polyhedral when you open the menu. Uses no Large potions on normal mobs until you set a number, but may use one per dungeon on Gribble. |
| PvP-SkillPlayer | Plays your PvP turns and picks each move, or plays your own sequence. "Run solo matches" queues and plays until your tokens run out. | **Yes, in PvP battles.** Plays your turns and switches the game's AUTO PLAY off in solo. The solo loop stays off until you press it. |
| Expedition Auto | Plays a Dragon Realm expedition for you. | **No.** Only acts after you start a run yourself. |
| UI | Themes, side links, "Unlock Select Limit" on wave pages, Merchant Buy Max, Strategic Attack, and an Auto PvP button. | **Only the look.** Theme and page changes are on at once. Strategic Attack and Auto PvP wait for your press, but a Strategic Attack run may then use Large and Full Stamina potions with no limit, and a Full HP potion if you die. Set this in its settings drawer (bottom right). |
| Loot-Shadow | A button with three lists: loot to claim, shadows to extract (Arise) and boss links. Also a quest timer with AutoQuest. | **No**, unless you also run Dagorath's WorldBoss script. Then AutoQuest accepts, farms and finishes adventurer quests by itself (⏸ pauses it until the next page load). |

## Which scripts need each other

| Script | Needs |
| --- | --- |
| Dungeon | Nothing |
| PvP-SkillPlayer | Nothing |
| Expedition Auto | Nothing |
| UI | Nothing for most of it. **The Auto PvP button needs Loot-Shadow and Dungeon.** |
| Loot-Shadow | **Dungeon** (its button sits next to Dungeon's menu and doesn't show without it). The quest timer and AutoQuest need **WorldBoss**, which is not in this repo. |

- **Installing Loot-Shadow without Dungeon shows nothing.** The same goes for UI's Auto PvP button without the other two.
- **Run one PvP loop, not both:** "Run solo matches" in PvP-SkillPlayer, or Auto PvP in UI.
- PvP-SkillPlayer switches off the older skill player built into UI, so only one of them plays your turns.
- Four switches in UI's settings do nothing with only these five scripts: "Auto Mana Potion", "Auto Full HP Potion" and
  "World Breaker Slash" belong to WorldBoss, and "Monitor & Network" belongs to AEngine. Neither script is in this repo.

## What was changed from the originals

- **All five:** they run on demonicscans.org and veyragame.com, with and without www. Updates come from this repo.
  Names are unchanged, so installing a copy replaces the original in Tampermonkey / Stay.
- **UI:** 8 links written as `https://demonicscans.org/…` now point at the site you are on.
- **Expedition Auto (0.1.56.7):** attacks bosses of 3x3 tiles (before, it used Guard in front of them until the run ended). It waits 5 seconds before a room vote and leaves a room you tapped yourself alone. It always votes "Raid the Storehouse" or "Open the Ancient Vault" when offered, and prefers the Raider Captain to the Egg Cart. It knows two vault answers. The Root Tunnels and The Broken Watchroad take turns, also from one run to the next. It clears the ordinary enemies before a boss or barricade (objective first again under
  5 minutes of run time). It also recognises the vault question ("Decipher the vault entrance"). It votes when it knows the
  answer; otherwise it beeps, marks the tab title and leaves the vote to you. Before, the question timed out.
- **PvP-SkillPlayer (4.1.10.4):** drag the panel by its title on a computer, or tuck it into a tab at the side (⇥); "Copy log" on the battle log. On phones the panel sits above the bottom buttons and folds to one small row, and the
  "Hit taken" / "Last hit" cards are one line each.
- **Dungeon (5.1.4.5, based on 5.1.4):**
  - The Shadowbridge boss tops up stamina before joining (within your "Large pots" number), and starts sooner.
  - Option C hits ordinary mobs too. Your own damage targets work for treat mobs and the boss. Mob names match the game.
  - Mobs with less HP left than your loot target needs get one big enough last swing instead of being skipped.
  - Unclaimed Dragon Realm Wilderness loot counts for the level-up refill at 0 stamina.
  - The DMG tab is now a Settings tab with each dungeon's settings together, also when no dungeon is open.
  - No second menu button in the game's pop-up windows.
  - [Every changed line](https://github.com/Onponmon/veyra-dagorath-scripts/compare/69979c3...99389ed)
- Nothing else. The rest of the code is exactly as released by the Dagorath Alliance.
