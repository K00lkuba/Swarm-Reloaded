import { Upgrade } from '../../../registers/UpgradeRegistry';
import { WeaponComponent } from '../../../components/WeaponComponent';

export const IncendiaryRounds: Upgrade = {
    id: 'incendiary_rounds',
    name: 'Incendiary Rounds',
    description: 'Bullets set enemies on fire (3 DPS for 4s)',
    rarity: 'rare',
    category: 'offense',
    apply: (entity) => {
        const weapon = entity.getComponent<WeaponComponent>('weapon');
        if (weapon) {
            weapon.fireChance = 1.0; // 100% chance to ignite
        }
    }
};
