import { System } from '../ecs/System';
import { EntityManager } from '../ecs/EntityManager';
import { ShieldComponent } from '../components/ShieldComponent';

export class ShieldSystem extends System {
    constructor(entityManager: EntityManager) {
        super(entityManager);
    }

    public update(delta: number): void {
        const entities = (this.entityManager as EntityManager).getEntitiesWithComponents('shield');

        // Convert delta to seconds for easier calculation
        const dt = delta / 60;
        const now = Date.now() / 1000; // Current time in seconds

        for (const entity of entities) {
            const shield = entity.getComponent<ShieldComponent>('shield');
            if (!shield || shield.max <= 0) continue;

            // Check if recharge delay has passed
            // We need a way to track time. Date.now() is simple.
            // But we need to know when the last hit was. CollisionSystem should update lastHitTime.

            // Note: lastHitTime in component should be in seconds if we use seconds here.

            if (now - shield.lastHitTime >= shield.rechargeDelay) {
                if (shield.current < shield.max) {
                    shield.current += shield.rechargeRate * dt;
                    if (shield.current > shield.max) {
                        shield.current = shield.max;
                    }
                }
            }
        }
    }
}
