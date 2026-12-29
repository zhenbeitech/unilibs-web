/**
 * FSML 表单设计器（组件化配置）：物料面板添加元素、列表选中、属性面板编辑，
 * 编辑结果实时序列化回 draftJson（工作台据此预览/保存/校验）。JSON 文本编辑
 * 降级为工作台的「JSON 模式」。提供声明式显隐与简单值联动；labelI18n 与复杂联动值可通过 JSON 模式编辑。
 */

import { useMemo, useState } from "react";
import {
  Button,
  Input,
  InputNumber,
  Popconfirm,
  Select,
  Space,
  Switch,
  Tabs,
  Typography,
} from "antd";
import { AddIcon, DecreaseIcon, DeleteIcon, IncreaseIcon } from "@zhenbei/unilibs-icons";

import { defaultFormFieldRegistry, validateFormDsl } from "@zhenbei/unilibs-form-schema";
import type { FormFieldRegistry, FormLogicRule } from "@zhenbei/unilibs-form-schema";
import type { FormDsl, FormElement, FormElementType, FormPage } from "@zhenbei/unilibs-form-schema";

let idSeed = 0;
function genId(prefix: string) {
  idSeed += 1;
  return `${prefix}-${Date.now().toString(36)}${idSeed.toString(36)}`;
}

function newElement(type: FormElementType, registry: FormFieldRegistry, version = 1): FormElement {
  const field = registry.require({ id: "new", type, label: "new", fieldVersion: version });
  return {
    ...structuredClone(field.scaffold),
    id: genId("e"),
    type,
    fieldVersion:
      version === 1 && defaultFormFieldRegistry.definitions().some((item) => item.type === type)
        ? undefined
        : version,
    label: field.label,
  };
}

function parseDsl(value: string): FormDsl | null {
  try {
    const parsed = JSON.parse(value) as FormDsl;
    if (
      parsed &&
      parsed.form &&
      Array.isArray(parsed.pages) &&
      parsed.pages.every((page) => page && Array.isArray(page.elements))
    )
      return parsed;
    return null;
  } catch {
    return null;
  }
}

function LogicEditor({
  dsl,
  element,
  onChange,
}: {
  dsl: FormDsl;
  element: FormElement;
  onChange: (logic: Array<FormLogicRule>) => void;
}) {
  const current = (dsl.logic ?? []).find((rule) => rule.target === element.id);
  const choices = dsl.pages
    .flatMap((page) => page.elements)
    .filter(
      (e) => e.id !== element.id && ["single-choice", "dropdown", "image-choice"].includes(e.type),
    );
  const existing = (dsl.logic ?? []).filter((rule) => rule.target === element.id);
  const simpleValue =
    current?.setValue === undefined ||
    (current.setValue.elementId === element.id &&
      (typeof current.setValue.value === "string" || typeof current.setValue.value === "number"));
  if (
    existing.length > 1 ||
    !simpleValue ||
    (current && !choices.some((e) => e.id === current.visibleWhen.elementId))
  ) {
    return (
      <Typography.Text type="secondary">
        此字段包含复杂联动规则，请在 JSON 模式编辑。
      </Typography.Text>
    );
  }
  const update = (rule?: FormLogicRule) =>
    onChange([
      ...(dsl.logic ?? []).filter((r) => r.target !== element.id),
      ...(rule ? [rule] : []),
    ]);
  const source = choices.find((e) => e.id === current?.visibleWhen.elementId);
  return (
    <Space orientation="vertical" style={{ width: "100%" }}>
      <Typography.Text>显示条件</Typography.Text>
      <Select
        aria-label="条件来源"
        style={{ width: "100%" }}
        allowClear
        placeholder="始终显示"
        value={current?.visibleWhen.elementId}
        options={choices.map((e) => ({ value: e.id, label: e.label }))}
        onChange={(id) =>
          update(
            id
              ? {
                  target: element.id,
                  visibleWhen: {
                    elementId: id,
                    op: "eq",
                    value: choices.find((e) => e.id === id)?.options?.[0]?.value ?? "",
                  },
                }
              : undefined,
          )
        }
      />
      {current ? (
        <>
          <Select
            aria-label="条件运算"
            style={{ width: "100%" }}
            value={current.visibleWhen.op}
            options={[
              { value: "eq", label: "等于" },
              { value: "ne", label: "不等于" },
              { value: "in", label: "在集合中" },
              { value: "notIn", label: "不在集合中" },
            ]}
            onChange={(op) =>
              update({
                ...current,
                visibleWhen: {
                  ...current.visibleWhen,
                  op,
                  value: op === "in" || op === "notIn" ? [] : "",
                },
              })
            }
          />
          <Select
            aria-label="条件值"
            style={{ width: "100%" }}
            mode={
              current.visibleWhen.op === "in" || current.visibleWhen.op === "notIn"
                ? "multiple"
                : undefined
            }
            value={current.visibleWhen.value as string | Array<string>}
            options={(source?.options ?? []).map((option) => ({
              value: option.value,
              label: option.label,
            }))}
            onChange={(value) =>
              update({ ...current, visibleWhen: { ...current.visibleWhen, value } })
            }
          />
          <Typography.Text>条件首次满足时填入当前字段</Typography.Text>
          <Input
            aria-label="联动填充值"
            placeholder="留空关闭联动"
            value={current.setValue ? String(current.setValue.value) : ""}
            onChange={(event) => {
              const raw = event.target.value;
              const value = ["number", "rating"].includes(element.type) ? Number(raw) : raw;
              update({
                ...current,
                setValue: raw === "" ? undefined : { elementId: element.id, value },
              });
            }}
          />
        </>
      ) : null}
    </Space>
  );
}

/** FSML 表单设计器：value = draftJson，编辑后回吐格式化 JSON */
export function FsmlFormDesigner({
  value,
  onChange,
  registry = defaultFormFieldRegistry,
}: {
  value: string;
  onChange: (json: string) => void;
  registry?: FormFieldRegistry;
}) {
  const ELEMENT_PALETTE = registry.definitions();
  const dsl = useMemo(() => parseDsl(value), [value]);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  if (!dsl) {
    return (
      <div style={{ padding: 24, color: "#c0483d", fontSize: 12 }}>
        当前 JSON 不是合法 FSML 结构，请切换「JSON 模式」修复后再回到设计器。
      </div>
    );
  }

  const emit = (next: FormDsl) => onChange(JSON.stringify(next, null, 2));

  const pageIndex = Math.min(activePageIndex, Math.max(dsl.pages.length - 1, 0));
  const activePage: FormPage | undefined = dsl.pages[pageIndex];
  const selectedElement =
    activePage?.elements.find((element) => element.id === selectedElementId) ?? null;

  const updatePage = (updater: (page: FormPage) => FormPage) => {
    const pages = dsl.pages.map((page, index) => (index === pageIndex ? updater(page) : page));
    emit({ ...dsl, pages });
  };

  const addElement = (type: FormElementType, version = 1) => {
    const element = newElement(type, registry, version);
    updatePage((page) => ({ ...page, elements: [...page.elements, element] }));
    setSelectedElementId(element.id);
  };

  const patchElement = (patch: Partial<FormElement>) => {
    if (!selectedElement) return;
    updatePage((page) => ({
      ...page,
      elements: page.elements.map((element) =>
        element.id === selectedElement.id ? { ...element, ...patch } : element,
      ),
    }));
  };

  const moveElement = (index: number, delta: -1 | 1) => {
    updatePage((page) => {
      const elements = [...page.elements];
      const target = index + delta;
      const item = elements[index];
      const other = elements[target];
      if (target < 0 || target >= elements.length || !item || !other) return page;
      elements[index] = other;
      elements[target] = item;
      return { ...page, elements };
    });
  };

  const removeElement = (elementId: string) => {
    emit({
      ...dsl,
      pages: dsl.pages.map((page, index) =>
        index === pageIndex
          ? { ...page, elements: page.elements.filter((e) => e.id !== elementId) }
          : page,
      ),
      logic: (dsl.logic ?? []).filter(
        (rule) =>
          rule.target !== elementId &&
          rule.visibleWhen.elementId !== elementId &&
          rule.setValue?.elementId !== elementId,
      ),
    });
    if (selectedElementId === elementId) setSelectedElementId(null);
  };

  const addPage = () => {
    const page: FormPage = { id: genId("p"), title: `第${dsl.pages.length + 1}页`, elements: [] };
    emit({ ...dsl, pages: [...dsl.pages, page] });
    setActivePageIndex(dsl.pages.length);
    setSelectedElementId(null);
  };

  const removePage = (index: number) => {
    if (dsl.pages.length <= 1) return;
    const removed = new Set(dsl.pages[index]?.elements.map((element) => element.id));
    emit({
      ...dsl,
      pages: dsl.pages.filter((_, i) => i !== index),
      logic: (dsl.logic ?? []).filter(
        (rule) =>
          !removed.has(rule.target) &&
          !removed.has(rule.visibleWhen.elementId) &&
          (!rule.setValue || !removed.has(rule.setValue.elementId)),
      ),
    });
    setActivePageIndex(Math.max(0, index - 1));
    setSelectedElementId(null);
  };

  const validation = validateFormDsl(dsl, registry);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      {!validation.ok ? (
        <div role="alert" style={{ color: "#c0483d", padding: 8 }}>
          {validation.issues.map((issue) => `${issue.path}: ${issue.message}`).join("；")}
        </div>
      ) : null}
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        {/* 左：页签 + 元素列表 + 物料面板 */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <Tabs
            size="small"
            activeKey={String(pageIndex)}
            onChange={(key) => {
              setActivePageIndex(Number(key));
              setSelectedElementId(null);
            }}
            tabBarStyle={{ margin: "0 16px" }}
            items={dsl.pages.map((page, index) => ({
              key: String(index),
              label: page.title || `第${index + 1}页`,
              closable: dsl.pages.length > 1,
            }))}
            type="editable-card"
            hideAdd
            onEdit={(targetKey, action) => {
              if (action === "add") addPage();
              if (action === "remove") removePage(Number(targetKey));
            }}
          />
          <div style={{ padding: "0 16px", color: "#999", fontSize: 12 }}>
            点击物料添加元素，选中后在右侧编辑属性
          </div>
          <Space wrap style={{ padding: "8px 16px" }}>
            {ELEMENT_PALETTE.map((item) => (
              <Button
                key={`${item.type}@${item.version}`}
                size="small"
                icon={<AddIcon />}
                onClick={() => addElement(item.type, item.version)}
              >
                {item.label}
                {item.version > 1 ? ` v${item.version}` : ""}
              </Button>
            ))}
          </Space>
          <div style={{ flex: 1, overflow: "auto", padding: "4px 16px 12px" }}>
            {(activePage?.elements ?? []).map((element, index) => (
              <div
                key={element.id}
                onClick={() => setSelectedElementId(element.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "6px 10px",
                  marginBottom: 6,
                  border: "1px solid " + (element.id === selectedElementId ? "#5a78f0" : "#e5e7eb"),
                  borderRadius: 8,
                  cursor: "pointer",
                  background: element.id === selectedElementId ? "#f5f7ff" : "#fff",
                }}
              >
                <span style={{ fontSize: 12, color: "#999", width: 64 }}>
                  {ELEMENT_PALETTE.find(
                    (field) =>
                      field.type === element.type && field.version === (element.fieldVersion ?? 1),
                  )?.label ?? element.type}
                </span>
                <span
                  style={{
                    flex: 1,
                    fontSize: 13,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {element.label || "（未命名）"}
                  {element.required ? <span style={{ color: "#c0483d" }}> *</span> : null}
                  {element.type === "input" && element.inputKind ? (
                    <span style={{ color: "#5a78f0", fontSize: 11 }}>
                      {" "}
                      · {element.inputKind}
                    </span>
                  ) : null}
                </span>
                <Button
                  type="text"
                  size="small"
                  aria-label="上移"
                  icon={<IncreaseIcon />}
                  disabled={index === 0}
                  onClick={(event) => {
                    event.stopPropagation();
                    moveElement(index, -1);
                  }}
                />
                <Button
                  type="text"
                  size="small"
                  aria-label="下移"
                  icon={<DecreaseIcon />}
                  disabled={index === (activePage?.elements.length ?? 0) - 1}
                  onClick={(event) => {
                    event.stopPropagation();
                    moveElement(index, 1);
                  }}
                />
                <Popconfirm
                  title="删除该元素？"
                  onConfirm={(event) => {
                    event?.stopPropagation();
                    removeElement(element.id);
                  }}
                  onCancel={(event) => event?.stopPropagation()}
                >
                  <Button
                    type="text"
                    size="small"
                    danger
                    aria-label="删除元素"
                    icon={<DeleteIcon />}
                    onClick={(event) => event.stopPropagation()}
                  />
                </Popconfirm>
              </div>
            ))}
            {(activePage?.elements.length ?? 0) === 0 ? (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                本页还没有元素，点击上方物料添加。
              </Typography.Text>
            ) : null}
          </div>
        </div>

        {/* 右：属性面板 */}
        <div
          style={{
            width: 300,
            flexShrink: 0,
            borderLeft: "1px solid #f0f0f0",
            padding: "12px 16px",
            overflow: "auto",
          }}
        >
          {selectedElement ? (
            <Space orientation="vertical" size={12} style={{ width: "100%" }}>
              <Typography.Title level={5} style={{ margin: 0 }}>
                {ELEMENT_PALETTE.find(
                  (field) =>
                    field.type === selectedElement.type &&
                    field.version === (selectedElement.fieldVersion ?? 1),
                )?.label ?? selectedElement.type}
                属性
              </Typography.Title>
              <div>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  标题（必填）
                </Typography.Text>
                <Input
                  value={selectedElement.label}
                  onChange={(event) => patchElement({ label: event.target.value })}
                  placeholder="请输入字段标题"
                  maxLength={50}
                />
              </div>
              <div>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  说明（可选）
                </Typography.Text>
                <Input
                  value={selectedElement.description ?? ""}
                  onChange={(event) =>
                    patchElement({ description: event.target.value || undefined })
                  }
                  placeholder="元素下方的帮助文案"
                  maxLength={100}
                />
              </div>
              <div
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
              >
                <Typography.Text style={{ fontSize: 13 }}>必填</Typography.Text>
                <Switch
                  checked={Boolean(selectedElement.required)}
                  onChange={(checked) => patchElement({ required: checked || undefined })}
                />
              </div>
              <FieldProperties
                element={selectedElement}
                registry={registry}
                onChange={patchElement}
              />
              <LogicEditor
                dsl={dsl}
                element={selectedElement}
                onChange={(logic) => emit({ ...dsl, logic })}
              />
            </Space>
          ) : (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              选中左侧元素后在此编辑属性；页签可增删分页。
            </Typography.Text>
          )}
        </div>
      </div>
    </div>
  );
}

/** Properties are described by the same versioned field contract for builtins and extensions. */
function FieldProperties({
  element,
  registry,
  onChange,
}: {
  element: FormElement;
  registry: FormFieldRegistry;
  onChange: (patch: Partial<FormElement>) => void;
}) {
  const field = registry
    .definitions()
    .find((field) => field.type === element.type && field.version === (element.fieldVersion ?? 1));
  if (!field) return <div role="alert">字段未注册，无法编辑属性</div>;
  const config = (field.configLocation === "element" ? element : (element.config ?? {})) as Record<
    string,
    unknown
  >;
  const update = (name: string, value: unknown) =>
    onChange(
      field.configLocation === "element"
        ? { [name]: value }
        : { config: { ...element.config, [name]: value } },
    );
  return (
    <>
      {field.designerProperties.map((property) => {
        const value = config[property.name];
        const input =
          property.editor === "options" ? (
            <>
              {((value ?? []) as Array<{ value: string; label: string; imageUrl?: string }>).map(
                (option, index, options) => (
                  <div key={index}>
                    <Space.Compact style={{ width: "100%" }}>
                      <Input
                        value={option.label}
                        placeholder={`选项${index + 1}`}
                        maxLength={32}
                        onChange={(event) =>
                          update(
                            property.name,
                            options.map((item, i) =>
                              i === index ? { ...item, label: event.target.value } : item,
                            ),
                          )
                        }
                      />
                      <Button
                        aria-label="删除选项"
                        icon={<DeleteIcon />}
                        onClick={() =>
                          update(
                            property.name,
                            options.filter((_, i) => i !== index),
                          )
                        }
                      />
                    </Space.Compact>
                    {property.images ? (
                      <Input
                        value={option.imageUrl ?? ""}
                        placeholder="图片 URL（可选）"
                        maxLength={256}
                        onChange={(event) =>
                          update(
                            property.name,
                            options.map((item, i) =>
                              i === index
                                ? { ...item, imageUrl: event.target.value || undefined }
                                : item,
                            ),
                          )
                        }
                      />
                    ) : null}
                  </div>
                ),
              )}
              <Button
                size="small"
                onClick={() =>
                  update(property.name, [
                    ...((value ?? []) as Array<unknown>),
                    { value: genId("option"), label: "新选项" },
                  ])
                }
              >
                添加选项
              </Button>
            </>
          ) : property.editor === "string-list" ? (
            property.name === "accept" ? (
              <Input
                aria-label={property.label}
                placeholder="image/*, application/pdf"
                value={((value ?? []) as string[]).join(",")}
                onChange={(event) =>
                  update(
                    property.name,
                    event.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
              />
            ) : (
              <Input.TextArea
                aria-label={property.label}
                placeholder="每行一条"
                rows={3}
                value={((value ?? []) as string[]).join("\n")}
                onChange={(event) =>
                  update(
                    property.name,
                    event.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
              />
            )
          ) : property.editor === "select" ? (
            <Select
              aria-label={property.label}
              style={{ width: "100%" }}
              allowClear
              value={value as string | undefined}
              options={property.options}
              onChange={(v) => update(property.name, v)}
            />
          ) : property.type === "boolean" ? (
            <Switch
              aria-label={property.label}
              checked={Boolean(value)}
              onChange={(v) => update(property.name, v)}
            />
          ) : property.type === "number" ? (
            <InputNumber
              aria-label={property.label}
              style={{ width: "100%" }}
              placeholder={String(
                (field.scaffold as Record<string, unknown>)[property.name] ?? property.label,
              )}
              min={property.minimum}
              max={property.maximum}
              value={value as number | undefined}
              onChange={(v) => update(property.name, v ?? undefined)}
            />
          ) : (
            <Input
              aria-label={property.label}
              value={String(value ?? "")}
              maxLength={property.maxLength}
              onChange={(event) => update(property.name, event.target.value || undefined)}
            />
          );
        return (
          <div key={property.name}>
            <Typography.Text type="secondary">{property.label}</Typography.Text>
            {input}
          </div>
        );
      })}
    </>
  );
}
