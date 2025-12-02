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
import { BackgroundComponent } from './core/components/BackgroundComponent';
import { ShieldComponent } from './core/components/ShieldComponent';

// Systems
import { RenderSystem, SpriteComponent } from './core/systems/RenderSystem';
import { CameraSystem } from './core/systems/CameraSystem';
import { MovementSystem } from './core/systems/MovementSystem';
import { PlayerControlSystem } from './core/systems/PlayerControlSystem';
import { SpriteSystem } from './core/systems/SpriteSystem';
import { EnemySystem } from './core/systems/EnemySystem';
import { CollisionSystem } from './core/systems/CollisionSystem';
import { BackgroundSystem } from './core/systems/BackgroundSystem';
import { ShieldSystem } from './core/systems/ShieldSystem';
import { LootSystem } from './core/systems/LootSystem';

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

        const shieldCounter = document.createElement('div');
        shieldCounter.id = 'shield-counter';
        shieldCounter.style.position = 'absolute';
        shieldCounter.style.bottom = '80px'; // Stack above health
        shieldCounter.style.right = '20px';
        shieldCounter.style.color = 'cyan';
        shieldCounter.style.fontSize = '24px';
        shieldCounter.style.fontFamily = 'Arial, sans-serif';
        shieldCounter.innerText = 'Shield: 0';
        uiLayer.appendChild(shieldCounter);
    }

    // --- Initialize Systems ---
    const renderSystem = new RenderSystem(entityManager, app);
    const cameraSystem = new CameraSystem(entityManager, renderSystem.getWorldContainer(), app);
    const movementSystem = new MovementSystem(entityManager);
    const playerControlSystem = new PlayerControlSystem(entityManager, inputManager, renderSystem.getWorldContainer());
    const spriteSystem = new SpriteSystem(entityManager);
    const enemySystem = new EnemySystem(entityManager, renderSystem.getWorldContainer());
    const collisionSystem = new CollisionSystem(entityManager, renderSystem.getWorldContainer());
    const backgroundSystem = new BackgroundSystem(entityManager, app, renderSystem.getWorldContainer());
    const shieldSystem = new ShieldSystem(entityManager);
    const lootSystem = new LootSystem(entityManager);

    entityManager.addSystem(playerControlSystem);
    entityManager.addSystem(movementSystem);
    entityManager.addSystem(spriteSystem);
    entityManager.addSystem(enemySystem);
    entityManager.addSystem(collisionSystem);
    entityManager.addSystem(shieldSystem);
    entityManager.addSystem(lootSystem);
    entityManager.addSystem(cameraSystem);
    entityManager.addSystem(backgroundSystem); // Update background before rendering
    entityManager.addSystem(renderSystem);

    // --- Create Background Entity ---
    const background = entityManager.createEntity();
    const bgComponent = new BackgroundComponent(app.screen.width + 200, app.screen.height + 200);

    // Distant stars (slow, dim)
    bgComponent.addLayer(200, 0.1, 0x555555);

    // Mid-distance stars
    bgComponent.addLayer(100, 0.3, 0xAAAAAA);

    // Close stars (faster, bright)
    bgComponent.addLayer(50, 0.5, 0xFFFFFF);

    background.addComponent(bgComponent);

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

    // 8. Shield (Start with 0, upgrade to unlock)
    player.addComponent(new ShieldComponent(0));

    // 9. Sprite (Player Container with Body and Gun)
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

        // Update Ammo UI
        const weapon = player.getComponent<WeaponComponent>('weapon');
        if (weapon) {
            let ammoContainer = document.getElementById('ammo-container');
            if (!ammoContainer) {
                const uiLayer = document.getElementById('ui-layer');
                if (uiLayer) {
                    ammoContainer = document.createElement('div');
                    ammoContainer.id = 'ammo-container';
                    ammoContainer.style.position = 'absolute';
                    ammoContainer.style.bottom = '20px';
                    ammoContainer.style.right = '20px';
                    ammoContainer.style.display = 'flex';
                    ammoContainer.style.alignItems = 'center';
                    ammoContainer.style.gap = '10px';
                    ammoContainer.style.color = 'white';
                    ammoContainer.style.fontSize = '24px';
                    ammoContainer.style.fontFamily = 'Arial, sans-serif';
                    uiLayer.appendChild(ammoContainer);

                    // Remove old simple counter if it exists
                    const oldCounter = document.getElementById('ammo-counter');
                    if (oldCounter) oldCounter.remove();
                }
            }

            if (ammoContainer) {
                // Ensure children exist
                let clipEl = document.getElementById('ammo-clip');
                let reserveEl = document.getElementById('ammo-reserve');
                let reloadRing = document.getElementById('reload-ring');

                if (!clipEl) {
                    clipEl = document.createElement('span');
                    clipEl.id = 'ammo-clip';
                    ammoContainer.appendChild(clipEl);
                }
                if (!reloadRing) {
                    reloadRing = document.createElement('div');
                    reloadRing.id = 'reload-ring';
                    reloadRing.style.width = '30px';
                    reloadRing.style.height = '30px';
                    reloadRing.style.borderRadius = '50%';
                    reloadRing.style.background = 'conic-gradient(red, orange, yellow, green)';
                    reloadRing.style.position = 'relative';
                    reloadRing.style.display = 'none';

                    // Inner circle for ring effect
                    const inner = document.createElement('div');
                    inner.style.position = 'absolute';
                    inner.style.top = '4px';
                    inner.style.left = '4px';
                    inner.style.right = '4px';
                    inner.style.bottom = '4px';
                    inner.style.background = '#050510'; // Match background
                    inner.style.borderRadius = '50%';
                    reloadRing.appendChild(inner);

                    ammoContainer.appendChild(reloadRing);
                }
                if (!reserveEl) {
                    reserveEl = document.createElement('span');
                    reserveEl.id = 'ammo-reserve';
                    reserveEl.style.color = '#aaa';
                    reserveEl.style.fontSize = '20px';
                    ammoContainer.appendChild(reserveEl);
                }

                // Update Values
                if (weapon.isReloading) {
                    if (clipEl) clipEl.style.display = 'none';
                    if (reloadRing) {
                        reloadRing.style.display = 'block';
                        const progress = weapon.reloadTimer / weapon.reloadDuration;
                        const degrees = progress * 360;
                        // Reveal clockwise using mask
                        reloadRing.style.maskImage = `conic-gradient(black ${degrees}deg, transparent ${degrees}deg)`;
                        reloadRing.style.webkitMaskImage = `conic-gradient(black ${degrees}deg, transparent ${degrees}deg)`;
                    }
                } else {
                    if (clipEl) {
                        clipEl.style.display = 'block';
                        clipEl.innerText = `${weapon.ammo}/${weapon.maxAmmo}`;
                    }
                    if (reloadRing) reloadRing.style.display = 'none';
                }

                if (reserveEl) {
                    reserveEl.innerText = `, ${weapon.reserveAmmo}/${weapon.maxReserveAmmo}`;
                }
            }
        }

        // Update Health UI
        const health = player.getComponent<HealthComponent>('health');
        if (health) {
            const healthEl = document.getElementById('health-counter');
            if (healthEl) {
                healthEl.innerText = `Health: ${Math.ceil(health.current)}/${health.max}`;
            }
        }

        // Update Shield UI
        const shield = player.getComponent<ShieldComponent>('shield');
        if (shield) {
            const shieldEl = document.getElementById('shield-counter');
            if (shieldEl) {
                shieldEl.innerText = `Shield: ${Math.ceil(shield.current)}/${shield.max}`;
                shieldEl.style.display = shield.max > 0 ? 'block' : 'none';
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

        try {
            const levelUpScreen = document.getElementById('level-up-screen');
            const container = document.getElementById('upgrade-container');

            if (levelUpScreen && container) {
                // Generate upgrades first to ensure no errors
                const upgrades = upgradeManager.getRandomUpgrades(3);

                container.innerHTML = ''; // Clear previous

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

                // Show screen and stop loop only if successful
                levelUpScreen.style.display = 'flex';
                // Defer stopping the loop to ensure the current frame finishes and UI renders
                setTimeout(() => gameLoop.stop(), 0);
            } else {
                console.error('Level Up Screen or Container not found!');
            }
        } catch (err) {
            console.error('Error handling level up:', err);
            // Resume game if error occurs so it doesn't freeze
            gameLoop.start();
        }
    });

    // Handle Stats Menu
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Tab' || e.code === 'Escape') {
            e.preventDefault(); // Prevent default tab/esc behavior
            const statsMenu = document.getElementById('stats-menu');
            const statsContent = document.getElementById('stats-content');

            if (statsMenu && statsContent) {
                if (statsMenu.style.display === 'none') {
                    // Open Menu
                    statsMenu.style.display = 'flex';
                    setTimeout(() => gameLoop.stop(), 0);

                    // Fetch Stats
                    const health = player.getComponent<HealthComponent>('health');
                    const motion = player.getComponent<MotionComponent>('motion');
                    const weapon = player.getComponent<WeaponComponent>('weapon');
                    const xp = player.getComponent<ExperienceComponent>('experience');
                    const shield = player.getComponent<ShieldComponent>('shield');

                    // Format Stats
                    const stats = [
                        { label: 'Level', value: xp ? xp.level : 'N/A', color: '#ffffff' },
                        { label: 'Health', value: health ? `${Math.ceil(health.current)}/${health.max}` : 'N/A', color: '#ff0000' },
                        { label: 'Shield', value: shield ? `${Math.ceil(shield.current)}/${shield.max}` : 'N/A', color: 'cyan' },
                        { label: 'Max Speed', value: motion ? motion.maxSpeed.toFixed(1) : 'N/A', color: '#00ff00' },
                        { label: 'Acceleration', value: motion ? motion.acceleration.toFixed(2) : 'N/A', color: '#00ff00' },
                        { label: 'Damage', value: weapon ? weapon.damage : 'N/A', color: '#ffff00' },
                        { label: 'Fire Rate', value: weapon ? `${(1000 / weapon.cooldown).toFixed(1)}/s` : 'N/A', color: '#ffff00' },
                        { label: 'Bullet Speed', value: weapon ? weapon.bulletSpeed : 'N/A', color: '#ffff00' },
                        { label: 'Max Ammo', value: weapon ? weapon.maxAmmo : 'N/A', color: '#00ffff' },
                        { label: 'Multishot', value: weapon ? weapon.parallelShots : 'N/A', color: '#00ffff' },
                    ];

                    // Render Stats
                    statsContent.innerHTML = stats.map(stat => `
                        <div style="color: #aaa;">${stat.label}:</div>
                        <div style="color: ${stat.color}; text-align: right;">${stat.value}</div>
                    `).join('');

                } else {
                    // Close Menu
                    statsMenu.style.display = 'none';
                    gameLoop.start();
                }
            }
        }
    });

    gameLoop.start();
}

init();
