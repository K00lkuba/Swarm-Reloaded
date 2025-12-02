import * as PIXI from 'pixi.js';
import { EntityManager } from '../ecs/EntityManager';
import { System } from '../ecs/System';
import { BackgroundComponent, StarLayer } from '../components/BackgroundComponent';

export class BackgroundSystem extends System {
    private container: PIXI.Container;
    private app: PIXI.Application;
    private graphicsMap: Map<StarLayer, PIXI.Graphics> = new Map();
    private initialized: boolean = false;

    constructor(entityManager: EntityManager, app: PIXI.Application, container: PIXI.Container) {
        super(entityManager);
        this.app = app;
        this.container = container;
    }

    public update(_delta: number): void {
        const backgroundEntity = (this.entityManager as EntityManager).getEntitiesWithComponents('background')[0];
        if (!backgroundEntity) return;

        const background = backgroundEntity.getComponent<BackgroundComponent>('background');
        if (!background) return;

        if (!this.initialized) {
            this.initGraphics(background);
            this.initialized = true;
        }

        const worldX = this.container.position.x;
        const worldY = this.container.position.y;

        const cameraX = -worldX;
        const cameraY = -worldY;
        const screenW = this.app.screen.width;
        const screenH = this.app.screen.height;

        background.layers.forEach((layer: StarLayer) => {
            const graphics = this.graphicsMap.get(layer);
            if (!graphics) return;

            graphics.clear();
            graphics.fill(layer.color);

            layer.stars.forEach((star: any) => {
                const viewX = cameraX * layer.speed;
                const viewY = cameraY * layer.speed;

                const centerX = viewX + screenW / 2;
                const centerY = viewY + screenH / 2;

                const wX = ((star.x - centerX) % background.width + background.width) % background.width + centerX - background.width / 2;
                const wY = ((star.y - centerY) % background.height + background.height) % background.height + centerY - background.height / 2;

                const fX = wX - viewX + cameraX;
                const fY = wY - viewY + cameraY;

                graphics.circle(fX, fY, star.size);
            });

            graphics.fill();
        });
    }

    private initGraphics(background: BackgroundComponent): void {
        background.layers.forEach(layer => {
            const graphics = new PIXI.Graphics();
            this.container.addChildAt(graphics, 0); // Add to back
            this.graphicsMap.set(layer, graphics);
        });
    }
}
