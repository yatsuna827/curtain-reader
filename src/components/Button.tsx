import { cn } from 'cn';

const variants = {
  outline: 'border-gray-500 hover:bg-gray-500/20',
  primary: 'border-blue-700 bg-blue-700 text-white hover:border-blue-800 hover:bg-blue-800',
  danger: 'border-red-600 text-red-700 hover:bg-red-500/20 dark:text-red-300',
};

const sizes = {
  xs: 'px-2 text-sm',
  sm: 'px-3 py-1 text-sm',
  md: 'px-3 py-1',
};

type Props = React.ComponentProps<'button'> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};
export const Button: React.FC<Props> = ({ variant = 'outline', size = 'md', className, ...props }) => {
  return (
    <button
      type="button"
      className={cn('cursor-pointer rounded-sm border', variants[variant], sizes[size], className)}
      {...props}
    />
  );
};
