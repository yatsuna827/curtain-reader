import { useRef, useState } from 'react';
import { parseIndividual } from '../../logic/wild';

export type EasyInputValues = {
  species: string;
  level: string;
  pid: string;
  ivs: { c: string; d: string; s: string };
};

type Props = {
  onSubmit: (values: EasyInputValues) => void;
};
export const EasyInput: React.FC<Props> = ({ onSubmit }) => {
  const [renderDialog, { onOpen, onClose }] = useDialog();

  const handleSubmit: Props['onSubmit'] = (values) => {
    onSubmit(values);
    onClose();
  };

  return (
    <>
      <button
        type="button"
        className="cursor-pointer self-end justify-self-end rounded-sm border border-gray-500 px-3 py-1 hover:bg-gray-500/20"
        onClick={onOpen}
      >
        3genSearchから入力
      </button>
      {renderDialog(<DialogContent onSubmit={handleSubmit} onCancel={onClose} />)}
    </>
  );
};

const useDialog = () => {
  const ref = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const onOpen = () => {
    ref.current?.showModal();
    setIsOpen(true);
  };
  const onClose = () => {
    ref.current?.close();
  };

  const render = (children: React.ReactNode) => (
    <dialog
      ref={ref}
      closedby="any"
      className="m-auto w-full max-w-lg rounded-lg border border-gray-500 p-4 backdrop:bg-black/50"
      aria-label="3genSearchから入力"
      onClose={() => setIsOpen(false)}
    >
      {isOpen && children}
    </dialog>
  );

  return [render, { onOpen, onClose }] as const;
};

type DialogContentProps = {
  onSubmit: (values: EasyInputValues) => void;
  onCancel: () => void;
};
const DialogContent: React.FC<DialogContentProps> = ({ onSubmit, onCancel }) => {
  const [text, setText] = useState('');
  const [failed, setFailed] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    setFailed(false);
  };

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const values = parseIndividual(text);
    setFailed(!values);
    if (!values) return;

    onSubmit(values);
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <label className="flex flex-col items-start gap-1 text-sm">
        3genSearchからコピペ
        <input
          className="w-full h-8 rounded-sm border border-gray-500 px-2"
          placeholder="ゴニョニョ 36 2175576E なまいき 24 27 8 8 29 27"
          autoComplete="off"
          autoFocus
          value={text}
          onChange={handleChange}
        />
      </label>
      {failed && (
        <p role="alert" className="text-red-700 dark:text-red-300">
          形式が正しくありません
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" onClick={onCancel}>
          キャンセル
        </Button>
        <Button type="submit">反映</Button>
      </div>
    </form>
  );
};

const Button: React.FC<React.ComponentProps<'button'>> = (props) => {
  return (
    <button {...props} className="cursor-pointer rounded-sm border border-gray-500 px-3 py-1 hover:bg-gray-500/20" />
  );
};
