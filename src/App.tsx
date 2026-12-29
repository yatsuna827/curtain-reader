import { wrap } from 'comlink';
import { useEffect, useRef, useState } from 'react';
import { COLUMNS, CROP, LEFT, RIGHT, TOP, type Image } from './noise.ts';
import { SidFinder } from './SidFinder.tsx';
import { SidPanel } from './SidPanel.tsx';
import type { Read } from './worker.ts';

type State =
  | { kind: 'idle' }
  | { kind: 'working' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; noise: boolean[][]; uncertain: boolean[][]; crop: ImageData };

export const App = () => {
  const [state, setState] = useState<State>({ kind: 'idle' });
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
      setState({ kind: 'done', noise, uncertain, crop: toImageData(crop) });
    } catch (e) {
      setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    } finally {
      w.terminate();
    }
  };

  const handleToggle = (r: number, c: number) => {
    if (state.kind !== 'done') return;

    setState({
      ...state,
      noise: state.noise.map((row, i) => (i === r ? row.map((v, j) => (j === c ? !v : v)) : row)),
    });
  };

  return (
    <div className="min-h-screen" onDragOver={(e) => e.preventDefault()} onDrop={(e) => e.preventDefault()}>
      <main className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4 p-4">
        <h1 className="text-2xl font-bold">カーテンリーダー</h1>

        <DropZone onOpen={handleOpen} />

        {state.kind === 'working' && <WorkingMessage />}
        {state.kind === 'error' && <ErrorMessage error={state} />}
        {state.kind === 'done' && <Editor state={state} onToggle={handleToggle} />}

        <SidPanel noise={state.kind === 'done' ? state.noise : null} />
      </main>
      <SidFinder />
    </div>
  );
};

type DropZoneProps = {
  onOpen: (file: File) => void;
};
const DropZone: React.FC<DropZoneProps> = ({ onOpen }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onOpen(file);
    }

    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    onOpen(e.dataTransfer.files[0]);
  };

  return (
    <label
      className="cursor-pointer rounded-lg border-2 border-dashed border-gray-500 text-gray-500 px-4 py-8 text-center focus-within:border-blue-500 hover:border-blue-500"
      onDrop={handleDrop}
    >
      <input className="sr-only" type="file" accept="image/*" onChange={handleChange} />
      画像を選択
    </label>
  );
};

type EditorProps = {
  state: Extract<State, { kind: 'done' }>;
  onToggle: (r: number, c: number) => void;
};
const Editor: React.FC<EditorProps> = ({ state: { noise, uncertain, crop }, onToggle }) => {
  const [overlay, setOverlay] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvas.current) return;

    const context = canvas.current.getContext('2d')!;

    context.putImageData(crop, 0, 0);

    if (overlay) {
      const { scale } = CROP;
      noise.forEach((row, r) => {
        row.forEach((v, c) => {
          for (const x of [LEFT + c, RIGHT + COLUMNS - 1 - c]) {
            const px = (x - CROP.x) * scale;
            const py = (TOP + r - CROP.y) * scale;
            context.fillStyle = v ? '#c85a00' : '#0050ff';
            context.fillRect(px + scale / 2 - 2, py + scale / 2 - 2, 4, 4);
            if (uncertain[r][c]) {
              context.strokeStyle = '#ffd000';
              context.lineWidth = 2;
              context.strokeRect(px + 1, py + 1, scale - 2, scale - 2);
            }
          }
        });
      });
    }
  }, [crop, noise, uncertain, overlay]);

  const [copied, setCopied] = useState('');
  const handleCopy = () => {
    const text = noise.map((row) => row.map((v) => (v ? '#' : '.')).join('')).join('\n');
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
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-6">
        <figure className="max-w-full">
          <canvas
            className="h-auto max-w-full"
            ref={canvas}
            width={crop.width}
            height={crop.height}
            role="img"
            aria-label="補正した窓の写真"
          />
          <figcaption>
            <label className="select-none cursor-pointer">
              <input
                className="mr-1"
                type="checkbox"
                checked={overlay}
                onChange={(e) => setOverlay(e.target.checked)}
              />
              重ねて表示
            </label>
          </figcaption>
        </figure>
        <figure className="max-w-full">
          <div className="grid w-max grid-cols-[repeat(8,--spacing(5))] gap-px bg-gray-400 p-px">
            {noise.map((row, r) =>
              row.map((v, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  aria-pressed={v}
                  className={`h-3.5 cursor-pointer bg-white focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-black aria-pressed:bg-orange-700 ${uncertain[r][c] ? 'inset-ring-3 inset-ring-yellow-400' : ''}`}
                  aria-label={`${r + 1}行${c + 1}列 ${v ? '黒' : '透明'}${uncertain[r][c] ? ' 要確認' : ''}`}
                  onClick={() => onToggle(r, c)}
                />
              )),
            )}
          </div>
        </figure>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="cursor-pointer rounded-sm border border-gray-500 px-3 py-1 hover:bg-gray-500/20"
          onClick={handleCopy}
        >
          {copied || 'テキストをコピー'}
        </button>
      </div>
    </section>
  );
};

const toImageData = ({ width, height, data }: Image): ImageData => {
  const image = new ImageData(width, height);
  for (let i = 0; i < width * height; i++) image.data.set([data[i * 3], data[i * 3 + 1], data[i * 3 + 2], 255], i * 4);
  return image;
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
