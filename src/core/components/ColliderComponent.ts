import { Component } from '../ecs/Component';

export class ColliderComponent implements Component {
    _type = 'collider';
    radius: number;
    tag: 'player' | 'enemy' | 'player_bullet' | 'enemy_bullet';

    constructor(radius: number, tag: 'player' | 'enemy' | 'player_bullet' | 'enemy_bullet') {
        this.radius = radius;
        this.tag = tag;
    }
}
