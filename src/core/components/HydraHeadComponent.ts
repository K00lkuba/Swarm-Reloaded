import { Component } from '../ecs/Component';

export class HydraHeadComponent implements Component {
    _type = 'hydraHead';
    state: 'ACTIVE' | 'DORMANT' = 'ACTIVE';
    respawnTimer: number = 0;
    regenTimer: number = 0;
    parentId: string;

    constructor(parentId: string) {
        this.parentId = parentId;
    }
}
