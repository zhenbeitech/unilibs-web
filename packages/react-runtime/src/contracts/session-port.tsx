/**
 * 会话端口（Session Port）
 *
 * @description kit 的 React hooks（useCurrentAccess/useBootstrap/useUserMenu）
 * 不感知宿主的 stores 实现：宿主在应用根部用 SessionPortProvider 注入会话快照，
 * 未接线时按「未登录」降级并 console.warn 一次（不炸渲染）。
 */

import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { CurrentUserResp, Menu, PermissionData } from './index';

/** 宿主注入的会话快照（各字段语义与典型 stores 的 useUserSession 对齐） */
export interface UserSessionPort {
  user: CurrentUserResp | null;
  permissions: Array<PermissionData>;
  menus: Array<Menu>;
  isAuthenticated: boolean;
  isLoading: boolean;
  isError: boolean;
  /** 是否持有本地 access token（useBootstrap 的启动门判据） */
  hasAccessToken: boolean;
}

const SessionPortContext = createContext<UserSessionPort | undefined>(undefined);

let warnedNoProvider = false;

export function SessionPortProvider({ value, children }: { value: UserSessionPort; children: ReactNode }) {
  return <SessionPortContext.Provider value={value}>{children}</SessionPortContext.Provider>;
}

/** 未接线时返回 undefined（调用方按未登录降级），只警告一次 */
export function useSessionPort(): UserSessionPort | undefined {
  const port = useContext(SessionPortContext);
  if (!port && !warnedNoProvider) {
    warnedNoProvider = true;
    console.warn('[react-runtime] SessionPortProvider 未接线，会话 hooks 按「未登录」降级');
  }
  return port;
}

/** 未接线时使用的空会话快照 */
export const UNAUTHENTICATED_SESSION: UserSessionPort = {
  user: null,
  permissions: [],
  menus: [],
  isAuthenticated: false,
  isLoading: false,
  isError: false,
  hasAccessToken: false,
};
