import { useState } from 'react';
import { DayPicker, type DateRange } from 'react-day-picker';
import { Button, Popover, PopoverContent, PopoverTrigger, cn } from '@zhenbei/unilibs-shadcn-ui';
import { CalendarIcon, CloseIcon } from '@zhenbei/unilibs-icons';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDate(d: Date, showTime: boolean): string {
  const datePart = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (!showTime) return datePart;
  return `${datePart} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatTimeInput(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function applyTimeString(base: Date, timeStr: string): Date {
  const [hStr = '0', mStr = '0'] = timeStr.split(':');
  const next = new Date(base.getTime());
  next.setHours(Number(hStr) || 0, Number(mStr) || 0, 0, 0);
  return next;
}

export interface DatePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  showTime?: boolean;
  disabledDate?: (date: Date) => boolean;
  placeholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
}

export function DatePicker({
  value,
  onChange,
  showTime = false,
  disabledDate,
  placeholder = '选择日期',
  clearable = true,
  disabled = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        render={
          <Button
            type='button'
            variant='outline'
            disabled={disabled}
            className={cn('w-full justify-between font-normal', !value && 'text-muted-foreground', className)}
          />
        }
      >
        <span className='inline-flex items-center gap-2 truncate'>
          <CalendarIcon className='size-3.5 shrink-0 text-muted-foreground' />
          <span>{value ? formatDate(value, showTime) : placeholder}</span>
        </span>
        {clearable && value && !disabled ? (
          <span
            role='button'
            tabIndex={0}
            aria-label='清空日期'
            onClick={(e) => {
              e.stopPropagation();
              onChange?.(null);
            }}
            className='inline-flex text-muted-foreground hover:text-foreground'
          >
            <CloseIcon className='size-3.5' />
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align='start' className='w-auto p-3'>
        <DayPicker
          mode='single'
          selected={value ?? undefined}
          disabled={disabledDate}
          onSelect={(day) => {
            if (!day) return;
            if (disabledDate?.(day)) return;
            const next = value && showTime ? applyTimeString(day, formatTimeInput(value)) : day;
            onChange?.(next);
            if (!showTime) setOpen(false);
          }}
        />
        {showTime ? (
          <div className='mt-2 flex items-center justify-between gap-2 border-t border-border pt-2'>
            <label className='text-xs text-muted-foreground' htmlFor='sp-single-time'>
              时间
            </label>
            <input
              id='sp-single-time'
              aria-label='时间'
              type='time'
              value={value ? formatTimeInput(value) : '00:00'}
              onChange={(e) => {
                const base = value ?? new Date();
                onChange?.(applyTimeString(base, e.target.value));
              }}
              className='h-7 rounded-md border border-input bg-transparent px-2 font-mono text-xs text-foreground outline-none focus:border-ring'
            />
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export function DateTimePicker(props: Omit<DatePickerProps, 'showTime'>) {
  return <DatePicker {...props} showTime />;
}

export interface DateTimeRangePickerProps {
  value?: [Date, Date] | null;
  onChange?: (range: [Date, Date] | null) => void;
  showTime?: boolean;
  disabledDate?: (date: Date) => boolean;
  placeholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
}

export function DateTimeRangePicker({
  value,
  onChange,
  showTime = false,
  disabledDate,
  placeholder = '选择时间范围',
  clearable = true,
  disabled = false,
  className,
}: DateTimeRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected: DateRange | undefined = value ? { from: value[0], to: value[1] } : undefined;
  const label = value ? `${formatDate(value[0], showTime)} ~ ${formatDate(value[1], showTime)}` : placeholder;

  const commitRange = (start: Date, end: Date) => {
    if (end.getTime() < start.getTime()) {
      setError('结束时间不能早于开始时间');
      return;
    }
    setError(null);
    onChange?.([start, end]);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setError(null);
      }}
    >
      <PopoverTrigger
        disabled={disabled}
        render={
          <Button
            type='button'
            variant='outline'
            disabled={disabled}
            className={cn('w-full justify-between font-normal', !value && 'text-muted-foreground', className)}
          />
        }
      >
        <span className='inline-flex items-center gap-2 truncate'>
          <CalendarIcon className='size-3.5 shrink-0 text-muted-foreground' />
          <span className={cn('truncate', value && 'tabular-nums')}>{label}</span>
        </span>
        {clearable && value && !disabled ? (
          <span
            role='button'
            tabIndex={0}
            aria-label='清空时间范围'
            onClick={(e) => {
              e.stopPropagation();
              onChange?.(null);
            }}
            className='inline-flex text-muted-foreground hover:text-foreground'
          >
            <CloseIcon className='size-3.5' />
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align='start' className='w-auto p-3'>
        <DayPicker
          mode='range'
          selected={selected}
          disabled={disabledDate}
          onSelect={(range) => {
            if (!range?.from || !range?.to) return;
            if (disabledDate?.(range.from) || disabledDate?.(range.to)) return;
            const nextStart = value && showTime ? applyTimeString(range.from, formatTimeInput(value[0])) : range.from;
            const nextEnd = value && showTime ? applyTimeString(range.to, formatTimeInput(value[1])) : range.to;
            commitRange(nextStart, nextEnd);
          }}
        />
        {showTime ? (
          <div className='mt-2 flex flex-col gap-2 border-t border-border pt-2'>
            <div className='flex items-center gap-3'>
              <label className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                <span>开始</span>
                <input
                  aria-label='开始时间'
                  type='time'
                  value={value ? formatTimeInput(value[0]) : '00:00'}
                  onChange={(e) => {
                    const startBase = value?.[0] ?? new Date();
                    const endBase = value?.[1] ?? startBase;
                    commitRange(applyTimeString(startBase, e.target.value), endBase);
                  }}
                  className='h-7 rounded-md border border-input bg-transparent px-2 font-mono text-xs text-foreground outline-none focus:border-ring'
                />
              </label>
              <label className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                <span>结束</span>
                <input
                  aria-label='结束时间'
                  type='time'
                  value={value ? formatTimeInput(value[1]) : '23:59'}
                  onChange={(e) => {
                    const startBase = value?.[0] ?? new Date();
                    const endBase = value?.[1] ?? startBase;
                    commitRange(startBase, applyTimeString(endBase, e.target.value));
                  }}
                  className='h-7 rounded-md border border-input bg-transparent px-2 font-mono text-xs text-foreground outline-none focus:border-ring'
                />
              </label>
            </div>
            {error ? (
              <p role='alert' className='text-xs text-destructive'>
                {error}
              </p>
            ) : null}
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
