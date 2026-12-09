import { describe, expect, it, vi } from 'vitest';
import { AiStreamError, readSseStream } from './sse';

function sseResponse(chunks: Array<string>): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const c of chunks) controller.enqueue(new TextEncoder().encode(c));
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}

describe('readSseStream', () => {
  it('事件内多行 data 按换行合并为单个增量', async () => {
    const got: Array<string> = [];
    await readSseStream(sseResponse(['data: 第一行\n', 'data: 第二行\n\n', 'data: next\n\n']), (c) => got.push(c));
    expect(got).toEqual(['第一行\n第二行', 'next']);
  });

  it('data: {"error":...} 事件抛 AiStreamError 且已收增量保留', async () => {
    const got: Array<string> = [];
    await expect(readSseStream(sseResponse(['data: 半截\n\n', 'data: {"error":"模型超时"}\n\n']), (c) => got.push(c)))
      .rejects.toBeInstanceOf(AiStreamError);
    expect(got).toEqual(['半截']);
  });

  it('忽略注释行与非 data 行', async () => {
    const got: Array<string> = [];
    await readSseStream(sseResponse([': ping\n\n', 'event: x\ndata: ok\n\n']), (c) => got.push(c));
    expect(got).toEqual(['ok']);
  });
});
