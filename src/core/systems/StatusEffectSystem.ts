import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { BurningComponent } from '../components/BurningComponent';
import { SlowComponent } from '../components/SlowComponent';
import { HealthComponent } from '../components/HealthComponent';
import { MotionComponent } from '../components/MotionComponent';

export class StatusEffectSystem extends System {
    constructor(entityManager: IEntityManager) {
        super(entityManager);
    }

    public update(delta: number): void {
        const entities = this.entityManager.getAllEntities();
        const deltaSeconds = delta / 60; // Convert to seconds

        for (const entity of entities) {
            // Process Burning
            const burning = entity.getComponent<BurningComponent>('burning');
            if (burning) {
                burning.elapsed += deltaSeconds;

                // Apply damage
                const health = entity.getComponent<HealthComponent>('health');
                if (health && !health.invulnerable) {
                    health.current -= burning.damagePerSecond * deltaSeconds;
                }

                // Remove if expired
                if (burning.elapsed >= burning.duration) {
                    entity.removeComponent('burning');
                }
            }

            // Process Slow
            const slow = entity.getComponent<SlowComponent>('slow');
            const motion = entity.getComponent<MotionComponent>('motion');
            if (slow) {
                slow.elapsed += deltaSeconds;

                // Apply slow (reduce velocity, not maxSpeed to avoid stacking issues)
                if (motion) {
                    motion.velocityX *= slow.multiplier;
                    motion.velocityY *= slow.multiplier;
                }

                // Remove if expired
                if (slow.elapsed >= slow.duration) {
                    entity.removeComponent('slow');
                }
            }
        }
    }
}
