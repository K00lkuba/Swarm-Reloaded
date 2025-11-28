import { Component } from '../ecs/Component';

export class XPDropComponent implements Component {
    _type = 'xpDrop';
    amount: number;

    constructor(amount: number) {
        this.amount = amount;
    }
}
