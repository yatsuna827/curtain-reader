import { useEffect, useState } from 'react';

import { Button } from '#/components/Button';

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
    <Button size="sm" onClick={handleCopy}>
      {copied || 'テキストでコピー'}
    </Button>
  );
};
