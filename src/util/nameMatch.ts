/** Case-insensitive substring match of a terminal name against configured patterns. */
export function matchesAnyPattern(name: string, patterns: readonly string[]): boolean {
	const lowerName = name.toLowerCase();
	return patterns.some((pattern) => lowerName.includes(pattern.toLowerCase()));
}
