import { BadRequestException } from '@nestjs/common';
import { applyOrder, assertPermutation, nextPosition } from './position';

describe('position utils (rule 10)', () => {
  it('appends after the current maximum', async () => {
    await expect(nextPosition(() => Promise.resolve({ _max: { position: 7 } }))).resolves.toBe(8);
    await expect(nextPosition(() => Promise.resolve({ _max: { position: null } }))).resolves.toBe(
      1,
    );
  });

  it('accepts an exact permutation', () => {
    expect(() => assertPermutation([1, 2, 3], [3, 1, 2])).not.toThrow();
  });

  it.each([[[1, 2]], [[1, 2, 3, 4]], [[1, 1, 2]], [[1, 2, 9]]])(
    'rejects %j for siblings [1,2,3]',
    (ordered) => {
      expect(() => assertPermutation([1, 2, 3], ordered)).toThrow(BadRequestException);
    },
  );

  it('updates only rows whose position changes', async () => {
    const update = jest.fn().mockResolvedValue(undefined);
    await applyOrder(
      [
        { id: 1, position: 1 },
        { id: 2, position: 2 },
        { id: 3, position: 3 },
      ],
      [1, 3, 2],
      update,
    );
    expect(update.mock.calls).toEqual([
      [3, 2],
      [2, 3],
    ]);
  });
});
