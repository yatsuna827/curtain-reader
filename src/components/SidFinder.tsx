import { useState } from 'react';
import { candidateDigits, parseCode } from '../logic/sid.ts';

type Props = {
  codes: string[];
  onAdd: (code: string) => void;
  onRemove: (code: string) => void;
  open: boolean;
  onToggle: (open: boolean) => void;
};
export const SidFinder: React.FC<Props> = ({ codes, onAdd, onRemove, open, onToggle }) => {
  return (
    <details
      open={open}
      onToggle={(e) => onToggle(e.currentTarget.open)}
      className="absolute top-0 right-0 z-10 max-w-full border-gray-500 p-4 open:fixed open:bottom-0 open:w-96 open:overflow-y-auto open:border-l open:bg-[Canvas] min-[66rem]:fixed"
    >
      <summary className="cursor-pointer font-bold">裏IDを特定</summary>
      <div className="mt-4 flex flex-col gap-4">
        <CodeForm onSubmit={onAdd} />
        <ul aria-label="コード一覧" className="flex flex-col gap-1">
          {codes.map((code) => (
            <li key={code} className="flex items-center justify-between gap-2">
              <span className="font-mono">{code}</span>
              <button
                type="button"
                className="cursor-pointer rounded-sm border border-gray-500 px-2 text-sm hover:bg-gray-500/20"
                aria-label={`${code}を削除`}
                onClick={() => onRemove(code)}
              >
                削除
              </button>
            </li>
          ))}
        </ul>
        <FinderResult codes={codes} />
      </div>
    </details>
  );
};

type CodeFormProps = {
  onSubmit: (code: string) => void;
};
const CodeForm: React.FC<CodeFormProps> = ({ onSubmit }) => {
  const [text, setText] = useState('');
  const [failed, setFailed] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    setFailed(false);
  };

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const code = parseCode(text);
    setFailed(!code);
    if (!code) return;

    onSubmit(code);
    setText('');
  };

  return (
    <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
      <div className="flex items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
          コード
          <input
            className="h-8 w-full rounded-sm border border-gray-500 px-2 font-mono"
            autoComplete="off"
            spellCheck={false}
            value={text}
            onChange={handleChange}
          />
        </label>
        <button
          type="submit"
          className="h-8 cursor-pointer rounded-sm border border-gray-500 px-3 hover:bg-gray-500/20"
        >
          追加
        </button>
      </div>
      {failed && (
        <p role="alert" className="text-red-700 dark:text-red-300">
          形式が正しくありません
        </p>
      )}
    </form>
  );
};

type FinderResultProps = {
  codes: string[];
};
const FinderResult: React.FC<FinderResultProps> = ({ codes }) => {
  if (codes.length === 0) return null;

  const digits = candidateDigits(codes);
  const count = digits.reduce((product, candidates) => product * candidates.length, 1);
  if (count === 0) {
    return (
      <p role="alert" className="text-red-700 dark:text-red-300">
        すべてのコードに当てはまる裏IDがありません
      </p>
    );
  }
  if (count === 1) {
    const hex = digits.map(([v]) => toHex(v)).join('');
    return (
      <p>
        裏ID{' '}
        <output className="ml-2 font-mono text-xl">
          {String(parseInt(hex, 16)).padStart(5, '0')} (0x{hex})
        </output>
      </p>
    );
  }

  return (
    <div>
      <p>候補</p>
      <ol aria-label="候補" className="font-mono">
        {digits.map((candidates, i) => (
          <li key={i}>
            {i + 1}桁目: {candidates.map(toHex).join(' ')}
          </li>
        ))}
      </ol>
    </div>
  );
};

const toHex = (v: number) => v.toString(16).toUpperCase();
