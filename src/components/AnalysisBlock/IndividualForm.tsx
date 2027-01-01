import { ITEM_POCKETS, MOVES, SPECIES } from '../../logic/data.ts';
import type { Ball, Gender, Version } from '../../logic/sid.ts';
import { wildSubMoves } from '../../logic/wild.ts';

export type IndividualInput = {
  version: Version;
  trainerGender: Gender;
  wild: { species: string; level: string; moves: [string, string, string] };
  ball: Ball;
  item: number;
  pid: string;
  ivs: { c: string; d: string; s: string };
};

type Props = {
  value: IndividualInput;
  onChange: (value: IndividualInput) => void;
};
export const IndividualForm: React.FC<Props> = ({ value, onChange }) => {
  const { wild, ivs } = value;
  const [move2, move3, move4] = wild.moves;

  const handleWildChange = (species: string, level: string) => {
    onChange({ ...value, wild: { species, level, moves: wildSubMoves(species, Number(level)) } });
  };
  const handleMovesChange = (moves: [string, string, string]) => {
    onChange({ ...value, wild: { ...wild, moves } });
  };

  return (
    <form className="contents" onSubmit={(e) => e.preventDefault()}>
      <div className="order-first grid grid-cols-2 gap-x-4">
        <Field label="バージョン">
          <Select value={value.version} onChange={(version) => onChange({ ...value, version })}>
            <VersionOption value="ruby">ルビー</VersionOption>
            <VersionOption value="sapphire">サファイア</VersionOption>
            <VersionOption value="emerald">エメラルド</VersionOption>
            <VersionOption value="firered">ファイアレッド</VersionOption>
            <VersionOption value="leafgreen">リーフグリーン</VersionOption>
          </Select>
        </Field>
        <fieldset className="text-sm">
          <legend className="mb-1">親の性別</legend>
          <div className="flex gap-4 py-1">
            <label className="flex items-center gap-1">
              <input
                name="gender"
                type="radio"
                checked={value.trainerGender === 'male'}
                onChange={() => onChange({ ...value, trainerGender: 'male' })}
              />
              男
            </label>
            <label className="flex items-center gap-1">
              <input
                name="gender"
                type="radio"
                checked={value.trainerGender === 'female'}
                onChange={() => onChange({ ...value, trainerGender: 'female' })}
              />
              女
            </label>
          </div>
        </fieldset>
      </div>
      <div className="grid grid-cols-2 content-start gap-x-4 gap-y-3">
        <Field label="種族">
          <Select required value={wild.species} onChange={(species) => handleWildChange(species, wild.level)}>
            <option value="">選択してください</option>
            {[...SPECIES.keys()].map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="出会ったレベル">
          <input
            className="w-full h-8 rounded-sm border border-gray-500 px-2 user-invalid:border-red-600"
            type="number"
            required
            min={1}
            max={100}
            value={wild.level}
            onChange={(e) => handleWildChange(wild.species, e.target.value)}
          />
        </Field>
        <Field label="ボール">
          <Select value={value.ball} onChange={(ball) => onChange({ ...value, ball })}>
            <BallOption value="poke">モンスターボール</BallOption>
            <BallOption value="great">スーパーボール</BallOption>
            <BallOption value="ultra">ハイパーボール</BallOption>
            <BallOption value="master">マスターボール</BallOption>
            <BallOption value="luxury">ゴージャスボール</BallOption>
            <BallOption value="safari">サファリボール</BallOption>
            <BallOption value="dive">ダイブボール</BallOption>
            <BallOption value="timer">タイマーボール</BallOption>
            <BallOption value="nest">ネストボール</BallOption>
            <BallOption value="net">ネットボール</BallOption>
            <BallOption value="premier">プレミアボール</BallOption>
            <BallOption value="repeat">リピートボール</BallOption>
          </Select>
        </Field>
        <Field label="持ち物">
          <Select value={String(value.item)} onChange={(item) => onChange({ ...value, item: Number(item) })}>
            <option value="0">なし</option>
            {ITEM_POCKETS.map(({ name: pocket, items }) => (
              <optgroup key={pocket} label={pocket}>
                {items.map(([name, id]) => (
                  <option key={id} value={String(id)}>
                    {name}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 content-start gap-x-4 gap-y-3">
        <Field label="性格値">
          <input
            className="w-full h-8 rounded-sm border border-gray-500 px-2 user-invalid:border-red-600"
            required
            pattern="[0-9A-Fa-f]{1,8}"
            autoComplete="off"
            value={value.pid}
            onChange={(e) => onChange({ ...value, pid: e.target.value })}
          />
        </Field>
        <fieldset className="col-start-1 text-sm">
          <legend className="mb-1">個体値</legend>
          <div className="flex flex-col gap-2">
            <IvInput label="C" value={ivs.c} onChange={(c) => onChange({ ...value, ivs: { ...ivs, c } })} />
            <IvInput label="D" value={ivs.d} onChange={(d) => onChange({ ...value, ivs: { ...ivs, d } })} />
            <IvInput label="S" value={ivs.s} onChange={(s) => onChange({ ...value, ivs: { ...ivs, s } })} />
          </div>
        </fieldset>
        <fieldset className="col-start-2 row-span-2 row-start-1 text-sm">
          <legend className="mb-1">わざ</legend>
          <div className="flex flex-col gap-2">
            {/* わざ1は計算に使わないので常に「---」 */}
            <Select disabled aria-label="わざ1">
              <option value="">---</option>
            </Select>
            <Select aria-label="わざ2" value={move2} onChange={(move) => handleMovesChange([move, move3, move4])}>
              <option value="">なし</option>
              {MOVE_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
            <Select aria-label="わざ3" value={move3} onChange={(move) => handleMovesChange([move2, move, move4])}>
              <option value="">なし</option>
              {MOVE_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
            <Select aria-label="わざ4" value={move4} onChange={(move) => handleMovesChange([move2, move3, move])}>
              <option value="">なし</option>
              {MOVE_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
        </fieldset>
      </div>
    </form>
  );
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

type IvInputProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};
const IvInput: React.FC<IvInputProps> = ({ label, value, onChange }) => {
  return (
    <label className="flex items-center gap-1">
      <span className="w-3">{label}</span>
      <input
        className="min-w-0 flex-1 h-8 rounded-sm border border-gray-500 px-2 user-invalid:border-red-600"
        type="number"
        required
        min={0}
        max={31}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
};

type SelectProps<T extends string> = {
  value?: T;
  onChange?: (value: T) => void;
  required?: boolean;
  disabled?: boolean;
  'aria-label'?: string;
  children: React.ReactNode;
};
const Select = <T extends string>({ onChange, ...props }: SelectProps<T>) => {
  return (
    <select
      className="w-full h-8 rounded-sm border border-gray-500 px-1 user-invalid:border-red-600 disabled:opacity-50"
      onChange={(e) => onChange?.(e.target.value as T)}
      {...props}
    />
  );
};

type VersionOptionProps = {
  value: Version;
  children: React.ReactNode;
};
const VersionOption: React.FC<VersionOptionProps> = ({ value, children }) => {
  return <option value={value}>{children}</option>;
};

type BallOptionProps = {
  value: Ball;
  children: React.ReactNode;
};
const BallOption: React.FC<BallOptionProps> = ({ value, children }) => {
  return <option value={value}>{children}</option>;
};

const MOVE_NAMES = [...MOVES.keys()].sort((a, b) => a.localeCompare(b, 'ja'));
