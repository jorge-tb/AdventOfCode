import { test, beforeEach } from 'node:test';
import assert from "node:assert/strict";
import { binaryFindIndex, compact } from './utils.js';

const special = [-1, 1.5, 3.68, 7]
const list = [1, 2, 3, 4, 5];

const cases = [
    { name: "find indexes for exact matches", arg: list, expected: [0, 1, 2, 3, 4] },
    { name: "find indexes for non-exact matches", arg: special, expected: [0, 1, 3, 4] }
]

test('binaryFindIndex()', async (t) => {
    for (const { name, arg, expected } of cases) {
        await t.test(name, () => {
            for (let i = 0; i < arg.length; i++)
                assert.equal(binaryFindIndex(list, arg[i]), expected[i]);
        });
    }
});

test('compact()', async (t) => {

    let ranges;
    beforeEach(() => {
        ranges = [100, 200, 300, 400];
    });

    await t.test('bug(1)', () => {
        const ranges = [1616, 14927];
        compact(ranges, [592, 1615]);
        assert.equal(ranges.length, 2);
        assert.equal(ranges[0], 592);
        assert.equal(ranges[1], 14927);
    });

    await t.test('bug(2)', () => {
        const ranges = [592, 1615];
        compact(ranges, [1616, 14927]);
        assert.equal(ranges.length, 2);
        assert.equal(ranges[0], 592);
        assert.equal(ranges[1], 14927);
    });

    await t.test('generation from empty list', () => {
        const ranges = [];
        compact(ranges, [100, 200]);
        compact(ranges, [300, 400]);
        assert.equal(ranges.length, 4);
        assert.deepStrictEqual(ranges, [100, 200, 300, 400]);
    })

    await t.test('when list is empty add new range', () => {
        const ranges = [];
        compact(ranges, [100, 200]);
        assert.equal(ranges.length, 2);
        assert.equal(ranges[0], 100);
        assert.equal(ranges[1], 200);
    });

    await t.test('when lower limit is equal to another range upper limit and upper limit is equal to another lower limit both ranges are compacted', () => {
        compact(ranges, [200, 300]);
        assert.equal(ranges.length, 2);
        assert.equal(ranges[0], 100);
        assert.equal(ranges[1], 400);
    });

    await t.test('when new ranges limits have a difference of one unit with others they can be compacted', async (t) => {
        
        t.test('lower and upper limits are distance one unit', () => {
            // expected output: [100, 400]
            compact(ranges, [201, 299]);
            assert.equal(ranges.length, 2);
            assert.equal(ranges[0], 100);
            assert.equal(ranges[1], 400);
        });

        t.test('lower limit is distance one unit', () => {
            // expected output: [100, 298, 300, 400]
            const prevLength = ranges.length;
            compact(ranges, [201, 298]);
            assert.equal(ranges.length, prevLength);
            assert.equal(ranges[0], 100);
            assert.equal(ranges[1], 298);
        });

        t.test('upper limit is distance one unit', () => {
            // expected output: [100, 200, 202, 400]
            const prevLength = ranges.length;
            compact(ranges, [202, 299]);
            assert.equal(ranges.length, prevLength);
            assert.equal(ranges[2], 202);
            assert.equal(ranges[3], 400);
        });
    });

    await t.test('when new range is already represented it remains the same', () => {
        const copy = [...ranges];
        compact(ranges, [100, 200]);
        compact(ranges, [300, 400]);
        assert.deepStrictEqual(ranges, copy);
    });

    await t.test('when new range is between two ranges (strictly) it is included', () => {
        const prevLength = ranges.length;
        compact(ranges, [220, 280]);
        assert.equal(ranges.length, prevLength + 2);
        assert.equal(ranges[2], 220);
        assert.equal(ranges[3], 280);
    });

    await t.test('when new range is between two ranges, but lower limit is equal to another upper limit, both are ranges are compacted', () => {
        const prevLength = ranges.length;
        compact(ranges, [200, 280]);
        assert.equal(ranges.length, prevLength);
        assert.equal(ranges[0], 100);
        assert.equal(ranges[1], 280);
    });

    await t.test('when new range is between two ranges, but upper limit is equal to another lower limit, bot are ranges are compacted', () => {
        const prevLength = ranges.length;
        compact(ranges, [220, 300]);
        assert.equal(ranges.length, prevLength);
        assert.equal(ranges[2], 220);
        assert.equal(ranges[3], 400);
    });

    await t.test('when new range upper limit is lower than lowest current limits, it is added at the start', () => {
        const prevLength = ranges.length;
        compact(ranges, [-100, 0]);
        assert.equal(ranges.length, prevLength + 2);
        assert.equal(ranges[0], -100);
        assert.equal(ranges[1], 0);
    });

    await t.test('when new range lower limit is greater than greatest current limits, it is added at the end', () => {
        const prevLength = ranges.length;
        compact(ranges, [450, 500]);
        assert.equal(ranges.length, prevLength + 2);
        assert.equal(ranges[4], 450);
        assert.equal(ranges[5], 500);
    });

    await t.test('when new range lower limit fits into an upper limit of another range and new range upper limit fits into another upper limit', () => {
        compact(ranges, [199, 350]);
        assert.equal(ranges.length, 2);
        assert.equal(ranges[0], 100);
        assert.equal(ranges[1], 400);
    });

    await t.test('when new range lower limit fits into another lower limit and new range upper limit fits into lower limit of another range', () => {
        const prevLength = ranges.length;
        compact(ranges, [99, 250]);
        assert.equal(ranges.length, prevLength);
        assert.equal(ranges[0], 99);
        assert.equal(ranges[1], 250);
    });

    await t.test('when new range includes all ranges, they all are compacted in a single one', async (t) => {

        await t.test('new limits are strictly lower and greater than existing ones', () => {
            compact(ranges, [-100, 500]);
            assert.equal(ranges.length, 2);
            assert.equal(ranges[0], -100);
            assert.equal(ranges[1], 500);
        });
        
        await t.test('new lower limit is equal to existing one, but the upper limit is strictly greater', () => {
            compact(ranges, [100, 500]);
            assert.equal(ranges.length, 2);
            assert.equal(ranges[0], 100);
            assert.equal(ranges[1], 500);
        });

        await t.test('new lower limit is strictly lower, but the upper limit is equal to existing one', () => {
            compact(ranges, [-100, 400]);
            assert.equal(ranges.length, 2);
            assert.equal(ranges[0], -100);
            assert.equal(ranges[1], 400);
        });

        await t.test('news lower and upper limits are equal to existing ones', () => {
            compact(ranges, [100, 400]);
            assert.equal(ranges.length, 2);
            assert.equal(ranges[0], 100);
            assert.equal(ranges[1], 400);
        });
    })
})