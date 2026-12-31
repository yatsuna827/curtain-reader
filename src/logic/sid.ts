import { type Move, type Species } from './data.ts';
import { expAt, type ExpType } from './exp.ts';
import { permutationOf } from './permutation.ts';

export type Version = 'ruby' | 'sapphire' | 'emerald' | 'firered' | 'leafgreen';
export type Gender = 'male' | 'female';
export type Ball =
  | 'master'
  | 'ultra'
  | 'great'
  | 'poke'
  | 'safari'
  | 'net'
  | 'dive'
  | 'nest'
  | 'repeat'
  | 'timer'
  | 'luxury'
  | 'premier';

export type Individual = {
  species: Species;
  pid: number;
  item: number;
  /** 2~4番目のわざ */
  moves: [Move | undefined, Move | undefined, Move | undefined];
  level: number;
  version: Version;
  ball: Ball;
  trainerGender: Gender;
  ivs: { c: number; d: number; s: number };
};

export const sidCode = (noise: boolean[][], individual: Individual): string | null => {
  const halves = upperHalves(individual);
  const masks = [3, 2, 1, 0].map((digit) => {
    const at = (value: number) => (value >>> (digit * 4)) & 15;
    const column = 4 + digit;
    const isCandidate = (v: number) =>
      noise[ID_ROW][column] === (v !== 0) &&
      halves.every(
        (half, i) => noise[ENCRYPTED_ROW + i][column] === ((at(half) ^ at(individual.pid >>> 16) ^ v) !== 0),
      );

    let mask = 0;
    for (let v = 0; v < 16; v++) mask = (mask << 1) | (isCandidate(v) ? 1 : 0);
    return mask;
  });
  if (masks.includes(0)) return null;

  return masks.map((mask) => mask.toString(16).toUpperCase().padStart(4, '0')).join('-');
};

// 個体データは模様の3行目から始まり、1行が4バイトにあたる
const ID_ROW = 3;
const ENCRYPTED_ROW = 10;

// NOTE: 裏IDは上位16bitにしか影響しない
const upperHalves = ({ pid, species, item, moves, level, version, ball, trainerGender, ivs }: Individual): number[] => {
  const [move2, move3, move4] = moves;
  const exp = expAt(expTypeMapper[species.growth], level) >>> 16;
  const ability = species.dual ? pid & 1 : 0;

  // NOTE: 捕獲してそのまま預けた個体なので、努力値・コンディション・リボンは0としてよい
  const blocks = [
    [item, exp, 0],
    [move2?.id ?? 0, move4?.id ?? 0, (move3?.pp ?? 0) | ((move4?.pp ?? 0) << 8)],
    [0, 0, 0],
    [
      level | (versionMapper[version] << 7) | (ballMapper[ball] << 11) | (genderMapper[trainerGender] << 15),
      (ivs.s >> 1) | (ivs.c << 4) | (ivs.d << 9) | (ability << 15),
      0,
    ],
  ];
  return permutationOf(pid % 24).flatMap((b) => blocks[b]);
};
const expTypeMapper = ['100万', '60万', '164万', '105万', '80万', '125万'] as const satisfies ExpType[];
const versionMapper: Record<Version, number> = {
  sapphire: 1,
  ruby: 2,
  emerald: 3,
  firered: 4,
  leafgreen: 5,
};
const genderMapper: Record<Gender, number> = { male: 0, female: 1 };
const ballMapper: Record<Ball, number> = {
  master: 1,
  ultra: 2,
  great: 3,
  poke: 4,
  safari: 5,
  net: 6,
  dive: 7,
  nest: 8,
  repeat: 9,
  timer: 10,
  luxury: 11,
  premier: 12,
};

export const parseCode = (text: string): string | null => text.trim().match(CODE)?.[0].toUpperCase() ?? null;
const CODE = /^[0-9A-F]{4}(?:-[0-9A-F]{4}){3}(?=\s|$)/i;

export const candidateDigits = (codes: string[]): number[][] =>
  [0, 1, 2, 3].map((digit) => {
    const mask = codes.reduce((rest, code) => rest & parseInt(code.split('-')[digit], 16), 0xffff);
    return Array.from({ length: 16 }, (_, v) => v).filter((v) => mask & (0x8000 >> v));
  });

if (import.meta.vitest) {
  const { test, expect } = import.meta.vitest;

  test('コードの読み取りと候補の絞り込み', () => {
    const codes = [' 7FF2-5CFE-7BF4-0010 ゴルバット D6F4F7B9', '78ff-0400-075f-747f'].map((text) => parseCode(text)!);
    expect(codes).toStrictEqual(['7FF2-5CFE-7BF4-0010', '78FF-0400-075F-747F']);
    expect(candidateDigits(codes)).toStrictEqual([[1, 2, 3, 4, 8, 9, 10, 11, 14], [5], [6, 7, 9, 11, 13], [11]]);

    for (const invalid of ['', '7FF2-5CFE-7BF4', '7FF2-5CFE-7BF4-00100']) expect(parseCode(invalid)).toBeNull();
  });
}
