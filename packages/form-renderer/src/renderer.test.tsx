// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import customerSurvey from "../../form-schema/src/examples/customer-survey.json";

import { FormRenderer } from "./renderer";
import type { FormKit } from "./kit";

afterEach(cleanup);

const domKit: FormKit = {
  View: ({ style, onClick, children }) => (
    <div style={style} onClick={onClick}>
      {children}
    </div>
  ),
  Text: ({ style, onClick, children }) => (
    <span style={style} onClick={onClick}>
      {children}
    </span>
  ),
  TextInput: ({ value, onChange, placeholder, maxLength }) => (
    <input
      value={value}
      placeholder={placeholder}
      maxLength={maxLength}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
  MultilineInput: ({ value, onChange, placeholder, rows }) => (
    <textarea
      value={value}
      placeholder={placeholder}
      rows={rows}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
  DateField: ({ value, onChange }) => (
    <input type="date" value={value} onChange={(event) => onChange(event.target.value)} />
  ),
};

describe("form-renderer（FSML 运行时）", () => {
  it("渲染全部元素类型与分页标题", () => {
    render(<FormRenderer kit={domKit} formJson={customerSurvey} onSubmit={vi.fn()} />);
    expect(screen.getByText("基本信息")).toBeTruthy();
    expect(screen.getByText("满意度反馈")).toBeTruthy();
    expect(screen.getByText("您的称呼")).toBeTruthy();
    expect(screen.getByText("总体满意度")).toBeTruthy();
    expect(screen.getByText("您从哪里了解到我们")).toBeTruthy();
    expect(screen.getByText("提交问卷")).toBeTruthy();
  });

  it("逻辑可见性：channel=other 才显示具体说明", () => {
    render(<FormRenderer kit={domKit} formJson={customerSurvey} onSubmit={vi.fn()} />);
    expect(screen.queryByPlaceholderText("选择「其他」时请描述")).toBeNull();
    fireEvent.click(screen.getByText("其他"));
    expect(screen.getByPlaceholderText("选择「其他」时请描述")).toBeTruthy();
  });

  it("必填缺失：提交被拦截并内联报错", () => {
    const onSubmit = vi.fn();
    render(<FormRenderer kit={domKit} formJson={customerSurvey} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByText("提交问卷"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getAllByText(/必填/).length).toBeGreaterThan(0);
  });

  it("填写完整后提交：值收敛（rating/number 转数值）", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<FormRenderer kit={domKit} formJson={customerSurvey} onSubmit={onSubmit} />);
    fireEvent.change(screen.getByPlaceholderText("怎么称呼您"), { target: { value: "小明" } });
    fireEvent.click(screen.getAllByText("★")[3]); // 4 星
    fireEvent.click(screen.getByText("App"));
    fireEvent.click(screen.getByText("价格"));
    fireEvent.click(screen.getByText("提交问卷"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.name).toBe("小明");
    expect(payload.score).toBe(4);
    expect(typeof payload.score).toBe("number");
    expect(payload.channel).toBe("app");
    expect(payload.features).toEqual(["price"]);
  });

  it("条件必填：channel=other 时 detail 缺失被拦截", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<FormRenderer kit={domKit} formJson={customerSurvey} onSubmit={onSubmit} />);
    fireEvent.change(screen.getByPlaceholderText("怎么称呼您"), { target: { value: "小明" } });
    fireEvent.click(screen.getAllByText("★")[2]);
    fireEvent.click(screen.getByText("其他"));
    fireEvent.click(screen.getByText("提交问卷"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("「具体说明」必填")).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// FSML V2（spec 2026-09-17 §一）：matrix 网格 / image-choice 图卡 / file-upload
// 值展示 / setValue 值联动 / labelI18n + locale。
// ---------------------------------------------------------------------------

const v2FormJson = {
  schemaVersion: "1.0",
  form: { id: "v2-form", formKey: "v2-form", name: "V2 表单", submitText: "提交 V2" },
  pages: [
    {
      id: "p1",
      elements: [
        {
          id: "cover",
          type: "image-choice",
          label: "封面",
          required: true,
          options: [
            { value: "light", label: "明亮" },
            { value: "dark", label: "暗色", imageUrl: "https://cdn.example.com/dark.png" },
          ],
        },
        {
          id: "grid",
          type: "matrix",
          label: "满意度矩阵",
          required: true,
          rows: ["价格", "服务"],
          columns: ["满意", "不满意"],
        },
        { id: "receipt", type: "file-upload", label: "回执", maxCount: 2 },
        { id: "promo", type: "input", label: "优惠码", placeholder: "输入优惠码" },
        { id: "name", type: "input", label: "姓名", labelI18n: { en: "Your Name" } },
      ],
    },
  ],
  logic: [
    {
      target: "promo",
      visibleWhen: { elementId: "cover", op: "eq", value: "dark" },
      setValue: { elementId: "promo", value: "SPRING" },
    },
    {
      target: "promo",
      visibleWhen: { elementId: "cover", op: "eq", value: "dark" },
      setValue: {
        elementId: "receipt",
        value: [{ name: "回执.png", url: "https://cdn.example.com/r.png" }],
      },
    },
  ],
};

describe("form-renderer（FSML V2）", () => {
  it("matrix：渲染行列网格并按 {row: column} 提交", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<FormRenderer kit={domKit} formJson={v2FormJson} onSubmit={onSubmit} />);
    expect(screen.getByText("价格")).toBeTruthy();
    expect(screen.getByText("服务")).toBeTruthy();
    // 表头 + 每行各一个单元格 → '满意' 共 3 处；[1]=价格行、[2]=服务行
    fireEvent.click(screen.getAllByText("满意")[1]);
    fireEvent.click(screen.getAllByText("不满意")[2]);
    fireEvent.click(screen.getByText("明亮"));
    fireEvent.click(screen.getByText("提交 V2"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.grid).toEqual({ 价格: "满意", 服务: "不满意" });
  });

  it("image-choice：imageUrl 渲染为选项卡背景图（label 兜底文案常显）", () => {
    render(<FormRenderer kit={domKit} formJson={v2FormJson} onSubmit={vi.fn()} />);
    const darkCard = screen.getByText("暗色").parentElement as HTMLElement;
    expect(darkCard.style.backgroundImage).toContain("url(");
    expect(darkCard.style.backgroundImage).toContain("https://cdn.example.com/dark.png");
    const lightCard = screen.getByText("明亮").parentElement as HTMLElement;
    expect(lightCard.style.backgroundImage).toBe("");
  });

  it("file-upload：W1 仅值展示——空值 hint，setValue 填值后显示文件名列表（转假不清除）", () => {
    render(<FormRenderer kit={domKit} formJson={v2FormJson} onSubmit={vi.fn()} />);
    expect(screen.getByText("文件上传即将开放")).toBeTruthy();
    fireEvent.click(screen.getByText("暗色"));
    expect(screen.getByText("回执.png")).toBeTruthy();
    // 条件转假：setValue 已应用的值不被清除（promo 隐藏，回执仍在）
    fireEvent.click(screen.getByText("明亮"));
    expect(screen.queryByPlaceholderText("输入优惠码")).toBeNull();
    expect(screen.getByText("回执.png")).toBeTruthy();
  });

  it("setValue：条件由假转真应用一次；条件保持真时不重复置值；再次转真重新应用", () => {
    render(<FormRenderer kit={domKit} formJson={v2FormJson} onSubmit={vi.fn()} />);
    // 初始条件为假：promo 不可见
    expect(screen.queryByPlaceholderText("输入优惠码")).toBeNull();
    // 假 → 真：应用一次
    fireEvent.click(screen.getByText("暗色"));
    const promo = screen.getByPlaceholderText("输入优惠码") as HTMLInputElement;
    expect(promo.value).toBe("SPRING");
    // 条件保持真：用户改写后不被覆盖
    fireEvent.change(promo, { target: { value: "MINE" } });
    expect((screen.getByPlaceholderText("输入优惠码") as HTMLInputElement).value).toBe("MINE");
    // 真 → 假 → 真：再次应用
    fireEvent.click(screen.getByText("明亮"));
    expect(screen.queryByPlaceholderText("输入优惠码")).toBeNull();
    fireEvent.click(screen.getByText("暗色"));
    expect((screen.getByPlaceholderText("输入优惠码") as HTMLInputElement).value).toBe("SPRING");
  });

  it("labelI18n：locale 命中覆盖 label，缺省 zh 回退 label", () => {
    const { unmount } = render(
      <FormRenderer kit={domKit} formJson={v2FormJson} onSubmit={vi.fn()} locale="en" />,
    );
    expect(screen.getByText("Your Name")).toBeTruthy();
    expect(screen.queryByText("姓名")).toBeNull();
    unmount();
    render(<FormRenderer kit={domKit} formJson={v2FormJson} onSubmit={vi.fn()} />);
    expect(screen.getByText("姓名")).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// V2 W2：file-upload 交互（kit.PickFile 原语 + onUploadFile 上传回调）。
// 选文件 → 调用上传回调 → 值更新为 [{name,url}]；旧 kit（无 PickFile）保持值只读展示。
// ---------------------------------------------------------------------------

const pickFormJson = {
  schemaVersion: "1.0",
  form: { id: "pick-form", formKey: "pick-form", name: "上传表单", submitText: "提交上传" },
  pages: [
    {
      id: "p1",
      elements: [
        { id: "receipt", type: "file-upload", label: "回执", maxCount: 1 },
        { id: "gallery", type: "file-upload", label: "图片墙", accept: ["image/*"], maxCount: 2 },
      ],
    },
  ],
};

describe("form-renderer（file-upload 交互 · PickFile）", () => {
  it("选文件 → 调用上传回调 → 值更新为 [{name,url}] 并随提交上抛；accept 缺省透传", async () => {
    const pickFile = vi.fn().mockResolvedValue([{ name: "发票.png", blob: { size: 3 } }]);
    const onUploadFile = vi
      .fn()
      .mockResolvedValue({ name: "发票.png", url: "https://cdn.example.com/u/inv.png" });
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <FormRenderer
        kit={{ ...domKit, PickFile: pickFile }}
        formJson={pickFormJson}
        onSubmit={onSubmit}
        onUploadFile={onUploadFile}
      />,
    );
    fireEvent.click(screen.getAllByText("选择文件")[0]);
    // accept 元素未配置 → 渲染器透传缺省白名单
    await waitFor(() => expect(pickFile).toHaveBeenCalledWith(["image/*", "application/pdf"]));
    await waitFor(() =>
      expect(onUploadFile).toHaveBeenCalledWith({ name: "发票.png", blob: { size: 3 } }),
    );
    await waitFor(() => expect(screen.getByText("发票.png")).toBeTruthy());
    fireEvent.click(screen.getByText("提交上传"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.receipt).toEqual([
      { name: "发票.png", url: "https://cdn.example.com/u/inv.png" },
    ]);
  });

  it("accept 元素已配置 → 原样透传 PickFile", async () => {
    const pickFile = vi.fn().mockResolvedValue([{ name: "a.png", blob: null }]);
    const onUploadFile = vi
      .fn()
      .mockResolvedValue({ name: "a.png", url: "https://cdn.example.com/u/a.png" });
    render(
      <FormRenderer
        kit={{ ...domKit, PickFile: pickFile }}
        formJson={pickFormJson}
        onSubmit={vi.fn()}
        onUploadFile={onUploadFile}
      />,
    );
    fireEvent.click(screen.getAllByText("选择文件")[1]);
    await waitFor(() => expect(pickFile).toHaveBeenCalledWith(["image/*"]));
  });

  it("maxCount 上限：传满后隐藏「选择文件」按钮", async () => {
    const pickFile = vi.fn().mockResolvedValue([{ name: "a.png", blob: null }]);
    const onUploadFile = vi
      .fn()
      .mockResolvedValue({ name: "a.png", url: "https://cdn.example.com/u/a.png" });
    render(
      <FormRenderer
        kit={{ ...domKit, PickFile: pickFile }}
        formJson={pickFormJson}
        onSubmit={vi.fn()}
        onUploadFile={onUploadFile}
      />,
    );
    fireEvent.click(screen.getAllByText("选择文件")[0]);
    await waitFor(() => expect(screen.getByText("a.png")).toBeTruthy());
    // receipt maxCount=1 → 传满即无按钮；gallery maxCount=2 仍在
    expect(screen.getAllByText("选择文件").length).toBe(1);
  });

  it("上传中：展示上传态文案；结束后回到文件列表", async () => {
    let releaseUpload: (value: Array<{ name: string; blob: unknown }>) => void = () => undefined;
    const pickFile = vi.fn().mockReturnValue(
      new Promise<Array<{ name: string; blob: unknown }>>((resolve) => {
        releaseUpload = resolve;
      }),
    );
    render(
      <FormRenderer
        kit={{ ...domKit, PickFile: pickFile }}
        formJson={pickFormJson}
        onSubmit={vi.fn()}
        onUploadFile={vi
          .fn()
          .mockResolvedValue({ name: "a.png", url: "https://cdn.example.com/u/a.png" })}
      />,
    );
    fireEvent.click(screen.getAllByText("选择文件")[0]);
    await waitFor(() => expect(screen.getAllByText("上传中…").length).toBe(1));
    releaseUpload([{ name: "a.png", blob: null }]);
    await waitFor(() => expect(screen.getByText("a.png")).toBeTruthy());
    expect(screen.queryByText("上传中…")).toBeNull();
  });

  it("kit 内置上传（选中项已带 url，taro-kit 选完即传款式）→ 不再调 onUploadFile，url 直接入值", async () => {
    const pickFile = vi.fn().mockResolvedValue([
      {
        name: "w.png",
        blob: { path: "wxfile://tmp/w.png" },
        url: "https://cdn.example.com/stored/w.png",
      },
    ]);
    const onUploadFile = vi.fn();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <FormRenderer
        kit={{ ...domKit, PickFile: pickFile }}
        formJson={pickFormJson}
        onSubmit={onSubmit}
        onUploadFile={onUploadFile}
      />,
    );
    fireEvent.click(screen.getAllByText("选择文件")[0]);
    await waitFor(() => expect(screen.getByText("w.png")).toBeTruthy());
    expect(onUploadFile).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("提交上传"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect((onSubmit.mock.calls[0][0] as Record<string, unknown>).receipt).toEqual([
      { name: "w.png", url: "https://cdn.example.com/stored/w.png" },
    ]);
  });

  it("上传回调失败：内联报错且不污染值", async () => {
    const pickFile = vi.fn().mockResolvedValue([{ name: "big.pdf", blob: null }]);
    render(
      <FormRenderer
        kit={{ ...domKit, PickFile: pickFile }}
        formJson={pickFormJson}
        onSubmit={vi.fn()}
        onUploadFile={vi.fn().mockRejectedValue(new Error("文件超出 50MB 上限"))}
      />,
    );
    fireEvent.click(screen.getAllByText("选择文件")[0]);
    await waitFor(() => expect(screen.getByText("文件超出 50MB 上限")).toBeTruthy());
    expect(screen.queryByText("big.pdf")).toBeNull();
  });

  it("旧 kit 兼容：无 PickFile 时保持 W1 值只读展示 + 提示（无按钮）", () => {
    render(
      <FormRenderer
        kit={domKit}
        formJson={pickFormJson}
        onSubmit={vi.fn()}
        onUploadFile={vi.fn()}
      />,
    );
    expect(screen.getAllByText("文件上传即将开放").length).toBe(2);
    expect(screen.queryByText("选择文件")).toBeNull();
  });
});

describe("registered field rendering", () => {
  it("uses the same semantic registry to render and validate; missing adapters cannot submit", async () => {
    const { createFormFieldRegistry } = await import("@zhenbei/unilibs-form-schema");
    const registry = createFormFieldRegistry([
      {
        type: "test-code",
        version: 1,
        label: "代码",
        answerType: "string",
        configSchema: { type: "object" },
        scaffold: {},
        designerProperties: [],
        targets: ["dom"],
        validateElement: () => [],
        compileAnswerSchema: () => ({ type: "string", pattern: "^X" }),
        validateAnswer: (_, value) =>
          typeof value === "string" && value.startsWith("X") ? [] : ["代码必须以 X 开头"],
      },
    ]);
    const form = {
      schemaVersion: "1.0",
      form: { id: "f", formKey: "form", name: "测试" },
      pages: [
        { id: "p", elements: [{ id: "code", type: "test-code", label: "代码", required: true }] },
      ],
    };
    const submit = vi.fn();
    const missing = render(
      <FormRenderer kit={domKit} formJson={form} onSubmit={submit} registry={registry} />,
    );
    expect(screen.getByText(/缺少字段渲染器/)).toBeTruthy();
    fireEvent.click(screen.getByText("提交"));
    expect(submit).not.toHaveBeenCalled();
    missing.unmount();
    render(
      <FormRenderer
        kit={domKit}
        formJson={form}
        onSubmit={submit}
        registry={registry}
        fieldRenderers={[
          {
            type: "test-code",
            version: 1,
            render: ({ value, onChange }) => (
              <input
                aria-label="业务代码"
                value={String(value ?? "")}
                onChange={(e) => onChange(e.target.value)}
              />
            ),
          },
        ]}
      />,
    );
    fireEvent.change(screen.getByLabelText("业务代码"), { target: { value: "bad" } });
    fireEvent.click(screen.getByText("提交"));
    expect(screen.getByText("代码必须以 X 开头")).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("业务代码"), { target: { value: "X12" } });
    fireEvent.click(screen.getByText("提交"));
    expect(submit).toHaveBeenCalledWith({ code: "X12" });
  });
});

it("applies initially true value linkage once and preserves subsequent user edits", () => {
  const form = structuredClone(v2FormJson);
  form.logic = [
    {
      target: "promo",
      visibleWhen: { elementId: "cover", op: "ne", value: "light" },
      setValue: { elementId: "promo", value: "INITIAL" },
    },
  ];
  render(<FormRenderer kit={domKit} formJson={form} onSubmit={vi.fn()} />);
  const input = screen.getByPlaceholderText("输入优惠码") as HTMLInputElement;
  expect(input.value).toBe("INITIAL");
  fireEvent.change(input, { target: { value: "MINE" } });
  expect(input.value).toBe("MINE");
});

it("resets answers and errors when the published form changes", () => {
  const makeForm = (key: string) => ({
    schemaVersion: "1.0",
    form: { id: key, formKey: key, name: key },
    pages: [
      {
        id: "p",
        elements: [
          { id: "answer", type: "input", label: "Answer", placeholder: "Fill", required: true },
        ],
      },
    ],
  });
  const submit = vi.fn();
  const { rerender } = render(
    <FormRenderer kit={domKit} formJson={makeForm("first")} onSubmit={submit} />,
  );
  fireEvent.change(screen.getByPlaceholderText("Fill"), { target: { value: "old answer" } });
  rerender(<FormRenderer kit={domKit} formJson={makeForm("second")} onSubmit={submit} />);
  expect((screen.getByPlaceholderText("Fill") as HTMLInputElement).value).toBe("");
  fireEvent.click(screen.getByText("提交"));
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByText(/必填/)).toBeTruthy();
});

it("requires a version-specific renderer for a new builtin version", async () => {
  const { createFormFieldRegistry } = await import("@zhenbei/unilibs-form-schema");
  const registry = createFormFieldRegistry([
    {
      type: "input",
      version: 2,
      label: "Input v2",
      answerType: "string",
      configSchema: { type: "object" },
      scaffold: {},
      designerProperties: [],
      targets: ["dom"],
      validateElement: () => [],
      compileAnswerSchema: () => ({ type: "string" }),
      validateAnswer: () => [],
    },
  ]);
  const submit = vi.fn();
  render(
    <FormRenderer
      kit={domKit}
      registry={registry}
      formJson={{
        schemaVersion: "1.0",
        form: { id: "f", formKey: "form", name: "Form" },
        pages: [
          {
            id: "p",
            elements: [{ id: "answer", type: "input", fieldVersion: 2, label: "Answer" }],
          },
        ],
      }}
      onSubmit={submit}
    />,
  );
  expect(screen.getByText(/缺少字段渲染器/)).toBeTruthy();
  fireEvent.click(screen.getByText("提交"));
  expect(submit).not.toHaveBeenCalled();
});
