import { Upgrade } from '../../../registers/UpgradeRegistry';
import { StatModifiersComponent } from '../../../components/StatModifierComponent';

export const RapidFire: Upgrade = {
    id: 'rapid_fire',
    name: 'Rapid Fire',
    description: '+10% Fire Rate',
    rarity: 'common',
    category: 'offense',
    apply: (entity) => {
        const mods = entity.getComponent<StatModifiersComponent>('statModifiers');
        if (mods) {
            mods.add('rapid_fire', 'cooldown', 0.1); // 10% cooldown reduction
        }
    }
};
