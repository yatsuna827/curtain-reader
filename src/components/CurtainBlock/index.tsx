import type { State } from '../../App.tsx';
import { table } from '../../logic/noise.ts';

import { CopyButton } from './CopyButton';
import { CurtainViewer } from './CurtainViewer';
import { NoisePanel } from './NoisePanel';

type Props = {
  state: Extract<State, { kind: 'done' }>;
  onToggle: (r: number, c: number) => void;
};
export const CurtainBlock: React.FC<Props> = ({ state: { curtain, crop }, onToggle }) => {
  const handleCopy = () => {
    return table(curtain.noise)
      .map((row) => row.map((v) => (v ? '#' : '.')).join(''))
      .join('\n');
  };

  return (
    <section>
      {/* TODO: モバイルでもここだけ横スクロールにしたい、パネルは少し小さくする */}
      <div className="flex flex-wrap gap-6">
        <CurtainViewer crop={crop} curtain={curtain} />

        <div className="grid gap-2">
          <NoisePanel curtain={curtain} onToggle={onToggle} />
          <CopyButton onClick={handleCopy} />
        </div>
      </div>
    </section>
  );
};
