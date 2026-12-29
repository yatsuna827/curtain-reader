import { useRef, useState } from 'react';
import { ITEM_POCKETS, ITEMS, MOVES, SPECIES } from './data.ts';
import { sidCode, type Individual } from './sid.ts';
import { parseIndividual, wildMoves } from './wild.ts';

type Props = {
  noise: boolean[][] | null;
};
export const SidPanel: React.FC<Props> = ({ noise }) => {
  const [individual, setIndividual] = useState<Individual | null>(null);

  const form = useRef<HTMLFormElement>(null);

  const fill = (values: Record<string, string>) => {
    for (const [name, value] of Object.entries(values)) {
      (form.current!.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement).value = value;
    }
  };
  const fillMoves = () => {
    const data = new FormData(form.current!);
    const [, move2 = '', move3 = '', move4 = ''] = wildMoves(String(data.get('species')), Number(data.get('level')));
    fill({ move2, move3, move4 });
  };
  const update = () => {
    setIndividual(form.current!.checkValidity() ? parse(new FormData(form.current!)) : null);
  };

  const handleChange = (e: React.InputEvent<HTMLFormElement>) => {
    const { name } = e.target as HTMLInputElement | HTMLSelectElement;
    if (name === 'species' || name === 'level') fillMoves();
    update();
  };

  const [pasteFailed, setPasteFailed] = useState(false);
  const handlePaste = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    const values = parseIndividual(text);
    setPasteFailed(!values && text.trim() !== '');
    if (!values) return;

    fill(values);
    fillMoves();
    update();
  };

  return (
    <section className="flex flex-col gap-4">
      {/* TODO: 入力即反映ではなくsubmitにする */}
      <Field label="3genSearchからコピペ">
        <input
          className="w-full h-8 rounded-sm border border-gray-500 px-2"
          placeholder="ゴニョニョ 36 2175576E なまいき 24 27 8 8 29 27"
          autoComplete="off"
          onChange={handlePaste}
        />
      </Field>
      {pasteFailed && (
        <p role="alert" className="text-red-700 dark:text-red-300">
          形式が正しくありません
        </p>
      )}

      <form
        ref={form}
        className="flex flex-wrap gap-x-8 gap-y-3"
        onInput={handleChange}
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="grid grid-cols-[auto_auto] content-start justify-start gap-x-4 gap-y-3">
          <Field label="バージョン">
            <Select name="version" options={VERSIONS} defaultValue={3} />
          </Field>
          <fieldset className="text-sm">
            <legend className="mb-1">親の性別</legend>
            <div className="flex gap-4 py-1">
              <label className="flex items-center gap-1">
                <input name="gender" type="radio" value={0} defaultChecked />男
              </label>
              <label className="flex items-center gap-1">
                <input name="gender" type="radio" value={1} />女
              </label>
            </div>
          </fieldset>

          <Field label="種族">
            <Select name="species" options={SPECIES_OPTIONS} required />
          </Field>
          <Field label="出会ったレベル">
            <input
              className="w-36 h-8 rounded-sm border border-gray-500 px-2 user-invalid:border-red-600"
              name="level"
              type="number"
              required
              min={1}
              max={100}
            />
          </Field>
          <Field label="ボール">
            <Select name="ball" options={BALLS} />
          </Field>
          <Field label="持ち物">
            <select className="w-36 h-8 rounded-sm border border-gray-500 px-1 user-invalid:border-red-600" name="item">
              <option value="">なし</option>
              {ITEM_POCKETS.map(({ name, items }) => (
                <optgroup key={name} label={name}>
                  {items.map(([item]) => (
                    <option key={item}>{item}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid sm:grid-cols-[auto_auto] content-start justify-start gap-x-4 gap-y-3">
          <div className="sm:col-span-2">
            <Field label="性格値">
              <input
                className="w-36 h-8 rounded-sm border border-gray-500 px-2 user-invalid:border-red-600"
                name="pid"
                required
                pattern="[0-9A-Fa-f]{1,8}"
                autoComplete="off"
              />
            </Field>
          </div>
          <fieldset className="text-sm">
            <legend className="mb-1">個体値</legend>
            <div className="flex flex-col gap-2">
              {(['c', 'd', 's'] as const).map((name) => (
                <label key={name} className="flex items-center gap-1">
                  <span className="w-3">{name.toUpperCase()}</span>
                  <input
                    className="w-20 h-8 rounded-sm border border-gray-500 px-2 user-invalid:border-red-600"
                    name={name}
                    type="number"
                    required
                    min={0}
                    max={31}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="text-sm">
            <legend className="mb-1">わざ</legend>
            <div className="flex flex-col gap-2">
              {/* わざ1は計算に使わないので常に「---」 */}
              <Select name="move1" options={[['---', '']]} disabled aria-label="わざ1" />
              <Select name="move2" options={MOVE_OPTIONS} aria-label="わざ2" />
              <Select name="move3" options={MOVE_OPTIONS} aria-label="わざ3" />
              <Select name="move4" options={MOVE_OPTIONS} aria-label="わざ4" />
            </div>
          </fieldset>
        </div>
      </form>
      <SidResult noise={noise} individual={individual} />
    </section>
  );
};

//

type SidResultProps = {
  noise: boolean[][] | null;
  individual: Individual | null;
};
const SidResult: React.FC<SidResultProps> = ({ noise, individual }) => {
  if (!noise) return null;
  if (!individual) return <p>未入力か、正しくない項目があります</p>;

  const code = sidCode(noise, individual);
  if (!code) {
    return (
      <p role="alert" className="text-red-700 dark:text-red-300">
        模様と入力が矛盾しています。読み取り結果と入力を確認してください
      </p>
    );
  }

  return (
    <p>
      <span className="select-none mr-1">コード</span>
      <output className="ml-2 font-mono text-xl">{code}</output>
    </p>
  );
};

const parse = (data: FormData): Individual => {
  const text = (name: string) => String(data.get(name));
  const number = (name: string) => Number(data.get(name));

  return {
    pid: parseInt(text('pid'), 16),
    species: SPECIES.get(text('species'))!,
    item: ITEMS.get(text('item')) ?? 0,
    moves: [MOVES.get(text('move2')), MOVES.get(text('move3')), MOVES.get(text('move4'))],
    level: number('level'),
    version: number('version'),
    ball: number('ball'),
    gender: number('gender'),
    ivs: { c: number('c'), d: number('d'), s: number('s') },
  };
};

type FieldProps = {
  label: string;
  children: React.ReactNode;
};
const Field: React.FC<FieldProps> = ({ label, children }) => {
  return (
    <label className="flex flex-col items-start gap-1 text-sm">
      {label}
      {children}
    </label>
  );
};

type SelectProps = {
  name: string;
  options: readonly (readonly [string, string | number])[];
  defaultValue?: number;
  required?: boolean;
  disabled?: boolean;
  'aria-label'?: string;
};
const Select: React.FC<SelectProps> = ({ options, ...props }) => {
  return (
    <select
      className="w-36 h-8 rounded-sm border border-gray-500 px-1 user-invalid:border-red-600 disabled:opacity-50"
      {...props}
    >
      {options.map(([label, value]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
};

const VERSIONS = [
  ['ルビー', 2],
  ['サファイア', 1],
  ['エメラルド', 3],
  ['ファイアレッド', 4],
  ['リーフグリーン', 5],
] as const;

const BALLS = ITEM_POCKETS.find(({ name }) => name === 'モンスターボール')!.items;
const toOptions = (empty: string, names: string[]) => [
  [empty, ''] as const,
  ...names.map((name) => [name, name] as const),
];
const SPECIES_OPTIONS = toOptions('選択してください', [...SPECIES.keys()]);
const MOVE_OPTIONS = toOptions(
  'なし',
  [...MOVES.keys()].sort((a, b) => a.localeCompare(b, 'ja')),
);
