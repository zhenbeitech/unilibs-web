/**
 * 租户上下文 localStorage 写入（宿主辅助函数）
 *
 * @description 保存登录后取得的租户与空间上下文，供同域其他页面/脚本读取。
 * 键名是契约：若宿主侧服务端 cookie/header 处理器读取这些 key，
 * 两端必须同步修改。
 */

/**
 * 保存租户和空间上下文到localStorage
 *
 * v3.0 新增：支持空间参数
 */
export function saveTenantContext(tenantId: string, tenantCode: string, tenantName?: string, spaceId?: string, spaceName?: string, spaceCode?: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  // 保存租户信息到现有的 key 格式（与宿主侧读取方兼容）
  window.localStorage.setItem('tenant_id', tenantId);
  window.localStorage.setItem('tenant_code', tenantCode);

  // 可选：保存完整的租户信息（供其他地方使用）
  if (tenantName) {
    window.localStorage.setItem(
      'tenant_info',
      JSON.stringify({
        tenantId,
        tenantCode,
        tenantName,
      }),
    );
  }

  // v3.0 新增：保存空间信息到localStorage
  if (spaceId) {
    window.localStorage.setItem('space_id', spaceId);
  }

  if (spaceName) {
    window.localStorage.setItem('space_name', spaceName);
  }

  if (spaceCode) {
    window.localStorage.setItem('space_code', spaceCode);
  }
}
