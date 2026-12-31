type Props = {
  onOpen: (file: File) => void;
};
export const DropZone: React.FC<Props> = ({ onOpen }) => {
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
