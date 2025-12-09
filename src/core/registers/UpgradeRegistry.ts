import { Entity } from '../ecs/Entity';
import { EntityFactory } from '../EntityFactory';

export interface Upgrade {
    id: string;
    name: string;
    description: string;
    rarity: 'common' | 'rare' | 'epic' | 'legendary';
    category?: 'offense' | 'defense' | 'utility' | 'ability' | 'construct' | 'cursed' | 'special';
    group?: string; // Mutually exclusive group
    requires?: string; // ID of required upgrade
    apply: (entity: Entity, factory: EntityFactory) => void;
}

export class UpgradeRegistry {
    private static upgrades: Map<string, Upgrade> = new Map();

    public static register(upgrade: Upgrade): void {
        this.upgrades.set(upgrade.id, upgrade);
        // console.log(`Registered upgrade: ${upgrade.name} (${upgrade.id})`);
    }

    public static get(id: string): Upgrade | undefined {
        return this.upgrades.get(id);
    }

    public static getAll(): Upgrade[] {
        return Array.from(this.upgrades.values());
    }

    public static getByCategory(category: Upgrade['category']): Upgrade[] {
        return this.getAll().filter(u => u.category === category);
    }

    public static getByRarity(rarity: Upgrade['rarity']): Upgrade[] {
        return this.getAll().filter(u => u.rarity === rarity);
    }
}
