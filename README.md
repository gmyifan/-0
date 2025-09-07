# 二维码生成器
纯前端静态站点：支持多类型输入、批量生成、Logo 嵌入（≤25%）、PNG/JPG 下载与 ZIP 打包。

## 本地预览
python3 -m http.server 8080

## 部署到 Vercel
该项目为静态站点，直接导入 GitHub 仓库即可自动部署。若需手动配置，vercel.json 已包含静态缓存头与 cleanUrls。