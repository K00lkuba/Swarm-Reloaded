import { Component } from '../ecs/Component';

export class AmmoDropComponent implements Component {
    _type = 'ammoDrop';
    amount: number;

    constructor(amount: number) {
        this.amount = amount;
    }
}
