// react-mockframe 的设备样式表以纯 CSS 副作用导入，声明模块避免 tsc 报错
declare module 'react-mockframe/styles/*';

// 第三方纯 CSS 副作用导入（如 react-querybuilder/dist/query-builder.css）
declare module '*.css';
