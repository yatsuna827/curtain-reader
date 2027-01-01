type Props = {
  onClick: () => void;
  onOpen: (file: File) => void;
};
export const DropZone: React.FC<Props> = ({ onClick, onOpen }) => {
  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;

    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    onOpen(e.dataTransfer.files[0]);
  };

  return (
    <div
      className="cursor-pointer rounded-lg border-2 border-dashed border-gray-500 text-gray-500 px-4 py-8 text-center focus:border-blue-500 hover:border-blue-500"
      onClick={onClick}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      画像を選択
    </div>
  );
};
