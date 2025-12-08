import { Component } from '../ecs/Component';

export class WeaponComponent implements Component {
    _type = 'weapon';
    ammo: number;
    maxAmmo: number;
    bulletSpeed: number;
    damage: number;
    cooldown: number; // in milliseconds
    lastFired: number;
    parallelShots: number;

    burstCount: number;
    burstInterval: number;
    shotsInBurst: number;
    isBursting: boolean;
    burstTimer: number;

    reserveAmmo: number;
    maxReserveAmmo: number;
    isReloading: boolean;
    reloadTimer: number;
    reloadDuration: number;

    // Special Effects
    fireChance: number = 0; // Chance to apply burning DOT (0-1)
    slowChance: number = 0; // Chance to apply slow (0-1)
    slowAmount: number = 0.5; // Slow multiplier (0.5 = 50% slower)

    // Grenade Launcher Properties
    isGrenade: boolean = false;
    explosionRadius: number = 0;
    fuseTime: number = 0;

    // Saw Properties
    isSaw: boolean = false;
    sawState: 'READY' | 'OUT' | 'RETURNING' = 'READY';
    activeSawId: string | null = null;
    sawMaxRange: number = 500;

    // Boomerang Properties
    isBoomerang: boolean = false;
    boomerangLevel: number = 0;
    activeVolleys: number = 0;
    maxActiveVolleys: number = 3;

    constructor(
        maxAmmo: number = 20,
        bulletSpeed: number = 15,
        damage: number = 10,
        cooldown: number = 200
    ) {
        this.maxAmmo = maxAmmo; // Clip size
        this.ammo = maxAmmo;
        this.maxReserveAmmo = maxAmmo * 2; // Default reserve is 2x clip
        this.reserveAmmo = this.maxReserveAmmo;
        this.isReloading = false;
        this.reloadTimer = 0;
        this.reloadDuration = 2000; // 2 seconds
        this.bulletSpeed = bulletSpeed;
        this.damage = damage;
        this.cooldown = cooldown;
        this.lastFired = 0;
        this.parallelShots = 1;

        this.burstCount = 1;
        this.burstInterval = 0;
        this.shotsInBurst = 0;
        this.isBursting = false;
        this.burstTimer = 0;
    }
}
