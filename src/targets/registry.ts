import type { DetectionContext } from '../detection/terminalDetector';
import type { IAdapter } from './IAdapter';

/**
 * Holds all registered adapters. The single extension point for adding a new
 * Target (NFR-5, Open/Closed): register an adapter here, no changes needed in
 * CodeLens/Completion/Injection code.
 */
export class TargetRegistry {
	private readonly adapters: IAdapter[] = [];

	register(adapter: IAdapter): void {
		this.adapters.push(adapter);
	}

	get(id: string): IAdapter | undefined {
		return this.adapters.find((adapter) => adapter.descriptor.id === id);
	}

	getAvailable(ctx: DetectionContext): IAdapter[] {
		return this.adapters.filter((adapter) => adapter.isAvailable(ctx));
	}

	getAll(): readonly IAdapter[] {
		return this.adapters;
	}
}
