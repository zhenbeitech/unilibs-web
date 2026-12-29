/**
 * 表单渲染器（FSML 运行时，同页面引擎 §19 Renderer Registry 哲学）：
 * 单实现 + kit 注入。职责：值状态、逻辑可见性、提交前校验（与
 * @zhenbei/unilibs-form-schema validateSubmission 同语义）、错误内联展示、提交回调。
 * 成功态由调用方渲染（console 预览内联提示 / user 端 ResultPage）。
 */
import { useEffect, useMemo, useRef, useState } from "react";

import {
  defaultFormFieldRegistry,
  evaluateLogicCondition,
  isElementVisible,
  normalizeFormDsl,
  validateFormDsl,
  validateSubmission,
} from "@zhenbei/unilibs-form-schema";
import type { FormFieldRegistry, FormDsl, FormElement } from "@zhenbei/unilibs-form-schema";

import type { FormKit, FormPickedFile } from "./kit";

const ACCENT = "#1677ff";
const ERROR = "#c0483d";

/** file-upload 元素 accept 缺省白名单（与协议缺省一致：图片 + PDF） */
const DEFAULT_FILE_ACCEPT = ["image/*", "application/pdf"];

/** file-upload 值条目（提交契约：[{name, url}]） */
interface FormFileEntry {
  name: string;
  url?: string;
}

export interface FormFieldRenderer {
  type: string;
  version: number;
  render: (props: {
    element: FormElement;
    value: unknown;
    onChange: (value: unknown) => void;
    kit: FormKit;
  }) => import("react").ReactNode;
}

export interface FormRendererProps {
  registry?: FormFieldRegistry;
  fieldRenderers?: ReadonlyArray<FormFieldRenderer>;
  target?: string;
  kit: FormKit;
  /** FSML JSON（允许多余字段，渲染前 normalize） */
  formJson: unknown;
  /** 提交回调：值已按元素类型收敛（number 元素转为数值），校验通过才触发 */
  onSubmit: (values: Record<string, unknown>) => void | Promise<void>;
  submitting?: boolean;
  /** 覆盖 DSL 的提交按钮文案 */
  submitText?: string;
  /** V2 多语言：labelI18n 命中键（缺省 'zh'，未命中回退 label） */
  locale?: string;
  /**
   * V2 file-upload 上传回调（kit.PickFile 在场时生效）：选中文件 → 上传 → {name,url} 进值。
   * 选中项已带 url（kit 内置上传）时跳过；未提供且选中项无 url 时仅落 name。
   */
  onUploadFile?: (file: FormPickedFile) => Promise<{ name: string; url: string }>;
}

export function FormRenderer(props: FormRendererProps) {
  return <FormRendererSession key={JSON.stringify(props.formJson)} {...props} />;
}

function FormRendererSession({
  kit,
  formJson,
  onSubmit,
  submitting = false,
  submitText,
  locale = "zh",
  onUploadFile,
  registry = defaultFormFieldRegistry,
  fieldRenderers = [],
  target = "dom",
}: FormRendererProps) {
  const { View, Text, TextInput, MultilineInput, DateField, PickFile } = kit;
  const form: FormDsl = useMemo(() => normalizeFormDsl(formJson), [formJson]);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** setValue 值联动：各规则上次条件态（undefined=尚未求值，视为假） */
  const lastConditionStates = useRef<Record<string, boolean>>({});
  /** V2 file-upload：各元素上传中态（key=元素 id） */
  const [uploading, setUploading] = useState<Record<string, boolean>>({});

  const setValue = (id: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  // V2 file-upload 交互：选文件 → 上传回调（或 kit 内置 url）→ 值追加，超 maxCount 截断，
  // 失败内联报错（不污染已传值）
  const pickFiles = async (element: FormElement, current: Array<FormFileEntry>) => {
    if (!PickFile) return;
    const maxCount = element.maxCount ?? 1;
    const remaining = maxCount - current.length;
    if (remaining <= 0) return;
    setUploading((prev) => ({ ...prev, [element.id]: true }));
    try {
      const picked = (
        await PickFile(element.accept?.length ? element.accept : DEFAULT_FILE_ACCEPT)
      ).slice(0, remaining);
      const entries: Array<FormFileEntry> = [];
      for (const file of picked) {
        if (file.url) {
          entries.push({ name: file.name, url: file.url });
          continue;
        }
        if (!onUploadFile) {
          entries.push({ name: file.name });
          continue;
        }
        const stored = await onUploadFile(file);
        entries.push({ name: stored.name, url: stored.url });
      }
      setValue(element.id, [...current, ...entries]);
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        [element.id]: error instanceof Error ? error.message : "上传失败，请重试",
      }));
    } finally {
      setUploading((prev) => {
        const next = { ...prev };
        delete next[element.id];
        return next;
      });
    }
  };

  // V2 值联动：visibleWhen 条件由假转真的瞬间把 setValue 目标置值一次
  //（用户随后可改写；条件保持真不重复置值——以上次条件态为准）
  useEffect(() => {
    const logic = form.logic;
    if (!logic) return;
    const nextStates: Record<string, boolean> = {};
    const applied: Array<[string, unknown]> = [];
    logic.forEach((rule, index) => {
      if (!rule.setValue) return;
      const now = evaluateLogicCondition(rule.visibleWhen, values);
      if (now && lastConditionStates.current[index] !== true) {
        applied.push([rule.setValue.elementId, rule.setValue.value]);
      }
      nextStates[index] = now;
    });
    lastConditionStates.current = nextStates;
    if (applied.length > 0) {
      setValues((prev) => {
        const next = { ...prev };
        for (const [id, value] of applied) next[id] = value;
        return next;
      });
    }
  }, [form, values]);

  const visibleElements = form.pages.flatMap((page) =>
    page.elements.filter((element) => isElementVisible(element, form.logic, values)),
  );

  const unsupported = form.pages
    .flatMap((p) => p.elements)
    .flatMap((element) => {
      try {
        const definition = registry.require(element);
        if (!definition.targets.includes(target)) return [`${element.type} 不支持 ${target}`];
        const builtin = defaultFormFieldRegistry
          .definitions()
          .some((f) => f.type === element.type && f.version === (element.fieldVersion ?? 1));
        if (
          !builtin &&
          !fieldRenderers.some((f) => f.type === element.type && f.version === definition.version)
        )
          return [`缺少字段渲染器: ${element.type}@${definition.version}`];
        return [];
      } catch (error) {
        return [String(error)];
      }
    });
  const handleSubmit = () => {
    if (unsupported.length) return;
    const document = validateFormDsl(form, registry);
    if (!document.ok) {
      setErrors({ form: document.issues.map((i) => i.message).join("；") });
      return;
    }
    const result = validateSubmission(form, values, registry);
    if (!result.ok) {
      const next: Record<string, string> = {};
      for (const issue of result.issues) {
        const id = issue.path.replace("answers/", "");
        if (!next[id]) next[id] = issue.message;
      }
      setErrors(next);
      return;
    }
    // 值收敛：number/rating 元素转数值后上抛
    const payload: Record<string, unknown> = {};
    for (const element of visibleElements) {
      const value = values[element.id];
      if (value === undefined || value === null || value === "") continue;
      payload[element.id] =
        element.type === "number" || element.type === "rating" ? Number(value) : value;
    }
    void onSubmit(payload);
  };

  const renderElement = (element: FormElement) => {
    const error = errors[element.id];
    const value = values[element.id];
    // V2 多语言：labelI18n 命中 locale 覆盖，未命中回退 label（description 仍用原字段，不进提交契约）
    const label = element.labelI18n?.[locale] ?? element.label;
    return (
      <View
        key={element.id}
        style={{ display: "flex", flexDirection: "column", gap: "6px", padding: "10px 0" }}
      >
        <Text style={{ fontSize: "14px", color: "#333333", fontWeight: "bold" }}>
          {element.required ? <Text style={{ color: ERROR }}>{"* "}</Text> : null}
          {label}
        </Text>
        {element.description ? (
          <Text style={{ fontSize: "12px", color: "#8a919c" }}>{element.description}</Text>
        ) : null}
        {renderControl(element, value)}
        {error ? <Text style={{ fontSize: "12px", color: ERROR }}>{error}</Text> : null}
      </View>
    );
  };

  const renderControl = (element: FormElement, value: unknown) => {
    const custom = fieldRenderers.find(
      (field) => field.type === element.type && field.version === (element.fieldVersion ?? 1),
    );
    if (custom)
      return custom.render({ element, value, onChange: (next) => setValue(element.id, next), kit });
    switch (element.type) {
      case "input":
        return (
          <TextInput
            value={typeof value === "string" ? value : ""}
            onChange={(next) => setValue(element.id, next)}
            placeholder={element.placeholder}
            maxLength={element.maxLength}
          />
        );
      case "textarea":
        return (
          <MultilineInput
            value={typeof value === "string" ? value : ""}
            onChange={(next) => setValue(element.id, next)}
            placeholder={element.placeholder}
            rows={3}
            maxLength={element.maxLength}
          />
        );
      case "number":
        return (
          <TextInput
            value={value === undefined || value === null ? "" : String(value)}
            onChange={(next) => setValue(element.id, next)}
            placeholder={element.placeholder}
            type="number"
          />
        );
      case "single-choice":
      case "dropdown":
        return (
          <View style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {(element.options ?? []).map((option) => {
              const selected = value === option.value;
              return (
                <View
                  key={option.value}
                  onClick={() => setValue(element.id, option.value)}
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    backgroundColor: selected ? "#f0f7ff" : "#f6f7f9",
                    border: selected ? `1px solid ${ACCENT}` : "1px solid transparent",
                  }}
                >
                  <Text style={{ fontSize: "14px", color: selected ? ACCENT : "#333333" }}>
                    {option.label}
                  </Text>
                  {selected ? <Text style={{ color: ACCENT, fontSize: "14px" }}>✓</Text> : null}
                </View>
              );
            })}
          </View>
        );
      case "multi-choice": {
        const selected = Array.isArray(value) ? (value as Array<string>) : [];
        return (
          <View style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {(element.options ?? []).map((option) => {
              const checked = selected.includes(option.value);
              return (
                <View
                  key={option.value}
                  onClick={() =>
                    setValue(
                      element.id,
                      checked
                        ? selected.filter((entry) => entry !== option.value)
                        : [...selected, option.value],
                    )
                  }
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    backgroundColor: checked ? "#f0f7ff" : "#f6f7f9",
                    border: checked ? `1px solid ${ACCENT}` : "1px solid transparent",
                  }}
                >
                  <Text style={{ fontSize: "14px", color: checked ? ACCENT : "#333333" }}>
                    {option.label}
                  </Text>
                  {checked ? <Text style={{ color: ACCENT, fontSize: "14px" }}>✓</Text> : null}
                </View>
              );
            })}
          </View>
        );
      }
      case "date":
        return (
          <DateField
            value={typeof value === "string" ? value : ""}
            onChange={(next) => setValue(element.id, next)}
          />
        );
      case "rating": {
        const maximum = element.maximum ?? 5;
        const current = typeof value === "number" ? value : 0;
        return (
          <View style={{ display: "flex", flexDirection: "row", gap: "4px" }}>
            {Array.from({ length: maximum }, (_, index) => index + 1).map((star) => (
              <Text
                key={star}
                onClick={() => setValue(element.id, star)}
                style={{ fontSize: "26px", color: star <= current ? "#faad14" : "#d9d9d9" }}
              >
                ★
              </Text>
            ))}
          </View>
        );
      }
      case "image-choice":
        // V2：图卡选项——imageUrl 经 View 背景图可见（无 Image 原语），label 兜底文案常显
        return (
          <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: "8px" }}>
            {(element.options ?? []).map((option) => {
              const selected = value === option.value;
              return (
                <View
                  key={option.value}
                  onClick={() => setValue(element.id, option.value)}
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                    padding: "24px 12px 10px",
                    borderRadius: "8px",
                    minWidth: "96px",
                    backgroundColor: selected ? "#f0f7ff" : "#f6f7f9",
                    border: selected ? `1px solid ${ACCENT}` : "1px solid transparent",
                    backgroundImage: option.imageUrl ? `url(${option.imageUrl})` : undefined,
                    backgroundSize: "cover",
                  }}
                >
                  <Text style={{ fontSize: "14px", color: selected ? ACCENT : "#333333" }}>
                    {option.label}
                  </Text>
                  {selected ? <Text style={{ color: ACCENT, fontSize: "14px" }}>✓</Text> : null}
                </View>
              );
            })}
          </View>
        );
      case "matrix": {
        // V2：矩阵/量表——行 × 列选择网格（row/column 均为原文），提交值 {row原文: column原文}
        const rows = element.rows ?? [];
        const columns = element.columns ?? [];
        const current = (
          typeof value === "object" && value !== null && !Array.isArray(value) ? value : {}
        ) as Record<string, unknown>;
        return (
          <View style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <View style={{ display: "flex", flexDirection: "row", gap: "6px" }}>
              <View style={{ width: "72px" }} />
              {columns.map((column) => (
                <View key={column} style={{ flex: 1 }}>
                  <Text style={{ fontSize: "12px", color: "#8a919c" }}>{column}</Text>
                </View>
              ))}
            </View>
            {rows.map((row) => (
              <View
                key={row}
                style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "6px" }}
              >
                <View style={{ width: "72px" }}>
                  <Text style={{ fontSize: "13px", color: "#333333" }}>{row}</Text>
                </View>
                {columns.map((column) => {
                  const selected = current[row] === column;
                  return (
                    <View
                      key={column}
                      onClick={() => setValue(element.id, { ...current, [row]: column })}
                      style={{
                        flex: 1,
                        padding: "8px 0",
                        borderRadius: "6px",
                        textAlign: "center",
                        backgroundColor: selected ? "#f0f7ff" : "#f6f7f9",
                        border: selected ? `1px solid ${ACCENT}` : "1px solid transparent",
                      }}
                    >
                      <Text style={{ fontSize: "12px", color: selected ? ACCENT : "#333333" }}>
                        {column}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        );
      }
      case "file-upload": {
        // V2：PickFile 在场 → 「选择文件」按钮 + 已传文件列表 + 上传态；
        // 缺席（旧 kit 兼容）→ 值只读展示 + 提示
        const files = Array.isArray(value)
          ? (value as Array<FormFileEntry>).filter((file) => file && typeof file.name === "string")
          : [];
        if (!PickFile) {
          return (
            <View style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              {files.length > 0 ? (
                files.map((file, index) => (
                  <Text key={index} style={{ fontSize: "13px", color: "#333333" }}>
                    {file.name}
                  </Text>
                ))
              ) : (
                <Text style={{ fontSize: "12px", color: "#8a919c" }}>文件上传即将开放</Text>
              )}
            </View>
          );
        }
        const maxCount = element.maxCount ?? 1;
        const isUploading = Boolean(uploading[element.id]);
        return (
          <View style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {files.map((file, index) => (
              <View
                key={index}
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "6px",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  backgroundColor: "#f6f7f9",
                }}
              >
                <Text style={{ fontSize: "13px", color: "#333333" }}>{file.name}</Text>
                {file.url ? <Text style={{ fontSize: "12px", color: ACCENT }}>✓</Text> : null}
              </View>
            ))}
            {isUploading ? (
              <Text style={{ fontSize: "12px", color: "#8a919c" }}>上传中…</Text>
            ) : null}
            {files.length < maxCount && !isUploading ? (
              <View
                onClick={() => void pickFiles(element, files)}
                style={{
                  borderRadius: "8px",
                  border: `1px dashed ${ACCENT}`,
                  padding: "10px 0",
                  textAlign: "center",
                }}
              >
                <Text style={{ fontSize: "13px", color: ACCENT }}>选择文件</Text>
              </View>
            ) : null}
          </View>
        );
      }
      default:
        return null;
    }
  };

  return (
    <View style={{ display: "flex", flexDirection: "column" }}>
      {unsupported.length || errors.form ? (
        <Text style={{ color: ERROR }}>
          {[...unsupported, errors.form].filter(Boolean).join("；")}
        </Text>
      ) : null}
      {form.form.description ? (
        <View style={{ padding: "12px 16px 0" }}>
          <Text style={{ fontSize: "12px", color: "#8a919c" }}>{form.form.description}</Text>
        </View>
      ) : null}
      {form.pages.map((page) => (
        <View key={page.id} style={{ padding: "0 16px" }}>
          {page.title ? (
            <View
              style={{
                padding: "14px 0 2px",
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <View
                style={{
                  width: "4px",
                  height: "14px",
                  borderRadius: "2px",
                  backgroundColor: ACCENT,
                }}
              />
              <Text style={{ fontSize: "16px", fontWeight: "bold", color: "#333333" }}>
                {page.title}
              </Text>
            </View>
          ) : null}
          {page.elements
            .filter((element) => isElementVisible(element, form.logic, values))
            .map((element) => renderElement(element))}
        </View>
      ))}
      <View style={{ padding: "16px" }}>
        <View
          onClick={submitting ? undefined : handleSubmit}
          style={{
            borderRadius: "10px",
            backgroundColor: submitting ? "#a8c6f5" : ACCENT,
            padding: "12px 0",
            textAlign: "center",
          }}
        >
          <Text style={{ color: "#ffffff", fontSize: "15px", fontWeight: "bold" }}>
            {submitting ? "提交中…" : (submitText ?? form.form.submitText ?? "提交")}
          </Text>
        </View>
      </View>
    </View>
  );
}
