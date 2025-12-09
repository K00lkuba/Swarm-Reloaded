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
import { WeaponComponent } from './core/components/WeaponComponent';
import { HealthComponent } from './core/components/HealthComponent';
import { ExperienceComponent } from './core/components/ExperienceComponent';
import { ShieldComponent } from './core/components/ShieldComponent';

// Systems
import { RenderSystem } from './core/systems/RenderSystem';
import { CameraSystem } from './core/systems/CameraSystem';
import { MovementSystem } from './core/systems/MovementSystem';
import { SoundManager } from './core/SoundManager';
import { PlayerControlSystem } from './core/systems/PlayerControlSystem';
import { SpriteSystem } from './core/systems/SpriteSystem';
import { WaveSystem } from './core/systems/WaveSystem';
import { EntityFactory } from './core/EntityFactory';
import { EnemySystem } from './core/systems/EnemySystem';
import { CollisionSystem } from './core/systems/CollisionSystem';
import { BackgroundSystem } from './core/systems/BackgroundSystem';
import { ShieldSystem } from './core/systems/ShieldSystem';
import { LootSystem } from './core/systems/LootSystem';
import { DroneSystem } from './core/systems/DroneSystem';
import { AbilitySystem } from './core/systems/AbilitySystem';

console.log('Swarm Reload initializing...');

// Game Mode
type GameMode = 'menu' | 'game' | 'demo';
let currentMode: GameMode = 'menu';

const app = new PIXI.Application();
const entityManager = new EntityManager();
const inputManager = new InputManager();
const gameLoop = new GameLoop(app);
let upgradeManager: UpgradeManager;

// Entity factory reference for demo mode
let entityFactory: EntityFactory | null = null;
let waveSystem: WaveSystem | null = null;

async function initApp() {
    await app.init({
        resizeTo: window,
        backgroundColor: Constants.BACKGROUND_COLOR
    });

    document.getElementById('app')?.appendChild(app.canvas);

    // Setup menu button handlers
    document.getElementById('play-game-btn')?.addEventListener('click', () => startGame('game'));
    document.getElementById('demo-room-btn')?.addEventListener('click', () => startGame('demo'));
    document.getElementById('return-to-menu-btn')?.addEventListener('click', () => window.location.reload());
}

async function startGame(mode: GameMode) {
    currentMode = mode;

    // Hide menu, show UI
    document.getElementById('main-menu')!.style.display = 'none';
    document.getElementById('ui-layer')!.style.display = 'block';

    // Show/hide demo controls
    const demoControls = document.getElementById('demo-controls');
    if (demoControls) {
        demoControls.style.display = mode === 'demo' ? 'block' : 'none';
    }

    // Hide round info in demo mode
    if (mode === 'demo') {
        document.getElementById('round-timer')!.style.display = 'none';
        document.getElementById('round-counter')!.style.display = 'none';
    }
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
    const soundManager = new SoundManager();
    const renderSystem = new RenderSystem(entityManager, app);
    entityFactory = new EntityFactory(entityManager, renderSystem.getWorldContainer(), app);
    upgradeManager = new UpgradeManager(entityFactory);

    const cameraSystem = new CameraSystem(entityManager, renderSystem.getWorldContainer(), app, inputManager);
    const movementSystem = new MovementSystem(entityManager);
    const playerControlSystem = new PlayerControlSystem(entityManager, inputManager, renderSystem.getWorldContainer(), soundManager);
    const spriteSystem = new SpriteSystem(entityManager);
    const enemySystem = new EnemySystem(entityManager, entityFactory);
    waveSystem = new WaveSystem(entityManager, entityFactory);
    const collisionSystem = new CollisionSystem(entityManager, renderSystem.getWorldContainer(), soundManager);
    const backgroundSystem = new BackgroundSystem(entityManager, app, renderSystem.getWorldContainer());
    const shieldSystem = new ShieldSystem(entityManager);
    const lootSystem = new LootSystem(entityManager);
    const { StatusEffectSystem } = await import('./core/systems/StatusEffectSystem');
    const statusEffectSystem = new StatusEffectSystem(entityManager);
    const droneSystem = new DroneSystem(entityManager);
    const abilitySystem = new AbilitySystem(entityManager, inputManager, renderSystem.getWorldContainer());

    entityManager.addSystem(playerControlSystem);
    entityManager.addSystem(movementSystem);
    entityManager.addSystem(droneSystem);
    entityManager.addSystem(abilitySystem);
    entityManager.addSystem(spriteSystem);
    entityManager.addSystem(enemySystem);
    // Only add wave system in normal game mode (not demo)
    if (currentMode === 'game') {
        entityManager.addSystem(waveSystem!);
    }
    entityManager.addSystem(collisionSystem);
    entityManager.addSystem(shieldSystem);
    entityManager.addSystem(lootSystem);
    entityManager.addSystem(statusEffectSystem);
    entityManager.addSystem(cameraSystem);
    entityManager.addSystem(backgroundSystem); // Update background before rendering
    entityManager.addSystem(renderSystem);

    // --- Create Background Entity ---
    entityFactory.createBackground();

    // --- Create Player ---
    const player = entityFactory.createPlayer();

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

        // Update Round UI (only in game mode)
        if (waveSystem && currentMode === 'game') {
            const roundTimerEl = document.getElementById('round-timer');
            const roundCounterEl = document.getElementById('round-counter');

            if (roundTimerEl) {
                // Timer counts up
                const minutes = Math.floor(waveSystem.roundTimer / 60);
                const secs = Math.floor(waveSystem.roundTimer % 60);
                roundTimerEl.innerText = `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            }

            if (roundCounterEl) {
                roundCounterEl.innerText = `Round ${waveSystem.currentRound}`;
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
                const upgrades = upgradeManager.getRandomUpgrades(3, player);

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
                        upgradeManager.applyUpgrade(player, upgrade.id);
                        console.log(`Applied upgrade: ${upgrade.name}`);
                        levelUpScreen.style.display = 'none';
                        document.getElementById('debug-upgrade-list')!.style.display = 'none'; // Hide debug list
                        gameLoop.start();
                    };

                    container.appendChild(card);
                });

                // --- Debug UI Logic ---
                const debugBtn = document.getElementById('debug-upgrade-btn');
                const debugList = document.getElementById('debug-upgrade-list');
                const tooltip = document.getElementById('debug-tooltip');

                if (debugBtn && debugList) {
                    debugBtn.onclick = () => {
                        const isHidden = debugList.style.display === 'none';
                        debugList.style.display = isHidden ? 'block' : 'none';

                        if (isHidden) {
                            // Populate list
                            debugList.innerHTML = '';
                            const allUpgrades = upgradeManager.getAllUpgrades();

                            allUpgrades.forEach(u => {
                                const canUnlock = upgradeManager.canUnlockUpgrade(player, u);
                                const item = document.createElement('div');
                                item.style.padding = '5px';
                                item.style.borderBottom = '1px solid #444';
                                item.style.cursor = canUnlock ? 'pointer' : 'not-allowed';
                                item.style.opacity = canUnlock ? '1' : '0.5';
                                item.style.display = 'flex';
                                item.style.justifyContent = 'space-between';
                                item.style.alignItems = 'center';
                                item.style.color = '#fff';
                                item.style.fontFamily = 'Courier New, monospace';
                                item.style.fontSize = '14px';

                                item.innerHTML = `
                                    <span>${u.name}</span>
                                    ${!canUnlock ? '<span style="font-size: 12px;">🔒</span>' : ''}
                                `;

                                // Tooltip & Highlight Logic
                                item.onmouseenter = () => {
                                    if (canUnlock) item.style.background = '#444';
                                    if (tooltip) {
                                        tooltip.style.display = 'block';
                                        tooltip.innerHTML = `
                                            <div style="color: #00ffff; font-weight: bold; margin-bottom: 2px;">${u.name}</div>
                                            <div style="color: #ccc; margin-bottom: 4px;">${u.description}</div>
                                            <div style="color: #888; font-size: 10px;">${u.rarity.toUpperCase()}</div>
                                            ${!canUnlock ? '<div style="color: #ff4444; font-size: 10px; margin-top: 2px;">[LOCKED]</div>' : ''}
                                        `;
                                    }
                                };

                                item.onmousemove = (e) => {
                                    if (tooltip) {
                                        tooltip.style.left = (e.clientX + 15) + 'px';
                                        tooltip.style.top = (e.clientY + 10) + 'px';
                                    }
                                };

                                item.onmouseleave = () => {
                                    if (canUnlock) item.style.background = 'transparent';
                                    if (tooltip) tooltip.style.display = 'none';
                                };

                                if (canUnlock) {
                                    item.onclick = () => {
                                        upgradeManager.applyUpgrade(player, u.id);
                                        console.log(`[DEBUG] Applied upgrade: ${u.name}`);
                                        levelUpScreen.style.display = 'none';
                                        debugList.style.display = 'none';
                                        if (tooltip) tooltip.style.display = 'none';
                                        gameLoop.start();
                                    };
                                }

                                debugList.appendChild(item);
                            });
                        }
                    };
                }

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

    // Controls & Demo Keys
    window.addEventListener('keydown', (e) => {
        // Invulnerability Toggle (Z key)
        if (e.code === 'KeyZ') {
            const health = player.getComponent<HealthComponent>('health');
            if (health) {
                health.invulnerable = !health.invulnerable;
                console.log(`Invulnerability: ${health.invulnerable ? 'ON' : 'OFF'}`);
            }
        }
        // Level Up Cheat (X key)
        if (e.code === 'KeyX') {
            const xp = player.getComponent<ExperienceComponent>('experience');
            if (xp) {
                xp.level++;
                console.log(`Cheated to Level ${xp.level}`);
                window.dispatchEvent(new CustomEvent('levelup', { detail: { level: xp.level } }));
            }
        }
        // Range Rings Toggle (Q key)
        if (e.code === 'KeyQ') {
            const sprite = player.getComponent<any>('sprite');
            if (sprite && sprite.sprite) {
                const container = sprite.sprite as PIXI.Container;
                const halos = container.getChildByLabel('halos');
                if (halos) {
                    halos.visible = !halos.visible;
                    console.log(`Range Rings: ${halos.visible ? 'ON' : 'OFF'}`);
                }
            }
        }


        // Demo Room Controls (number keys)
        if (currentMode === 'demo' && entityFactory) {
            const pTransform = player.getComponent<TransformComponent>('transform');
            if (!pTransform) return;

            // Spawn enemies 500 units away in a random direction
            const angle = Math.random() * Math.PI * 2;
            const distance = 500;
            const spawnX = pTransform.x + Math.cos(angle) * distance;
            const spawnY = pTransform.y + Math.sin(angle) * distance;

            switch (e.code) {
                case 'Digit1':
                    entityFactory.createEnemy('swarmer', spawnX, spawnY);
                    console.log('Spawned Swarmer');
                    break;
                case 'Digit2':
                    entityFactory.createEnemy('grunt', spawnX, spawnY);
                    console.log('Spawned Grunt');
                    break;
                case 'Digit3':
                    entityFactory.createEnemy('tank', spawnX, spawnY);
                    console.log('Spawned Tank');
                    break;
                case 'Digit4':
                    entityFactory.createEnemy('scout', spawnX, spawnY);
                    console.log('Spawned Scout');
                    break;
                case 'Digit5':
                    entityFactory.createEnemy('sniper', spawnX, spawnY);
                    console.log('Spawned Sniper');
                    break;
                case 'Digit6':
                    entityFactory.createEnemy('dasher', spawnX, spawnY);
                    console.log('Spawned Dasher');
                    break;
                case 'Digit7':
                    entityFactory.createEnemy('spitter', spawnX, spawnY);
                    console.log('Spawned Spitter');
                    break;
                case 'Digit8':
                    entityFactory.createBoss(spawnX, spawnY);
                    console.log('Spawned Boss');
                    break;
                case 'Digit9':
                    entityFactory.createHydraBoss(spawnX, spawnY);
                    console.log('Spawned Hydra');
                    break;
                case 'Digit0':
                    // Clear all enemies
                    const enemies = entityManager.getAllEntities().filter(e => e.hasComponent('enemy'));
                    enemies.forEach(enemy => entityManager.removeEntity(enemy.id));
                    console.log(`Cleared ${enemies.length} enemies`);
                    break;
            }
        }
    });

    // Enable invulnerability by default in demo mode
    if (currentMode === 'demo') {
        const health = player.getComponent<HealthComponent>('health');
        if (health) {
            health.invulnerable = true;
            console.log('Demo Mode: Invulnerability enabled by default');
        }
    }

    gameLoop.start();
}

initApp();
