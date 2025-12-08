import { Component } from '../ecs/Component';

export class UpgradeTreeComponent implements Component {
    _type = 'upgradeTree';
    unlockedUpgrades: Set<string> = new Set();
    lockedGroups: Set<string> = new Set();
}
