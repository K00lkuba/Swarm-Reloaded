import { Upgrade } from '../../../registers/UpgradeRegistry';
import { StatModifiersComponent } from '../../../components/StatModifierComponent';

export const ExtendedMag: Upgrade = {
    id: 'extended_mag',
    name: 'Extended Mag',
    description: '+50% Ammo Capacity',
    rarity: 'common',
    category: 'offense',
    apply: (entity) => {
        const mods = entity.getComponent<StatModifiersComponent>('statModifiers');
        if (mods) {
            mods.add('extended_mag', 'maxReserveAmmo', 0.5); // +50% reserve
            // Note: Current ammo fill logic handles itself in StatsSystem or should be triggered?
            // StatsSystem updates max reserve, but doesn't instantly fill valid ammo. 
            // The existing UpgradeManager logic did: weapon.reserveAmmo = weapon.maxReserveAmmo;
            // We might want to replicate that refill behavior here if possible, but we don't have direct access to weapon component easily without importing it.
            // Actually we have 'entity', so we can just do it.
        }

        // Refill ammo on upgrade pick
        /* 
        const weapon = entity.getComponent<WeaponComponent>('weapon');
        if (weapon) {
             // Wait, the StatsSystem runs AFTER this. So the new max hasn't been calculated yet.
             // This is a tricky edge case with the modifier system.
             // But for now, let's just apply the modifier. The player effectively gets a bigger clip but has to reload to fill it, unless we force it.
             // Let's leave it as just capacity increase for now.
        }
        */
    }
};
