import { Entity } from '../ecs/Entity';
import { TransformComponent } from '../components/TransformComponent';

export class SpatialHashGrid {
    private cellSize: number;
    private grid: Map<string, Set<Entity>> = new Map();

    constructor(cellSize: number) {
        this.cellSize = cellSize;
    }

    private getKey(x: number, y: number): string {
        const cellX = Math.floor(x / this.cellSize);
        const cellY = Math.floor(y / this.cellSize);
        return `${cellX},${cellY}`;
    }

    public clear(): void {
        this.grid.clear();
    }

    public insert(entity: Entity): void {
        const transform = entity.getComponent<TransformComponent>('transform');
        if (!transform) return;

        const key = this.getKey(transform.x, transform.y);

        if (!this.grid.has(key)) {
            this.grid.set(key, new Set());
        }
        this.grid.get(key)!.add(entity);
    }

    public getNearby(entity: Entity): Set<Entity> {
        const transform = entity.getComponent<TransformComponent>('transform');
        if (!transform) return new Set();

        const nearby = new Set<Entity>();
        const cellX = Math.floor(transform.x / this.cellSize);
        const cellY = Math.floor(transform.y / this.cellSize);

        // Check 3x3 grid around the entity
        for (let x = -1; x <= 1; x++) {
            for (let y = -1; y <= 1; y++) {
                const key = `${cellX + x},${cellY + y}`;
                const cell = this.grid.get(key);
                if (cell) {
                    for (const other of cell) {
                        if (other !== entity) {
                            nearby.add(other);
                        }
                    }
                }
            }
        }

        return nearby;
    }
}
