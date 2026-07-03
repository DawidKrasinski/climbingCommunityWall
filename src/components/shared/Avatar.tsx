import { initials as toInitials } from '@/lib/format';

interface AvatarProps {
  name: string;
  color: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizes = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-2xl rounded-2xl',
};

export function Avatar({ name, color, size = 'md' }: AvatarProps) {
  const rounded = size === 'xl' ? '' : 'rounded-full';
  return (
    <div
      className={`${sizes[size]} ${rounded} flex items-center justify-center font-bold text-white flex-shrink-0`}
      style={{ background: color }}
    >
      {toInitials(name)}
    </div>
  );
}
