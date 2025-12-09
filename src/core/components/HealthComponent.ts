import { Component } from '../ecs/Component';

export class HealthComponent implements Component {
    _type = 'health';
    current: number;
    max: number;
    invulnerable: boolean = false;

    // Hull Plating Branches
    collisionDamageReduction: number = 0; // Percentage reduction (0-1) for collision damage
    reactiveArmor: boolean = false; // If true, explode when taking damage
    reactiveArmorDamage: number = 0; // Damage dealt by reactive armor explosion

    constructor(max: number = 100) {
        this.max = max;
        this.current = max;
    }
}
