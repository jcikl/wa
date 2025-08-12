# WhatsApp 集成快速设置指南

## 🎯 已完成的工作

✅ **依赖包安装完成**
- `puppeteer` - 浏览器自动化核心
- `puppeteer-extra` - 扩展功能支持
- `puppeteer-extra-plugin-stealth` - 反检测插件

✅ **代码实现完成**
- `lib/whatsapp-business-api.ts` - Business API实现
- `lib/whatsapp-web-automation.ts` - Web自动化实现
- `lib/whatsapp-manager.ts` - 统一管理器

## 🚀 快速开始

### 1. 环境配置

创建 `.env.local` 文件：

```bash
# 选择集成方式
NEXT_PUBLIC_WHATSAPP_INTEGRATION_TYPE=web-automation

# Web 自动化配置
WHATSAPP_WEB_SESSION_PATH=./whatsapp-session
WHATSAPP_WEB_HEADLESS=false
WHATSAPP_WEB_USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36
```

### 2. 测试Web自动化

运行测试脚本：

```bash
node test-whatsapp-web.js
```

这将：
- 打开Chrome浏览器
- 导航到WhatsApp Web
- 显示QR码等待扫描
- 扫描完成后自动连接

### 3. 在项目中使用

```typescript
import { createWhatsAppManager } from '@/lib/whatsapp-manager'

// 创建Web自动化管理器
const whatsapp = createWhatsAppManager('web-automation')

// 初始化
await whatsapp.initialize()

// 发送消息
const result = await whatsapp.sendMessage('+1234567890', 'Hello World!')

// 批量发送
await whatsapp.sendBulkMessages(contacts, template, {
  delayBetweenMessages: 3000,
  maxConcurrent: 1,
  randomDelay: true,
  onProgress: (progress) => console.log(`进度: ${progress}%`),
  onMessageResult: (result) => console.log('结果:', result)
})
```

## ⚠️ 重要提醒

### Web自动化模式
- **仅用于开发测试**
- **有封号风险**
- **建议设置较长延迟**
- **并发数建议设为1**

### 生产环境
- 使用Business API
- 申请官方账号
- 遵守服务条款

## 🔧 故障排除

### 常见问题

1. **Chrome未安装**
   ```bash
   # Windows: 下载Chrome安装包
   # macOS: brew install --cask google-chrome
   # Linux: sudo apt install chromium-browser
   ```

2. **权限问题**
   ```bash
   # 确保有足够权限运行浏览器
   # 某些系统可能需要sudo权限
   ```

3. **网络问题**
   - 检查防火墙设置
   - 确保能访问web.whatsapp.com
   - 检查代理设置

### 调试技巧

```typescript
// 启用详细日志
const config = {
  headless: false,  // 显示浏览器窗口
  devtools: true,   // 打开开发者工具
  slowMo: 1000      // 放慢操作速度
}
```

## 📚 更多信息

- 详细文档：`WHATSAPP_INTEGRATION_GUIDE.md`
- 依赖说明：`WHATSAPP_DEPENDENCIES.md`
- 代码示例：`test-whatsapp-web.js`

## 🆘 需要帮助？

如果遇到问题：
1. 检查控制台错误信息
2. 确认Chrome浏览器已安装
3. 检查网络连接
4. 查看详细文档

---

**祝您使用愉快！** 🎉
