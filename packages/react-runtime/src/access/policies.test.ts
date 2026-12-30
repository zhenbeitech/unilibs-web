import { describe, expect, it } from 'vitest';

import { buildAccessSnapshot } from '../access/bootstrap';
import { canAccessRequirement, canPerformAction, normalizeRouteAccess } from '../access/policies';
import { UserRole } from '../contracts/index';
import type { PermissionData } from '../contracts/index';

const permissions: Array<PermissionData> = [
  { id: 'p1', key: 'tenant:user:list', type: 'menu' },
  { id: 'p2', key: 'tenant:user:create', type: 'button' },
];

const authenticatedSnapshot = buildAccessSnapshot({
  user: { tier: 'enterprise', enterpriseUuid: null, staffUuid: null, platformRole: null, roles: ['ENTERPRISE_ADMIN'] },
  permissions,
  isAuthenticated: true,
});

describe('access：快照与策略求值', () => {
  it('buildAccessSnapshot 汇总权限码与角色码', () => {
    expect(authenticatedSnapshot.permissionCodes).toContain('tenant:user:list');
    expect(authenticatedSnapshot.roles).toEqual(['ENTERPRISE_ADMIN']);
    expect(authenticatedSnapshot.isPlatformAdmin).toBe(false);
  });

  it('平台管理员判定：roleCode 命中 UserRole.PLATFORM_ADMIN', () => {
    const snapshot = buildAccessSnapshot({
      user: { tier: 'platform', enterpriseUuid: null, staffUuid: null, platformRole: null, roles: [], roleCode: UserRole.PLATFORM_ADMIN },
      permissions: [],
      isAuthenticated: true,
    });
    expect(snapshot.isPlatformAdmin).toBe(true);
    expect(canAccessRequirement(snapshot, { requirePlatformAdmin: true })).toBe(true);
  });

  it('未登录时带需求的判定一律拒绝（undefined 需求原语义为放行）', () => {
    const anonymous = buildAccessSnapshot({ user: null, permissions: [], isAuthenticated: false });
    expect(canAccessRequirement(anonymous, { permissions: ['tenant:user:list'] })).toBe(false);
    expect(canAccessRequirement(anonymous, undefined)).toBe(true);
  });

  it('allOf/oneOf 权限模式', () => {
    expect(canPerformAction(authenticatedSnapshot, { permissions: ['tenant:user:list', 'tenant:user:create'] })).toBe(true);
    expect(canPerformAction(authenticatedSnapshot, { permissions: ['tenant:user:list', 'nope'], permissionMode: 'oneOf' })).toBe(true);
    expect(canPerformAction(authenticatedSnapshot, { permissions: ['tenant:user:list', 'nope'] })).toBe(false);
  });

  it('normalizeRouteAccess：access 协议优先，deprecated 字段兜底', () => {
    expect(normalizeRouteAccess({ title: 't', access: { permissions: ['a:read'] } })).toEqual({ permissions: ['a:read'] });
    expect(normalizeRouteAccess({ title: 't', permissions: ['legacy:read'] })).toEqual({ permissions: ['legacy:read'] });
    expect(normalizeRouteAccess({ title: 't' })).toBeUndefined();
  });
});
