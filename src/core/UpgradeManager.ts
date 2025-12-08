import { Entity } from './ecs/Entity';
import { WeaponComponent } from './components/WeaponComponent';
import { MotionComponent } from './components/MotionComponent';
import { HealthComponent } from './components/HealthComponent';
import { ShieldComponent } from './components/ShieldComponent';
import { ExperienceComponent } from './components/ExperienceComponent';
import { UpgradeTreeComponent } from './components/UpgradeTreeComponent';

export interface Upgrade {
    id: string;
    name: string;
    description: string;
    rarity: 'common' | 'rare' | 'epic' | 'legendary';
    group?: string; // e.g., 'weapon_mutation'
    apply: (entity: Entity) => void;
}

export class UpgradeManager {
    private upgrades: Upgrade[] = [
        {
            id: 'rapid_fire',
            name: 'Rapid Fire',
            description: '+10% Fire Rate',
            rarity: 'common',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.cooldown *= 0.9; // Reduce cooldown by 10%
                }
            }
        },
        {
            id: 'high_caliber',
            name: 'High Caliber',
            description: '+10% Damage',
            rarity: 'common',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.damage *= 1.1;
                }
            }
        },
        {
            id: 'velocity_coil',
            name: 'Velocity Coil',
            description: '+20% Bullet Speed',
            rarity: 'common',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.bulletSpeed *= 1.2;
                }
            }
        },
        {
            id: 'extended_mag',
            name: 'Extended Mag',
            description: '+50% Ammo Capacity',
            rarity: 'common',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.maxReserveAmmo = Math.floor(weapon.maxReserveAmmo * 1.5);
                    weapon.reserveAmmo = weapon.maxReserveAmmo; // Refill reserve on upgrade
                }
            }
        },
        {
            id: 'engine_tune',
            name: 'Engine Tune',
            description: '+50% Move Speed',
            rarity: 'common',
            apply: (entity: Entity) => {
                const motion = entity.getComponent<MotionComponent>('motion');
                if (motion) {
                    motion.maxSpeed *= 1.5;
                }
            }
        },
        {
            id: 'parallel_guns',
            name: 'Multishot',
            description: '+1 Parallel Shot',
            rarity: 'rare',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.parallelShots += 1;
                }
            }
        },
        {
            id: 'hull_plating',
            name: 'Hull Plating',
            description: '+20 Max Health',
            rarity: 'common',
            apply: (entity: Entity) => {
                const health = entity.getComponent<HealthComponent>('health');
                if (health) {
                    health.max += 20;
                    health.current += 20; // Heal the added amount
                }
            }
        },
        {
            id: 'shield_generator',
            name: 'Shield Generator',
            description: '+10 Max Shield',
            rarity: 'rare',
            apply: (entity: Entity) => {
                const shield = entity.getComponent<ShieldComponent>('shield');
                if (shield) {
                    shield.max += 10;
                    shield.current += 10;
                } else {
                    // If for some reason player doesn't have shield component (though we added it in main.ts with 0)
                    entity.addComponent(new ShieldComponent(10));
                }
            }
        },
        {
            id: 'magnet',
            name: 'Magnet',
            description: '+50% Pickup Range',
            rarity: 'common',
            apply: (entity: Entity) => {
                const xp = entity.getComponent<ExperienceComponent>('experience');
                if (xp) {
                    xp.pickupRadius *= 1.5;
                }
            }
        },
        {
            id: 'cryo_rounds',
            name: 'Cryo Rounds',
            description: 'Bullets slow enemies by 50%',
            rarity: 'rare',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.slowChance = 1.0; // 100% chance to slow
                    weapon.slowAmount = 0.5; // 50% slower
                }
            }
        },
        {
            id: 'incendiary_rounds',
            name: 'Incendiary Rounds',
            description: 'Bullets set enemies on fire (3 DPS for 4s)',
            rarity: 'rare',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.fireChance = 1.0; // 100% chance to ignite
                }
            }
        },
        {
            id: 'grenade_launcher',
            name: 'Grenade Launcher',
            description: 'Explosive Rounds. Low Ammo. (Curse)',
            rarity: 'legendary',
            group: 'weapon_mutation',
            apply: (entity: Entity) => {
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
        },
        {
            id: 'circular_saw',
            name: 'Circular Saw',
            description: 'Remote Controlled Saw Blade. 1 Ammo. (Curse)',
            rarity: 'legendary',
            group: 'weapon_mutation',
            apply: (entity: Entity) => {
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
        },
        {
            id: 'boomerang_1',
            name: 'Boomerang I',
            description: 'Throws a boomerang that returns. (1 active)',
            rarity: 'legendary',
            group: 'weapon_mutation',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.isBoomerang = true;
                    weapon.boomerangLevel = 1;
                    weapon.activeBoomerangs = 0;

                    // Stats
                    weapon.damage *= 1.5; // Good hit damage
                    weapon.bulletSpeed = 12;
                    weapon.maxAmmo = 3; // "3 active boomerangs" cap
                    weapon.ammo = 3;
                    weapon.maxReserveAmmo = Math.floor(weapon.maxReserveAmmo * 0.5); // Reduced reserve
                    weapon.reserveAmmo = weapon.maxReserveAmmo;
                }
            }
        },
        {
            id: 'boomerang_2',
            name: 'Boomerang II',
            description: '2 Boomerangs (Curved Path)',
            rarity: 'rare',
            // No group, so it's not blocked by weapon_mutation lock
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon && weapon.isBoomerang && weapon.boomerangLevel === 1) {
                    weapon.boomerangLevel = 2;
                }
            }
        },
        {
            id: 'boomerang_3',
            name: 'Boomerang III',
            description: '3 Boomerangs (1 Straight + 2 Curved)',
            rarity: 'epic',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon && weapon.isBoomerang && weapon.boomerangLevel === 2) {
                    weapon.boomerangLevel = 3;
                }
            }
        }
    ];

    public getRandomUpgrades(count: number, player?: Entity): Upgrade[] {
        let pool = this.upgrades;

        if (player) {
            const tree = player.getComponent<UpgradeTreeComponent>('upgradeTree');
            if (tree) {
                pool = pool.filter(u => {
                    // Filter if group is locked
                    if (u.group && tree.lockedGroups.has(u.group)) return false;
                    // Filter if already have this specific upgrade
                    if (tree.unlockedUpgrades.has(u.id)) return false;

                    // Boomerang Dependencies
                    const weapon = player.getComponent<WeaponComponent>('weapon');
                    if (u.id === 'boomerang_2') {
                        return weapon && weapon.isBoomerang && weapon.boomerangLevel === 1;
                    }
                    if (u.id === 'boomerang_3') {
                        return weapon && weapon.isBoomerang && weapon.boomerangLevel === 2;
                    }

                    return true;
                });
            }
        }

        const shuffled = [...pool].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count);
    }

    public applyUpgrade(entity: Entity, upgradeId: string): void {
        const upgrade = this.getUpgrade(upgradeId);
        if (upgrade) {
            upgrade.apply(entity);
            const tree = entity.getComponent<UpgradeTreeComponent>('upgradeTree');
            if (tree) {
                tree.unlockedUpgrades.add(upgrade.id);
                if (upgrade.group) {
                    tree.lockedGroups.add(upgrade.group);
                }
            }
        }
    }

    public getUpgrade(id: string): Upgrade | undefined {
        return this.upgrades.find(u => u.id === id);
    }
}
