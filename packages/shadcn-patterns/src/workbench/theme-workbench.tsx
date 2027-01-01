import { useState, type ReactNode } from 'react';
import { Badge, Button, Input, StatusDot, Textarea, cn } from '@zhenbei/unilibs-shadcn-ui';
import { PageSection } from '../patterns/page-section';
import type { ShadcnThemeContextValue } from '../themes';
import { AppearanceControls } from './appearance-controls';

export interface ThemeWorkbenchProps {
  theme: ShadcnThemeContextValue;
  preview?: ReactNode;
  className?: string;
}

export function ThemeWorkbench({ theme, preview, className }: ThemeWorkbenchProps) {
  const exportedJson = theme.exportSettingsJson();
  const [draft, setDraft] = useState<string | undefined>(undefined);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);

  const handleImport = () => {
    const res = theme.importSettingsJson(draft ?? exportedJson);
    if (res.ok) {
      setImportError(null);
      setImportSuccess(true);
      setDraft(undefined);
      window.setTimeout(() => setImportSuccess(false), 2000);
    } else {
      setImportSuccess(false);
      setImportError(res.error);
    }
  };

  return (
    <div data-slot='theme-workbench' className={cn('grid grid-cols-1 gap-6 lg:grid-cols-12', className)}>
      <div className='lg:col-span-7'>
        <PageSection
          title='主题与布局配置'
          description='所有更改立即生效并保存在本地浏览器'
          actions={
            <Button type='button' variant='outline' size='xs' onClick={theme.resetSettings}>
              恢复全部默认
            </Button>
          }
        >
          <AppearanceControls theme={theme} />
        </PageSection>
      </div>

      <div className='space-y-6 lg:col-span-5'>
        <div className='space-y-6 lg:sticky lg:top-6'>
          <PageSection title='实时预览' description={`当前主题包：${theme.activePack.name}`}>
            {preview ?? (
              <div className='space-y-4'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Button type='button' variant='default' size='sm'>
                    新建策略
                  </Button>
                  <Button type='button' variant='outline' size='sm'>
                    取消
                  </Button>
                  <Button type='button' variant='destructive' size='sm'>
                    删除
                  </Button>
                </div>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge variant='default'>Active</Badge>
                  <Badge variant='secondary'>Production</Badge>
                  <Badge variant='outline'>RLS Enabled</Badge>
                  <StatusDot status='success' label='运行正常' />
                </div>
                <Input aria-label='预览输入框' placeholder='筛选表名或策略...' />
              </div>
            )}
          </PageSection>

          <PageSection title='JSON 导入 / 导出' description='支持迁移旧版配置，自动修正已移除字段'>
            <div className='space-y-3'>
              <Textarea
                aria-label='主题配置 JSON'
                rows={8}
                spellCheck={false}
                className='font-mono text-xs'
                value={draft ?? exportedJson}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setImportError(null);
                  setImportSuccess(false);
                }}
              />
              {importError ? (
                <p role='alert' className='text-xs text-destructive'>
                  {importError}
                </p>
              ) : null}
              {importSuccess ? (
                <p role='status' className='text-xs text-primary'>
                  配置已导入并应用。
                </p>
              ) : null}
              <div className='flex flex-wrap items-center gap-2'>
                <Button type='button' variant='default' size='sm' onClick={handleImport}>
                  导入配置
                </Button>
                <a
                  href={`data:application/json;charset=utf-8,${encodeURIComponent(exportedJson)}`}
                  download='console-theme-settings.json'
                  className='inline-flex h-8 items-center justify-center rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent'
                >
                  导出 JSON
                </a>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={() => {
                    setDraft(undefined);
                    setImportError(null);
                    setImportSuccess(false);
                    theme.resetSettings();
                  }}
                >
                  重置
                </Button>
              </div>
            </div>
          </PageSection>
        </div>
      </div>
    </div>
  );
}
