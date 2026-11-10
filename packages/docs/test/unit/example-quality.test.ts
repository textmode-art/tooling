import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkExampleQuality, countSketchLines, displayedRowLength } from '../../src/index.js';

function check(source: string, title = 'Fixture') {
	const dir = mkdtempSync(join(tmpdir(), 'example-quality-'));
	try {
		const file = join(dir, 'sketch.js');
		writeFileSync(file, source);
		return checkExampleQuality(file, { title });
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

const sketch = (text: string) =>
	`/**\n * @title Fixture\n */\nconst labelLayer = t.layers.add();\nlabelLayer.draw(() => { t.print(${text}, 0, 0); });\n`;

describe('strict example quality', () => {
	it('counts physical lines without counting a final newline', () => {
		expect(countSketchLines('')).toBe(0);
		expect(countSketchLines('a\n')).toBe(1);
		expect(countSketchLines('a\r\n\r\n')).toBe(2);
		expect(check('/** @title Fixture */\n' + '// x\n'.repeat(99)).issues).toEqual([]);
		expect(check('/** @title Fixture */\n' + '// x\n'.repeat(100)).issues.join()).toMatch(/101 lines/);
	});
	it('checks imports, syntax, and exact manifest titles', () => {
		expect(check('import x from "x";\n' + sketch("'OK'")).issues.join()).toMatch(/Missing @title/);
		expect(check(sketch("'OK'") + '\nexport const = ;').issues.join()).toMatch(/Syntax:/);
		expect(check(sketch("'OK'"), 'Other').issues.join()).toMatch(/does not match/);
	});
	it('checks conventional label rows and reports dynamic or ambiguous cases', () => {
		expect(check(sketch(`'${'a'.repeat(40)}'`)).issues).toEqual([]);
		expect(check(sketch(`'${'a'.repeat(41)}'`)).issues.join()).toMatch(/41 displayed/);
		expect(check(sketch('`COUNT: ${n}`')).review.join()).toMatch(/Dynamic/);
		expect(check('/** @title Fixture */\nconst panel = makeLayer();').review.join()).toMatch(/Could not establish/);
	});
	it('counts documented markup and respects literal markup', () => {
		expect(displayedRowLength('[fg=red]abc[/fg] [inv]x[/inv]')).toBe(5);
		expect(displayedRowLength('[fg=red]abc[/fg]', false)).toBe(16);
		expect(displayedRowLength('😀')).toBe(1);
	});
	it('reports recognizable defaults without claiming the visual schema is proven', () => {
		const result = check(
			`/** @title Fixture */\nconst labelLayer = t.layers.add();\nlabelLayer.draw(() => { t.charColor(120, 240, 180); t.cellColor(6, 10, 22); t.print('${'-'.repeat(36)}', 0, 0); });`
		);
		expect(result.recognizedDefaults).toEqual(
			expect.arrayContaining(['title color', 'panel color', '36-character divider'])
		);
		expect(result.review.join()).toMatch(/opaque panel/);
	});
});
