import { Entity } from './ecs/Entity';
import { WeaponComponent } from './components/WeaponComponent';
import { HealthComponent } from './components/HealthComponent';
import { ShieldComponent } from './components/ShieldComponent';
import { ExperienceComponent } from './components/ExperienceComponent';
import { WaveSystem } from './systems/WaveSystem';

/**
 * UIManager handles all HUD updates (ammo, health, shield, XP, round timer).
 * Separates UI concerns from main game loop logic.
 */
export class UIManager {
    private ammoContainerCreated = false;

    /**
     * Update all UI elements for the current frame.
     */
    public update(player: Entity, waveSystem: WaveSystem | null, currentMode: string): void {
        this.updateAmmoUI(player);
        this.updateHealthUI(player);
        this.updateShieldUI(player);
        this.updateXPUI(player);
        this.updateRoundUI(waveSystem, currentMode);
    }

    private updateAmmoUI(player: Entity): void {
        const weapon = player.getComponent<WeaponComponent>('weapon');
        if (!weapon) return;

        let ammoContainer = document.getElementById('ammo-container');
        if (!ammoContainer && !this.ammoContainerCreated) {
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

                this.ammoContainerCreated = true;
            }
        }

        if (!ammoContainer) return;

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
            inner.style.background = '#050510';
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
            clipEl.style.display = 'none';
            reloadRing.style.display = 'block';
            const progress = weapon.reloadTimer / weapon.reloadDuration;
            const degrees = progress * 360;
            reloadRing.style.maskImage = `conic-gradient(black ${degrees}deg, transparent ${degrees}deg)`;
            (reloadRing.style as any).webkitMaskImage = `conic-gradient(black ${degrees}deg, transparent ${degrees}deg)`;
        } else {
            clipEl.style.display = 'block';
            clipEl.innerText = `${weapon.ammo}/${weapon.maxAmmo}`;
            reloadRing.style.display = 'none';
        }

        reserveEl.innerText = `, ${weapon.reserveAmmo}/${weapon.maxReserveAmmo}`;
    }

    private updateHealthUI(player: Entity): void {
        const health = player.getComponent<HealthComponent>('health');
        if (!health) return;

        const healthEl = document.getElementById('health-counter');
        if (healthEl) {
            healthEl.innerText = `Health: ${Math.ceil(health.current)}/${health.max}`;
        }
    }

    private updateShieldUI(player: Entity): void {
        const shield = player.getComponent<ShieldComponent>('shield');
        if (!shield) return;

        const shieldEl = document.getElementById('shield-counter');
        if (shieldEl) {
            shieldEl.innerText = `Shield: ${Math.ceil(shield.current)}/${shield.max}`;
            shieldEl.style.display = shield.max > 0 ? 'block' : 'none';
        }
    }

    private updateXPUI(player: Entity): void {
        const xp = player.getComponent<ExperienceComponent>('experience');
        if (!xp) return;

        const xpFill = document.getElementById('xp-bar-fill');
        const levelInd = document.getElementById('level-indicator');
        if (xpFill && levelInd) {
            const percentage = (xp.currentXP / xp.xpToNextLevel) * 100;
            xpFill.style.width = `${percentage}%`;
            levelInd.innerText = `Level ${xp.level}`;
        }
    }

    private updateRoundUI(waveSystem: WaveSystem | null, currentMode: string): void {
        if (!waveSystem || currentMode !== 'game') return;

        const roundTimerEl = document.getElementById('round-timer');
        const roundCounterEl = document.getElementById('round-counter');

        if (roundTimerEl) {
            const minutes = Math.floor(waveSystem.roundTimer / 60);
            const secs = Math.floor(waveSystem.roundTimer % 60);
            roundTimerEl.innerText = `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }

        if (roundCounterEl) {
            roundCounterEl.innerText = `Round ${waveSystem.currentRound}`;
        }
    }
}
