import { Upgrade } from '../../../registers/UpgradeRegistry';
import { ShieldComponent } from '../../../components/ShieldComponent';

export const ShieldGenI: Upgrade = {
    id: 'shield_gen_1',
    name: 'Shield Gen I',
    description: '+20 Shield',
    rarity: 'common',
    category: 'defense',
    apply: (entity) => {
        let shield = entity.getComponent<ShieldComponent>('shield');
        if (shield) {
            shield.max += 20;
            shield.current += 20;
        } else {
            entity.addComponent(new ShieldComponent(20));
        }
    }
};

export const ShieldGenII: Upgrade = {
    id: 'shield_gen_2',
    name: 'Shield Gen II',
    description: '+20 Shield',
    rarity: 'common',
    category: 'defense',
    requires: 'shield_gen_1',
    apply: (entity) => {
        const shield = entity.getComponent<ShieldComponent>('shield');
        if (shield) {
            shield.max += 20;
            shield.current += 20;
        }
    }
};

export const ShieldGenIII: Upgrade = {
    id: 'shield_gen_3',
    name: 'Shield Gen III',
    description: '+20 Shield',
    rarity: 'common',
    category: 'defense',
    requires: 'shield_gen_2',
    apply: (entity) => {
        const shield = entity.getComponent<ShieldComponent>('shield');
        if (shield) {
            shield.max += 20;
            shield.current += 20;
        }
    }
};

export const Capacitor: Upgrade = {
    id: 'shield_gen_branch_a',
    name: 'Capacitor',
    description: 'Shield recharge delay reduced to 2s',
    rarity: 'common',
    category: 'defense',
    group: 'shield_gen_branch',
    requires: 'shield_gen_3',
    apply: (entity) => {
        const shield = entity.getComponent<ShieldComponent>('shield');
        if (shield) {
            shield.rechargeDelay = 2.0;
        }
    }
};

export const Protection: Upgrade = {
    id: 'shield_gen_branch_b',
    name: 'Protection',
    description: 'Shield reduces incoming damage by 30%',
    rarity: 'common',
    category: 'defense',
    group: 'shield_gen_branch',
    requires: 'shield_gen_3',
    apply: (entity) => {
        const shield = entity.getComponent<ShieldComponent>('shield');
        if (shield) {
            shield.damageReduction = 0.3;
        }
    }
};

export const EMPShield: Upgrade = {
    id: 'shield_gen_branch_c',
    name: 'EMP Shield',
    description: 'Shield break releases stun wave',
    rarity: 'common',
    category: 'defense',
    group: 'shield_gen_branch',
    requires: 'shield_gen_3',
    apply: (entity) => {
        const shield = entity.getComponent<ShieldComponent>('shield');
        if (shield) {
            shield.empOnBreak = true;
            shield.empRadius = 150;
            shield.empStunDuration = 1.5;
        }
    }
};
