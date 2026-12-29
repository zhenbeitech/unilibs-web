export interface NavigationItemLike {
  key?: unknown;
  children?: Array<NavigationItemLike | null | undefined>;
}

/**
 * 导航布局模式（2026-09-24 console 多导航布局设计 §3.2 选址）。
 * 单一枚举正本：偏好（runtime-kit preferences schema）、注册器（ui-kit-antd nav registry）、
 * 宿主设置抽屉三处消费同一枚举，禁止各处自造字符串字面量。
 */
export type NavLayoutMode = 'classic' | 'mixed' | 'top' | 'rail' | 'workspace';

/** 全部模式的规范顺序（ui-kit-antd 注册表完整性测试钉死 builtinNavLayouts 与此对齐） */
export const NAV_LAYOUT_MODES: ReadonlyArray<NavLayoutMode> = ['classic', 'mixed', 'top', 'rail', 'workspace'];

export interface RegistryConfig<TMetadata> {
  path: string;
  metadata: TMetadata;
}

export interface MetadataRegistry<TMetadata> {
  register: (path: string, metadata: TMetadata) => void;
  batchRegister: (configs: Array<RegistryConfig<TMetadata>>) => void;
  get: (path: string) => TMetadata | undefined;
  getAll: () => Record<string, TMetadata>;
  has: (path: string) => boolean;
  clear: () => void;
}

function isMenuKeyPrefix(menuKey: string, pathname: string) {
  return pathname === menuKey || pathname.startsWith(`${menuKey}/`);
}

export function resolveSelectedMenuKey<TItem extends NavigationItemLike>(
  items: Array<TItem | null | undefined>,
  pathname: string,
): string | undefined {
  let bestMatch: string | undefined;

  const visit = (menuItems: Array<TItem | null | undefined>) => {
    for (const item of menuItems) {
      if (!item) {
        continue;
      }

      const key = typeof item.key === 'string' ? item.key : undefined;
      const children = item.children as Array<TItem | null | undefined> | undefined;

      if (key === pathname) {
        bestMatch = key;
        return true;
      }

      if (key && isMenuKeyPrefix(key, pathname) && (!bestMatch || key.length > bestMatch.length)) {
        bestMatch = key;
      }

      if (children?.length && visit(children)) {
        return true;
      }
    }

    return false;
  };

  visit(items);
  return bestMatch;
}

export function getOpenKeys<TItem extends NavigationItemLike>(
  items: Array<TItem | null | undefined>,
  selectedKey?: string,
): Array<string> {
  if (!selectedKey) {
    return [];
  }

  for (const item of items) {
    if (!item) {
      continue;
    }

    const key = typeof item.key === 'string' ? item.key : undefined;
    const children = item.children as Array<TItem | null | undefined> | undefined;

    if (!key || !children?.length) {
      continue;
    }

    if (children.some((child) => child && typeof child.key === 'string' && child.key === selectedKey)) {
      return [key];
    }

    const childKeys = getOpenKeys(children, selectedKey);
    if (childKeys.length > 0) {
      return [key, ...childKeys];
    }
  }

  return [];
}

export function createMetadataRegistry<TMetadata>(): MetadataRegistry<TMetadata> {
  const registry: Record<string, TMetadata> = {};

  return {
    register: (path: string, metadata: TMetadata) => {
      registry[path] = metadata;
    },
    batchRegister: (configs: Array<RegistryConfig<TMetadata>>) => {
      for (const { path, metadata } of configs) {
        registry[path] = metadata;
      }
    },
    get: (path: string) => registry[path],
    getAll: () => ({ ...registry }),
    has: (path: string) => path in registry,
    clear: () => {
      for (const key of Object.keys(registry)) {
        delete registry[key];
      }
    },
  };
}

export function generatePageTitle<TMetadata extends { title?: string }>(
  path: string,
  getMetadata: (path: string) => TMetadata | undefined,
  appName = 'App',
): string {
  const metadata = getMetadata(path);
  return metadata?.title ? `${metadata.title} - ${appName}` : appName;
}

export function batchGeneratePageTitles<TMetadata extends { title?: string }>(
  paths: Array<string>,
  getMetadata: (path: string) => TMetadata | undefined,
  appName?: string,
): Record<string, string> {
  return Object.fromEntries(paths.map((path) => [path, generatePageTitle(path, getMetadata, appName)]));
}

export function generateBreadcrumbs<TMetadata extends { title?: string }>(
  path: string,
  getMetadata: (path: string) => TMetadata | undefined,
  rootTitle = '首页',
): Array<{ title: string; path: string }> {
  const breadcrumbs: Array<{ title: string; path: string }> = [{ title: rootTitle, path: '/' }];
  const segments = path.split('/').filter(Boolean);

  let currentPath = '';
  for (const segment of segments) {
    currentPath += `/${segment}`;
    const metadata = getMetadata(currentPath);
    breadcrumbs.push({
      title: metadata?.title || segment,
      path: currentPath,
    });
  }

  return breadcrumbs;
}
