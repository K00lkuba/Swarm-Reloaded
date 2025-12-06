import { Component } from '../ecs/Component';

export class HydraHeadComponent implements Component {
    _type = 'hydraHead';
    state: 'ACTIVE' | 'DORMANT' = 'ACTIVE';
    respawnTimer: number = 0;
    regenTimer: number = 0;
    parentId: string;
    elementType: 'earth' | 'fire' | 'ice';

    constructor(parentId: string, elementType: 'earth' | 'fire' | 'ice' = 'earth') {
        this.parentId = parentId;
        this.elementType = elementType;
    }
}
