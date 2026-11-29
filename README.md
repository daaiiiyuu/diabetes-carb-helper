# 糖尿病包裝食品醣類計算輔助系統

智慧醫療創新專題 · 第四組

拍下包裝食品的營養標示，系統以 OCR 自動擷取「碳水化合物」等數值，換算這一餐實際吃下的醣類總量，協助糖尿病患者做飲食控制。

**線上 Demo：** https://daaiiiyuu.github.io/diabetes-carb-helper/

## 功能

| 頁面 | 說明 |
|---|---|
| `index.html` | 醣類計算：上傳營養標示照片 → Tesseract.js（繁中 + 英文）OCR 擷取 → 依食用份量計算本餐醣類 |
| `quiz.html` | 標示判讀小測驗：答題賺點數 |
| `rewards.html` | 點數兌換區 |
| `index 2.html` | 早期單頁版本（保留作對照） |

## 檔案結構

```
index.html        醣類計算主頁
quiz.html         標示判讀小測驗
rewards.html      點數兌換
label-parser.js   營養標示文字解析（關鍵詞規則）
points.js         點數系統（存在瀏覽器 localStorage）
style.css         共用樣式
第四組_智慧醫療創新專題_期中提案說明.pdf   期中提案說明
```

## 本機執行

純前端靜態網頁，不需安裝套件。直接用瀏覽器開 `index.html` 即可；OCR 引擎 Tesseract.js 會在第一次使用時從 CDN 載入，需連網。
