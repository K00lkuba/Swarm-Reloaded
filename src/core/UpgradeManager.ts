import { Entity } from './ecs/Entity';
import { WeaponComponent } from './components/WeaponComponent';
import { MotionComponent } from './components/MotionComponent';
import { HealthComponent } from './components/HealthComponent';
import { ShieldComponent } from './components/ShieldComponent';
import { ExperienceComponent } from './components/ExperienceComponent';
import { UpgradeTreeComponent } from './components/UpgradeTreeComponent';
import { AbilityComponent } from './components/AbilityComponent';
import { EntityFactory } from './EntityFactory';
import { TransformComponent } from './components/TransformComponent';

export interface Upgrade {
    id: string;
    name: string;
    description: string;
    rarity: 'common' | 'rare' | 'epic' | 'legendary';
    group?: string; // e.g., 'weapon_mutation'
    apply: (entity: Entity, factory: EntityFactory) => void;
}

export class UpgradeManager {
    private entityFactory: EntityFactory;
    private upgrades: Upgrade[];

    constructor(entityFactory: EntityFactory) {
        this.entityFactory = entityFactory;
        this.upgrades = [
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
            // ===== HULL PLATING (Defense - Common) =====
            // Level 1: +25 HP
            {
                id: 'hull_plating_1',
                name: 'Hull Plating I',
                description: '+25 Max HP',
                rarity: 'common',
                // No group - levels don't lock each other, only branches do
                apply: (entity: Entity) => {
                    const health = entity.getComponent<HealthComponent>('health');
                    if (health) {
                        health.max += 25;
                        health.current += 25;
                    }
                }
            },
            // Level 2: +25 HP (requires Level 1) - Total bonus: +50
            {
                id: 'hull_plating_2',
                name: 'Hull Plating II',
                description: '+25 Max HP',
                rarity: 'common',
                // No group - levels don't lock each other, only branches do
                apply: (entity: Entity) => {
                    const health = entity.getComponent<HealthComponent>('health');
                    if (health) {
                        health.max += 25;
                        health.current += 25;
                    }
                }
            },
            // Level 3: +25 HP (requires Level 2) - Total bonus: +75
            {
                id: 'hull_plating_3',
                name: 'Hull Plating III',
                description: '+25 Max HP',
                rarity: 'common',
                // No group - levels don't lock each other, only branches do
                apply: (entity: Entity) => {
                    const health = entity.getComponent<HealthComponent>('health');
                    if (health) {
                        health.max += 25;
                        health.current += 25;
                    }
                }
            },
            // Branch A: Reinforced (+50% Damage Reduction vs Collisions)
            {
                id: 'hull_plating_branch_a',
                name: 'Reinforced Hull',
                description: '+50% Damage Reduction vs Collisions',
                rarity: 'common',
                group: 'hull_plating_branch',
                apply: (entity: Entity) => {
                    const health = entity.getComponent<HealthComponent>('health');
                    if (health) {
                        health.collisionDamageReduction = 0.5;
                    }
                }
            },
            // Branch B: Tank (+75 HP)
            {
                id: 'hull_plating_branch_b',
                name: 'Tank',
                description: '+75 Max HP',
                rarity: 'common',
                group: 'hull_plating_branch',
                apply: (entity: Entity) => {
                    const health = entity.getComponent<HealthComponent>('health');
                    if (health) {
                        health.max += 75;
                        health.current += 75;
                    }
                }
            },
            // Branch C: Reactive Armor (Explode for 50 dmg when taking damage)
            {
                id: 'hull_plating_branch_c',
                name: 'Reactive Armor',
                description: 'Explode for 50 damage when hit',
                rarity: 'common',
                group: 'hull_plating_branch',
                apply: (entity: Entity) => {
                    const health = entity.getComponent<HealthComponent>('health');
                    if (health) {
                        health.reactiveArmor = true;
                        health.reactiveArmorDamage = 50;
                    }
                }
            },

            // ===== SHIELD GEN (Defense - Common) =====
            // Level 1: +20 Shield
            {
                id: 'shield_gen_1',
                name: 'Shield Gen I',
                description: '+20 Shield',
                rarity: 'common',
                // No group - levels don't lock each other, only branches do
                apply: (entity: Entity) => {
                    let shield = entity.getComponent<ShieldComponent>('shield');
                    if (shield) {
                        shield.max += 20;
                        shield.current += 20;
                    } else {
                        entity.addComponent(new ShieldComponent(20));
                    }
                }
            },
            // Level 2: +20 Shield (requires Level 1) - Total bonus: +40
            {
                id: 'shield_gen_2',
                name: 'Shield Gen II',
                description: '+20 Shield',
                rarity: 'common',
                // No group - levels don't lock each other, only branches do
                apply: (entity: Entity) => {
                    const shield = entity.getComponent<ShieldComponent>('shield');
                    if (shield) {
                        shield.max += 20;
                        shield.current += 20;
                    }
                }
            },
            // Level 3: +20 Shield (requires Level 2) - Total bonus: +60
            {
                id: 'shield_gen_3',
                name: 'Shield Gen III',
                description: '+20 Shield',
                rarity: 'common',
                // No group - levels don't lock each other, only branches do
                apply: (entity: Entity) => {
                    const shield = entity.getComponent<ShieldComponent>('shield');
                    if (shield) {
                        shield.max += 20;
                        shield.current += 20;
                    }
                }
            },
            // Branch A: Capacitor (Shield recharge delay 2 secs instead of 5)
            {
                id: 'shield_gen_branch_a',
                name: 'Capacitor',
                description: 'Shield recharge delay reduced to 2s',
                rarity: 'common',
                group: 'shield_gen_branch',
                apply: (entity: Entity) => {
                    const shield = entity.getComponent<ShieldComponent>('shield');
                    if (shield) {
                        shield.rechargeDelay = 2.0;
                    }
                }
            },
            // Branch B: Protection (Shield reduces incoming damage by 30%)
            {
                id: 'shield_gen_branch_b',
                name: 'Protection',
                description: 'Shield reduces incoming damage by 30%',
                rarity: 'common',
                group: 'shield_gen_branch',
                apply: (entity: Entity) => {
                    const shield = entity.getComponent<ShieldComponent>('shield');
                    if (shield) {
                        shield.damageReduction = 0.3;
                    }
                }
            },
            // Branch C: EMP (Shield break releases stun wave)
            {
                id: 'shield_gen_branch_c',
                name: 'EMP Shield',
                description: 'Shield break releases stun wave',
                rarity: 'common',
                group: 'shield_gen_branch',
                apply: (entity: Entity) => {
                    const shield = entity.getComponent<ShieldComponent>('shield');
                    if (shield) {
                        shield.empOnBreak = true;
                        shield.empRadius = 150;
                        shield.empStunDuration = 1.5;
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
                        weapon.boomerangLevel = 1;
                        // weapon.activeVolleys = 0; // Reset logic handled elsewhere or not needed explicitly if 0 default matches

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
            },
            {
                id: 'construct_xp_drone',
                name: 'XP Drone',
                description: 'Deploys a small drone that collects XP from a distance.',
                rarity: 'rare',
                group: 'construct',
                apply: (entity, factory) => {
                    const transform = entity.getComponent<TransformComponent>('transform');
                    if (transform) {
                        factory.createDrone(entity.id, transform.x + 50, transform.y);
                    }
                }
            },
            {
                id: 'ability_heal_station',
                name: 'Heal Station',
                description: 'Press E to deploy a healing zone. Cooldown: 60s.',
                rarity: 'rare',
                apply: (entity) => {
                    let ability = entity.getComponent<AbilityComponent>('ability');
                    if (!ability) {
                        ability = new AbilityComponent();
                        entity.addComponent(ability);
                    }
                    ability.hasHealStation = true;
                }
            }
        ];
    }

    public getRandomUpgrades(count: number, player?: Entity): Upgrade[] {
        let pool = this.upgrades;

        if (player) {
            const tree = player.getComponent<UpgradeTreeComponent>('upgradeTree');
            if (tree) {
                pool = pool.filter(u => {
                    // Filter if group is locked (branches get locked when one is chosen)
                    if (u.group && tree.lockedGroups.has(u.group)) return false;
                    // Filter if already have this specific upgrade
                    if (tree.unlockedUpgrades.has(u.id)) return false;

                    // ===== HULL PLATING DEPENDENCIES =====
                    // Level 2 requires Level 1
                    if (u.id === 'hull_plating_2') {
                        return tree.unlockedUpgrades.has('hull_plating_1');
                    }
                    // Level 3 requires Level 2
                    if (u.id === 'hull_plating_3') {
                        return tree.unlockedUpgrades.has('hull_plating_2');
                    }
                    // Branches require Level 3
                    if (u.id.startsWith('hull_plating_branch_')) {
                        return tree.unlockedUpgrades.has('hull_plating_3');
                    }

                    // ===== SHIELD GEN DEPENDENCIES =====
                    // Level 2 requires Level 1
                    if (u.id === 'shield_gen_2') {
                        return tree.unlockedUpgrades.has('shield_gen_1');
                    }
                    // Level 3 requires Level 2
                    if (u.id === 'shield_gen_3') {
                        return tree.unlockedUpgrades.has('shield_gen_2');
                    }
                    // Branches require Level 3
                    if (u.id.startsWith('shield_gen_branch_')) {
                        return tree.unlockedUpgrades.has('shield_gen_3');
                    }

                    // ===== BOOMERANG DEPENDENCIES =====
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
            upgrade.apply(entity, this.entityFactory);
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
