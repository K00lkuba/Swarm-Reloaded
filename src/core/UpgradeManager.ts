import { Entity } from './ecs/Entity';
import { EntityFactory } from './EntityFactory';
import { Upgrade, UpgradeRegistry } from './registers/UpgradeRegistry';
import { registerUpgrades } from './upgrades';
import { UpgradeTreeComponent } from './components/UpgradeTreeComponent';
import { WeaponComponent } from './components/WeaponComponent';

// Initialize registry
registerUpgrades();

export class UpgradeManager {
    private entityFactory: EntityFactory;
    private upgrades: Upgrade[];

    constructor(entityFactory: EntityFactory) {
        this.entityFactory = entityFactory;
        // Start with registered upgrades
        this.upgrades = [...UpgradeRegistry.getAll()];
    }

    public getAllUpgrades(): Upgrade[] {
        return this.upgrades;
    }

    public canUnlockUpgrade(player: Entity, upgrade: Upgrade): boolean {
        const tree = player.getComponent<UpgradeTreeComponent>('upgradeTree');
        if (!tree) return false;

        // Filter if group is locked
        if (upgrade.group && tree.lockedGroups.has(upgrade.group)) return false;
        // Filter if already have this specific upgrade
        if (tree.unlockedUpgrades.has(upgrade.id)) return false;

        // Check dependency via requires field
        if (upgrade.requires && !tree.unlockedUpgrades.has(upgrade.requires)) {
            return false;
        }

        // ===== BOOMERANG DEPENDENCIES (component-based) =====
        // Ensures we only offer upgrades valid for current weapon state
        const weapon = player.getComponent<WeaponComponent>('weapon');
        if (upgrade.id === 'boomerang_2') {
            return !!(weapon && weapon.isBoomerang && weapon.boomerangLevel === 1);
        }
        if (upgrade.id === 'boomerang_3') {
            return !!(weapon && weapon.isBoomerang && weapon.boomerangLevel === 2);
        }

        return true;
    }

    public getRandomUpgrades(count: number, player?: Entity): Upgrade[] {
        let pool = this.upgrades;

        if (player) {
            pool = pool.filter(u => this.canUnlockUpgrade(player, u));
        }

        const result: Upgrade[] = [];
        const selectionPool = [...pool]; // Copy to avoid modifying original or filtered list during selection

        for (let i = 0; i < count; i++) {
            if (selectionPool.length === 0) break;

            const totalWeight = selectionPool.reduce((sum, u) => sum + this.getRarityWeight(u.rarity), 0);
            let roll = Math.random() * totalWeight;

            for (let j = 0; j < selectionPool.length; j++) {
                const upgrade = selectionPool[j];
                const weight = this.getRarityWeight(upgrade.rarity);
                roll -= weight;
                if (roll <= 0) {
                    result.push(upgrade);
                    selectionPool.splice(j, 1); // Remove from pool to ensure uniqueness in this batch
                    break;
                }
            }
        }
        return result;
    }

    private getRarityWeight(rarity: string): number {
        switch (rarity) {
            case 'common': return 10;
            case 'rare': return 4;
            case 'epic': return 2;
            case 'legendary': return 1;
            default: return 10;
        }
    }

    public applyUpgrade(entity: Entity, upgradeId: string): void {
        const upgrade = this.getUpgrade(upgradeId);
        if (upgrade) {
            upgrade.apply(entity, this.entityFactory);
            const tree = entity.getComponent<UpgradeTreeComponent>('upgradeTree');
            if (tree) {
                tree.unlockedUpgrades.add(upgrade.id);
                if (upgrade.group) {
                    tree.lockedGroups.add(upgrade.group);
                }
            }
        }
    }

    public getUpgrade(id: string): Upgrade | undefined {
        return this.upgrades.find(u => u.id === id);
    }
}
