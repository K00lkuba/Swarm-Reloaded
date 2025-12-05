export class InputManager {
    private keys: Map<string, boolean> = new Map();
    private mousePosition: { x: number; y: number } = { x: 0, y: 0 };
    private mouseButtons: Map<number, boolean> = new Map();

    constructor() {
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));
        window.addEventListener('mousemove', (e) => this.onMouseMove(e));
        window.addEventListener('mousedown', (e) => this.onMouseDown(e));
        window.addEventListener('mouseup', (e) => this.onMouseUp(e));
        window.addEventListener('wheel', (e) => this.onWheel(e));
    }

    public isKeyDown(key: string): boolean {
        return this.keys.get(key.toLowerCase()) || false;
    }

    public isMouseButtonDown(button: number): boolean {
        return this.mouseButtons.get(button) || false;
    }

    public getMousePosition(): { x: number; y: number } {
        return { ...this.mousePosition };
    }

    private onKeyDown(event: KeyboardEvent): void {
        this.keys.set(event.key.toLowerCase(), true);
    }

    private onKeyUp(event: KeyboardEvent): void {
        this.keys.set(event.key.toLowerCase(), false);
    }

    private onMouseMove(event: MouseEvent): void {
        this.mousePosition.x = event.clientX;
        this.mousePosition.y = event.clientY;
    }

    private onMouseDown(event: MouseEvent): void {
        this.mouseButtons.set(event.button, true);
    }

    private onMouseUp(event: MouseEvent): void {
        this.mouseButtons.set(event.button, false);
    }

    // --- Zoom / Wheel ---
    private wheelDelta: number = 0;

    public getWheelDelta(): number {
        const delta = this.wheelDelta;
        this.wheelDelta = 0;
        return delta;
    }

    private onWheel(event: WheelEvent): void {
        this.wheelDelta += event.deltaY;
    }
}
