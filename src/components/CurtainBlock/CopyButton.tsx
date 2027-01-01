import { useEffect, useState } from 'react';

type Props = {
  onClick: () => string;
};
export const CopyButton: React.FC<Props> = ({ onClick }) => {
  const [copied, setCopied] = useState('');
  const handleCopy = () => {
    const text = onClick();
    navigator.clipboard.writeText(text).then(
      () => setCopied('コピーしました'),
      () => setCopied('コピーできませんでした'),
    );
  };
  useEffect(() => {
    if (copied === '') return;

    const timeout = setTimeout(() => {
      setCopied('');
    }, 1000);

    return () => {
      clearTimeout(timeout);
    };
  }, [copied]);

  return (
    <button
      type="button"
      className="cursor-pointer rounded-sm border border-gray-500 px-3 py-1 text-sm hover:bg-gray-500/20"
      onClick={handleCopy}
    >
      {copied || 'テキストでコピー'}
    </button>
  );
};
