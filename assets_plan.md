# Audio & Visual Assets Plan

## 1. Visual Style: Neon Synthwave
*   **Philosophy**: High contrast, glowing elements against deep dark backgrounds. "Retro-Future".
*   **Color Palette**: (Defined in UI Brainstorm) Purple, Cyan, Hot Pink, Neon Green.

### Animation Strategy
*   **Player Ship**:
    *   *Idle*: Gentle "hover" bobbing.
    *   *Moving*: Engine flare expands/contracts. Ship tilts slightly in direction of movement.
    *   *Shooting*: Slight recoil animation (sprite shifts back 1-2 pixels).
*   **Enemies**:
    *   *Spawn*: "Warp in" effect (scale up from 0 with a flash).
    *   *Hit*: Flash white for 1 frame.
    *   *Death*: Shatter into neon shards (particles) rather than realistic fire.
*   **Structures**:
    *   *Turrets*: Rotate to face player.
    *   *Crates*: Pulse glow to indicate they are interactable.

### Particle Effects ("The Juice")
*   **Engine Trails**: Stream of fading circles/squares behind ships.
*   **Explosions**: Burst of neon rings and shards.
*   **Impacts**: Small sparks when bullets hit walls/shields.
*   **Pickups**: Floating items bob up and down and rotate.

## 2. Audio Plan

### Music (Dynamic Soundtrack)
*   **Layered Approach**:
    *   *Base Layer*: Deep synth bass and pads (Always playing).
    *   *Action Layer*: Drums and Arpeggios (Fades in when enemies are near).
    *   *Boss Layer*: High-intensity lead synth (Overrides Action layer).
*   **Style**: Synthwave / Retrowave / Dark Synth.

### Sound Effects (SFX)
*   **Player**:
    *   *Shoot*: Crisp, digital "Pew" or "Zap" (High pitch).
    *   *Dash*: "Whoosh" with a phaser effect.
    *   *Shield Break*: Glass shattering sound (Digital version).
*   **Enemies**:
    *   *Hit*: Low thud/metallic clank.
    *   *Death*: Digital "crunch" or static burst.
*   **UI**:
    *   *Hover*: High frequency tick.
    *   *Select*: Positive chime.
    *   *Error/Low Ammo*: Low buzz.

## 3. Asset Generation Strategy
*   **Visuals**: Use `generate_image` tool to create sprite sheets for ships and structures in "Neon Vector" style.
*   **Audio**: Use placeholder synth sounds initially, then replace with generated/library SFX.
