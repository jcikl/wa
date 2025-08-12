# Firebase 集成说明

## 概述

本项目已完全集成 Firebase，所有模块的参数和数据都会自动存储到 Firebase 中，实现数据的持久化、同步和备份。

## 🗄️ 数据集合结构

### 1. **contacts** - 联系人集合
```typescript
interface FirebaseContact {
  id?: string
  name: string          // 姓名
  phone: string         // 电话
  email: string         // 邮箱
  company: string       // 公司
  tags: string[]        // 标签
  customFields: Record<string, string>  // 自定义字段
  userId: string        // 用户ID（关联）
  createdAt: any        // 创建时间
  updatedAt: any        // 更新时间
}
```

### 2. **campaigns** - 活动集合
```typescript
interface FirebaseCampaign {
  id?: string
  name: string          // 活动名称
  status: 'draft' | 'running' | 'paused' | 'completed' | 'failed'
  template: string      // 使用的模板
  contacts: number      // 目标联系人数量
  sent: number          // 已发送数量
  delivered: number     // 已送达数量
  failed: number        // 失败数量
  startDate: string     // 开始日期
  endDate?: string      // 结束日期
  progress: number      // 进度百分比
  userId: string        // 用户ID
  createdAt: any        // 创建时间
  updatedAt: any        // 更新时间
}
```

### 3. **schedules** - 调度集合
```typescript
interface FirebaseSchedule {
  id?: string
  name: string          // 调度名称
  startDate: string     // 开始日期
  startTime: string     // 开始时间
  endDate: string       // 结束日期
  endTime: string       // 结束时间
  timezone: string      // 时区
  delayMin: number      // 最小延迟（分钟）
  delayMax: number      // 最大延迟（分钟）
  isActive: boolean     // 是否激活
  contactsPerHour: number  // 每小时发送数量
  daysOfWeek: number[]  // 每周执行日期
  userId: string        // 用户ID
  createdAt: any        // 创建时间
  updatedAt: any        // 更新时间
}
```

### 4. **media** - 媒体文件集合
```typescript
interface FirebaseMediaFile {
  id?: string
  name: string          // 文件名
  type: string          // 文件类型
  size: number          // 文件大小
  url: string           // 文件URL
  uploadedAt: any       // 上传时间
  tags: string[]        // 标签
  userId: string        // 用户ID
  createdAt: any        // 创建时间
  updatedAt: any        // 更新时间
}
```

### 5. **templates** - 模板集合
```typescript
interface FirebaseTemplate {
  id?: string
  name: string          // 模板名称
  content: string       // 模板内容
  variables: string[]   // 变量列表
  userId: string        // 用户ID
  createdAt: any        // 创建时间
  updatedAt: any        // 更新时间
}
```

### 6. **blastSessions** - 群发会话集合
```typescript
interface FirebaseBlastSession {
  id?: string
  name: string          // 会话名称
  contacts: any[]       // 联系人列表
  template: any         // 使用的模板
  status: 'idle' | 'running' | 'paused' | 'completed'
  progress: number      // 进度
  startTime: any        // 开始时间
  endTime?: any         // 结束时间
  settings: {           // 设置
    delayBetweenMessages: number
    maxConcurrent: number
    retryFailed: boolean
  }
  userId: string        // 用户ID
  createdAt: any        // 创建时间
  updatedAt: any        // 更新时间
}
```

## 🚀 使用方法

### 1. **在组件中使用数据同步**

```typescript
import { useContactsSync } from '@/lib/data-sync'

export function ContactManager() {
  const { 
    data: contacts, 
    loading, 
    error, 
    createData, 
    updateData, 
    deleteData 
  } = useContactsSync()

  // 创建新联系人
  const handleCreate = async () => {
    try {
      await createData({
        name: '张三',
        phone: '+8613800138000',
        email: 'zhangsan@example.com',
        company: '示例公司',
        tags: ['VIP'],
        customFields: { '部门': '销售' }
      })
    } catch (error) {
      console.error('创建失败:', error)
    }
  }

  // 更新联系人
  const handleUpdate = async (id: string, updates: any) => {
    try {
      await updateData(id, updates)
    } catch (error) {
      console.error('更新失败:', error)
    }
  }

  // 删除联系人
  const handleDelete = async (id: string) => {
    try {
      await deleteData(id)
    } catch (error) {
      console.error('删除失败:', error)
    }
  }

  if (loading) return <div>加载中...</div>
  if (error) return <div>错误: {error}</div>

  return (
    <div>
      {contacts.map(contact => (
        <div key={contact.id}>
          {contact.name} - {contact.phone}
        </div>
      ))}
    </div>
  )
}
```

### 2. **批量操作**

```typescript
import { useBatchOperations } from '@/lib/data-sync'

export function BatchOperations() {
  const { batchImportContacts, batchUpdateCampaignStatus } = useBatchOperations()

  // 批量导入联系人
  const handleBatchImport = async () => {
    const contacts = [
      { name: '李四', phone: '+8613900139000', email: 'lisi@example.com' },
      { name: '王五', phone: '+8614000140000', email: 'wangwu@example.com' }
    ]
    
    try {
      const ids = await batchImportContacts(contacts)
      console.log('导入成功:', ids)
    } catch (error) {
      console.error('导入失败:', error)
    }
  }

  // 批量更新活动状态
  const handleBatchUpdate = async () => {
    const campaignIds = ['campaign1', 'campaign2']
    
    try {
      await batchUpdateCampaignStatus(campaignIds, 'completed')
      console.log('批量更新成功')
    } catch (error) {
      console.error('批量更新失败:', error)
    }
  }

  return (
    <div>
      <button onClick={handleBatchImport}>批量导入联系人</button>
      <button onClick={handleBatchUpdate}>批量更新活动状态</button>
    </div>
  )
}
```

## 🔒 安全规则

### Firestore 安全规则
- 用户只能访问自己的数据
- 所有操作都需要身份验证
- 数据按用户ID隔离

### Storage 安全规则
- 用户只能访问自己的文件
- 媒体文件按用户ID组织
- 默认拒绝所有未授权访问

## 📊 数据索引

为了提高查询性能，已配置以下索引：
- `userId + createdAt` (降序) - 用于按时间排序查询
- 支持分页和实时更新

## 🚀 部署步骤

### 1. 安装 Firebase CLI
```bash
npm install -g firebase-tools
```

### 2. 登录 Firebase
```bash
firebase login
```

### 3. 初始化项目
```bash
firebase init
```

### 4. 部署规则和索引
```bash
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
firebase deploy --only storage
```

## 💡 最佳实践

1. **数据同步**: 使用提供的 Hook 自动同步数据
2. **错误处理**: 所有操作都包含完整的错误处理
3. **用户隔离**: 数据按用户ID自动隔离
4. **实时更新**: 数据变更后自动重新加载
5. **批量操作**: 使用批量服务提高性能

## 🔧 故障排除

### 常见问题

1. **权限错误**: 检查用户是否已登录
2. **网络错误**: 检查网络连接和 Firebase 配置
3. **索引错误**: 等待 Firestore 索引构建完成

### 调试技巧

1. 查看浏览器控制台的错误信息
2. 检查 Firebase Console 中的使用统计
3. 验证安全规则配置

## 📚 相关文档

- [Firebase 官方文档](https://firebase.google.com/docs)
- [Firestore 数据模型](https://firebase.google.com/docs/firestore/data-modeling)
- [安全规则指南](https://firebase.google.com/docs/firestore/security/get-started)

---

现在你的 WhatsApp 群发系统已经完全集成 Firebase，所有数据都会自动存储和同步！
