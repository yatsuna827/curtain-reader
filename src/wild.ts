import { LEARNSETS, SPECIES } from './data.ts';

export const wildMoves = (species: string, level: number): string[] => {
  const moves = (LEARNSETS.get(species) ?? []).filter(([l]) => l <= level).map(([, move]) => move);
  return moves.reduce<string[]>((known, move) => (known.includes(move) ? known : [...known, move].slice(-4)), []);
};

export const parseIndividual = (text: string) => {
  const [species, level, pid, , ...ivs] = text.trim().split(/\s+/);
  const inRange = (value: string, min: number, max: number) =>
    /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
  if (
    !SPECIES.has(species) ||
    !inRange(level ?? '', 1, 100) ||
    !/^[0-9A-Fa-f]{1,8}$/.test(pid ?? '') ||
    ivs.length !== 6 ||
    !ivs.every((iv) => inRange(iv, 0, 31))
  ) {
    return null;
  }

  const [, , , c, d, s] = ivs;
  return { species, level, pid, c, d, s };
};
