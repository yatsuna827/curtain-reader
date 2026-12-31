import { wrap } from 'comlink';
import { useRef, useState } from 'react';
import { AnalysisBlock } from './components/AnalysisBlock';
import { CurtainBlock } from './components/CurtainBlock';
import { DropZone } from './components/DropZone.tsx';
import { SidFinder } from './components/SidFinder.tsx';
import { encode, toImageData, type Curtain } from './logic/noise.ts';
import type { Read } from './worker.ts';

export type State =
  | { kind: 'idle' }
  | { kind: 'working' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; curtain: Curtain; crop: ImageData };

export const App: React.FC = () => {
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [codes, setCodes] = useState<string[]>([]);
  const [finderOpen, setFinderOpen] = useState(false);
  const worker = useRef<Worker>(null);

  const handleOpen = async (file: File) => {
    worker.current?.terminate();
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;

    setState({ kind: 'working' });
    try {
      const { noise, uncertain, crop } = await Promise.race([
        wrap<Read>(w)(file),
        new Promise<never>((_, reject) => {
          w.onerror = (e) => reject(new Error(e.message || '処理中にエラーが起きました'));
        }),
      ]);
      setState({
        kind: 'done',
        curtain: { noise: new Set(noise), uncertain: new Set(uncertain) },
        crop: toImageData(crop),
      });
    } catch (e) {
      setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    } finally {
      w.terminate();
    }
  };

  const handleToggle = (r: number, c: number) => {
    if (state.kind !== 'done') return;

    const code = encode(r, c);
    const next = new Set(state.curtain.noise);
    if (state.curtain.noise.has(code)) {
      next.delete(code);
    } else {
      next.add(code);
    }

    setState({
      ...state,
      curtain: { ...state.curtain, noise: next },
    });
  };

  const handleAddCode = (code: string) => {
    setCodes((prev) => (prev.includes(code) ? prev : [...prev, code]));
    setFinderOpen(true);
  };

  const handleRemoveCode = (code: string) => {
    setCodes((prev) => prev.filter((c) => c !== code));
  };

  return (
    <div className="min-h-screen" onDragOver={(e) => e.preventDefault()} onDrop={(e) => e.preventDefault()}>
      <main className="mx-auto flex size-full max-w-3xl min-w-0 flex-col gap-4 p-4">
        <h1 className="text-2xl font-bold">カーテンリーダー</h1>

        <DropZone onOpen={handleOpen} />

        {state.kind === 'working' && <WorkingMessage />}
        {state.kind === 'error' && <ErrorMessage error={state} />}
        {state.kind === 'done' && <CurtainBlock state={state} onToggle={handleToggle} />}

        <AnalysisBlock noise={state.kind === 'done' ? state.curtain.noise : null} onAddCode={handleAddCode} />
      </main>
      <SidFinder
        codes={codes}
        onAdd={handleAddCode}
        onRemove={handleRemoveCode}
        open={finderOpen}
        onToggle={setFinderOpen}
      />
    </div>
  );
};

const WorkingMessage: React.FC = () => {
  return (
    <div role="status">
      <p>読み取り中…</p>
    </div>
  );
};

type ErrorMessageProps = {
  error: Extract<State, { kind: 'error' }>;
};
const ErrorMessage: React.FC<ErrorMessageProps> = ({ error }) => {
  return (
    <p role="alert" className="text-red-700 dark:text-red-300">
      {error.message}
    </p>
  );
};
