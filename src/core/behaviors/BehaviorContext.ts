import { Entity } from '../ecs/Entity';
import { TransformComponent } from '../components/TransformComponent';
import { MotionComponent } from '../components/MotionComponent';
import { EnemyComponent } from '../components/EnemyComponent';
import { WeaponComponent } from '../components/WeaponComponent';
import { EntityFactory } from '../EntityFactory';
import { IEntityManager } from '../ecs/IEntityManager';

/**
 * Context passed to all enemy behaviors.
 * Contains all information a behavior might need to make decisions.
 */
export interface BehaviorContext {
    // The enemy entity being updated
    enemy: Entity;

    // Player information
    player: Entity;
    playerTransform: TransformComponent;
    playerMotion: MotionComponent; // For predictive aiming

    // Enemy components
    transform: TransformComponent;
    motion: MotionComponent;
    enemyComp: EnemyComponent;
    weapon?: WeaponComponent;

    // Frame timing
    delta: number;

    // Environment
    enemies: Entity[]; // All enemies (for separation behaviors)
    entityFactory: EntityFactory;
    entityManager: IEntityManager;

    // Computed helpers (populated by EnemySystem)
    distanceToPlayer: number;
    directionToPlayer: { x: number; y: number }; // Normalized
}

/**
 * Interface for movement behaviors.
 */
export interface MovementBehavior {
    /**
     * Update enemy movement for this frame.
     * Should modify ctx.motion.velocityX/Y.
     */
    update(ctx: BehaviorContext): void;
}

/**
 * Interface for shooting behaviors.
 */
export interface ShootingBehavior {
    /**
     * Update enemy shooting for this frame.
     * Should handle cooldowns and bullet creation.
     */
    update(ctx: BehaviorContext): void;
}

/**
 * Configuration for an enemy type's behaviors.
 */
export interface EnemyBehaviorConfig {
    movement: MovementBehavior;
    shooting?: ShootingBehavior;
    stopRange?: number;    // Stop moving closer than this
    fireRange?: number;    // Only shoot within this range
    projectileRadius?: number;
}
