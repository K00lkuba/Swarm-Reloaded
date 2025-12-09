import { Upgrade } from '../../../registers/UpgradeRegistry';
import { WeaponComponent } from '../../../components/WeaponComponent';

export const GrenadeLauncher: Upgrade = {
    id: 'grenade_launcher',
    name: 'Grenade Launcher',
    description: 'Explosive Rounds. Low Ammo. (Curse)',
    rarity: 'legendary',
    category: 'special',
    group: 'weapon_mutation',
    apply: (entity) => {
        const weapon = entity.getComponent<WeaponComponent>('weapon');
        if (weapon) {
            weapon.isGrenade = true;
            weapon.explosionRadius = 150;
            weapon.fuseTime = 1.5;
            weapon.damage *= 3; // Massive damage
            weapon.cooldown *= 3; // Slow fire rate
            weapon.bulletSpeed *= 0.5; // Slow projectile
            weapon.maxAmmo = 5; // Low capacity
            weapon.ammo = Math.min(weapon.ammo, 5);
            weapon.maxReserveAmmo = Math.floor(weapon.maxReserveAmmo * 0.75); // Reduced reserve
            weapon.reserveAmmo = Math.min(weapon.reserveAmmo, weapon.maxReserveAmmo);
        }
    }
};
