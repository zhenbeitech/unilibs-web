// @zhenbei/unilibs-rest-client - REST 标准协议包（unilibs-web 家族第 22 包，L1 机制层：阵营无关、零视觉、TS 源码直链、永不产 CSS）
//
// 协议口径正本 = unilibs-docs/REST_API_STANDARD.md（R1–R8，冲突时以正本为准）；
// 后端对应件：unilibs-go/rest、unilibs-ts/packages/rest、Kotlin unilibs-rest。
// 包名带 -client：@unilibs 与 unilibs-ts 共用同一个 npm scope，rest 归服务端载体
// （2026-11-24 自 @unilibs/rest 改名；@unilibs scope 时代的历史名，保留原记录）。
// 前端是响应消费侧 + 请求构造侧：
//   - problem：problem+json 错误解析与 ProblemError（R6 单一错误契约；
//     REST_IMPLEMENTATION_MATRIX R6 批③「web 构造侧错误消费件」的落点）；
//   - pagination：分页/游标/计数信封类型与消费助手（R5 page 口径；
//     cursor next_cursor 显式 null = 到底）；
//   - query：q/filter/page/size/sort 列表查询装配（rsql 构造正本暂驻
//     @zhenbei/unilibs-utils，本包聚合出口——http 包 re-export utils 契约的先例）。
//
// 不包含：RSQL 解析器（前端是构造侧，解析归服务端）；旧 {code:int,msg} 错误体
// 兼容（R6 退役形态，迁移中的 TS 后端由消费方过渡——ApiError.payload 直接喂
// parseProblem 判别即可）；服务端信封构造门面（Of/Slice 归后端）。

export * from './pagination';
export * from './problem';
export * from './query';
