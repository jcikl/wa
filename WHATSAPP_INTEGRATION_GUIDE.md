# WhatsApp 集成指南

## 概述

本项目支持两种WhatsApp集成方式：

1. **WhatsApp Business API** - 官方推荐的企业级解决方案
2. **WhatsApp Web 自动化** - 基于浏览器自动化的非官方方案

## 方式一：WhatsApp Business API（推荐）

### 特点
- ✅ **官方支持**：Meta官方提供的企业级API
- ✅ **稳定性高**：99.9%的可用性保证
- ✅ **功能完整**：支持所有消息类型和高级功能
- ✅ **合规性**：符合WhatsApp商业政策
- ✅ **状态跟踪**：完整的消息状态和送达报告
- ✅ **Webhook支持**：实时接收状态更新
- ❌ **成本**：按消息收费，有免费额度

### 配置步骤

#### 1. 申请WhatsApp Business API
1. 访问 [Meta for Developers](https://developers.facebook.com/)
2. 创建应用并选择"Business"类型
3. 添加WhatsApp产品
4. 配置电话号码和验证

#### 2. 环境变量配置
```bash
# .env.local 文件
NEXT_PUBLIC_WHATSAPP_ACCESS_TOKEN=your_access_token_here
NEXT_PUBLIC_WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
NEXT_PUBLIC_WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id
WHATSAPP_WEBHOOK_VERIFY_TOKEN=your_webhook_verify_token
NEXT_PUBLIC_WHATSAPP_INTEGRATION_TYPE=business-api
```

#### 3. 使用示例
```typescript
import { createWhatsAppManager } from '@/lib/whatsapp-manager'

// 创建Business API管理器
const whatsapp = createWhatsAppManager('business-api')

// 初始化
await whatsapp.initialize()

// 发送消息
const result = await whatsapp.sendMessage('+1234567890', 'Hello World!')

// 批量发送
await whatsapp.sendBulkMessages(contacts, template, {
  delayBetweenMessages: 2000,
  maxConcurrent: 3,
  onProgress: (progress) => console.log(`进度: ${progress}%`),
  onMessageResult: (result) => console.log('消息结果:', result)
})
```

## 方式二：WhatsApp Web 自动化

### 特点
- ✅ **免费使用**：无需支付API费用
- ✅ **快速部署**：无需等待官方审核
- ✅ **功能基本**：支持文本和基本媒体消息
- ❌ **功能限制**：无法使用高级功能如模板消息
- ❌ **稳定性**：依赖浏览器自动化，可能被检测
- ❌ **合规性**：违反WhatsApp服务条款，有封号风险
- ❌ **技术复杂度**：需要处理浏览器自动化、反检测等

### 配置步骤

#### 1. 安装依赖
```bash
npm install puppeteer
```

#### 2. 环境变量配置
```bash
# .env.local 文件
WHATSAPP_WEB_SESSION_PATH=./whatsapp-session
WHATSAPP_WEB_HEADLESS=false
WHATSAPP_WEB_USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36
NEXT_PUBLIC_WHATSAPP_INTEGRATION_TYPE=web-automation
```

#### 3. 使用示例
```typescript
import { createWhatsAppManager } from '@/lib/whatsapp-manager'

// 创建Web自动化管理器
const whatsapp = createWhatsAppManager('web-automation')

// 初始化（会打开浏览器窗口，需要手动扫描QR码）
await whatsapp.initialize()

// 发送消息
const result = await whatsapp.sendMessage('+1234567890', 'Hello World!')

// 批量发送（带反检测）
await whatsapp.sendBulkMessages(contacts, template, {
  delayBetweenMessages: 3000,
  maxConcurrent: 1, // 建议设为1以避免被检测
  randomDelay: true, // 启用随机延迟
  onProgress: (progress) => console.log(`进度: ${progress}%`),
  onMessageResult: (result) => console.log('消息结果:', result)
})
```

## 统一管理器使用

### 创建管理器
```typescript
import { WhatsAppManager, WhatsAppIntegrationType } from '@/lib/whatsapp-manager'

// 根据配置创建管理器
const type: WhatsAppIntegrationType = process.env.NEXT_PUBLIC_WHATSAPP_INTEGRATION_TYPE as WhatsAppIntegrationType || 'business-api'
const whatsapp = createWhatsAppManager(type)
```

### 动态切换集成方式
```typescript
// 运行时切换集成方式
await whatsapp.switchIntegrationType('web-automation')

// 检查当前类型
const currentType = whatsapp.getCurrentType()

// 获取集成信息
const info = whatsapp.getIntegrationInfo()
```

## 安全注意事项

### Business API
- 保护Access Token，不要暴露在客户端代码中
- 使用环境变量管理敏感信息
- 定期轮换Access Token
- 监控API使用量和费用

### Web 自动化
- **仅用于开发测试**，不要在生产环境使用
- 使用随机延迟和反检测措施
- 限制发送频率，避免被检测
- 准备备用账号，以防主账号被封
- 遵守WhatsApp服务条款

## 性能优化

### Business API
- 使用批量发送减少API调用
- 实现重试机制处理临时错误
- 缓存模板和联系人数据
- 使用Webhook接收状态更新

### Web 自动化
- 控制并发数量（建议最大1-2）
- 使用随机延迟避免模式识别
- 定期检查连接状态
- 实现自动重连机制

## 错误处理

```typescript
try {
  await whatsapp.sendMessage(phone, message)
} catch (error) {
  if (error.code === 'RATE_LIMIT_EXCEEDED') {
    // 处理限流错误
    await delay(60000) // 等待1分钟
  } else if (error.code === 'INVALID_PHONE_NUMBER') {
    // 处理无效电话号码
    console.log('无效电话号码:', phone)
  } else {
    // 处理其他错误
    console.error('发送失败:', error)
  }
}
```

## 监控和日志

```typescript
// 检查连接状态
const isConnected = await whatsapp.checkConnection()

// 获取集成信息
const info = whatsapp.getIntegrationInfo()

// 查询消息状态
const status = await whatsapp.getMessageStatus(messageId)

// 重新连接
await whatsapp.reconnect()
```

## 部署建议

### 开发环境
- 使用Web自动化进行快速测试
- 设置较长的延迟时间
- 启用详细日志

### 生产环境
- 使用Business API确保稳定性
- 实现完整的错误处理和重试机制
- 设置监控和告警
- 使用负载均衡处理高并发

## 常见问题

### Q: 如何选择集成方式？
A: 
- **生产环境**：使用Business API
- **开发测试**：使用Web自动化
- **小规模使用**：Web自动化
- **大规模使用**：Business API

### Q: Web自动化被封号怎么办？
A: 
- 立即停止使用
- 准备备用账号
- 减少发送频率
- 考虑迁移到Business API

### Q: Business API费用如何计算？
A: 
- 免费额度：1000条消息/月
- 超出部分：按消息类型和地区收费
- 详细价格请参考Meta官方文档

## 技术支持

如有问题，请参考：
- [WhatsApp Business API 文档](https://developers.facebook.com/docs/whatsapp)
- [Meta for Developers](https://developers.facebook.com/)
- [项目GitHub Issues](https://github.com/your-repo/issues)
