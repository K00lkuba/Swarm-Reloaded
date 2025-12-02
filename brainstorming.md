# Game Design Overview
*Central Hub for all Design Documentation.*

## 1. Game Summary
*   **Genre**: Top-Down Rogue-like Spaceship Shooter.
*   **Core Loop**: Survive endless waves, explore an infinite procedurally generated map, defeat enemies/bosses to gain XP/Gold, and upgrade your ship to become a god-like entity.
*   **Aesthetics**: **Neon Synthwave** (Purple/Cyan/Pink) with a high-energy electronic soundtrack.
*   **Tech Stack**: TypeScript + HTML5 Canvas (Custom Engine).

## 2. Game Name 
*   Swarm Reloaded

## 3. Documentation Index
### [Map & World](file:///c:/Jacob/Production/Z-typer/map_brainstorm.md)
*   **Infinite Map**: Chunk-based generation with Seeds.
*   **Biomes**: Deep Space, Asteroid Fields, Nebula Storms.
*   **Structures**: Pirate Outposts, Abandoned Stations, Colosseums.

### [Enemies & Bosses](file:///c:/Jacob/Production/Z-typer/enemies_brainstorm.md)
*   **Fodder**: Scouts, Grunts, Swarmers.
*   **Elites**: Tanks, Snipers, Shielded.
*   **Bosses**: Mothership, Hydra, Librarian.
*   **Loot**: Defined drop rates per tier (Common to Legendary).

### [Upgrades & Abilities](file:///c:/Jacob/Production/Z-typer/upgrades_brainstorm.md)
*   **Passive Upgrades**: Offense, Defense, Utility (3 Levels + 3 Branches each).
*   **Active Abilities**: Dash, Black Hole, Missile Barrage, etc. (3 Levels + 3 Branches each).

### [UI & UX](file:///c:/Jacob/Production/Z-typer/ui_brainstorm.md)
*   **Layout**: Top HUD (System), Bottom HUD (Player Stats).
*   **Style**: Neon Synthwave (Glowing borders, retro grid).

### [Tech & Assets](file:///c:/Jacob/Production/Z-typer/tech_stack.md)
*   **Engine**: Custom ECS-lite engine in TypeScript.
*   **Performance**: Object Pooling for thousands of bullets.
*   **Audio/Visuals**: [Assets Plan](file:///c:/Jacob/Production/Z-typer/assets_plan.md).

## 4. Progression & Meta-Game
*   **Hero System**:
    *   Start with a specific Hero (Dota 2 style) with 1 or 2 preset abilities that level up.
    *   Unlock Heroes as you play (Slay the Spire style).
*   **Unlocks**:
    *   Unlock new Heroes and Abilities via gameplay achievements or currency.
    *   **Currency**: "Gold" (in-round) vs "Credits" (meta-currency).
    *   **Unlock Screen**: Display description of unlocked abilities/heroes.
*   **Stash**: Persistent storage for items between runs (if applicable) or just for the current run's inventory management.
