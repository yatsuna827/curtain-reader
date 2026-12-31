import { useState } from 'react';
import { MOVES, SPECIES } from '../../logic/data.ts';
import type { Individual } from '../../logic/sid.ts';
import { isIv, isLevel, isPid, wildSubMoves } from '../../logic/wild.ts';
import { EasyInput, type EasyInputValues } from './EasyInput.tsx';
import { IndividualForm, type IndividualInput } from './IndividualForm';
import { ResultBlock } from './ResultBlock';

type Props = {
  noise: Set<number> | null;
  onAddCode: (code: string) => void;
};
export const AnalysisBlock: React.FC<Props> = ({ noise, onAddCode }) => {
  const [input, setInput] = useState<IndividualInput>({
    version: 'emerald',
    trainerGender: 'male',
    wild: { species: '', level: '', moves: ['', '', ''] },
    ball: 'poke',
    item: 0,
    pid: '',
    ivs: { c: '', d: '', s: '' },
  });
  const individual = parse(input);

  const handleEasyInput = ({ species, level, pid, ivs }: EasyInputValues) => {
    setInput({ ...input, wild: { species, level, moves: wildSubMoves(species, Number(level)) }, pid, ivs });
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        <EasyInput onSubmit={handleEasyInput} />
        <IndividualForm value={input} onChange={setInput} />
      </div>

      {noise && individual && <ResultBlock noise={noise} individual={individual} onAddCode={onAddCode} />}
    </section>
  );
};

const parse = ({ version, trainerGender, wild, ball, item, pid, ivs }: IndividualInput): Individual | null => {
  const species = SPECIES.get(wild.species);
  if (!species || !isLevel(wild.level) || !isPid(pid)) return null;
  if (!isIv(ivs.c) || !isIv(ivs.d) || !isIv(ivs.s)) return null;

  const [move2, move3, move4] = wild.moves;
  return {
    species,
    pid: parseInt(pid, 16),
    item,
    moves: [MOVES.get(move2), MOVES.get(move3), MOVES.get(move4)],
    level: Number(wild.level),
    version,
    ball,
    trainerGender,
    ivs: { c: Number(ivs.c), d: Number(ivs.d), s: Number(ivs.s) },
  };
};
