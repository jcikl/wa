# WhatsApp 集成依赖包

## 必需依赖

### 1. 核心依赖
```bash
# 已安装的依赖
npm install firebase @hookform/resolvers
```

### 2. WhatsApp Business API 依赖
```bash
# 无需额外安装，使用原生fetch API
# 项目已包含所需的所有依赖
```

### 3. WhatsApp Web 自动化依赖
```bash
# 安装Puppeteer进行浏览器自动化
npm install puppeteer

# 可选：安装Puppeteer的额外工具
npm install puppeteer-extra puppeteer-extra-plugin-stealth
```

## 完整安装命令

```bash
# 安装所有WhatsApp集成依赖
npm install puppeteer puppeteer-extra puppeteer-extra-plugin-stealth

# 或者使用yarn
yarn add puppeteer puppeteer-extra puppeteer-extra-plugin-stealth
```

## 依赖说明

### Puppeteer
- **用途**：浏览器自动化，控制Chrome/Chromium浏览器
- **版本**：建议使用最新稳定版本
- **功能**：页面操作、元素定位、事件模拟

### Puppeteer Extra
- **用途**：Puppeteer的扩展功能
- **功能**：插件系统、增强的浏览器控制

### Stealth Plugin
- **用途**：反检测插件，避免被网站识别为自动化工具
- **功能**：隐藏自动化特征、模拟真实用户行为

## 环境要求

### Node.js
- **版本**：>= 16.0.0
- **推荐**：>= 18.0.0

### 操作系统
- **Windows**：支持（需要安装Chrome或Chromium）
- **macOS**：支持
- **Linux**：支持（需要安装依赖库）

### 浏览器
- **Chrome**：>= 90.0
- **Chromium**：>= 90.0
- **Edge**：>= 90.0

## 安装问题解决

### Windows 常见问题
```bash
# 如果安装失败，尝试使用cnpm
npm install -g cnpm --registry=https://registry.npmmirror.com
cnpm install puppeteer

# 或者使用yarn
yarn add puppeteer
```

### Linux 常见问题
```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install -y \
    gconf-service \
    libasound2 \
    libatk1.0-0 \
    libc6 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgcc1 \
    libgconf-2-4 \
    libgdk-pixbuf2.0-0 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
    libx11-6 \
    libx11-xcb1 \
    libxcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxss1 \
    libxtst6 \
    ca-certificates \
    fonts-liberation \
    libappindicator1 \
    libnss3 \
    lsb-release \
    xdg-utils \
    wget

# CentOS/RHEL
sudo yum install -y \
    alsa-lib \
    atk \
    cups-libs \
    gtk3 \
    ipa-gothic-fonts \
    libXcomposite \
    libXcursor \
    libXdamage \
    libXext \
    libXi \
    libXrandr \
    libXScrnSaver \
    libXtst \
    pango \
    xorg-x11-fonts-100dpi \
    xorg-x11-fonts-75dpi \
    xorg-x11-fonts-cyrillic \
    xorg-x11-fonts-misc \
    xorg-x11-fonts-Type1 \
    xorg-x11-utils
```

### macOS 常见问题
```bash
# 如果遇到权限问题
sudo npm install puppeteer

# 或者使用Homebrew安装Chrome
brew install --cask google-chrome
```

## 版本兼容性

### 当前项目兼容性
```json
{
  "engines": {
    "node": ">=16.0.0",
    "npm": ">=8.0.0"
  },
  "peerDependencies": {
    "puppeteer": ">=19.0.0"
  }
}
```

### 推荐版本组合
```json
{
  "dependencies": {
    "puppeteer": "^21.0.0",
    "puppeteer-extra": "^3.3.6",
    "puppeteer-extra-plugin-stealth": "^2.11.2"
  }
}
```

## 开发环境配置

### VS Code 扩展推荐
- **Puppeteer Snippets**：代码片段
- **Chrome Debugger**：调试支持
- **ESLint**：代码质量检查

### 调试配置
```json
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Puppeteer",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/test-puppeteer.js",
      "env": {
        "NODE_ENV": "development"
      }
    }
  ]
}
```

## 生产环境注意事项

### 服务器要求
- **内存**：>= 2GB RAM
- **CPU**：>= 2 cores
- **存储**：>= 10GB 可用空间
- **网络**：稳定的互联网连接

### 性能优化
```typescript
// 生产环境配置
const config: WhatsAppWebConfig = {
  headless: true, // 无头模式，节省资源
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--no-first-run',
    '--no-zygote',
    '--single-process'
  ]
}
```

### 监控和日志
```typescript
// 添加性能监控
const startTime = Date.now()
await whatsapp.sendMessage(phone, message)
const duration = Date.now() - startTime

console.log(`消息发送耗时: ${duration}ms`)
```

## 故障排除

### 常见错误
1. **TimeoutError**: 增加超时时间
2. **NavigationError**: 检查网络连接
3. **ElementNotFoundError**: 检查选择器是否正确

### 调试技巧
```typescript
// 启用详细日志
const browser = await puppeteer.launch({
  headless: false, // 显示浏览器窗口
  devtools: true,  // 打开开发者工具
  slowMo: 1000     // 放慢操作速度
})

// 截图调试
await page.screenshot({ path: 'debug.png', fullPage: true })
```

## 更新和维护

### 定期更新
```bash
# 检查更新
npm outdated

# 更新依赖
npm update

# 更新到最新版本
npm install puppeteer@latest
```

### 安全更新
```bash
# 安全审计
npm audit

# 自动修复
npm audit fix

# 手动修复
npm audit fix --force
```
