import { Upgrade } from '../../../registers/UpgradeRegistry';
import { WeaponComponent } from '../../../components/WeaponComponent';

export const CircularSaw: Upgrade = {
    id: 'circular_saw',
    name: 'Circular Saw',
    description: 'Remote Controlled Saw Blade. 1 Ammo. (Curse)',
    rarity: 'legendary',
    category: 'special',
    group: 'weapon_mutation',
    apply: (entity) => {
        const weapon = entity.getComponent<WeaponComponent>('weapon');
        if (weapon) {
            weapon.isSaw = true;
            weapon.sawState = 'READY';
            weapon.activeSawId = null;
            weapon.sawMaxRange = 500;

            // Stats
            weapon.damage *= 0.2; // Damage per TICK (very fast), so reduce base damage
            weapon.cooldown = 500; // 0.5s cooldown between firing/recalling actions? 
            // Actually, recall has its own cooldown check in logic.
            // This cooldown is for "Refire" after catching.

            weapon.bulletSpeed = 15; // Travel speed
            weapon.maxAmmo = 1;
            weapon.ammo = 1;
            weapon.maxReserveAmmo = 1; // Infinite reserve technically, but handled via "Catch"
            weapon.reserveAmmo = 1;
        }
    }
};
