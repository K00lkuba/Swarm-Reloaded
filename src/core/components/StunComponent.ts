import { Component } from '../ecs/Component';

export class StunComponent implements Component {
    _type = 'stun';
    duration: number;
    elapsed: number = 0;

    constructor(duration: number = 1.5) {
        this.duration = duration;
    }
}
