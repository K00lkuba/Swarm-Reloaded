import { Component } from '../ecs/Component';

export class BulletComponent implements Component {
    _type = 'bullet';
    damage: number;
    ownerId: string;

    constructor(damage: number, ownerId: string) {
        this.damage = damage;
        this.ownerId = ownerId;
    }
}
