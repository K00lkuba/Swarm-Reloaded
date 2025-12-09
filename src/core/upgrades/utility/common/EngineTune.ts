import { Upgrade } from '../../../registers/UpgradeRegistry';
import { MotionComponent } from '../../../components/MotionComponent';

export const EngineTune: Upgrade = {
    id: 'engine_tune',
    name: 'Engine Tune',
    description: '+50% Move Speed',
    rarity: 'common',
    category: 'utility',
    apply: (entity) => {
        const motion = entity.getComponent<MotionComponent>('motion');
        if (motion) {
            motion.maxSpeed *= 1.5;
        }
    }
};
