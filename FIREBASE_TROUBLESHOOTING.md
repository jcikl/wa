# Firebase 故障排除指南

## 🚨 常见错误及解决方案

### 1. **auth/email-already-in-use 错误**

**错误信息：**
```
FirebaseError: Firebase: Error (auth/email-already-in-use).
```

**原因：** 这是正常现象！表示默认管理员账户已经存在。

**解决方案：** 无需处理，直接使用现有账户登录即可。

**登录信息：**
- 邮箱：`admin@jcikl.com`
- 密码：`admin123`

---

### 2. **Firebase 连接失败**

**症状：** 应用无法连接到 Firebase，数据无法保存。

**检查清单：**

#### ✅ **网络连接**
```bash
# 测试网络连接
ping google.com
ping firebase.google.com
```

#### ✅ **Firebase 配置**
检查 `lib/firebase.ts` 中的配置是否正确：
```typescript
const firebaseConfig = {
  apiKey: "你的API密钥",
  authDomain: "你的项目域名",
  projectId: "你的项目ID",
  // ... 其他配置
};
```

#### ✅ **环境变量**
确保 `.env.local` 文件存在并包含正确的配置：
```bash
NEXT_PUBLIC_FIREBASE_API_KEY=你的API密钥
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=你的项目域名
NEXT_PUBLIC_FIREBASE_PROJECT_ID=你的项目ID
```

#### ✅ **Firebase Console 设置**
1. 访问 [Firebase Console](https://console.firebase.google.com/)
2. 确认项目已启用
3. 检查 Authentication 是否启用
4. 检查 Firestore Database 是否启用

---

### 3. **权限错误**

**症状：** 可以连接但无法读取/写入数据。

**解决方案：**

#### **部署安全规则**
```bash
# 安装 Firebase CLI
npm install -g firebase-tools

# 登录 Firebase
firebase login

# 部署规则
firebase deploy --only firestore:rules
firebase deploy --only storage
```

#### **检查安全规则**
确保 `firestore.rules` 文件内容正确：
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

---

### 4. **数据同步问题**

**症状：** 数据创建成功但页面不更新。

**检查清单：**

#### ✅ **用户认证状态**
```typescript
const { user } = useAuth()
console.log('当前用户:', user)
```

#### ✅ **数据同步 Hook**
确保使用了正确的 Hook：
```typescript
import { useContactsSync } from '@/lib/data-sync'

const { data, loading, error, createData } = useContactsSync()
```

#### ✅ **浏览器控制台**
检查是否有 JavaScript 错误或网络请求失败。

---

## 🔧 **测试步骤**

### **步骤 1: 基础连接测试**
```bash
# 运行连接测试脚本
node test-firebase.js
```

### **步骤 2: 浏览器测试**
1. 打开应用
2. 登录管理员账户
3. 访问 "Firebase 测试" 标签页
4. 尝试创建联系人和模板
5. 检查控制台输出

### **步骤 3: 数据验证**
1. 在 Firebase Console 中查看数据
2. 确认数据已保存到正确的集合
3. 检查用户ID是否正确关联

---

## 📱 **移动端问题**

### **iOS Safari**
- 检查是否启用了第三方 Cookie
- 确认网络设置允许 Firebase 连接

### **Android Chrome**
- 检查网络权限
- 确认没有阻止 JavaScript 执行

---

## 🌐 **网络问题**

### **公司网络**
- 检查防火墙设置
- 确认允许访问 `*.firebaseapp.com`
- 检查代理设置

### **家庭网络**
- 重启路由器
- 检查 DNS 设置
- 尝试使用手机热点测试

---

## 📞 **获取帮助**

### **1. 收集信息**
- 错误截图
- 浏览器控制台日志
- 网络请求状态
- 操作系统和浏览器版本

### **2. 检查日志**
```typescript
// 在组件中添加详细日志
console.log('Firebase 状态:', {
  user: user?.uid,
  auth: !!auth,
  db: !!db
})
```

### **3. 常见问题模式**
- 首次使用：通常是配置问题
- 突然失效：可能是网络或权限问题
- 部分功能正常：可能是特定集合的权限问题

---

## 🎯 **快速诊断命令**

```bash
# 检查 Node.js 版本
node --version

# 检查 npm 版本
npm --version

# 检查项目依赖
npm list firebase

# 测试网络连接
curl -I https://firebase.google.com

# 检查端口占用
netstat -ano | findstr :3000
```

---

## 💡 **预防措施**

1. **定期备份** - 导出重要数据
2. **监控使用量** - 关注 Firebase 配额
3. **测试环境** - 使用开发环境测试新功能
4. **文档记录** - 记录配置变更和问题解决方案

---

如果问题仍然存在，请提供：
- 完整的错误信息
- 浏览器控制台截图
- 网络请求状态
- 当前使用的配置

这样我可以更准确地帮你解决问题！
