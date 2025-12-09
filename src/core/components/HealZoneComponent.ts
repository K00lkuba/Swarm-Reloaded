import { Component } from '../ecs/Component';

export class HealZoneComponent implements Component {
    _type = 'healZone';
    healRate: number = 20; // HP per second (Total 200 over 10s)
    radius: number = 150;
    lifetime: number; // ms remaining
    ownerId: string;

    constructor(ownerId: string, lifetime: number = 10000) {
        this.ownerId = ownerId;
        this.lifetime = lifetime;
    }
}
