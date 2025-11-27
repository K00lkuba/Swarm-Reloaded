# Map & Environment Brainstorming

## 1. Map Structure
*   **Infinite Procedural** with "Biomes" to keep it fresh.

## 2. Biomes / Zones
*   **Deep Space (Default)**:
    *   *Visuals*: Starfield, distant nebulae.
    *   *Hazards*: None. Open yemaneuvering.
*   **Asteroid Field**:
    *   *Visuals*: Dense floating rocks.
    *   *Gameplay*: Blocks movement and projectiles. Can be destroyed (shoot to destroy to clear path?).
*   **Nebula Storm**:
    *   *Visuals*: Thick colored clouds (Purple/Green).
    *   *Gameplay*: Reduces visibility range. Disables shields or radar?
*   **Ship Graveyard**:
    *   *Visuals*: Wrecked hulls, floating metal.
    *   *Gameplay*: High loot chance, but tight corridors.

## 3. Hazards & Environmental Elements
*   **Black Holes**:
    *   Slowly pulls player and enemies in. Instant death at center.
    *   Can use gravity to sling-shot or trap enemies.
*   **Solar Flares**:
    *   Periodic waves of damage across the screen.
    *   Warning indicator before they hit.
*   **Space Mines**:
    *   Stationary explosives. Shoot to detonate (AOE damage to enemies).

## 4. Navigation & Layout
*   **Points of Interest (POIs)**:
    *   *Space Stations*: Shops or Repair docks.
    *   *Beacons*: Side quests or elite enemy spawns.
    *   *Containers*: Destructible objects that drop items.
        *   **Crate (Common)**: Drops **Common Item**. (Wooden/Grey texture).
        *   **Reinforced Crate (Rare)**: Drops **Rare Item**. (Metal/Blue texture).
        *   **Secure Chest (Epic)**: Drops **Epic Item**. (Gold/Purple texture).
        *   **Ancient Vase (Legendary)**: Drops **Legendary Item**. (Glowing/Alien texture).
*   **Minimap**:
    *   Essential for tracking enemies and POIs.
    *   Radar ping effect.

## 5. Infinite Map Logic (Technical)
*   **Chunking System**:
    *   World is divided into a grid of chunks (e.g., 2000x2000 units).
    *   Chunks load/unload dynamically based on player position to manage memory.
*   **Deterministic Generation**:
    *   Uses a **Seed** + Coordinate system (Random(Seed + ChunkX + ChunkY)).
    *   Ensures the same location always generates the same way (stars, hazards) without saving massive files.
*   **Prefabs & Spawning**:
    *   Structures (Shops, Hazards) are pre-built "Prefabs".
    *   Spawning is determined by rarity rolls per chunk (e.g., 5% chance for a Shop).
*   **Floating Origin**:
    *   To prevent floating point errors at large coordinates, the world periodically recenters (shifts coordinates back to 0,0) without the player noticing.
*   **Enemy Spawning**:
    *   Enemies spawn dynamically in a radius around the player.
    *   Enemies despawn if they get too far away (no persistence needed for fodder).

## 6. Prefab Structures
*Pre-designed layouts that spawn randomly within chunks.*

### Common Structures
1.  **Pirate Outpost**
    *   *Spawn Chance*: **15% per Chunk**.
    *   *Layout*: Small central platform surrounded by 4 turret towers.
    *   *Enemies*: 5-8 Grunts, 2 Turrets (Static).
    *   *Loot*: 2 Crates (Common), 30% chance for Reinforced Crate.
2.  **Asteroid Cluster**
    *   *Spawn Chance*: **15% per Chunk**.
    *   *Layout*: Ring of destructible asteroids protecting a center.
    *   *Enemies*: Infinite spawning Swarmers until nest is destroyed.
    *   *Loot*: 1 Reinforced Crate inside the ring.

### Rare Structures
1.  **Abandoned Station**
    *   *Spawn Chance*: **5% per Chunk**.
    *   *Layout*: Maze-like corridors made of indestructible debris. Tight maneuvering.
    *   *Enemies*: 3 Snipers (hiding behind walls), 2 Tanks guarding the entrance.
    *   *Loot*: 1 Secure Chest (Epic) at the end of the maze.
2.  **Minefield**
    *   *Spawn Chance*: **5% per Chunk**.
    *   *Layout*: Grid of explosive mines mixed with "fake" mines (loot).
    *   *Enemies*: None (The mines are the enemy).
    *   *Loot*: 3-5 Crates scattered, but moving triggers explosions.

### Legendary Structures (Unique/Boss Arenas)
1.  **The Colosseum**
    *   *Spawn Chance*: **1% per Chunk**.
    *   *Layout*: Large open circle enclosed by energy walls. Player is trapped until clear.
    *   *Enemies*: Wave survival (3 Waves of Elites).
    *   *Loot*: 1 Ancient Vase (Legendary) + 2 Secure Chests.
2.  **Ancient Vault**
    *   *Spawn Chance*: **0.5% per Chunk** (Or guaranteed spawn every 100 chunks).
    *   *Layout*: Requires a "Key" (dropped by Bosses) to enter.
    *   *Enemies*: 2 "Guardian" Bosses (Mini-boss versions).
    *   *Loot*: Choose 1 of 3 Legendary Upgrades (Genie Lamp style).
