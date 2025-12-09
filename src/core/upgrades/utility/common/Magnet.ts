import { Upgrade } from '../../../registers/UpgradeRegistry';
import { ExperienceComponent } from '../../../components/ExperienceComponent';

export const Magnet: Upgrade = {
    id: 'magnet',
    name: 'Magnet',
    description: '+50% Pickup Range',
    rarity: 'common',
    category: 'utility',
    apply: (entity) => {
        const xp = entity.getComponent<ExperienceComponent>('experience');
        if (xp) {
            xp.pickupRadius *= 1.5;
        }
    }
};
