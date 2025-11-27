import { System } from '../ecs/System';
import { TransformComponent } from '../components/TransformComponent';
import { MotionComponent } from '../components/MotionComponent';

export class MovementSystem extends System {
    public update(delta: number): void {
        const entities = this.entityManager.getAllEntities();

        for (const entity of entities) {
            const transform = entity.getComponent<TransformComponent>('transform');
            const motion = entity.getComponent<MotionComponent>('motion');

            if (transform && motion) {
                // Apply Friction
                motion.velocityX *= motion.friction;
                motion.velocityY *= motion.friction;

                // Stop if very slow
                if (Math.abs(motion.velocityX) < 0.01) motion.velocityX = 0;
                if (Math.abs(motion.velocityY) < 0.01) motion.velocityY = 0;

                // Limit Speed
                const speed = Math.sqrt(motion.velocityX * motion.velocityX + motion.velocityY * motion.velocityY);
                if (speed > motion.maxSpeed) {
                    const scale = motion.maxSpeed / speed;
                    motion.velocityX *= scale;
                    motion.velocityY *= scale;
                }

                // Apply Velocity to Position
                transform.x += motion.velocityX * delta;
                transform.y += motion.velocityY * delta;
            }
        }
    }
}
