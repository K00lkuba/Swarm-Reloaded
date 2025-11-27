import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { Application, Container } from 'pixi.js';
import { Component } from '../ecs/Component';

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

    constructor(entityManager: IEntityManager, app: Application) {
        super(entityManager);
        this.app = app;
        this.worldContainer = new Container();
        this.app.stage.addChild(this.worldContainer);
    }

    public getWorldContainer(): Container {
        return this.worldContainer;
    }

    public update(_delta: number): void {
        // Pixi handles rendering automatically.
        // We just need to sync ECS positions to Sprite positions here if needed,
        // but usually we do that in a MovementSystem or similar.
        // For now, this system mainly manages the container structure.
    }
}
