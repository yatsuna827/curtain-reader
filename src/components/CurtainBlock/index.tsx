import { cn } from 'cn';
import { useRef, useState, useTransition } from 'react';

import { Button } from '#/components/Button';
import { Toggle } from '#/components/Toggle';
import { useWasmApi } from '#/hooks/useWasmApi';
import { table, toImageData, type Curtain } from '#/logic/noise';
import { isAbortError } from '#/utils/isAbortError';

import { CopyButton } from './CopyButton';
import { CurtainViewer } from './CurtainViewer';
import { DropZone } from './DropZone.tsx';
import { NoisePanel } from './NoisePanel';

type Data = { curtain: Curtain; crop: ImageData };

type Props = {
  data: Data | null;
  onLoad: (data: Data) => void;
  onToggle: (r: number, c: number) => void;
};
export const CurtainBlock: React.FC<Props> = ({ data, onLoad, onToggle }) => {
  const wasmApi = useWasmApi();

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  const handleOpen = async (file: File) => {
    startTransition(async () => {
      setError('');

      try {
        const { noise, uncertain, crop } = await wasmApi.read(file);

        const data = {
          curtain: { noise: new Set(noise), uncertain: new Set(uncertain) },
          crop: toImageData(crop),
        };

        onLoad(data);
      } catch (e) {
        if (!isAbortError(e)) {
          setError(e instanceof Error ? e.message : String(e));
        }
      }
    });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleOpen(file);
    }

    e.target.value = '';
  };

  return (
    <>
      <input
        ref={fileInputRef}
        className="sr-only"
        aria-label="画像を選択"
        type="file"
        accept="image/*"
        onChange={handleChange}
      />

      {data == null ? (
        <DropZone onClick={() => fileInputRef.current?.click()} onOpen={handleOpen} />
      ) : (
        <Loaded
          data={data}
          onToggle={onToggle}
          onDropFile={handleOpen}
          onOpenFile={() => {
            fileInputRef.current?.click();
          }}
        />
      )}

      <div className="flex w-full justify-end">
        {isPending ? (
          <p role="status">読み取り中…</p>
        ) : (
          error && (
            <p role="alert" className="text-red-700 dark:text-red-300">
              {error}
            </p>
          )
        )}
      </div>
    </>
  );
};

type LoadedProps = {
  data: Data;
  onToggle: (r: number, c: number) => void;
  onOpenFile: () => void;
  onDropFile: (file: File) => void;
};
const Loaded: React.FC<LoadedProps> = ({ data, onToggle, onOpenFile, onDropFile }) => {
  const [overlay, setOverlay] = useState(true);
  const handleCopy = () => {
    return table(data.curtain.noise)
      .map((row) => row.map((v) => (v ? '#' : '.')).join(''))
      .join('\n');
  };

  return (
    <section>
      <div className="flex gap-6 overflow-x-auto pb-2 *:shrink-0">
        <div className="grid justify-items-start gap-2">
          <NoisePanel curtain={data.curtain} onToggle={onToggle} />
          <CopyButton onClick={handleCopy} />
        </div>

        <div>
          <DropWrapper onDropFile={onDropFile}>
            <CurtainViewer overlay={overlay} crop={data.crop} curtain={data.curtain} />
          </DropWrapper>

          <div className="flex justify-between">
            <Toggle checked={overlay} onChange={setOverlay}>
              重ねて表示
            </Toggle>

            <Button size="sm" className="mt-2" onClick={onOpenFile}>
              画像を変更
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

type DropWrapperProps = {
  onDropFile: (file: File) => void;
  children: React.ReactNode;
};
const DropWrapper: React.FC<DropWrapperProps> = ({ onDropFile, children }) => {
  const [dragging, setDragging] = useState(false);
  const handleDragEnter = (e: React.DragEvent) => {
    setDragging(e.dataTransfer.types.includes('Files'));
  };
  const handleDragLeave = () => {
    setDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;

    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      onDropFile(file);
    }
  };

  return (
    <div className="relative w-fit">
      {children}
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-0 grid place-items-center bg-black/40 text-white',
          dragging ? 'opacity-100' : 'opacity-0',
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        画像を変更
      </div>
    </div>
  );
};
