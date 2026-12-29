// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useState } from "react";

import { FsmlFormDesigner } from "./fsml-form-designer";

/**
 * FSML 表单设计器 V2 元素接入：物料面板（文件上传/矩阵/图选）添加默认 props、
 * 属性面板编辑（accept/maxSizeMb/maxCount、rows/columns textarea 每行一条、
 * 图卡选项 imageUrl）、V2 JSON 回显不崩溃。
 * setValue 逻辑编辑与 labelI18n 设计器 v1 不暴露（走 JSON 模式）——协议已支持。
 */

afterEach(cleanup);

const BASE_DSL = {
  schemaVersion: "1.0",
  form: { id: "f", formKey: "f", name: "F" },
  pages: [{ id: "p1", title: "第一页", elements: [] as Array<Record<string, unknown>> }],
};

let latestJson = "";

/** 设计器以受控 value/onChange 工作：harness 持 useState 并把最新 JSON 暴露给断言 */
function DesignerHarness({ initial }: { initial: string }) {
  const [json, setJson] = useState(initial);
  latestJson = json;
  return <FsmlFormDesigner value={json} onChange={setJson} />;
}

function renderDesigner(dsl: Record<string, unknown> = BASE_DSL) {
  render(<DesignerHarness initial={JSON.stringify(dsl, null, 2)} />);
}

function elementByType(type: string): Record<string, unknown> {
  const parsed = JSON.parse(latestJson) as {
    pages: Array<{ elements: Array<Record<string, unknown>> }>;
  };
  const found = parsed.pages[0]?.elements.find((element) => element.type === type);
  if (!found) {
    throw new Error(`元素 ${type} 应已添加`);
  }
  return found;
}

async function clickPalette(label: string) {
  // antd Button 内含 icon（aria-label=plus），可访问名是「plus 文件上传」——用子串匹配
  fireEvent.click(screen.getByRole("button", { name: new RegExp(label) }));
  await waitFor(() => expect(elementByType(labelToType(label))).toBeTruthy());
}

function labelToType(label: string): string {
  return { 文件上传: "file-upload", 矩阵: "matrix", 图选: "image-choice" }[label] ?? label;
}

describe("FSML 设计器 V2 物料（file-upload / matrix / image-choice）", () => {
  it("物料面板添加三新元素，默认 props 齐备（照服务端缺省显式落盘）", async () => {
    renderDesigner();
    await clickPalette("文件上传");
    await clickPalette("矩阵");
    await clickPalette("图选");

    const fileUpload = elementByType("file-upload");
    expect(fileUpload.label).toBe("文件上传");
    expect(fileUpload.accept).toEqual(["image/*", "application/pdf"]);
    expect(fileUpload.maxSizeMb).toBe(10);
    expect(fileUpload.maxCount).toBe(1);

    const matrix = elementByType("matrix");
    expect(matrix.rows).toEqual(["行一", "行二"]);
    expect(matrix.columns).toEqual(["列一", "列二", "列三"]);

    const imageChoice = elementByType("image-choice");
    expect(imageChoice.options).toEqual([
      { value: "选项一", label: "选项一" },
      { value: "选项二", label: "选项二" },
    ]);
  });

  it("file-upload 属性面板：accept 逗号串 → 数组；maxSizeMb/maxCount 数值编辑", async () => {
    renderDesigner();
    await clickPalette("文件上传");

    const acceptInput = screen.getByPlaceholderText("image/*, application/pdf") as HTMLInputElement;
    fireEvent.change(acceptInput, { target: { value: "image/*" } });
    expect(elementByType("file-upload").accept).toEqual(["image/*"]);

    const maxSize = screen.getByPlaceholderText("10");
    fireEvent.change(maxSize, { target: { value: "20" } });
    await waitFor(() => expect(elementByType("file-upload").maxSizeMb).toBe(20));

    const maxCount = screen.getByPlaceholderText("1");
    fireEvent.change(maxCount, { target: { value: "3" } });
    await waitFor(() => expect(elementByType("file-upload").maxCount).toBe(3));
  });

  it("matrix 属性面板：rows/columns textarea 每行一条（空行过滤）", async () => {
    renderDesigner();
    await clickPalette("矩阵");

    const areas = screen.getAllByPlaceholderText("每行一条", { exact: false });
    fireEvent.change(areas[0]!, { target: { value: "价格\n服务\n\n物流" } });
    fireEvent.change(areas[1]!, { target: { value: "满意\n一般\n不满意" } });

    const matrix = elementByType("matrix");
    expect(matrix.rows).toEqual(["价格", "服务", "物流"]);
    expect(matrix.columns).toEqual(["满意", "一般", "不满意"]);
  });

  it("image-choice 属性面板：每选项可编辑 imageUrl；改 label 不丢 imageUrl", async () => {
    renderDesigner();
    await clickPalette("图选");

    const urlInputs = screen.getAllByPlaceholderText("图片 URL（可选）");
    fireEvent.change(urlInputs[0]!, { target: { value: "https://cdn.example.com/a.png" } });
    expect(elementByType("image-choice").options).toEqual([
      { value: "选项一", label: "选项一", imageUrl: "https://cdn.example.com/a.png" },
      { value: "选项二", label: "选项二" },
    ]);

    // label 编辑保留同选项 imageUrl（V2 options 携带图字段的回写语义）
    const labelInputs = screen.getAllByPlaceholderText("选项1");
    fireEvent.change(labelInputs[0]!, { target: { value: "红色款" } });
    expect(elementByType("image-choice").options).toEqual([
      { value: "选项一", label: "红色款", imageUrl: "https://cdn.example.com/a.png" },
      { value: "选项二", label: "选项二" },
    ]);
  });

  it("V2 JSON 回显：三类元素渲染进元素列表与属性面板，不崩溃", async () => {
    renderDesigner({
      ...BASE_DSL,
      pages: [
        {
          id: "p1",
          elements: [
            {
              id: "e1",
              type: "file-upload",
              label: "回执",
              accept: ["image/*"],
              maxSizeMb: 20,
              maxCount: 2,
            },
            {
              id: "e2",
              type: "matrix",
              label: "满意度",
              rows: ["价格"],
              columns: ["满意", "不满意"],
            },
            {
              id: "e3",
              type: "image-choice",
              label: "封面",
              options: [
                { value: "light", label: "明亮" },
                { value: "dark", label: "暗色", imageUrl: "https://cdn.example.com/dark.png" },
              ],
            },
          ],
        },
      ],
    });

    // 元素列表回显
    expect(screen.getByText("回执")).toBeTruthy();
    expect(screen.getByText("满意度")).toBeTruthy();
    expect(screen.getByText("封面")).toBeTruthy();

    // 逐个选中：属性面板按类型回显已存值
    fireEvent.click(screen.getByText("回执"));
    expect(screen.getByText("文件上传属性")).toBeTruthy();
    expect(
      (screen.getByPlaceholderText("image/*, application/pdf") as HTMLInputElement).value,
    ).toBe("image/*");

    fireEvent.click(screen.getByText("满意度"));
    expect(screen.getByText("矩阵属性")).toBeTruthy();
    expect(
      (screen.getAllByPlaceholderText("每行一条", { exact: false })[0] as HTMLTextAreaElement)
        .value,
    ).toBe("价格");

    fireEvent.click(screen.getByText("封面"));
    expect(screen.getByText("图选属性")).toBeTruthy();
    // 选项一（明亮）无图、选项二（暗色） imageUrl 回显
    const urlInputs = screen.getAllByPlaceholderText("图片 URL（可选）") as Array<HTMLInputElement>;
    expect(urlInputs[0]?.value).toBe("");
    expect(urlInputs[1]?.value).toBe("https://cdn.example.com/dark.png");
  });
});

it("registered fields supply palette, scaffold and declarative config editors", async () => {
  const { createFormFieldRegistry } = await import("@zhenbei/unilibs-form-schema");
  const registry = createFormFieldRegistry([
    {
      type: "test-code",
      version: 2,
      label: "业务代码",
      answerType: "string",
      targets: ["dom"],
      configSchema: { type: "object", properties: { prefix: { type: "string" } } },
      scaffold: { config: { prefix: "X" } },
      designerProperties: [{ name: "prefix", type: "string", label: "代码前缀" }],
      validateElement: () => [],
      compileAnswerSchema: () => ({ type: "string" }),
      validateAnswer: () => [],
    },
  ]);
  function CustomHarness() {
    const [value, setValue] = useState(JSON.stringify(BASE_DSL));
    return (
      <FsmlFormDesigner
        value={value}
        onChange={(next) => {
          latestJson = next;
          setValue(next);
        }}
        registry={registry}
      />
    );
  }
  render(<CustomHarness />);
  fireEvent.click(screen.getByRole("button", { name: "plus 业务代码 v2" }));
  expect(JSON.parse(latestJson).pages[0].elements[0]).toMatchObject({
    type: "test-code",
    fieldVersion: 2,
    config: { prefix: "X" },
  });
  fireEvent.change(screen.getByLabelText("代码前缀"), { target: { value: "Y" } });
  expect(JSON.parse(latestJson).pages[0].elements[0].config.prefix).toBe("Y");
});

it("edits an existing declarative value rule without JSON editing and preserves unrelated rules", () => {
  renderDesigner({
    ...BASE_DSL,
    pages: [
      {
        id: "p1",
        elements: [
          {
            id: "source",
            type: "single-choice",
            label: "来源问题",
            options: [
              { value: "yes", label: "是" },
              { value: "no", label: "否" },
            ],
          },
          { id: "target", type: "input", label: "目标问题" },
        ],
      },
    ],
    logic: [
      {
        target: "target",
        visibleWhen: { elementId: "source", op: "eq", value: "yes" },
        setValue: { elementId: "target", value: "A" },
      },
    ],
  });
  fireEvent.click(screen.getByText("目标问题"));
  fireEvent.change(screen.getByLabelText("联动填充值"), { target: { value: "B" } });
  expect(JSON.parse(latestJson).logic).toEqual([
    {
      target: "target",
      visibleWhen: { elementId: "source", op: "eq", value: "yes" },
      setValue: { elementId: "target", value: "B" },
    },
  ]);
  fireEvent.change(screen.getByLabelText("联动填充值"), { target: { value: "" } });
  expect(JSON.parse(latestJson).logic[0].setValue).toBeUndefined();
});
