// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  Breadcrumb,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  ColorSwatchPicker,
  Combobox,
  CopyableText,
  Descriptions,
  EmptyState,
  Input,
  NumberField,
  Pagination,
  PasswordInput,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  ResultState,
  SearchInput,
  SegmentedControl,
  Spinner,
  StatusDot,
  Steps,
  Textarea,
  Timeline,
} from '../../index';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(cleanup);

describe('@zhenbei/unilibs-shadcn-ui lean Base UI primitives (Task 1)', () => {
  it('keeps shadcn-ui lean with zero antd or heavy console dependencies (RF5)', () => {
    const pkg = JSON.parse(readFileSync(resolve(HERE, '../../../package.json'), 'utf8'));
    const allDeps = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies });
    for (const forbidden of ['antd', '@ant-design/icons', 'react-hook-form', '@tanstack/react-table', '@tanstack/react-virtual', 'react-day-picker', 'cmdk']) {
      expect(allDeps).not.toContain(forbidden);
    }
  });

  it('preserves canonical Button default CTA semantics and supports loading state', () => {
    const onClick = vi.fn();
    render(
      <>
        <Button onClick={onClick}>提交</Button>
        <Button variant='outline'>取消</Button>
        <Button loading onClick={onClick}>
          保存中
        </Button>
      </>,
    );

    const submit = screen.getByRole('button', { name: '提交' });
    expect(submit.className).toContain('bg-primary');
    fireEvent.click(submit);
    expect(onClick).toHaveBeenCalledTimes(1);

    const cancel = screen.getByRole('button', { name: '取消' });
    expect(cancel.className).toContain('border-border');

    const loadingBtn = screen.getByRole('button', { name: '保存中' }) as HTMLButtonElement;
    expect(loadingBtn.disabled).toBe(true);
    expect(loadingBtn.querySelector('[data-slot="spinner"]')).toBeTruthy();
    fireEvent.click(loadingBtn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports single and multiple Combobox search/selection', () => {
    const onChange = vi.fn();
    const options = [
      { value: 'admin', label: '管理员' },
      { value: 'editor', label: '编辑者' },
      { value: 'viewer', label: '只读成员' },
    ];
    render(<Combobox options={options} value={['admin']} multiple onChange={onChange} placeholder='选择角色' />);

    fireEvent.click(screen.getByRole('combobox'));
    const search = screen.getByPlaceholderText('搜索选项...');
    fireEvent.change(search, { target: { value: '编辑' } });
    expect(screen.queryByText('只读成员')).toBeNull();
    fireEvent.click(screen.getByText('编辑者'));
    expect(onChange).toHaveBeenCalledWith(['admin', 'editor']);
  });

  it('renders NumberField, PasswordInput, SearchInput, Textarea, RadioGroup, Popover, Collapsible, Accordion', () => {
    const onNumber = vi.fn();
    const onRadio = vi.fn();
    const onSearch = vi.fn();

    render(
      <>
        <NumberField value={5} min={1} max={10} onValueChange={onNumber} aria-label='数量' />
        <PasswordInput aria-label='密码' defaultValue='secret' />
        <SearchInput value='abc' onChange={onSearch} placeholder='搜索...' />
        <Textarea aria-label='备注' defaultValue='hello' />
        <RadioGroup value='a' onValueChange={onRadio}>
          <RadioGroupItem value='a'>选项 A</RadioGroupItem>
          <RadioGroupItem value='b'>选项 B</RadioGroupItem>
        </RadioGroup>
        <Popover>
          <PopoverTrigger render={<Button variant='outline'>打开气泡</Button>} />
          <PopoverContent>气泡正文</PopoverContent>
        </Popover>
        <Collapsible defaultOpen={false}>
          <CollapsibleTrigger>展开详情</CollapsibleTrigger>
          <CollapsibleContent>折叠内容</CollapsibleContent>
        </Collapsible>
        <Accordion defaultValue={['item-1']}>
          <AccordionItem value='item-1'>
            <AccordionTrigger>第一项</AccordionTrigger>
            <AccordionContent>手风琴正文</AccordionContent>
          </AccordionItem>
        </Accordion>
      </>,
    );

    const pwd = screen.getByLabelText('密码') as HTMLInputElement;
    expect(pwd.type).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: '显示密码' }));
    expect(pwd.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: '清空搜索' }));
    expect(onSearch).toHaveBeenCalledWith('');

    fireEvent.click(screen.getByRole('radio', { name: '选项 B' }));
    expect(onRadio).toHaveBeenCalledWith('b');

    fireEvent.click(screen.getByRole('button', { name: '打开气泡' }));
    expect(screen.getByText('气泡正文')).toBeTruthy();

    expect(screen.queryByText('折叠内容')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '展开详情' }));
    expect(screen.getByText('折叠内容')).toBeTruthy();

    expect(screen.getByText('手风琴正文')).toBeTruthy();
  });

  it('renders Pagination, SegmentedControl, Breadcrumb, Descriptions, EmptyState, ResultState, Steps, Timeline, ColorSwatchPicker, CopyableText, StatusDot, Spinner', () => {
    const onPageChange = vi.fn();
    const onSegChange = vi.fn();
    const onColorChange = vi.fn();

    render(
      <>
        <Pagination page={2} pageSize={20} total={95} onChange={onPageChange} />
        <SegmentedControl
          value='table'
          onChange={onSegChange}
          options={[
            { value: 'card', label: '卡片' },
            { value: 'table', label: '表格' },
          ]}
        />
        <Breadcrumb items={[{ label: '首页', href: '/' }, { label: '用户管理' }]} />
        <Descriptions items={[{ label: '租户', value: 'Default Org' }]} />
        <EmptyState title='暂无数据' description='点击右上角新建' />
        <ResultState status='success' title='操作成功' />
        <Steps current={1} items={[{ title: '基础信息' }, { title: '权限配置' }]} />
        <Timeline items={[{ title: '已创建', time: '2027-01-01' }]} />
        <ColorSwatchPicker value='#3ecf8e' colors={['#3ecf8e', '#6c47ff']} onChange={onColorChange} />
        <CopyableText value='usr_123456' />
        <StatusDot status='success' label='在线' />
        <Spinner size='sm' />
      </>,
    );

    fireEvent.click(screen.getByRole('button', { name: '下一页' }));
    expect(onPageChange).toHaveBeenCalledWith(3, 20);

    fireEvent.click(screen.getByRole('radio', { name: '卡片' }));
    expect(onSegChange).toHaveBeenCalledWith('card');

    fireEvent.click(screen.getByRole('button', { name: '#6c47ff' }));
    expect(onColorChange).toHaveBeenCalledWith('#6c47ff');

    expect(screen.getByText('Default Org')).toBeTruthy();
    expect(screen.getByText('暂无数据')).toBeTruthy();
    expect(screen.getByText('操作成功')).toBeTruthy();
    expect(screen.getByText('权限配置')).toBeTruthy();
    expect(screen.getByText('usr_123456')).toBeTruthy();
    expect(screen.getByText('在线')).toBeTruthy();
  });

  it('uses consistent text-sm on Input/Textarea and aligns SegmentedControl heights to h-8 / h-7', () => {
    const { container } = render(
      <>
        <Button>默认按钮</Button>
        <Button size='sm'>小按钮</Button>
        <Input aria-label='输入框' />
        <Textarea aria-label='多行框' />
        <SegmentedControl
          value='a'
          onChange={vi.fn()}
          options={[
            { value: 'a', label: '全部' },
            { value: 'b', label: '启用' },
          ]}
        />
        <SegmentedControl
          size='sm'
          value='a'
          onChange={vi.fn()}
          options={[
            { value: 'a', label: '小号' },
          ]}
        />
      </>,
    );

    expect(screen.getByRole('button', { name: '默认按钮' }).getAttribute('data-size')).toBe('default');
    expect(screen.getByRole('button', { name: '小按钮' }).getAttribute('data-size')).toBe('sm');

    const input = screen.getByLabelText('输入框');
    expect(input.className).toContain('text-sm');
    expect(input.className).not.toContain('text-base');
    expect(input.className).not.toContain('md:text-sm');

    const textarea = screen.getByLabelText('多行框');
    expect(textarea.className).toContain('text-sm');
    expect(textarea.className).not.toContain('text-base');
    expect(textarea.className).not.toContain('md:text-sm');

    const segs = container.querySelectorAll('[data-slot="segmented-control"]');
    expect(segs[0]?.className).toContain('h-8');
    expect(segs[0]?.getAttribute('data-size')).toBe('default');
    expect(segs[1]?.className).toContain('h-7');
    expect(segs[1]?.getAttribute('data-size')).toBe('sm');
  });

  it('renders Badge as a crisp translucent micro-tag instead of a solid pill', () => {
    render(<Badge variant='success'>成功</Badge>);
    const badge = screen.getByText('成功');
    expect(badge.className).toContain('h-[18px]');
    expect(badge.className).toContain('text-[11px]');
    expect(badge.className).toContain('bg-success/10');
    expect(badge.className).not.toContain('rounded-4xl');
    expect(badge.className).not.toContain('bg-success text-white');
  });
});
