# 部署说明 📦

## 文件结构

```
3d-flower-animation/
├── index.html          # 开发版本（带注释）
├── index.min.html      # 生产版本（优化）
├── main.js            # 开发版本 JavaScript
├── main.min.js        # 生产版本 JavaScript（压缩）
├── style.css          # 样式文件
├── package.json       # 项目配置
├── README.md          # 项目说明
└── DEPLOYMENT.md      # 部署说明
```

## 本地开发

### 方法 1: Python 服务器
```bash
python -m http.server 8000
# 访问 http://localhost:8000
```

### 方法 2: Node.js 服务器
```bash
npx serve .
# 或者
npm install -g live-server
live-server .
```

### 方法 3: VS Code Live Server
1. 安装 Live Server 扩展
2. 右键 `index.html` → "Open with Live Server"

## 生产部署

### 静态网站托管

#### 1. GitHub Pages
```bash
# 1. 创建 GitHub 仓库
# 2. 上传所有文件
# 3. 在 Settings → Pages 中启用
# 4. 使用 index.min.html 作为主页面
```

#### 2. Netlify
```bash
# 1. 拖拽整个文件夹到 netlify.com
# 2. 或连接 GitHub 仓库自动部署
```

#### 3. Vercel
```bash
# 1. 安装 Vercel CLI: npm i -g vercel
# 2. 在项目目录运行: vercel
# 3. 按提示完成部署
```

#### 4. 腾讯云 COS / 阿里云 OSS
```bash
# 1. 创建存储桶并开启静态网站托管
# 2. 上传所有文件
# 3. 配置 index.min.html 为默认页面
```

### CDN 优化

为了更好的性能，可以使用本地 Three.js 文件：

1. **下载依赖**：
```bash
# 下载 Three.js
curl -o three.min.js https://unpkg.com/three@0.160.0/build/three.module.js
curl -o OrbitControls.js https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js
curl -o lil-gui.min.js https://cdn.jsdelivr.net/npm/lil-gui@0.19/dist/lil-gui.esm.min.js
```

2. **修改 importmap**：
```html
<script type="importmap">
{
    "imports": {
        "three": "./three.min.js",
        "three/addons/controls/OrbitControls.js": "./OrbitControls.js",
        "lil-gui": "./lil-gui.min.js"
    }
}
</script>
```

### 性能优化建议

1. **启用 Gzip 压缩**
2. **设置缓存头**：
   - JS/CSS 文件：`Cache-Control: max-age=31536000`
   - HTML 文件：`Cache-Control: max-age=3600`
3. **使用 CDN** 加速静态资源
4. **启用 HTTP/2**

### 域名配置

如果使用自定义域名：

1. **DNS 配置**：
   - 添加 CNAME 记录指向托管平台
   - 或添加 A 记录指向 IP 地址

2. **HTTPS 配置**：
   - 大多数托管平台自动提供 SSL 证书
   - 或使用 Let's Encrypt 免费证书

### 监控和分析

建议添加：
- Google Analytics 或百度统计
- 性能监控（如 Web Vitals）
- 错误追踪（如 Sentry）

### 浏览器兼容性

确保目标用户的浏览器支持：
- WebGL 2.0
- ES6 模块
- 现代 JavaScript 特性

### 移动端优化

- 响应式设计已内置
- 触摸控制支持
- 性能自动适配（降低像素比）

---

**部署完成后，记得测试所有功能是否正常工作！** ✅