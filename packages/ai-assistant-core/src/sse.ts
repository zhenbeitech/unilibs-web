export class AiStreamError extends Error {
  constructor(message: string) { super(message); this.name = 'AiStreamError'; }
}

/** 按 SSE 规范解析：空行分事件；事件内多行 data 以 \n 连接为单个增量（spec §6.1）。 */
export async function readSseStream(res: Response, onDelta: (chunk: string) => void): Promise<void> {
  if (!res.ok || !res.body) throw new AiStreamError(`AI 请求失败（HTTP ${res.status}）`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  const flush = (eventLines: Array<string>) => {
    const data = eventLines.filter((l) => l.startsWith('data:')).map((l) => l.slice(5).replace(/^ /, '')).join('\n');
    if (!data) return;
    if (data.startsWith('{"error"')) {
      let msg = 'AI 服务错误';
      try { msg = (JSON.parse(data) as { error?: string }).error ?? msg; } catch { /* 非 JSON 时用默认文案 */ }
      throw new AiStreamError(msg);
    }
    onDelta(data);
  };
  let lines: Array<string> = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx).replace(/\r$/, '');
      buf = buf.slice(idx + 1);
      if (line === '') { flush(lines); lines = []; }
      else if (!line.startsWith(':')) lines.push(line);
    }
  }
  if (buf) lines.push(buf);
  flush(lines);
}
