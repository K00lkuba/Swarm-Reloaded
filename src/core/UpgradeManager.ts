import { Entity } from './ecs/Entity';
import { WeaponComponent } from './components/WeaponComponent';
import { MotionComponent } from './components/MotionComponent';
import { HealthComponent } from './components/HealthComponent';
import { ShieldComponent } from './components/ShieldComponent';
import { ExperienceComponent } from './components/ExperienceComponent';

export interface Upgrade {
    id: string;
    name: string;
    description: string;
    rarity: 'common' | 'rare' | 'epic' | 'legendary';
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
        }
    ];

    public getRandomUpgrades(count: number): Upgrade[] {
        const shuffled = [...this.upgrades].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count);
    }

    public getUpgrade(id: string): Upgrade | undefined {
        return this.upgrades.find(u => u.id === id);
    }
}
