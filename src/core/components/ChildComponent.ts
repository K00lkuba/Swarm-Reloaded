import { Component } from '../ecs/Component';

export class ChildComponent implements Component {
    _type = 'child';
    parentId: string;
    offsetX: number;
    offsetY: number;

    constructor(parentId: string, offsetX: number, offsetY: number) {
        this.parentId = parentId;
        this.offsetX = offsetX;
        this.offsetY = offsetY;
    }
}
