# Tech Stack & Architecture Proposal

## 1. Core Technology: TypeScript + HTML5 Canvas
*   **Language**: **TypeScript**.
    *   *Why?*: Essential for "expanding and making it complicated". Strong typing prevents 90% of bugs in large game codebases (e.g., confusing `Vector2` with `Point`).
    *   *Tooling*: **Vite** (Instant server start, fast HMR).
*   **Rendering**: **HTML5 Canvas API**.
    *   *Performance*: Capable of rendering 10,000+ sprites at 60FPS if optimized correctly.
    *   *Smoothness*: We will use a `delta-time` based loop to ensure smooth movement regardless of frame rate.

## 2. Scalability & Performance Strategy
*   **Object Pooling**:
    *   *Problem*: Creating/destroying 100 bullets per second causes "Garbage Collection" stutters.
    *   *Solution*: Pre-allocate 1000 bullets. When one "dies", just hide it. When shooting, "wake" one up. Zero memory allocation during gameplay.
*   **Component-Based Architecture (ECS-lite)**:
    *   *Flexibility*: We can add a `HomingMissile` component to *any* entity (player, enemy, boss) without rewriting inheritance trees.
    *   *Expansion*: Adding new features (e.g., "Status Effects") is just adding a new System, not touching existing code.
*   **Asset Preloading**:
    *   All images/sounds load *before* the game starts to prevent "pop-in" or lag spikes when a boss spawns.

## 3. Animation & Visual Tech
*   **Sprite Animation**:
    *   Standard spritesheets (frames) for ships/explosions.
    *   *Tech*: Custom `SpriteAnimator` class to handle frame timing.
*   **Procedural Animation ("Juice")**:
    *   **Tweening**: We will use a lightweight library (like `GSAP` or a custom tween function) for smooth UI transitions and "bouncy" spawn effects.
    *   **Particle System**: A dedicated high-performance particle engine for:
        *   Engine trails.
        *   Explosion debris.
        *   Hit sparks.
        *   *Note*: Particles are purely visual and run on a simplified physics model for speed.

## 4. Audio Architecture
*   **Web Audio API**:
    *   Allows for "Spatial Audio" (sounds get quieter as they get further away).
    *   Supports overlapping sounds (10 explosions at once without cutting out).
*   **Sound Manager System**:
    *   **Pooling**: Like bullets, we pool audio channels to prevent lag.
    *   **Dynamic Mixing**:
        *   *Ducking*: Lower music volume slightly when big explosions happen.
        *   *Cross-fading*: Smoothly transition music between "Exploration" and "Combat" states.

## 5. Development Workflow
1.  **Setup**: Vite + TypeScript template.
2.  **Core Loop**: Input -> Update -> Render.
3.  **Systems**: Implement Movement, Rendering, Collision.
4.  **Content**: Add Ships, Weapons, UI.

## 6. Critical Systems (Missing Pieces)
*   **Spatial Partitioning (Collision Optimization)**:
    *   *Problem*: Checking every bullet vs every enemy is $O(N^2)$. 100 bullets vs 100 enemies = 10,000 checks per frame.
    *   *Solution*: **Spatial Hash Grid**. Divide map into cells. Only check collisions within the same cell. Reduces checks to $O(N)$.
*   **Configuration Management**:
    *   *Problem*: Hardcoding numbers (`damage = 10`) makes balancing impossible.
    *   *Solution*: `src/config/GameConfig.ts`. A central file (or JSON) for all balance constants.
*   **Data Persistence (Save System)**:
    *   *Storage*: `localStorage`.
    *   *Schema*:
        ```json
        {
          "highScore": 10000,
          "unlockedShips": ["fighter", "tank"],
          "currency": 500,
          "settings": {"volume": 0.8}
        }
        ```
*   **Data Driven Design**:
    *   Enemies and Upgrades should be defined in **Data Objects** (JSON-like structures), not hardcoded classes.
    *   Example: `Enemies.json` defines HP, Speed, Sprite for each type. The `Enemy` class just reads this data.

