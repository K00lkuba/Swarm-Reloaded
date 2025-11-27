import { Component } from '../ecs/Component';

export class TransformComponent implements Component {
    _type = 'transform';
    x: number;
    y: number;
    rotation: number;

    constructor(x: number = 0, y: number = 0, rotation: number = 0) {
        this.x = x;
        this.y = y;
        this.rotation = rotation;
    }
}
