import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { Application, Container, Graphics } from 'pixi.js';
import { Component } from '../ecs/Component';
import { TransformComponent } from '../components/TransformComponent';
import { HealthComponent } from '../components/HealthComponent';
import { HealthBarComponent } from '../components/HealthBarComponent';

export class SpriteComponent implements Component {
    _type = 'sprite';
    sprite: Container;

    constructor(sprite: Container) {
        this.sprite = sprite;
    }
}

export class RenderSystem extends System {
    private app: Application;
    private worldContainer: Container;
    private uiContainer: Container;

    constructor(entityManager: IEntityManager, app: Application) {
        super(entityManager);
        this.app = app;
        this.worldContainer = new Container();
        this.worldContainer.sortableChildren = true; // Enable z-sorting

        this.uiContainer = new Container();
        this.uiContainer.zIndex = 1000; // Ensure UI is on top

        this.worldContainer.addChild(this.uiContainer);
        this.app.stage.addChild(this.worldContainer);
    }

    public getWorldContainer(): Container {
        return this.worldContainer;
    }

    public update(_delta: number): void {
        // Clear previous frame's UI (Health bars)
        this.uiContainer.removeChildren();

        const entities = this.entityManager.getAllEntities();
        for (const entity of entities) {
            const transform = entity.getComponent<TransformComponent>('transform');
            const health = entity.getComponent<HealthComponent>('health');
            const healthBar = entity.getComponent<HealthBarComponent>('healthBar');

            if (transform && health && healthBar) {
                const bar = new Graphics();

                // Background (Red)
                bar.rect(0, 0, healthBar.width, healthBar.height);
                bar.fill(0xFF0000);

                // Foreground (Green)
                const percent = Math.max(0, health.current / health.max);
                bar.rect(0, 0, healthBar.width * percent, healthBar.height);
                bar.fill(0x00FF00);

                // Position
                bar.x = transform.x - healthBar.width / 2;
                bar.y = transform.y + healthBar.offsetY;

                this.uiContainer.addChild(bar);
            }
        }
    }
}
