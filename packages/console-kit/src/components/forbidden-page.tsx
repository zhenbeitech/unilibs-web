import { Button, Result } from 'antd';
import { useNavigate } from '@tanstack/react-router';

/**
 * 403 禁止访问页面组件
 *
 * @description
 * 当用户权限不足时显示此组件，URL 保持不变
 */
export function ForbiddenPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Result
        status="403"
        title="403"
        subTitle="抱歉，您没有权限访问此页面。"
        extra={
          <Button type="primary" onClick={() => navigate({ to: '/' })}>
            返回首页
          </Button>
        }
      />
    </div>
  );
}
