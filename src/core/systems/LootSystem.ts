import { System } from '../ecs/System';
import { TransformComponent } from '../components/TransformComponent';
import { MotionComponent } from '../components/MotionComponent';
import { ExperienceComponent } from '../components/ExperienceComponent';

export class LootSystem extends System {
    public update(delta: number): void {
        const player = this.entityManager.getAllEntities().find(e => e.hasComponent('playerControl'));
        if (!player) return;

        const pTransform = player.getComponent<TransformComponent>('transform');
        const xpComp = player.getComponent<ExperienceComponent>('experience');
        if (!pTransform) return;

        // Base pickup radius (can be upgraded later)
        const magnetRadius = xpComp ? xpComp.pickupRadius + 100 : 150;

        const drops = this.entityManager.getAllEntities().filter(e =>
            e.hasComponent('xpDrop') || e.hasComponent('ammoDrop')
        );

        for (const drop of drops) {
            const transform = drop.getComponent<TransformComponent>('transform');
            const motion = drop.getComponent<MotionComponent>('motion');

            if (transform && motion) {
                const dx = pTransform.x - transform.x;
                const dy = pTransform.y - transform.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < magnetRadius && distance > 1) { // Avoid division by zero
                    // Magnetism Logic

                    // Normalized distance (0 at center, 1 at edge)
                    const distFactor = distance / magnetRadius;

                    // Force Curve:
                    const proximity = 1 - distFactor; // 0 at edge, 1 at center

                    // Base pull: 3 (Extremely slow drift at edge)
                    // Ramp pull: 150 * proximity^4 (Strong pull only when very close)
                    const pullSpeed = 3 + (150 * Math.pow(proximity, 4));

                    // Normalize direction
                    const dirX = dx / distance;
                    const dirY = dy / distance;

                    // Force Curve:
                    // We use a lower multiplier for the delta to let friction do its work
                    // if the player moves away.
                    const force = pullSpeed * delta * 0.015;

                    motion.velocityX += dirX * force;
                    motion.velocityY += dirY * force;
                }
            }
        }
    }
}
