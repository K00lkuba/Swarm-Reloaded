import { Component } from './Component';

export class Entity {
    public id: string;
    private components: Map<string, Component> = new Map();
    public markedForDeletion: boolean = false;

    constructor(id: string) {
        this.id = id;
    }

    public addComponent(component: Component): void {
        this.components.set(component._type, component);
    }

    public getComponent<T extends Component>(type: string): T | undefined {
        return this.components.get(type) as T;
    }

    public hasComponent(type: string): boolean {
        return this.components.has(type);
    }

    public removeComponent(type: string): void {
        this.components.delete(type);
    }
}
