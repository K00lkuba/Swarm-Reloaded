import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { Container, Application } from 'pixi.js';

import { InputManager } from '../InputManager';

export class CameraSystem extends System {
    private _worldContainer: Container;
    private targetId: string | null = null;
    private app: Application;
    private inputManager: InputManager;
    private zoom: number = 1;

    constructor(entityManager: IEntityManager, worldContainer: Container, app: Application, inputManager: InputManager) {
        super(entityManager);
        this._worldContainer = worldContainer;
        this.app = app;
        this.inputManager = inputManager;
    }

    public setTarget(entityId: string): void {
        this.targetId = entityId;
    }

    public getZoom(): number {
        return this.zoom;
    }

    public update(_delta: number): void {
        // Zoom Logic
        const wheel = this.inputManager.getWheelDelta();
        if (wheel !== 0) {
            const zoomSpeed = 0.001;
            this.zoom -= wheel * zoomSpeed;
            this.zoom = Math.max(0.5, Math.min(2.0, this.zoom)); // Clamp zoom

            this._worldContainer.scale.set(this.zoom);
        }

        if (!this.targetId) return;

        const target = this.entityManager.getEntity(this.targetId);
        if (!target) return;

        const transform = target.getComponent<any>('transform');
        if (transform) {
            // Center the world container on the target using current screen dimensions
            // Account for zoom when centering
            this._worldContainer.x = -transform.x * this.zoom + this.app.screen.width / 2;
            this._worldContainer.y = -transform.y * this.zoom + this.app.screen.height / 2;
        }
    }
}
