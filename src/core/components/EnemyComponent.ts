import { Component } from '../ecs/Component';

export class EnemyComponent implements Component {
    _type = 'enemy';
    health: number;
    damage: number;
    speed: number;
    type: 'swarmer' | 'tank' | 'grunt' | 'scout' | 'boss' | 'boss_gun' | 'sniper' | 'dasher' | 'spitter' | 'hydra' | 'hydra_head';

    constructor(type: 'swarmer' | 'tank' | 'grunt' | 'scout' | 'boss' | 'boss_gun' | 'sniper' | 'dasher' | 'spitter' | 'hydra' | 'hydra_head' = 'grunt', health: number = 10, damage: number = 10, speed: number = 100) {
        this.type = type;
        this.health = health;
        this.damage = damage;
        this.speed = speed;
    }
}
