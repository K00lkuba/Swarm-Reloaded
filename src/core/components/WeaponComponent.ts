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

    constructor(maxAmmo: number = 20, bulletSpeed: number = 15, damage: number = 10, cooldown: number = 200) {
        this.maxAmmo = maxAmmo;
        this.ammo = maxAmmo;
        this.bulletSpeed = bulletSpeed;
        this.damage = damage;
        this.cooldown = cooldown;
        this.lastFired = 0;
        this.parallelShots = 1;
    }
}
