import { table } from '../../logic/noise';
import { sidCode, type Individual } from '../../logic/sid';

type Props = {
  noise: Set<number>;
  individual: Individual;
  onAddCode: (code: string) => void;
};
export const ResultBlock: React.FC<Props> = ({ noise, individual, onAddCode }) => {
  const code = sidCode(table(noise), individual);

  return code ? (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div>
        <span className="select-none mr-1">コード</span>
        <output className="ml-2 font-mono text-xl">{code}</output>
      </div>
      <button
        type="button"
        className="cursor-pointer rounded-sm border border-gray-500 px-3 py-1 hover:bg-gray-500/20"
        onClick={() => onAddCode(code)}
      >
        追加
      </button>
    </div>
  ) : (
    <p role="alert" className="text-red-700 dark:text-red-300">
      模様と入力が矛盾しています。読み取り結果と入力を確認してください
    </p>
  );
};
