import { ShootingBehavior, BehaviorContext } from './BehaviorContext';
import { ChildComponent } from '../components/ChildComponent';

/**
 * Single shot - basic projectile at player's current position.
 * Used by: most enemies
 */
export class SingleShot implements ShootingBehavior {
    update(ctx: BehaviorContext): void {
        const { enemy, transform, weapon, entityFactory, distanceToPlayer, directionToPlayer } = ctx;
        if (!weapon) return;

        const config = ctx.enemyComp;
        const fireRange = (ctx as any).fireRange || 500;
        const projectileRadius = (ctx as any).projectileRadius || 5;

        weapon.lastFired += ctx.delta * 16.66;

        if (weapon.lastFired >= weapon.cooldown && distanceToPlayer < fireRange) {
            // Resolve sourceId (use parent if child)
            const childComp = enemy.getComponent<ChildComponent>('child');
            const sourceId = childComp ? childComp.parentId : enemy.id;

            const dx = directionToPlayer.x * distanceToPlayer;
            const dy = directionToPlayer.y * distanceToPlayer;

            entityFactory.createBullet(transform, weapon, dx, dy, projectileRadius, 0, sourceId);
            weapon.lastFired = 0;
        }
    }
}

/**
 * Burst fire - multiple shots with delay between each.
 * Used by: boss_gun, hydra_head
 */
export class BurstFire implements ShootingBehavior {
    update(ctx: BehaviorContext): void {
        const { enemy, transform, weapon, entityFactory, distanceToPlayer, directionToPlayer } = ctx;
        if (!weapon) return;

        const fireRange = (ctx as any).fireRange || 800;
        const projectileRadius = (ctx as any).projectileRadius || 6;

        weapon.lastFired += ctx.delta * 16.66;

        const dx = directionToPlayer.x * distanceToPlayer;
        const dy = directionToPlayer.y * distanceToPlayer;

        const childComp = enemy.getComponent<ChildComponent>('child');
        const sourceId = childComp ? childComp.parentId : enemy.id;

        // Burst logic
        if (weapon.isBursting) {
            weapon.burstTimer += ctx.delta * 16.66;
            if (weapon.burstTimer >= weapon.burstInterval) {
                entityFactory.createBullet(transform, weapon, dx, dy, projectileRadius, 0, sourceId);
                weapon.shotsInBurst++;
                weapon.burstTimer = 0;

                if (weapon.shotsInBurst >= weapon.burstCount) {
                    weapon.isBursting = false;
                    weapon.shotsInBurst = 0;
                    weapon.lastFired = 0;
                }
            }
        } else if (weapon.lastFired >= weapon.cooldown && distanceToPlayer < fireRange) {
            // Start burst
            weapon.isBursting = true;
            weapon.shotsInBurst = 0;
            entityFactory.createBullet(transform, weapon, dx, dy, projectileRadius, 0, sourceId);
            weapon.shotsInBurst++;
            weapon.burstTimer = 0;
        }
    }
}

/**
 * Spread shot - 3 bullets in a fan pattern.
 * Used by: spitter
 */
export class SpreadShot implements ShootingBehavior {
    private spreadAngle: number;
    private bulletCount: number;

    constructor(spreadAngle = 0.2, bulletCount = 3) {
        this.spreadAngle = spreadAngle;
        this.bulletCount = bulletCount;
    }

    update(ctx: BehaviorContext): void {
        const { enemy, transform, weapon, entityFactory, distanceToPlayer, directionToPlayer } = ctx;
        if (!weapon) return;

        const fireRange = (ctx as any).fireRange || 600;
        const projectileRadius = (ctx as any).projectileRadius || 6;

        weapon.lastFired += ctx.delta * 16.66;

        if (weapon.lastFired >= weapon.cooldown && distanceToPlayer < fireRange) {
            const childComp = enemy.getComponent<ChildComponent>('child');
            const sourceId = childComp ? childComp.parentId : enemy.id;

            const dx = directionToPlayer.x * distanceToPlayer;
            const dy = directionToPlayer.y * distanceToPlayer;

            // Fire spread
            const halfSpread = (this.bulletCount - 1) * this.spreadAngle / 2;
            for (let i = 0; i < this.bulletCount; i++) {
                const angleOffset = -halfSpread + (i * this.spreadAngle);
                entityFactory.createBullet(transform, weapon, dx, dy, projectileRadius, angleOffset, sourceId);
            }
            weapon.lastFired = 0;
        }
    }
}

/**
 * Predictive shot - leads target based on player velocity.
 * Used by: future smart enemies
 */
export class PredictiveShot implements ShootingBehavior {
    update(ctx: BehaviorContext): void {
        const { enemy, transform, playerTransform, playerMotion, weapon, entityFactory, distanceToPlayer } = ctx;
        if (!weapon) return;

        const fireRange = (ctx as any).fireRange || 600;
        const projectileRadius = (ctx as any).projectileRadius || 5;

        weapon.lastFired += ctx.delta * 16.66;

        if (weapon.lastFired >= weapon.cooldown && distanceToPlayer < fireRange) {
            const childComp = enemy.getComponent<ChildComponent>('child');
            const sourceId = childComp ? childComp.parentId : enemy.id;

            // Predict where player will be
            const bulletSpeed = weapon.bulletSpeed || 400;
            const timeToHit = distanceToPlayer / bulletSpeed;

            const predictedX = playerTransform.x + playerMotion.velocityX * timeToHit;
            const predictedY = playerTransform.y + playerMotion.velocityY * timeToHit;

            const dx = predictedX - transform.x;
            const dy = predictedY - transform.y;

            entityFactory.createBullet(transform, weapon, dx, dy, projectileRadius, 0, sourceId);
            weapon.lastFired = 0;
        }
    }
}
