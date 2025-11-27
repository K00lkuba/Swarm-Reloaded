import { IEntityManager } from './IEntityManager';

export abstract class System {
    protected entityManager: IEntityManager;

    constructor(entityManager: IEntityManager) {
        this.entityManager = entityManager;
    }

    public abstract update(delta: number): void;
}
