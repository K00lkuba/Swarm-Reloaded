import { Upgrade } from '../../../registers/UpgradeRegistry';
import { WeaponComponent } from '../../../components/WeaponComponent';

export const BoomerangII: Upgrade = {
    id: 'boomerang_2',
    name: 'Boomerang II',
    description: '2 Boomerangs (Curved Path)',
    rarity: 'rare',
    category: 'special',
    // Logic handled in UpgradeManager for specific weapon state requirement
    requires: 'boomerang_1',
    apply: (entity) => {
        const weapon = entity.getComponent<WeaponComponent>('weapon');
        if (weapon && weapon.isBoomerang && weapon.boomerangLevel === 1) {
            weapon.boomerangLevel = 2;
        }
    }
};
