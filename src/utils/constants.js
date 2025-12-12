export const EXCEL_CONFIG = {
    // 字体配置
    fontFamily: "'宋体', SimSun, Arial, sans-serif",
    fontSizePt: 9.2,
    fontSizePx: 9.2,

    // 布局尺寸 (Web 像素)
    defaultRowHeightPx: 21, // 用户观测值 15.8 points (0.56cm) ~= 21px
    defaultColWidthPx: 64,  // 用户观测值 8.52 chars (1.69cm) ~= 64px

    // 限制
    minRowHeightPx: 0, // 允许隐藏
    minColWidthPx: 0,  // 允许隐藏

    // 导出尺寸 (Excel 内部单位)
    defaultRowHeightPt: 15.8,
    defaultColWidthChars: 8.43
};

// 转换辅助函数
export const pxToExcelUnit = (px) => {
    // Excel !cols 直接使用 wpx (像素) (在 xlsx-js-style 中),
    // 但是 !rows 使用 hpx (像素) 或 hpt (点).
    // 用户要求: "在导出时, 直接将 Web px 写入 wpx / hpx."
    return px; // 直接透传意味着 Web 像素与 Excel 像素 1:1 匹配.
};

// 虽然用户要求了这个函数，但如果我们直接使用 wpx/hpx，恒等变换就足够了。
// 但是如果 wpx 失效，可能需要有效的 Excel 'wch' (字符宽) 单位?
// xlsx-js-style 支持 wpx/hpx。
