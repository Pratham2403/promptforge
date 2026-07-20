import * as vscode from 'vscode';
import type { Position, Range } from '../core/models';

export function toVscodePosition(position: Position): vscode.Position {
	return new vscode.Position(position.line, position.character);
}

export function toVscodeRange(range: Range): vscode.Range {
	return new vscode.Range(toVscodePosition(range.start), toVscodePosition(range.end));
}
