import { LEARNSETS, SPECIES } from './data.ts';

export const wildMoves = (species: string, level: number): string[] => {
  const moves = (LEARNSETS.get(species) ?? []).filter(([l]) => l <= level).map(([, move]) => move);
  return moves.reduce<string[]>((known, move) => (known.includes(move) ? known : [...known, move].slice(-4)), []);
};

/** 野生個体が覚えている2~4番目のわざ。なければ空文字列 */
export const wildSubMoves = (species: string, level: number): [string, string, string] => {
  const [, move2 = '', move3 = '', move4 = ''] = wildMoves(species, level);
  return [move2, move3, move4];
};

const inRange = (value: string, min: number, max: number) =>
  /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
export const isLevel = (value: string) => inRange(value, 1, 100);
export const isIv = (value: string) => inRange(value, 0, 31);
export const isPid = (value: string) => /^[0-9A-Fa-f]{1,8}$/.test(value);

export const parseIndividual = (text: string) => {
  const [species, level = '', pid = '', , ...ivs] = text.trim().split(/\s+/);
  if (!SPECIES.has(species) || !isLevel(level) || !isPid(pid) || ivs.length !== 6 || !ivs.every(isIv)) return null;

  const [, , , c, d, s] = ivs;
  return { species, level, pid, ivs: { c, d, s } };
};

if (import.meta.vitest) {
  const { test, expect } = import.meta.vitest;

  test('野生個体のわざ', () => {
    expect(wildMoves('ゴルバット', 40)).toStrictEqual(['かみつく', 'つばさでうつ', 'あやしいひかり', 'エアカッター']);
    expect(wildMoves('ドゴーム', 40).slice(1)).toStrictEqual(['ちょうおんぱ', 'ふみつけ', 'いやなおと']);
    expect(wildMoves('ゴニョニョ', 36).slice(1)).toStrictEqual(['ふみつけ', 'いやなおと', 'ほえる']);

    expect(wildMoves('コイキング', 5)).toStrictEqual(['はねる']);
    expect(wildMoves('', 5)).toStrictEqual([]);
  });

  test('乱数調整ツールの行', () => {
    const expected = { species: 'ゴニョニョ', level: '36', pid: '2175576E', ivs: { c: '8', d: '29', s: '27' } };
    expect(parseIndividual('ゴニョニョ\t36\t2175576E\tなまいき\t24\t27\t8\t8\t29\t27\n')).toStrictEqual(expected);
    expect(parseIndividual('ゴニョニョ    36    2175576E    なまいき    24    27    8    8    29    27')).toStrictEqual(
      expected,
    );
    for (const text of [
      '',
      'ゴニョニョ',
      'ゴニョゴニョ 36 2175576E なまいき 24 27 8 8 29 27',
      'ゴニョニョ 0 2175576E なまいき 24 27 8 8 29 27',
      'ゴニョニョ 36 2175576G なまいき 24 27 8 8 29 27',
      'ゴニョニョ 36 2175576E なまいき 24 27 8 8 29',
      'ゴニョニョ 36 2175576E なまいき 24 27 8 8 29 32',
    ]) {
      expect(parseIndividual(text), text).toBeNull();
    }
  });
}
