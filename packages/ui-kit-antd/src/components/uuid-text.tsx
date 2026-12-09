import { Tooltip, Typography } from 'antd';

/**
 * 对外标识（UUID）短码展示
 *
 * 约定：雪花 id 仅内部使用，对外一律 uuid。uuid 全长 36 字符不适合列表：
 * - 展示：尾 8 位等宽短码——UUIDv7 前缀是毫秒时间戳，批量写入的数据前缀相同，
 *   随机段在尾部，短码必须取尾（口语称"标识尾号"）
 * - 悬浮：Tooltip 显示完整 uuid
 * - 复制：点击复制图标复制完整 uuid（用于 IM/工单沟通）
 * - 兜底：老数据 uuid 为空时回退内部 id
 */
export function UuidText({ value, fallbackId }: { value: string | null | undefined; fallbackId?: number | null }) {
  const full = value ?? (fallbackId !== null && fallbackId !== undefined ? String(fallbackId) : null);
  if (!full) return <span>-</span>;
  const short = full.length > 12 ? full.slice(-8) : full;
  return (
    <Tooltip title={full}>
      <Typography.Text
        copyable={{ text: full, tooltips: ['复制完整标识', '已复制'] }}
        style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12 }}
      >
        {short}
      </Typography.Text>
    </Tooltip>
  );
}
