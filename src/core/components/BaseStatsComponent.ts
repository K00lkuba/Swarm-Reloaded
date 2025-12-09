import { Component } from '../ecs/Component';

/**
 * Stores the original, unmodified base stats for the player.
 * These values never change - modifiers are applied on top.
 */
export class BaseStatsComponent implements Component {
    _type = 'baseStats';

    // Weapon stats
    baseDamage: number;
    baseCooldown: number;
    baseBulletSpeed: number;
    baseMaxAmmo: number;
    baseMaxReserveAmmo: number;
    baseParallelShots: number;

    // Motion stats
    baseMaxSpeed: number;
    baseAcceleration: number;

    // Health/Shield
    baseMaxHP: number;
    baseMaxShield: number;

    // Experience
    basePickupRadius: number;

    // Defensive (bounded 0-1)
    baseDamageReduction: number;
    baseStatusResistance: number;
    baseDodgeChance: number;
    baseCritChance: number;
    baseLifesteal: number;

    constructor(
        damage: number = 10,
        cooldown: number = 200,
        bulletSpeed: number = 15,
        maxAmmo: number = 20,
        maxReserveAmmo: number = 40,
        parallelShots: number = 1,
        maxSpeed: number = 10,
        acceleration: number = 0.5,
        maxHP: number = 100,
        maxShield: number = 0,
        pickupRadius: number = 100
    ) {
        this.baseDamage = damage;
        this.baseCooldown = cooldown;
        this.baseBulletSpeed = bulletSpeed;
        this.baseMaxAmmo = maxAmmo;
        this.baseMaxReserveAmmo = maxReserveAmmo;
        this.baseParallelShots = parallelShots;
        this.baseMaxSpeed = maxSpeed;
        this.baseAcceleration = acceleration;
        this.baseMaxHP = maxHP;
        this.baseMaxShield = maxShield;
        this.basePickupRadius = pickupRadius;

        // Bounded stats start at 0
        this.baseDamageReduction = 0;
        this.baseStatusResistance = 0;
        this.baseDodgeChance = 0;
        this.baseCritChance = 0;
        this.baseLifesteal = 0;
    }
}
