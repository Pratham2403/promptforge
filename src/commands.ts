export const INJECT_COMMAND = 'promptforge.inject';

/** Args passed to the `promptforge.inject` command by a section's target lens. */
export interface InjectCommandArgs {
	readonly documentUri: string;
	readonly sectionId: string;
	readonly targetId: string;
}
