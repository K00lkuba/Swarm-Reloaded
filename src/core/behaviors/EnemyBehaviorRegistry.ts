import { EnemyBehaviorConfig, MovementBehavior, ShootingBehavior } from './BehaviorContext';
import {
    ChasePlayer,
    ChaseWithSeparation,
    ErraticChase,
    MaintainDistance,
    Orbit,
    ChargeAndRest,
    StopMovement
} from './MovementBehaviors';
import { SingleShot, BurstFire, SpreadShot } from './ShootingBehaviors';

/**
 * Registry mapping enemy types to their behavior configurations.
 * This is the single source of truth for how each enemy type behaves.
 */
export const ENEMY_BEHAVIORS: Record<string, EnemyBehaviorConfig> = {
    // === SWARM ENEMIES ===
    swarmer: {
        movement: new ChaseWithSeparation(40, 2, 3),
        shooting: undefined, // Contact damage only
        stopRange: 0,
        fireRange: 0,
        projectileRadius: 0,
    },

    // === RANGED ENEMIES ===
    grunt: {
        movement: new ChasePlayer(),
        shooting: new SingleShot(),
        stopRange: 300,
        fireRange: 500,
        projectileRadius: 5,
    },

    tank: {
        movement: new ChasePlayer(),
        shooting: new SingleShot(),
        stopRange: 0, // Tanks don't stop
        fireRange: 1600,
        projectileRadius: 15,
    },

    sniper: {
        movement: new MaintainDistance(700, 500, false),
        shooting: new SingleShot(),
        stopRange: 700,
        fireRange: 1200,
        projectileRadius: 4,
    },

    spitter: {
        movement: new MaintainDistance(400, 300, false),
        shooting: new SpreadShot(0.2, 3),
        stopRange: 400,
        fireRange: 600,
        projectileRadius: 6,
    },

    // === SPECIAL MOVEMENT ===
    scout: {
        movement: new ErraticChase(2, 200),
        shooting: undefined, // Contact damage only
        stopRange: 0,
        fireRange: 0,
        projectileRadius: 0,
    },

    dasher: {
        movement: new ChargeAndRest(2000, 2000, 3, 0.2),
        shooting: undefined, // Contact damage only
        stopRange: 0,
        fireRange: 0,
        projectileRadius: 0,
    },

    // === BOSSES ===
    boss: {
        movement: new Orbit(300),
        shooting: new SingleShot(),
        stopRange: 0,
        fireRange: 800,
        projectileRadius: 10,
    },

    boss_gun: {
        movement: new StopMovement(), // Follows parent via ChildComponent
        shooting: new BurstFire(),
        stopRange: 0,
        fireRange: 1000,
        projectileRadius: 8,
    },

    // === HYDRA ===
    hydra: {
        movement: new MaintainDistance(230, 170, true), // With sway
        shooting: undefined, // Body doesn't shoot
        stopRange: 0,
        fireRange: 0,
        projectileRadius: 0,
    },

    hydra_head: {
        movement: new StopMovement(), // Follows parent via ChildComponent
        shooting: new BurstFire(),
        stopRange: 0,
        fireRange: 800,
        projectileRadius: 6,
    },
};

/**
 * Get behavior config for an enemy type.
 * Returns undefined if type not registered.
 */
export function getEnemyBehavior(type: string): EnemyBehaviorConfig | undefined {
    return ENEMY_BEHAVIORS[type];
}

/**
 * Register a new enemy behavior.
 * Allows runtime extension of enemy types.
 */
export function registerEnemyBehavior(type: string, config: EnemyBehaviorConfig): void {
    ENEMY_BEHAVIORS[type] = config;
}
