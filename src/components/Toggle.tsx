type Props = {
  checked: boolean;
  onChange: (value: boolean) => void;
  children?: React.ReactNode;
};
export const Toggle: React.FC<Props> = ({ checked, onChange, children }) => {
  return (
    <label className="flex cursor-pointer items-center gap-2 select-none">
      <input
        className="relative h-5 w-9 cursor-pointer appearance-none rounded-full bg-gray-500 before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white checked:bg-blue-700 checked:before:translate-x-4"
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {children}
    </label>
  );
};
