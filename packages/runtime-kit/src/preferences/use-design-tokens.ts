import { theme as antdTheme } from 'antd';

/**
 * 消费 Ant Design Design Token
 */
export function useDesignTokens() {
  const { token } = antdTheme.useToken();

  return {
    colorPrimary: token.colorPrimary,
    borderRadius: token.borderRadius,
    colorBgContainer: token.colorBgContainer,
    colorBgElevated: token.colorBgElevated,
    colorBgLayout: token.colorBgLayout,
    colorBorder: token.colorBorder,
    colorText: token.colorText,
    colorTextSecondary: token.colorTextSecondary,
    colorInfo: token.colorInfo,
    colorSuccess: token.colorSuccess,
    colorWarning: token.colorWarning,
    colorError: token.colorError,
    fontSize: token.fontSize,
    lineHeight: token.lineHeight,
    controlHeight: token.controlHeight,
    controlHeightSM: token.controlHeightSM,
    controlHeightLG: token.controlHeightLG,
    margin: token.margin,
    marginLG: token.marginLG,
    marginSM: token.marginSM,
    boxShadow: token.boxShadow,
    boxShadowSecondary: token.boxShadowSecondary,
    boxShadowTertiary: token.boxShadowTertiary,
    token,
  };
}
