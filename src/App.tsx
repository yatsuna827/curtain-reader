import { useState } from 'react';

import { AnalysisBlock } from './components/AnalysisBlock';
import { CurtainBlock } from './components/CurtainBlock';
import { SidFinder } from './components/SidFinder';
import { encode, type Curtain } from './logic/noise';

type Data = { curtain: Curtain; crop: ImageData };

export const App: React.FC = () => {
  const [data, setData] = useState<Data | null>(null);
  const handleToggle = (r: number, c: number) => {
    if (!data) return;

    const code = encode(r, c);
    const next = new Set(data.curtain.noise);
    if (data.curtain.noise.has(code)) {
      next.delete(code);
    } else {
      next.add(code);
    }

    setData({
      ...data,
      curtain: { ...data.curtain, noise: next },
    });
  };

  const [finderOpen, setFinderOpen] = useState(false);

  const [codes, setCodes] = useState<string[]>([]);
  const handleAddCode = (code: string) => {
    setCodes((prev) => (prev.includes(code) ? prev : [...prev, code]));
    setFinderOpen(true);
  };
  const handleRemoveCode = (code: string) => {
    setCodes((prev) => prev.filter((c) => c !== code));
  };

  return (
    <div
      className="min-h-screen"
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'none';
      }}
      onDrop={(e) => e.preventDefault()}
    >
      <header className="mx-auto max-w-3xl px-4 pt-4">
        <h1 className="text-2xl font-bold">カーテンリーダー</h1>
        <SidFinder
          codes={codes}
          onAdd={handleAddCode}
          onRemove={handleRemoveCode}
          open={finderOpen}
          onToggle={setFinderOpen}
        />
      </header>
      <main className="mx-auto flex size-full max-w-3xl min-w-0 flex-col gap-4 p-4">
        <CurtainBlock data={data} onLoad={setData} onToggle={handleToggle} />

        <AnalysisBlock noise={data ? data.curtain.noise : null} onAddCode={handleAddCode} />
      </main>
    </div>
  );
};
