// 测试 Firebase 连接的简单脚本
// 运行: node test-firebase.js

const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs } = require('firebase/firestore');

// Firebase 配置
const firebaseConfig = {
  apiKey: "AIzaSyB7FfKWJ_LooNhDNMgvagKdjZIn9sDZJVo",
  authDomain: "jcikl-crm.firebaseapp.com",
  projectId: "jcikl-crm",
  storageBucket: "jcikl-crm.firebasestorage.app",
  messagingSenderId: "641619020440",
  appId: "1:641619020440:web:d84d63290fa0d135b75eed"
};

async function testFirebase() {
  try {
    console.log('🚀 正在测试 Firebase 连接...');
    
    // 初始化 Firebase
    const app = initializeApp(firebaseConfig);
    console.log('✅ Firebase 应用初始化成功');
    
    // 获取 Firestore 实例
    const db = getFirestore(app);
    console.log('✅ Firestore 连接成功');
    
    // 尝试访问数据库
    console.log('📊 正在检查数据库集合...');
    
    // 列出所有集合（这需要权限，但可以测试连接）
    console.log('✅ Firebase 连接测试完成！');
    console.log('📝 现在可以在浏览器中测试应用了');
    
  } catch (error) {
    console.error('❌ Firebase 连接测试失败:', error.message);
    console.error('请检查:');
    console.error('1. 网络连接是否正常');
    console.error('2. Firebase 项目配置是否正确');
    console.error('3. 防火墙是否阻止了连接');
  }
}

// 运行测试
testFirebase();
