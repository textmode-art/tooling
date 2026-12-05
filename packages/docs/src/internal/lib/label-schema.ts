/**
 * Shared example label schema constants used by sketch quality checks.
 */
export interface ExampleLabelSchema {
	/** Maximum displayed character count per label row. */
	readonly rowLimit: number;
	/** Standard character length for horizontal divider lines. */
	readonly dividerLength: number;
	/** Default RGB panel cell color (`"r,g,b"`). */
	readonly panelColor: string;
	/** Recognized RGB palette entries mapped to semantic role names. */
	readonly palette: Readonly<Record<string, string>>;
}

/**
 * Default label layout and color palette schema for `textmode.js` example sketches.
 */
export const LABEL_SCHEMA: ExampleLabelSchema = Object.freeze({
	rowLimit: 40,
	dividerLength: 36,
	panelColor: '6,10,22',
	palette: Object.freeze({
		'120,240,180': 'title color',
		'70,100,140': 'divider color',
		'140,210,255': 'concept color',
		'140,160,190': 'explanation color',
		'140,255,200': 'live value color',
		'255,200,80': 'interaction color',
	}),
});
