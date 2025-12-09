import { Upgrade } from '../../../registers/UpgradeRegistry';
import { StatModifiersComponent } from '../../../components/StatModifierComponent';

export const HighCaliber: Upgrade = {
    id: 'high_caliber',
    name: 'High Caliber',
    description: '+10% Damage',
    rarity: 'common',
    category: 'offense',
    apply: (entity) => {
        const mods = entity.getComponent<StatModifiersComponent>('statModifiers');
        if (mods) {
            mods.add('high_caliber', 'damage', 0.1); // +10% damage
        }
    }
};
