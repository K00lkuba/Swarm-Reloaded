import { Component } from '../ecs/Component';

export class BulletComponent implements Component {
    _type = 'bullet';
    damage: number;
    ownerId: string; // 'enemy' or 'player'
    sourceId: string; // Specific entity ID

    // Special effects
    fireChance: number = 0;
    slowChance: number = 0;
    slowAmount: number = 0.5;

    constructor(damage: number, ownerId: string, sourceId: string, fireChance: number = 0, slowChance: number = 0, slowAmount: number = 0.5) {
        this.damage = damage;
        this.ownerId = ownerId;
        this.sourceId = sourceId;
        this.fireChance = fireChance;
        this.slowChance = slowChance;
        this.slowAmount = slowAmount;
    }
}
