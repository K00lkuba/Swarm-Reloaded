// Export all behavior-related types and functions
export { BehaviorContext, MovementBehavior, ShootingBehavior, EnemyBehaviorConfig } from './BehaviorContext';
export {
    ChasePlayer,
    ChaseWithSeparation,
    ErraticChase,
    MaintainDistance,
    Orbit,
    ChargeAndRest,
    StopMovement
} from './MovementBehaviors';
export { SingleShot, BurstFire, SpreadShot, PredictiveShot } from './ShootingBehaviors';
export { ENEMY_BEHAVIORS, getEnemyBehavior, registerEnemyBehavior } from './EnemyBehaviorRegistry';
