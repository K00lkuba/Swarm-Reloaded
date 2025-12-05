import { Component } from '../ecs/Component';

export class HealthBarComponent implements Component {
    _type = 'healthBar';
    width: number;
    height: number;
    offsetY: number;

    constructor(width: number = 50, height: number = 5, offsetY: number = -20) {
        this.width = width;
        this.height = height;
        this.offsetY = offsetY;
    }
}
