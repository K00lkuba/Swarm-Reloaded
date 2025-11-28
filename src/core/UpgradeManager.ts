import { Entity } from './ecs/Entity';
import { WeaponComponent } from './components/WeaponComponent';
import { MotionComponent } from './components/MotionComponent';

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
            description: '+20% Ammo Capacity',
            rarity: 'common',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.maxAmmo = Math.floor(weapon.maxAmmo * 1.2);
                    weapon.ammo = weapon.maxAmmo; // Refill on upgrade
                }
            }
        },
        {
            id: 'engine_tune',
            name: 'Engine Tune',
            description: '+10% Move Speed',
            rarity: 'common',
            apply: (entity: Entity) => {
                const motion = entity.getComponent<MotionComponent>('motion');
                if (motion) {
                    motion.maxSpeed *= 1.1;
                }
            }
        },
        {
            id: 'parallel_guns',
            name: 'Parallel Guns',
            description: '+1 Parallel Shot',
            rarity: 'rare',
            apply: (entity: Entity) => {
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                if (weapon) {
                    weapon.parallelShots += 1;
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
