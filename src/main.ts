import './style.css';
import * as PIXI from 'pixi.js';
import { EntityManager } from './core/ecs/EntityManager';
import { GameLoop } from './core/GameLoop';
import { InputManager } from './core/InputManager';
import { Constants } from './core/Constants';
import { UpgradeManager } from './core/UpgradeManager';

// Components
import { TransformComponent } from './core/components/TransformComponent';
import { MotionComponent } from './core/components/MotionComponent';
import { PlayerControlComponent } from './core/components/PlayerControlComponent';
import { WeaponComponent } from './core/components/WeaponComponent';
import { ColliderComponent } from './core/components/ColliderComponent';
import { HealthComponent } from './core/components/HealthComponent';
import { ExperienceComponent } from './core/components/ExperienceComponent';

// Systems
import { RenderSystem, SpriteComponent } from './core/systems/RenderSystem';
import { CameraSystem } from './core/systems/CameraSystem';
import { MovementSystem } from './core/systems/MovementSystem';
import { PlayerControlSystem } from './core/systems/PlayerControlSystem';
import { SpriteSystem } from './core/systems/SpriteSystem';
import { EnemySystem } from './core/systems/EnemySystem';
import { CollisionSystem } from './core/systems/CollisionSystem';

console.log('Swarm Reload initializing...');

const app = new PIXI.Application();
const entityManager = new EntityManager();
const inputManager = new InputManager();
const gameLoop = new GameLoop(app);
const upgradeManager = new UpgradeManager();

async function init() {
    await app.init({
        resizeTo: window,
        backgroundColor: Constants.BACKGROUND_COLOR
    });

    document.getElementById('app')?.appendChild(app.canvas);

    // --- UI Overlay ---
    const uiLayer = document.getElementById('ui-layer');
    if (uiLayer) {
        const ammoCounter = document.createElement('div');
        ammoCounter.id = 'ammo-counter';
        ammoCounter.style.position = 'absolute';
        ammoCounter.style.bottom = '20px';
        ammoCounter.style.right = '20px';
        ammoCounter.style.color = 'white';
        ammoCounter.style.fontSize = '24px';
        ammoCounter.style.fontFamily = 'Arial, sans-serif';
        ammoCounter.innerText = 'Ammo: 20';
        uiLayer.appendChild(ammoCounter);

        const healthCounter = document.createElement('div');
        healthCounter.id = 'health-counter';
        healthCounter.style.position = 'absolute';
        healthCounter.style.bottom = '50px'; // Stack above ammo
        healthCounter.style.right = '20px';
        healthCounter.style.color = 'red';
        healthCounter.style.fontSize = '24px';
        healthCounter.style.fontFamily = 'Arial, sans-serif';
        healthCounter.innerText = 'Health: 100';
        uiLayer.appendChild(healthCounter);
    }

    // --- Initialize Systems ---
    const renderSystem = new RenderSystem(entityManager, app);
    const cameraSystem = new CameraSystem(entityManager, renderSystem.getWorldContainer(), app);
    const movementSystem = new MovementSystem(entityManager);
    const playerControlSystem = new PlayerControlSystem(entityManager, inputManager, renderSystem.getWorldContainer());
    const spriteSystem = new SpriteSystem(entityManager);
    const enemySystem = new EnemySystem(entityManager, app, renderSystem.getWorldContainer());
    const collisionSystem = new CollisionSystem(entityManager, renderSystem.getWorldContainer());

    entityManager.addSystem(playerControlSystem);
    entityManager.addSystem(movementSystem);
    entityManager.addSystem(spriteSystem);
    entityManager.addSystem(enemySystem);
    entityManager.addSystem(collisionSystem);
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

    // 4. Weapon
    player.addComponent(new WeaponComponent(20, 15, 10, 150));

    // 5. Collider
    player.addComponent(new ColliderComponent(15, 'player'));

    // 6. Health
    player.addComponent(new HealthComponent(100));

    // 7. Experience
    player.addComponent(new ExperienceComponent());

    // 8. Sprite (Player Container with Body and Gun)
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

    // 9. Camera Target
    cameraSystem.setTarget(player.id);

    // --- Start Loop ---
    gameLoop.addSystem((delta: number) => {
        entityManager.update(delta);

        // Update Ammo UI (Simple polling)
        const weapon = player.getComponent<WeaponComponent>('weapon');
        if (weapon) {
            const ammoEl = document.getElementById('ammo-counter');
            if (ammoEl) {
                ammoEl.innerText = `Ammo: ${weapon.ammo}`;
            }
        }

        // Update Health UI
        const health = player.getComponent<HealthComponent>('health');
        if (health) {
            const healthEl = document.getElementById('health-counter');
            if (healthEl) {
                healthEl.innerText = `Health: ${health.current}`;
            }
        }

        // Update XP UI
        const xp = player.getComponent<ExperienceComponent>('experience');
        if (xp) {
            const xpFill = document.getElementById('xp-bar-fill');
            const levelInd = document.getElementById('level-indicator');
            if (xpFill && levelInd) {
                const percentage = (xp.currentXP / xp.xpToNextLevel) * 100;
                xpFill.style.width = `${percentage}%`;
                levelInd.innerText = `Level ${xp.level}`;
            }
        }
    });

    // Handle Level Up
    window.addEventListener('levelup', (e: any) => {
        console.log('Level Up Event Received', e.detail);
        gameLoop.stop();
        const levelUpScreen = document.getElementById('level-up-screen');
        const container = document.getElementById('upgrade-container');

        if (levelUpScreen && container) {
            levelUpScreen.style.display = 'flex';
            container.innerHTML = ''; // Clear previous

            const upgrades = upgradeManager.getRandomUpgrades(3);
            upgrades.forEach(upgrade => {
                const card = document.createElement('div');
                card.style.background = '#333';
                card.style.border = '2px solid #fff';
                card.style.padding = '20px';
                card.style.width = '200px';
                card.style.cursor = 'pointer';
                card.style.display = 'flex';
                card.style.flexDirection = 'column';
                card.style.alignItems = 'center';
                card.style.gap = '10px';
                card.style.transition = 'transform 0.2s';

                card.onmouseover = () => card.style.transform = 'scale(1.05)';
                card.onmouseout = () => card.style.transform = 'scale(1)';

                card.innerHTML = `
                    <h2 style="color: #00ffff; margin: 0;">${upgrade.name}</h2>
                    <p style="color: #ccc; text-align: center;">${upgrade.description}</p>
                    <span style="color: #aaa; font-size: 12px;">${upgrade.rarity.toUpperCase()}</span>
                `;

                card.onclick = () => {
                    upgradeManager.getUpgrade(upgrade.id)?.apply(player);
                    console.log(`Applied upgrade: ${upgrade.name}`);
                    levelUpScreen.style.display = 'none';
                    gameLoop.start();
                };

                container.appendChild(card);
            });
        }
    });

    gameLoop.start();
}

init();
