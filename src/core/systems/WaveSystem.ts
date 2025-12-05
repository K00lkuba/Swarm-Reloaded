import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { EntityFactory } from '../EntityFactory';
import { TransformComponent } from '../components/TransformComponent';

export class WaveSystem extends System {
    private entityFactory: EntityFactory;
    private spawnTimer: number = 0;
    private totalTime: number = 0;
    private bossSpawned: boolean = false;

    // Round System
    public currentRound: number = 1;
    public roundTimer: number = 0; // Continuous timer (never resets)
    public spawnChanceMultiplier: number = 1.0;
    private nextRoundTime: number = 30; // When to trigger next round

    constructor(entityManager: IEntityManager, entityFactory: EntityFactory) {
        super(entityManager);
        this.entityFactory = entityFactory;
    }

    public update(delta: number): void {
        this.spawnTimer += delta;
        this.totalTime += delta / 60; // Seconds (assuming 60 FPS update)

        // Round Logic - timer keeps going, round increments every 30 seconds
        this.roundTimer += delta / 60;
        if (this.roundTimer >= this.nextRoundTime) {
            this.nextRoundTime += 30; // Schedule next round 30 seconds later
            this.currentRound++;
            this.spawnChanceMultiplier *= 1.20; // Increase spawn chance by 20%
            console.log(`Round ${this.currentRound} Started! Spawn Multiplier: ${this.spawnChanceMultiplier.toFixed(2)}`);
        }

        // Boss Spawn at 20 seconds
        if (!this.bossSpawned && this.totalTime >= 20) {
            this.spawnBoss();
            this.bossSpawned = true;
        }

        // Hydra Spawn at 40 seconds (or 10s after boss death? For now hardcode 40s for testing)
        if (this.totalTime >= 40 && this.totalTime < 41) { // Simple check to spawn once
            // We need a flag for Hydra too, or just check if it exists. 
            // For simplicity, let's just add a flag.
            if (!(this as any).hydraSpawned) {
                this.spawnHydra();
                (this as any).hydraSpawned = true;
            }
        }

        // Regular Spawn
        if (this.spawnTimer >= 60) { // Check every ~1 second
            this.checkSpawn();
            this.spawnTimer = 0;
        }
    }

    private spawnBoss(): void {
        const player = this.entityManager.getAllEntities().find(e => e.hasComponent('playerControl'));
        if (!player) return;
        const pTransform = player.getComponent<TransformComponent>('transform');
        if (!pTransform) return;

        // Spawn Original Boss
        const x = pTransform.x + 800;
        const y = pTransform.y;

        this.entityFactory.createBoss(x, y);
        console.log('BOSS SPAWNED');
    }

    private spawnHydra(): void {
        const player = this.entityManager.getAllEntities().find(e => e.hasComponent('playerControl'));
        if (!player) return;
        const pTransform = player.getComponent<TransformComponent>('transform');
        if (!pTransform) return;

        // Spawn Hydra Boss
        const x = pTransform.x + 800;
        const y = pTransform.y;

        this.entityFactory.createHydraBoss(x, y);
        console.log('HYDRA BOSS SPAWNED');
    }

    private checkSpawn(): void {
        const player = this.entityManager.getAllEntities().find(e => e.hasComponent('playerControl'));
        if (!player) return;
        const pTransform = player.getComponent<TransformComponent>('transform');
        if (!pTransform) return;

        // Base chance 10% * multiplier
        const chance = 0.1 * this.spawnChanceMultiplier;
        console.log(`Spawn Check - Round: ${this.currentRound}, Chance: ${(chance * 100).toFixed(1)}%`);

        // 10% chance for each type per second
        if (Math.random() < chance) {
            // Spawn Swarmer Pack (5)
            const angle = Math.random() * Math.PI * 2;
            const distance = 900 + Math.random() * 200;
            const centerX = pTransform.x + Math.cos(angle) * distance;
            const centerY = pTransform.y + Math.sin(angle) * distance;

            for (let i = 0; i < 5; i++) {
                const offsetX = (Math.random() - 0.5) * 60;
                const offsetY = (Math.random() - 0.5) * 60;
                this.entityFactory.createEnemy('swarmer', centerX + offsetX, centerY + offsetY);
            }
        }
        if (Math.random() < chance) this.spawnEnemyNearPlayer('grunt', pTransform);
        if (Math.random() < chance) this.spawnEnemyNearPlayer('tank', pTransform);
        if (Math.random() < chance) this.spawnEnemyNearPlayer('scout', pTransform);
        if (Math.random() < chance) this.spawnEnemyNearPlayer('sniper', pTransform);
        if (Math.random() < chance) this.spawnEnemyNearPlayer('dasher', pTransform);
        if (Math.random() < chance) this.spawnEnemyNearPlayer('spitter', pTransform);
    }

    private spawnEnemyNearPlayer(type: any, pTransform: TransformComponent): void {
        const angle = Math.random() * Math.PI * 2;
        const distance = 900 + Math.random() * 200;
        const x = pTransform.x + Math.cos(angle) * distance;
        const y = pTransform.y + Math.sin(angle) * distance;
        this.entityFactory.createEnemy(type, x, y);
    }
}
