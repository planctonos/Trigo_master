import { ArrowDown, ArrowLeft } from 'lucide-react';

interface UnlockPointerProps {
  direction?: 'down' | 'left';
  label?: string;
}

export function UnlockPointer({ direction = 'down', label = 'Nouveau !' }: UnlockPointerProps) {
  if (direction === 'left') {
    return (
      <span className="pointer-events-none inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md animate-pulse">
        <ArrowLeft className="h-3.5 w-3.5 animate-bounce" />
        {label}
      </span>
    );
  }

  return (
    <div className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
      <span className="whitespace-nowrap rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md animate-pulse">
        {label}
      </span>
      <ArrowDown className="h-4 w-4 text-emerald-500 drop-shadow-xs animate-bounce -mt-0.5" />
    </div>
  );
}