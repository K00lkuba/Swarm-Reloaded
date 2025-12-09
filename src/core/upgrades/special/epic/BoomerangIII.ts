import { Upgrade } from '../../../registers/UpgradeRegistry';
import { WeaponComponent } from '../../../components/WeaponComponent';

export const BoomerangIII: Upgrade = {
    id: 'boomerang_3',
    name: 'Boomerang III',
    description: '3 Boomerangs (1 Straight + 2 Curved)',
    rarity: 'epic',
    category: 'special',
    // Logic handled in UpgradeManager for specific weapon state requirement
    requires: 'boomerang_2',
    apply: (entity) => {
        const weapon = entity.getComponent<WeaponComponent>('weapon');
        if (weapon && weapon.isBoomerang && weapon.boomerangLevel === 2) {
            weapon.boomerangLevel = 3;
        }
    }
};
