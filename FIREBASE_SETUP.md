# Firebase 集成设置指南

## 概述
本项目已成功集成 Firebase，提供完整的身份验证、数据库和存储功能。

## 已集成的 Firebase 服务

### 1. 身份验证 (Authentication)
- 邮箱密码登录/注册
- Google 登录
- 密码重置
- 用户资料管理

### 2. Firestore 数据库
- 联系人管理
- 消息模板
- 群发会话
- 群发结果记录

### 3. 存储 (Storage)
- 媒体文件上传
- 文件管理

### 4. 分析 (Analytics)
- 用户行为跟踪
- 应用使用统计

## 配置步骤

### 1. 创建 Firebase 项目
1. 访问 [Firebase Console](https://console.firebase.google.com/)
2. 点击"创建项目"
3. 输入项目名称（如：jcikl-crm）
4. 选择是否启用 Google Analytics
5. 完成项目创建

### 2. 添加 Web 应用
1. 在项目概览页面点击"Web"图标
2. 输入应用昵称
3. 选择是否启用 Firebase Hosting
4. 注册应用

### 3. 获取配置信息
复制生成的配置对象：
```javascript
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};
```

### 4. 配置环境变量
在项目根目录创建 `.env.local` 文件：
```bash
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
```

### 5. 启用身份验证服务
1. 在 Firebase Console 中点击"身份验证"
2. 点击"开始使用"
3. 在"登录方法"标签页中启用：
   - 邮箱/密码
   - Google

### 6. 配置 Firestore 数据库
1. 在 Firebase Console 中点击"Firestore 数据库"
2. 点击"创建数据库"
3. 选择安全规则（建议选择"测试模式"）
4. 选择数据库位置

### 7. 配置存储规则
1. 在 Firebase Console 中点击"存储"
2. 点击"开始使用"
3. 选择安全规则（建议选择"测试模式"）
4. 选择存储位置

## 安全规则配置

### Firestore 安全规则
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 用户只能访问自己的数据
    match /contacts/{document} {
      allow read, write: if request.auth != null && request.auth.uid == resource.data.userId;
    }
    
    match /templates/{document} {
      allow read, write: if request.auth != null && request.auth.uid == resource.data.userId;
    }
    
    match /blastSessions/{document} {
      allow read, write: if request.auth != null && request.auth.uid == resource.data.userId;
    }
    
    match /blastResults/{document} {
      allow read, write: if request.auth != null && request.auth.uid == resource.data.userId;
    }
  }
}
```

### 存储安全规则
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## 功能特性

### 用户管理
- 用户注册和登录
- 个人资料管理
- 安全的身份验证

### 数据同步
- 实时数据更新
- 离线数据支持
- 数据备份和恢复

### 安全性
- 用户数据隔离
- 安全的 API 访问
- 数据加密传输

## 故障排除

### 常见问题
1. **配置错误**：检查环境变量是否正确设置
2. **权限问题**：确保 Firestore 和存储规则配置正确
3. **网络问题**：检查防火墙和网络连接

### 调试技巧
1. 在浏览器控制台查看 Firebase 错误信息
2. 检查 Firebase Console 中的使用统计
3. 验证身份验证状态

## 部署注意事项

### 生产环境
1. 更新安全规则为生产模式
2. 配置自定义域名
3. 启用 SSL 证书
4. 设置数据备份策略

### 性能优化
1. 启用 Firestore 缓存
2. 配置存储 CDN
3. 监控 API 使用量

## 支持
如有问题，请参考：
- [Firebase 官方文档](https://firebase.google.com/docs)
- [Firebase 社区论坛](https://firebase.google.com/community)
- 项目 GitHub Issues
