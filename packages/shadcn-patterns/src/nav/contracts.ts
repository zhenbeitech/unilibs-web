import type { ReactNode } from 'react';
import type { LayoutScreenMode } from '@zhenbei/unilibs-web-utils';

export interface NavMenuNode {
  key: string;
  label: string;
  icon?: ReactNode;
  section?: string;
  children?: Array<NavMenuNode>;
}

export interface NavHeaderSlots {
  leading?: ReactNode;
  center?: ReactNode;
  contentTop?: ReactNode;
  trailing?: ReactNode;
  railFooter?: ReactNode;
}

export interface NavShellResponsiveState {
  screenMode: LayoutScreenMode;
  overlayOpen: boolean;
  onOverlayOpenChange(open: boolean): void;
}

export interface NavShellProps {
  menu: Array<NavMenuNode>;
  brand: ReactNode;
  activeKey?: string;
  onActivate(key: string): void;
  collapsed: boolean;
  onCollapsedChange(next: boolean): void;
  fixedHeader?: boolean;
  fallback?: ReactNode;
  headerSlots?: NavHeaderSlots;
  breadcrumb?: ReactNode;
  responsive: NavShellResponsiveState;
  content: ReactNode;
}
