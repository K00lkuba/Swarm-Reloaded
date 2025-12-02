import { Entity } from './Entity';
import { System } from './System';

import { IEntityManager } from './IEntityManager';

export class EntityManager implements IEntityManager {
    private entities: Map<string, Entity> = new Map();
    private systems: System[] = [];
    private nextEntityId: number = 0;

    public createEntity(): Entity {
        const id = (this.nextEntityId++).toString();
        const entity = new Entity(id);
        this.entities.set(id, entity);
        return entity;
    }

    public getEntity(id: string): Entity | undefined {
        return this.entities.get(id);
    }

    public getAllEntities(): Entity[] {
        return Array.from(this.entities.values());
    }

    public getEntitiesWithComponents(...componentTypes: string[]): Entity[] {
        return Array.from(this.entities.values()).filter(entity => {
            return componentTypes.every(type => entity.hasComponent(type));
        });
    }

    public addSystem(system: System): void {
        this.systems.push(system);
    }

    public update(delta: number): void {
        // Update all systems
        for (const system of this.systems) {
            system.update(delta);
        }

        // Cleanup dead entities
        for (const [id, entity] of this.entities) {
            if (entity.markedForDeletion) {
                this.entities.delete(id);
            }
        }
    }
    public removeEntity(id: string): void {
        const entity = this.entities.get(id);
        if (entity) {
            entity.markedForDeletion = true;
        }
    }
}
