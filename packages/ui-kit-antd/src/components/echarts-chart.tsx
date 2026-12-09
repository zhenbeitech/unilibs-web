/**
 * ECharts 通用封装（图表底座）：option prop 声明式驱动，ResizeObserver 容器自适应
 * （侧栏折叠/窗口缩放重排），卸载 dispose 防泄漏。主题跟随：亮/暗色切换经 antd
 * token 取文字色（echarts 本体不感知主题）。
 *
 * 2026-10-08 自家族 console components/common/echarts-chart 上移为机制正本
 * （原实现为骨，宿主文件收口为 re-export shim）。不进包根 index：echarts 体重且
 * 多数宿主无图表面，走 './echarts-chart' 子路径显式引入，不进无图表宿主的编译图。
 */

import { init } from 'echarts';
import { theme } from 'antd';
import { useEffect, useRef } from 'react';

import type { EChartsOption, EChartsType } from 'echarts';

export interface EchartsChartProps {
  /** echarts 配置（series/坐标轴/legend 等；浅拷贝安全——组件内 setOption 全量覆盖） */
  option: EChartsOption;

  /** 容器高度（默认 300） */
  height?: number;

  /** notMerge=false 增量合并（默认 true 全量覆盖，图表族切换场景干净） */
  notMerge?: boolean;
}

export function EchartsChart({ option, height = 300, notMerge = true }: EchartsChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsType | null>(null);
  const { token } = theme.useToken();

  // 初始化 + 卸载 dispose（echarts 实例绑容器 DOM，React 重挂载必须重建）
  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const chart = init(container);

    chartRef.current = chart;

    const observer = new ResizeObserver(() => chart.resize());

    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  // option / 主题色变化 → setOption（文字色随暗色主题切换；option 可整体覆盖 textStyle）
  useEffect(() => {
    chartRef.current?.setOption(
      {
        textStyle: { color: token.colorText },
        ...option,
      },
      { notMerge },
    );
  }, [option, notMerge, token.colorText]);

  return <div ref={containerRef} style={{ width: '100%', height }} />;
}
