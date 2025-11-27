import './style.css'
import * as PIXI from 'pixi.js';
import { GameLoop } from './core/GameLoop';
import { InputManager } from './core/InputManager';
import { EntityManager } from './core/ecs/EntityManager';
import { Constants } from './core/Constants';

// Components
import { TransformComponent } from './core/components/TransformComponent';
import { MotionComponent } from './core/components/MotionComponent';
import { PlayerControlComponent } from './core/components/PlayerControlComponent';

// Systems
import { RenderSystem, SpriteComponent } from './core/systems/RenderSystem';
import { CameraSystem } from './core/systems/CameraSystem';
import { MovementSystem } from './core/systems/MovementSystem';
import { PlayerControlSystem } from './core/systems/PlayerControlSystem';
import { SpriteSystem } from './core/systems/SpriteSystem';

console.log('Swarm Reload initializing...');

const app = new PIXI.Application();
const entityManager = new EntityManager();
const inputManager = new InputManager();
const gameLoop = new GameLoop(app);

async function init() {
    await app.init({
        resizeTo: window,
        backgroundColor: Constants.BACKGROUND_COLOR
    });

    document.getElementById('app')?.appendChild(app.canvas);

    // --- Initialize Systems ---
    const renderSystem = new RenderSystem(entityManager, app);
    const cameraSystem = new CameraSystem(entityManager, renderSystem.getWorldContainer(), app);
    const movementSystem = new MovementSystem(entityManager);
    const playerControlSystem = new PlayerControlSystem(entityManager, inputManager);
    const spriteSystem = new SpriteSystem(entityManager);

    entityManager.addSystem(playerControlSystem);
    entityManager.addSystem(movementSystem);
    entityManager.addSystem(spriteSystem);
    entityManager.addSystem(cameraSystem);
    entityManager.addSystem(renderSystem);

    // --- Create Background Grid ---
    const gridSize = 100;
    const gridGraphics = new PIXI.Graphics();
    gridGraphics.strokeStyle = { width: 1, color: 0x333333 };

    // Draw a large grid (e.g., 4000x4000) centered roughly at 0,0
    for (let x = -2000; x <= 2000; x += gridSize) {
        gridGraphics.moveTo(x, -2000);
        gridGraphics.lineTo(x, 2000);
    }
    for (let y = -2000; y <= 2000; y += gridSize) {
        gridGraphics.moveTo(-2000, y);
        gridGraphics.lineTo(2000, y);
    }
    gridGraphics.stroke();
    renderSystem.getWorldContainer().addChild(gridGraphics);

    // --- Create Player ---
    const player = entityManager.createEntity();

    // 1. Transform
    player.addComponent(new TransformComponent(
        app.screen.width / 2,
        app.screen.height / 2
    ));

    // 2. Motion
    player.addComponent(new MotionComponent(
        Constants.ACCELERATION,
        Constants.FRICTION,
        Constants.MAX_SPEED
    ));

    // 3. Control
    player.addComponent(new PlayerControlComponent());

    // 4. Sprite (Player Container with Body and Gun)
    const playerContainer = new PIXI.Container();

    // Body (Green Triangle)
    const body = new PIXI.Graphics();
    body.moveTo(0, -15);
    body.lineTo(10, 10);
    body.lineTo(0, 5);
    body.lineTo(-10, 10);
    body.lineTo(0, -15);
    body.fill(0x00ff00);
    body.label = 'body';
    playerContainer.addChild(body);

    // Gun (Red Rectangle)
    const gun = new PIXI.Graphics();
    gun.rect(-2, -25, 4, 20); // Longer gun
    gun.fill(0xff0000);
    gun.label = 'gun';
    playerContainer.addChild(gun);

    // Add to RenderSystem's container
    renderSystem.getWorldContainer().addChild(playerContainer);

    player.addComponent(new SpriteComponent(playerContainer));

    // 5. Camera Target
    cameraSystem.setTarget(player.id);

    // --- Start Loop ---
    gameLoop.addSystem((delta) => entityManager.update(delta));
    gameLoop.start();
}

init();
