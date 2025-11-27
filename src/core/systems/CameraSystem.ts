import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { Container, Application } from 'pixi.js';

export class CameraSystem extends System {
    private _worldContainer: Container;
    private targetId: string | null = null;
    private app: Application;

    constructor(entityManager: IEntityManager, worldContainer: Container, app: Application) {
        super(entityManager);
        this._worldContainer = worldContainer;
        this.app = app;
    }

    public setTarget(entityId: string): void {
        this.targetId = entityId;
    }

    public update(_delta: number): void {
        if (!this.targetId) return;

        const target = this.entityManager.getEntity(this.targetId);
        if (!target) return;

        const transform = target.getComponent<any>('transform');
        if (transform) {
            // Center the world container on the target using current screen dimensions
            this._worldContainer.x = -transform.x + this.app.screen.width / 2;
            this._worldContainer.y = -transform.y + this.app.screen.height / 2;
        }
    }
}
