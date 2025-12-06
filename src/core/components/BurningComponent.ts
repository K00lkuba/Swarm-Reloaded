import { Component } from '../ecs/Component';

export class BurningComponent implements Component {
    _type = 'burning';
    damagePerSecond: number;
    duration: number;
    elapsed: number = 0;

    constructor(dps: number = 3, duration: number = 4) {
        this.damagePerSecond = dps;
        this.duration = duration;
    }
}
