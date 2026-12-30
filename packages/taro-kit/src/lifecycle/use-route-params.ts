import Taro from 'virtual:taro/api';

/** 页面路由参数（weapp 卡片 path / h5 hash query 统一形态） */
export function useRouteParams(): Record<string, string | undefined> {
  return Taro.getCurrentInstance().router?.params ?? {};
}
