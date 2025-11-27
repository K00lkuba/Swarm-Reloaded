# Data Structure Plan
*Defining how game content is stored to avoid "Spaghetti Code".*

## 1. Enemy Data Schema
Instead of `class ScoutEnemy extends Enemy`, we use a generic `Enemy` class that takes a `EnemyDef` config.

```typescript
interface EnemyDef {
    id: string;          // "scout"
    name: string;        // "Scout"
    tier: "common" | "elite" | "boss";
    stats: {
        hp: number;
        speed: number;
        damage: number;
    };
    ai: {
        behavior: "chase" | "orbit" | "strafe";
        range: number;
    };
    visuals: {
        spriteId: string;
        scale: number;
        color: string; // Hex for tinting
    };
    loot: {
        dropChance: number; // 0.0 - 1.0
        tier: "common" | "rare" | "epic" | "legendary";
    };
}
```

## 2. Upgrade Data Schema
Upgrades are data, not code.

```typescript
interface UpgradeDef {
    id: string;
    name: string;
    description: string;
    rarity: "common" | "rare" | "epic" | "legendary";
    category: "offense" | "defense" | "utility";
    maxLevel: number;
    effects: {
        [level: number]: {
            stat: string; // "fireRate"
            value: number; // 0.1 (+10%)
            op: "add" | "multiply";
        }
    };
    branches?: {
        [key: string]: UpgradeDef; // Recursive definition for branches
    };
}
```

## 3. Wave/Level Data
Defining how the infinite map scales difficulty.

```typescript
interface WaveConfig {
    waveNumber: number;
    duration: number; // Seconds
    spawnRate: number; // Enemies per second
    enemyPool: string[]; // ["scout", "grunt"] - IDs from EnemyDef
    eliteChance: number; // 0.0 - 1.0
}

## 4. Stats & Scoring Data
Tracking player performance for the "Game Over" screen and meta-progression.

```typescript
interface RunStats {
    // Core Metrics
    timeSurvived: number; // Seconds
    enemiesDefeated: number;
    bossesDefeated: number;
    
    // Combat Performance
    shotsFired: number;
    shotsHit: number;
    accuracy: number; // (shotsHit / shotsFired) * 100
    damageDealt: number;
    damageTaken: number;
    
    // Economy
    goldEarned: number;
    xpEarned: number;
    
    // "Style" Metrics
    maxCombo: number; // Highest kill streak within X seconds
    nearMisses: number; // Bullets dodged at close range
}

// Scoring Formula Concept
// Score = (Enemies * 10) + (Bosses * 500) + (Time * 1)
// Multiplier = 1.0 + (Accuracy > 80% ? 0.2 : 0) + (HardMode ? 0.5 : 0)
```
```
