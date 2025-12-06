import { Component } from '../ecs/Component';

export class SlowComponent implements Component {
    _type = 'slow';
    multiplier: number; // Speed multiplier (0.5 = 50% speed)
    duration: number;
    elapsed: number = 0;

    constructor(multiplier: number = 0.5, duration: number = 3) {
        this.multiplier = multiplier;
        this.duration = duration;
    }
}
