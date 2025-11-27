import { Component } from '../ecs/Component';

export class HealthComponent implements Component {
    _type = 'health';
    current: number;
    max: number;

    constructor(max: number = 100) {
        this.max = max;
        this.current = max;
    }
}
