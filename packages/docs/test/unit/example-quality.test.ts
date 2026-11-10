import { describe, expect, it } from 'vitest';
import { analyzeExampleSource, displayedRowLength } from '../../src/index.js';

function check(source: string, title = 'Fixture') {
	return analyzeExampleSource(source, { title });
}

const sketch = (text: string) =>
	`/**\n * @title Fixture\n */\nconst labelLayer = t.layers.add();\nlabelLayer.draw(() => { t.print(${text}, 0, 0); });\n`;

describe('strict example quality', () => {
	it('counts physical lines without counting a final newline', () => {
		expect(analyzeExampleSource('').lineCount).toBe(0);
		expect(analyzeExampleSource('a\n').lineCount).toBe(1);
		expect(analyzeExampleSource('a\r\n\r\n').lineCount).toBe(2);
		expect(check('/** @title Fixture */\n' + '// x\n'.repeat(99)).issues).toEqual([]);
		expect(check('/** @title Fixture */\n' + '// x\n'.repeat(100)).issues.join()).toMatch(/101 lines/);
	});
	it('checks imports, syntax, and exact manifest titles', () => {
		expect(check('import x from "x";\n' + sketch("'OK'")).issues.join()).toMatch(/Missing @title/);
		expect(check(sketch("'OK'") + '\nexport const = ;').issues.join()).toMatch(/Syntax:/);
		expect(check(sketch("'OK'"), 'Other').issues.join()).toMatch(/does not match/);
	});
	it('checks declared canvas options and var without treating comments as code', () => {
		const source = `/** @title Fixture */\nconst t = textmode.create({ width: 10, height: window.innerHeight, fontSize: 12 });\nvar x = 1;`;
		const result = check(source);
		expect(result.issues.join()).toMatch(/width/);
		expect(result.issues.join()).toMatch(/fontSize/);
		expect(result.issues.join()).toMatch(/var/);
		expect(result.review.join()).toMatch(/resize/);
		expect(check('/** @title Fixture */\n// var x = 1').issues.join()).not.toMatch(/var/);
	});
	it('recognizes resize callbacks for the instance and declared global forms', () => {
		const prefix =
			'/** @title Fixture */\nconst t = textmode.create({ width: window.innerWidth, height: window.innerHeight });\n';
		const resizeReview = /Check the resize handler/;
		expect(
			check(
				prefix + 't.windowResized(() => t.resizeCanvas(window.innerWidth, window.innerHeight));'
			).review.join()
		).not.toMatch(resizeReview);
		expect(
			check(
				prefix + 'function windowResized() { resizeCanvas(window.innerWidth, window.innerHeight); }'
			).review.join()
		).not.toMatch(resizeReview);
		expect(
			check(
				prefix + 'other.windowResized(() => other.resizeCanvas(window.innerWidth, window.innerHeight));'
			).review.join()
		).toMatch(resizeReview);
	});
	it('flags uncertain sizing for review and rejects definite literal violations', () => {
		const result = check(
			'/** @title Fixture */\nconst t = textmode.create({ ...options, width: window.innerWidth, height: window.innerHeight });'
		);
		expect(result.issues.join()).not.toMatch(/width|height/);
		expect(result.review.join()).toMatch(/width/);
		expect(
			check(
				'/** @title Fixture */\nconst t = textmode.create({ width: size, height: window.innerHeight });'
			).review.join()
		).toMatch(/width/);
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
