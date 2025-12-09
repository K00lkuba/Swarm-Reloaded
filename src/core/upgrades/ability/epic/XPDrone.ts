import { Upgrade } from '../../../registers/UpgradeRegistry';
import { TransformComponent } from '../../../components/TransformComponent';

export const XPDrone: Upgrade = {
    id: 'construct_xp_drone',
    name: 'XP Drone',
    description: 'Deploys a small drone that collects XP from a distance.',
    rarity: 'epic',
    category: 'ability',
    apply: (entity, factory) => {
        const transform = entity.getComponent<TransformComponent>('transform');
        if (transform) {
            factory.createDrone(entity.id, transform.x + 50, transform.y);
        }
    }
};
