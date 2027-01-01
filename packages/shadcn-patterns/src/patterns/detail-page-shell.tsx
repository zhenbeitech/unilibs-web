import { useCallback, useState, type ReactNode } from 'react';
import { BackIcon } from '@zhenbei/unilibs-icons';
import { Button, Tabs, TabsContent, TabsList, TabsTrigger, cn } from '@zhenbei/unilibs-shadcn-ui';
import { PageContainer, type PageContainerMaxWidth } from './page-container';

export interface DetailPageTab {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
  content: ReactNode;
}

export interface DetailPageShellProps {
  title: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  breadcrumb?: ReactNode;
  backLabel?: string;
  onBack?: () => void;
  actions?: ReactNode;
  summary?: ReactNode;
  tabs?: ReadonlyArray<DetailPageTab>;
  activeTab?: string;
  defaultTab?: string;
  onTabChange?: (key: string) => void;
  children?: ReactNode;
  maxWidth?: PageContainerMaxWidth;
  className?: string;
}

export function useDetailPageNavigation(options?: {
  fallbackPath?: string;
  navigate?: (path: string) => void;
}) {
  const goBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
      return;
    }
    if (options?.navigate && options.fallbackPath) {
      options.navigate(options.fallbackPath);
    }
  }, [options]);

  return { goBack };
}

export function DetailPageShell({
  title,
  subtitle,
  badge,
  breadcrumb,
  backLabel = '返回',
  onBack,
  actions,
  summary,
  tabs,
  activeTab,
  defaultTab,
  onTabChange,
  children,
  maxWidth = 'default',
  className,
}: DetailPageShellProps) {
  const firstKey = tabs?.[0]?.key ?? '';
  const [internalTab, setInternalTab] = useState(defaultTab ?? firstKey);
  const currentTab = activeTab ?? internalTab;

  const handleTabChange = (next: string) => {
    if (activeTab === undefined) setInternalTab(next);
    onTabChange?.(next);
  };

  return (
    <PageContainer maxWidth={maxWidth} className={className} data-slot='detail-page-shell'>
      <div className='space-y-3'>
        <div className='flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
          {onBack ? (
            <Button
              type='button'
              variant='ghost'
              size='xs'
              onClick={onBack}
              className='-ml-2 h-7 px-2 text-muted-foreground hover:text-foreground'
            >
              <BackIcon className='size-3.5' />
              {backLabel}
            </Button>
          ) : null}
          {breadcrumb}
        </div>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div className='min-w-0 flex-1 space-y-1'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <h1 className='text-2xl font-medium tracking-tight text-foreground leading-tight'>{title}</h1>
              {badge}
            </div>
            {subtitle ? <p className='text-sm text-muted-foreground'>{subtitle}</p> : null}
          </div>
          {actions ? <div className='flex shrink-0 flex-wrap items-center gap-2'>{actions}</div> : null}
        </div>
        {summary}
      </div>

      {tabs && tabs.length > 0 ? (
        <Tabs value={currentTab} onValueChange={handleTabChange} className='w-full'>
          <TabsList variant='line' className='w-full justify-start border-b border-border rounded-none pb-0 gap-4'>
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.key}
                value={tab.key}
                disabled={tab.disabled}
                className={cn('gap-1.5 rounded-none pb-2.5 text-sm')}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge}
              </TabsTrigger>
            ))}
          </TabsList>
          {tabs.map((tab) => (
            <TabsContent key={tab.key} value={tab.key} className='mt-5 space-y-5'>
              {tab.content}
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        children
      )}
    </PageContainer>
  );
}
