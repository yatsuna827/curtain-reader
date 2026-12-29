import { useState } from 'react';
import { candidateDigits, parseCodes } from './sid.ts';

export const SidFinder: React.FC = () => {
  const [text, setText] = useState('');

  return (
    <details className="absolute top-0 right-0 z-10 max-w-full border-gray-500 p-4 open:fixed open:bottom-0 open:w-96 open:overflow-y-auto open:border-l open:bg-[Canvas] min-[66rem]:fixed">
      <summary className="cursor-pointer font-bold">裏IDを特定</summary>
      <div className="mt-4 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          コード
          <textarea
            className="w-full rounded-sm border border-gray-500 px-2 py-1 font-mono"
            rows={10}
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <FinderResult text={text} />
      </div>
    </details>
  );
};

type FinderResultProps = {
  text: string;
};
const FinderResult: React.FC<FinderResultProps> = ({ text }) => {
  const { codes, invalidLines } = parseCodes(text);
  if (invalidLines.length > 0) {
    return (
      <p role="alert" className="text-red-700 dark:text-red-300">
        {invalidLines.join(', ')}行目を読み取れません
      </p>
    );
  }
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
      <ol className="font-mono">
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
