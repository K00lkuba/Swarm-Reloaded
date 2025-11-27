import { Component } from '../ecs/Component';

export class ColliderComponent implements Component {
    _type = 'collider';
    radius: number;
    tag: 'player' | 'enemy' | 'bullet';

    constructor(radius: number, tag: 'player' | 'enemy' | 'bullet') {
        this.radius = radius;
        this.tag = tag;
    }
}
