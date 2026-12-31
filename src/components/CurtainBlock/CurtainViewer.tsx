import { useEffect, useRef, useState } from 'react';
import { COLUMNS, CROP, encode, LEFT, RIGHT, TOP, type Curtain } from '../../logic/noise.ts';

type Props = {
  curtain: Curtain;
  crop: ImageData;
};
export const CurtainViewer: React.FC<Props> = ({ curtain: { noise, uncertain }, crop }) => {
  const [overlay, setOverlay] = useState(true);

  // FIXME: useEffectをcomputedのように使っている…！！！！！！！
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvasRef.current) return;

    const context = canvasRef.current.getContext('2d')!;

    context.putImageData(crop, 0, 0);

    if (overlay) {
      const { scale } = CROP;
      for (let r = 0; r < 24; r++) {
        for (let c = 0; c < 8; c++) {
          const code = encode(r, c);

          for (const x of [LEFT + c, RIGHT + COLUMNS - 1 - c]) {
            const px = (x - CROP.x) * scale;
            const py = (TOP + r - CROP.y) * scale;
            context.fillStyle = noise.has(code) ? '#c85a00' : '#0050ff';
            context.fillRect(px + scale / 2 - 2, py + scale / 2 - 2, 4, 4);
            if (uncertain.has(code)) {
              context.strokeStyle = '#ffd000';
              context.lineWidth = 2;
              context.strokeRect(px + 1, py + 1, scale - 2, scale - 2);
            }
          }
        }
      }
    }
  }, [crop, noise, uncertain, overlay]);

  return (
    <figure className="max-w-full">
      <canvas
        ref={canvasRef}
        className="h-auto max-w-full"
        width={crop.width}
        height={crop.height}
        role="img"
        aria-label="補正した窓の写真"
      />
      <figcaption>
        {/* これはキャプションではなくないか？？？ */}
        <label className="select-none cursor-pointer">
          <input className="mr-1" type="checkbox" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} />
          重ねて表示
        </label>
      </figcaption>
    </figure>
  );
};
