import { type Move, type Species } from './data.ts';
import { expAt } from './exp.ts';

export type Individual = {
  species: Species;
  pid: number;
  item: number;
  /** 2~4番目のわざ */
  moves: [Move | undefined, Move | undefined, Move | undefined];
  level: number;
  version: number;
  ball: number;
  /** 親が女の子なら1 */
  gender: number;
  ivs: { c: number; d: number; s: number };
};

// 個体データは模様の3行目から始まり、1行が4バイトにあたる
const ID_ROW = 3,
  ENCRYPTED_ROW = 10;

export const blockOrder = (pid: number): number[] => {
  const rest = [0, 1, 2, 3];
  const n = pid % 24;
  return [Math.floor(n / 6), Math.floor((n % 6) / 2), n % 2, 0].map((i) => rest.splice(i, 1)[0]);
};

/**
 * 暗号化部分の4バイトごとの上位16bit。裏IDは上位16bitにしか影響しない。
 * 捕獲してそのまま預けた個体なので、努力値・コンディション・リボンは0とみなす
 */
const upperHalves = ({ pid, species, item, moves, level, version, ball, gender, ivs }: Individual): number[] => {
  const [move2, move3, move4] = moves;
  const exp = expAt(species.growth, level) >>> 16;
  const ability = species.dual ? pid & 1 : 0;
  const blocks = [
    [item, exp, 0],
    [move2?.id ?? 0, move4?.id ?? 0, (move3?.pp ?? 0) | ((move4?.pp ?? 0) << 8)],
    [0, 0, 0],
    [
      level | (version << 7) | (ball << 11) | (gender << 15),
      (ivs.s >> 1) | (ivs.c << 4) | (ivs.d << 9) | (ability << 15),
      0,
    ],
  ];
  return blockOrder(pid).flatMap((b) => blocks[b]);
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

const CODE = /^[0-9A-F]{4}(?:-[0-9A-F]{4}){3}(?=\s|$)/i;

export const parseCodes = (text: string): { codes: string[]; invalidLines: number[] } => {
  const codes: string[] = [];
  const invalidLines: number[] = [];
  text.split('\n').forEach((line, i) => {
    if (line.trim() === '') return;

    const code = line.trim().match(CODE)?.[0];
    if (code) codes.push(code);
    else invalidLines.push(i + 1);
  });
  return { codes, invalidLines };
};

export const candidateDigits = (codes: string[]): number[][] =>
  [0, 1, 2, 3].map((digit) => {
    const mask = codes.reduce((rest, code) => rest & parseInt(code.split('-')[digit], 16), 0xffff);
    return Array.from({ length: 16 }, (_, v) => v).filter((v) => mask & (0x8000 >> v));
  });
