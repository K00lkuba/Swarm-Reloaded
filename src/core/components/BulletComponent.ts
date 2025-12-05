import { Component } from '../ecs/Component';

export class BulletComponent implements Component {
    _type = 'bullet';
    damage: number;
    ownerId: string; // 'enemy' or 'player'
    sourceId: string; // Specific entity ID

    constructor(damage: number, ownerId: string, sourceId: string) {
        this.damage = damage;
        this.ownerId = ownerId;
        this.sourceId = sourceId;
    }
}
