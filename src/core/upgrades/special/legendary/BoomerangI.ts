import { Upgrade } from '../../../registers/UpgradeRegistry';
import { WeaponComponent } from '../../../components/WeaponComponent';

export const BoomerangI: Upgrade = {
    id: 'boomerang_1',
    name: 'Boomerang I',
    description: 'Throws a boomerang that returns. (1 active)',
    rarity: 'legendary',
    category: 'special',
    group: 'weapon_mutation',
    apply: (entity) => {
        const weapon = entity.getComponent<WeaponComponent>('weapon');
        if (weapon) {
            weapon.isBoomerang = true;
            weapon.boomerangLevel = 1;
            // weapon.activeVolleys = 0; // Reset implicit

            // Stats
            weapon.damage *= 1.5; // Good hit damage
            weapon.bulletSpeed = 12;
            weapon.maxAmmo = 3; // "3 active boomerangs" cap
            weapon.ammo = 3;
            weapon.maxReserveAmmo = Math.floor(weapon.maxReserveAmmo * 0.5); // Reduced reserve
            weapon.reserveAmmo = weapon.maxReserveAmmo;
        }
    }
};
