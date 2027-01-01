import { cn } from 'cn';

import { decode, type Curtain } from '#/logic/noise';

type NoisePanelProps = {
  curtain: Curtain;
  onToggle: (r: number, c: number) => void;
};
export const NoisePanel: React.FC<NoisePanelProps> = ({ curtain: { noise, uncertain }, onToggle }) => {
  return (
    <figure className="max-w-full">
      <div className="grid h-78 w-max grid-rows-24 sm:h-84 grid-cols-[repeat(8,--spacing(4))] sm:grid-cols-[repeat(8,--spacing(5))] gap-px bg-gray-400 p-px">
        {Array.from({ length: 8 * 24 }).map((_, code) => {
          const [r, c] = decode(code);
          const black = noise.has(code);
          const u = uncertain.has(code);

          return (
            <button
              key={`${r}-${c}`}
              type="button"
              aria-pressed={black}
              aria-label={`${r + 1}行${c + 1}列 ${black ? '黒' : '透明'}${u ? ' 要確認' : ''}`}
              className={cn(
                'cursor-pointer bg-white focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-black aria-pressed:bg-orange-700',
                u && 'inset-ring-3 inset-ring-yellow-400',
              )}
              onClick={() => onToggle(r, c)}
            />
          );
        })}
      </div>
    </figure>
  );
};
