import { Upgrade } from '../../../registers/UpgradeRegistry';
import { StatModifiersComponent } from '../../../components/StatModifierComponent';

export const Multishot: Upgrade = {
    id: 'parallel_guns',
    name: 'Multishot',
    description: '+1 Parallel Shot',
    rarity: 'rare',
    category: 'offense',
    apply: (entity) => {
        const mods = entity.getComponent<StatModifiersComponent>('statModifiers');
        if (mods) {
            mods.add('parallel_guns', 'parallelShots', 1); // +1 shot
        }
    }
};
