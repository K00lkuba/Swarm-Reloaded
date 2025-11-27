import { Component } from '../ecs/Component';

export class MotionComponent implements Component {
    _type = 'motion';
    velocityX: number;
    velocityY: number;
    acceleration: number;
    friction: number;
    maxSpeed: number;

    constructor(acceleration: number = 0.5, friction: number = 0.95, maxSpeed: number = 10) {
        this.velocityX = 0;
        this.velocityY = 0;
        this.acceleration = acceleration;
        this.friction = friction;
        this.maxSpeed = maxSpeed;
    }
}
