# WhatsApp Web 自动Blasting 完整指南

## 🚀 概述

本指南介绍如何使用我们开发的WhatsApp Web自动Blasting系统，实现批量消息发送、联系人管理、模板消息等功能。

## 📋 系统要求

- **操作系统**: Windows 10/11, macOS, Linux
- **Node.js**: 版本 16.0 或更高
- **Chrome浏览器**: 最新版本
- **网络**: 稳定的互联网连接
- **WhatsApp账号**: 已激活的WhatsApp账号

## 🛠️ 安装步骤

### 1. 安装依赖包

```bash
npm install puppeteer puppeteer-extra puppeteer-extra-plugin-stealth
```

### 2. 验证安装

```bash
node test-simple.js
```

如果看到浏览器打开并访问百度，说明安装成功。

## 📁 文件结构

```
blast/
├── whatsapp-web-blaster.js          # 基础Blasting管理器
├── advanced-whatsapp-blaster.js     # 高级Blasting管理器
├── blast-config.json                # 配置文件
├── contacts.json                    # 联系人数据
├── message-templates.json           # 消息模板
├── test-whatsapp-web.js            # 基础测试脚本
└── test-simple.js                   # 简单测试脚本
```

## 🔧 配置说明

### 配置文件 (blast-config.json)

```json
{
  "whatsapp": {
    "connection": {
      "timeout": 30000,              // 连接超时时间
      "loginTimeout": 120000,        // 登录超时时间
      "retryAttempts": 3             // 重试次数
    },
    "messaging": {
      "defaultDelay": 5000,          // 默认消息间隔
      "maxConcurrent": 1,            // 最大并发数
      "batchSize": 10,               // 批次大小
      "maxRetries": 2                // 最大重试次数
    },
    "safety": {
      "maxMessagesPerHour": 50,      // 每小时最大消息数
      "maxMessagesPerDay": 200,      // 每日最大消息数
      "randomizeDelay": true,        // 随机化延迟
      "delayVariation": 2000         // 延迟变化范围
    }
  }
}
```

## 👥 联系人管理

### 联系人数据格式

```json
{
  "id": "1",
  "name": "张三",
  "phone": "1234567890",
  "email": "zhangsan@example.com",
  "company": "ABC公司",
  "department": "销售部",
  "status": "active",
  "tags": ["客户", "VIP"],
  "notes": "重要客户，需要定期跟进"
}
```

### 字段说明

- **id**: 唯一标识符
- **name**: 联系人姓名
- **phone**: 电话号码（WhatsApp格式）
- **email**: 邮箱地址
- **company**: 公司名称
- **department**: 部门
- **status**: 状态 (active/inactive)
- **tags**: 标签数组
- **notes**: 备注信息

## 📝 消息模板

### 模板变量

- `{{name}}` - 联系人姓名
- `{{phone}}` - 电话号码
- `{{company}}` - 公司名称
- `{{date}}` - 当前日期
- `{{time}}` - 当前时间
- `{{festival}}` - 当前节日

### 模板示例

```json
{
  "id": "1",
  "name": "问候模板",
  "category": "greeting",
  "template": "您好{{name}}！感谢您对{{company}}的关注。我们很高兴为您提供服务。",
  "variables": ["name", "company"],
  "description": "用于初次接触客户的友好问候"
}
```

## 🚀 使用方法

### 1. 基础使用

```javascript
const WhatsAppWebBlaster = require('./whatsapp-web-blaster.js');

async function basicBlasting() {
  const blaster = new WhatsAppWebBlaster();
  
  // 初始化
  await blaster.initialize();
  
  // 等待登录
  await blaster.waitForLogin();
  
  // 执行批量发送
  const result = await blaster.executeBlast({
    contacts: blaster.contacts,
    message: '您好！这是一条测试消息。',
    delayBetweenMessages: 5000,
    maxConcurrent: 1
  });
  
  console.log('发送结果:', result);
}
```

### 2. 高级使用

```javascript
const AdvancedWhatsAppBlaster = require('./advanced-whatsapp-blaster.js');

async function advancedBlasting() {
  const blaster = new AdvancedWhatsAppBlaster();
  
  // 初始化
  await blaster.initialize();
  
  // 等待登录
  await blaster.waitForLogin();
  
  // 执行智能批量发送
  const result = await blaster.executeSmartBlast({
    contacts: blaster.contacts,
    templateId: '1',                    // 使用模板ID
    filterTags: ['客户', 'VIP'],        // 过滤标签
    excludeInactive: true,              // 排除非活跃客户
    delayBetweenMessages: 8000,         // 8秒间隔
    maxConcurrent: 1                    // 串行发送
  });
  
  console.log('智能发送结果:', result);
}
```

### 3. 自定义消息

```javascript
// 发送自定义消息
const result = await blaster.executeSmartBlast({
  contacts: blaster.contacts,
  customMessage: '您好！这是一条自定义消息。',
  delayBetweenMessages: 5000
});
```

## ⚙️ 高级功能

### 1. 智能过滤

```javascript
// 只发送给VIP客户
filterTags: ['VIP']

// 排除非活跃客户
excludeInactive: true

// 按公司过滤
const companyContacts = blaster.contacts.filter(c => c.company === 'ABC公司');
```

### 2. 批量处理

```javascript
// 分批处理，每批10个联系人
batchSize: 10

// 并发发送，最多3个同时进行
maxConcurrent: 3
```

### 3. 安全限制

```javascript
// 每小时最多50条消息
maxMessagesPerHour: 50

// 每日最多200条消息
maxMessagesPerDay: 200

// 随机化延迟，避免被检测
randomizeDelay: true
```

## 📊 监控和日志

### 1. 状态监控

```javascript
const status = blaster.getStatus();
console.log('当前状态:', status);

// 输出示例:
// {
//   isConnected: true,
//   currentSession: {...},
//   totalSessions: 5,
//   totalContacts: 100,
//   messageCount: 45,
//   hourlyCount: 25,
//   dailyCount: 150
// }
```

### 2. 日志记录

系统自动记录所有发送活动到 `blast-logs.json` 文件：

```json
{
  "timestamp": "2025-08-12T13:30:00.000Z",
  "contact": {
    "name": "张三",
    "phone": "1234567890",
    "company": "ABC公司"
  },
  "message": "您好张三！感谢您对ABC公司的关注...",
  "status": "success",
  "sessionId": 1234567890
}
```

### 3. 会话记录

所有blasting会话记录保存在 `blast-sessions.json` 文件中：

```json
{
  "id": 1234567890,
  "startTime": "2025-08-12T13:00:00.000Z",
  "endTime": "2025-08-12T13:30:00.000Z",
  "totalContacts": 50,
  "sentCount": 48,
  "failedCount": 2,
  "status": "completed",
  "duration": 1800000
}
```

## 📤 导出功能

### 1. CSV导出

```javascript
// 导出结果到CSV文件
const filename = blaster.exportToCSV('my-results.csv');
console.log('导出文件:', filename);
```

### 2. 导出格式

CSV文件包含以下列：
- 姓名
- 电话
- 公司
- 状态
- 时间

## ⚠️ 注意事项

### 1. 安全建议

- **遵守WhatsApp政策**: 不要发送垃圾消息
- **合理控制频率**: 避免过于频繁的发送
- **内容合规**: 确保消息内容合法合规
- **用户同意**: 确保获得用户同意

### 2. 技术限制

- **网络稳定性**: 需要稳定的网络连接
- **浏览器兼容性**: 基于Chrome浏览器
- **页面变化**: WhatsApp Web界面可能变化
- **账号安全**: 避免账号被限制

### 3. 最佳实践

- **测试环境**: 先在测试环境验证
- **小批量开始**: 从小批量开始测试
- **监控日志**: 定期检查发送日志
- **备份数据**: 定期备份联系人和模板

## 🔍 故障排除

### 1. 常见问题

**问题**: 浏览器无法启动
**解决**: 检查Chrome安装，确保路径正确

**问题**: 无法找到联系人
**解决**: 检查电话号码格式，确保联系人存在

**问题**: 消息发送失败
**解决**: 检查网络连接，确认WhatsApp Web状态

**问题**: 页面元素找不到
**解决**: WhatsApp Web界面可能更新，需要更新选择器

### 2. 调试技巧

```javascript
// 启用详细日志
console.log('调试信息:', {
  pageTitle: await page.title(),
  url: page.url(),
  elements: await page.$$('div').length
});

// 保存页面截图
await page.screenshot({ path: 'debug.png', fullPage: true });
```

## 📚 示例脚本

### 1. 快速测试

```bash
# 测试基本功能
node test-whatsapp-web.js

# 测试高级功能
node advanced-whatsapp-blaster.js
```

### 2. 自定义脚本

```javascript
// 创建自定义blasting脚本
const blaster = new AdvancedWhatsAppBlaster();

// 自定义配置
const customConfig = {
  contacts: myContacts,
  templateId: 'greeting',
  delayBetweenMessages: 10000,
  filterTags: ['new-customer']
};

// 执行发送
blaster.executeSmartBlast(customConfig);
```

## 🎯 使用场景

### 1. 客户关系管理
- 定期问候客户
- 发送节日祝福
- 产品更新通知
- 活动邀请

### 2. 营销推广
- 新产品介绍
- 促销活动
- 会员福利
- 品牌宣传

### 3. 客户服务
- 订单确认
- 发货通知
- 售后服务
- 满意度调查

## 🔮 未来扩展

### 1. 计划功能
- 定时发送
- 多账号支持
- 消息队列
- 统计分析

### 2. 集成可能
- CRM系统
- 电商平台
- 客服系统
- 数据分析工具

## 📞 技术支持

如果在使用过程中遇到问题，请：

1. 检查本指南的故障排除部分
2. 查看控制台错误信息
3. 检查网络连接和浏览器状态
4. 参考示例代码和配置文件

---

**⚠️ 重要提醒**: 请遵守当地法律法规和WhatsApp使用政策，合理使用本工具，避免发送垃圾消息或骚扰用户。
