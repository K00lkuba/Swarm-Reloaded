import { Upgrade } from '../../../registers/UpgradeRegistry';
import { StatModifiersComponent } from '../../../components/StatModifierComponent';

export const VelocityCoil: Upgrade = {
    id: 'velocity_coil',
    name: 'Velocity Coil',
    description: '+20% Bullet Speed',
    rarity: 'common',
    category: 'offense',
    apply: (entity) => {
        const mods = entity.getComponent<StatModifiersComponent>('statModifiers');
        if (mods) {
            mods.add('velocity_coil', 'bulletSpeed', 0.2); // +20% speed
        }
    }
};
