import { cn } from '../../lib/utils';
import { CheckIcon } from '@zhenbei/unilibs-icons';

export interface ColorSwatchPickerProps {
  value: string;
  colors: ReadonlyArray<string>;
  onChange: (color: string) => void;
  allowCustom?: boolean;
  className?: string;
}

function ColorSwatchPicker({ value, colors, onChange, allowCustom = true, className }: ColorSwatchPickerProps) {
  const normalized = value.toLowerCase();

  return (
    <div data-slot='color-swatch-picker' className={cn('flex flex-wrap items-center gap-2', className)}>
      {colors.map((hex) => {
        const active = hex.toLowerCase() === normalized;
        return (
          <button
            key={hex}
            type='button'
            aria-label={hex}
            aria-pressed={active}
            onClick={() => onChange(hex)}
            style={{ backgroundColor: hex }}
            className={cn(
              'inline-flex size-6 items-center justify-center rounded-full border border-border transition-transform outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active && 'scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-background',
            )}
          >
            {active ? <CheckIcon className='size-3.5 text-white drop-shadow-xs' /> : null}
          </button>
        );
      })}
      {allowCustom ? (
        <label className='inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground'>
          <input
            type='color'
            aria-label='自定义颜色'
            value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#3ecf8e'}
            onChange={(e) => onChange(e.target.value)}
            className='size-4 cursor-pointer border-0 bg-transparent p-0'
          />
          <span className='font-mono'>{value}</span>
        </label>
      ) : null}
    </div>
  );
}

export { ColorSwatchPicker };
