export const permutationOf = (n: number): [number, number, number, number] => {
  return p[n];
};

type N4 = [number, number, number, number];

const p: N4[] = [
  [0, 1, 2, 3],
  [0, 1, 3, 2],
  [0, 2, 1, 3],
  [0, 2, 3, 1],
  [0, 3, 1, 2],
  [0, 3, 2, 1],

  [1, 0, 2, 3],
  [1, 0, 3, 2],
  [1, 2, 0, 3],
  [1, 2, 3, 0],
  [1, 3, 0, 2],
  [1, 3, 2, 0],

  [2, 0, 1, 3],
  [2, 0, 3, 1],
  [2, 1, 0, 3],
  [2, 1, 3, 0],
  [2, 3, 0, 1],
  [2, 3, 1, 0],

  [3, 0, 1, 2],
  [3, 0, 2, 1],
  [3, 1, 0, 2],
  [3, 1, 2, 0],
  [3, 2, 0, 1],
  [3, 2, 1, 0],
];

if (import.meta.vitest) {
  const { test, expect } = import.meta.vitest;

  const cmp = (a: N4, b: N4) => {
    return a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3];
  };

  test('pが辞書順に並んでいること', () => {
    expect(p.toSorted(cmp)).toEqual(p);
  });
}
