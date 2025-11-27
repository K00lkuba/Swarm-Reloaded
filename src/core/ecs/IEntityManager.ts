import { Entity } from './Entity';
import { System } from './System';

export interface IEntityManager {
    createEntity(): Entity;
    getEntity(id: string): Entity | undefined;
    getAllEntities(): Entity[];
    addSystem(system: System): void;
    update(delta: number): void;
    removeEntity(id: string): void;
}
