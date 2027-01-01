import { Accordion as AccordionPrimitive } from '@base-ui/react/accordion';
import { cn } from '../../lib/utils';
import { DownIcon } from '@zhenbei/unilibs-icons';

function Accordion({ className, ...props }: AccordionPrimitive.Root.Props) {
  return <AccordionPrimitive.Root data-slot='accordion' className={cn('flex flex-col divide-y divide-border rounded-lg border border-border', className)} {...props} />;
}

function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return <AccordionPrimitive.Item data-slot='accordion-item' className={cn('flex flex-col', className)} {...props} />;
}

function AccordionTrigger({ className, children, ...props }: AccordionPrimitive.Trigger.Props) {
  return (
    <AccordionPrimitive.Header className='flex'>
      <AccordionPrimitive.Trigger
        data-slot='accordion-trigger'
        className={cn(
          'flex flex-1 items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-muted/50 [&[data-panel-open]>svg]:rotate-180',
          className,
        )}
        {...props}
      >
        <span>{children}</span>
        <DownIcon className='size-4 shrink-0 text-muted-foreground transition-transform duration-150' />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({ className, children, ...props }: AccordionPrimitive.Panel.Props) {
  return (
    <AccordionPrimitive.Panel data-slot='accordion-content' className={cn('px-4 pb-3 text-sm text-muted-foreground', className)} {...props}>
      {children}
    </AccordionPrimitive.Panel>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
