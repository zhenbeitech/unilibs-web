import { bannerManifest } from './banner';
import { buyBarManifest } from './buy-bar';
import { bulletListManifest } from './bullet-list';
import { buttonManifest } from './button';
import { collapseManifest } from './collapse';
import { containerManifest } from './container';
import { contactBarManifest } from './contact-bar';
import { contentCardManifest } from './content-card';
import { contentListManifest } from './content-list';
import { countdownManifest } from './countdown';
import { couponManifest } from './coupon';
import { dividerManifest } from './divider';
import { footerManifest } from './footer';
import { formManifest } from './form';
import { goodsCardManifest } from './goods-card';
import { goodsListManifest } from './goods-list';
import { gridManifest } from './grid';
import { imageManifest } from './image';
import { imageTextManifest } from './image-text';
import { memberCardManifest } from './member-card';
import { noticeBarManifest } from './notice-bar';
import { pageManifest } from './page';
import { priceManifest } from './price';
import { productDetailManifest } from './product-detail';
import { productListManifest } from './product-list';
import { progressManifest } from './progress';
import { ratingManifest } from './rating';
import { reviewCardManifest } from './review-card';
import { richTextManifest } from './rich-text';
import { searchBarManifest } from './search-bar';
import { sectionTitleManifest } from './section-title';
import { spacerManifest } from './spacer';
import { statRowManifest } from './stat-row';
import { stepsManifest } from './steps';
import { tagGroupManifest } from './tag-group';
import { textManifest } from './text';
import { videoManifest } from './video';
import type { ComponentManifest } from '../types';

// 保留物料的跨包伴生导出（console 三预设组装消费缺省列；类型供编辑器/运行时共用）
export { productDetailDefaultProps, productDetailManifest } from './product-detail';
export type { ProductDetailProps } from './product-detail';
export { productListDefaultProps, productListManifest } from './product-list';
export type { ProductListCardLayout, ProductListItemAction, ProductListPageMode, ProductListProps, ProductListSortKey } from './product-list';

/**
 * 内置物料（原方案 §48）：
 * - 结构 layout：page/container/grid/divider
 * - 基础 basic：text/image/button/section-title/video/spacer/rich-text/tag-group/
 *   bullet-list/progress/steps/collapse
 * - 营销 marketing：banner
 * - 活动 activity：notice-bar/countdown/coupon
 * - 企业站 corporate：image-text/footer/stat-row/contact-bar
 * - 电商 ecommerce：goods-card/goods-list/price/rating/review-card/buy-bar/search-bar/member-card
 * - 业务 business：content-list/content-card（M5，替代原方案 goods-* 的业务验证位）/
 *   product-list（spec v2：列表页保留物料，C 端原生渲染）/
 *   product-detail（spec v1.0：详情页保留物料，实例走路由 query，C 端原生渲染）
 */
export const BUILTIN_MATERIALS: Array<ComponentManifest> = [
  pageManifest,
  containerManifest,
  gridManifest,
  dividerManifest,
  textManifest,
  imageManifest,
  buttonManifest,
  sectionTitleManifest,
  videoManifest,
  spacerManifest,
  richTextManifest,
  tagGroupManifest,
  bulletListManifest,
  progressManifest,
  stepsManifest,
  collapseManifest,
  bannerManifest,
  noticeBarManifest,
  countdownManifest,
  couponManifest,
  imageTextManifest,
  footerManifest,
  statRowManifest,
  contactBarManifest,
  goodsCardManifest,
  goodsListManifest,
  priceManifest,
  ratingManifest,
  reviewCardManifest,
  buyBarManifest,
  searchBarManifest,
  memberCardManifest,
  formManifest,
  contentListManifest,
  contentCardManifest,
  productListManifest,
  productDetailManifest,
];

/**
 * 保留物料清单（一等代码概念，架构定稿 spec §1.2）：BUILTIN_MATERIALS 中
 * manifest.reserved === true 的子集。机器可读家族清单——键集由 index.test.ts
 * 断言锁定（防漂移），新增/下线保留物先改该断言再动物料。
 */
export const RESERVED_MATERIALS: Array<ComponentManifest> = BUILTIN_MATERIALS.filter((m) => m.reserved);
