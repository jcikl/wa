// 测试混合检测API的简单脚本
const http = require('http');

// 测试函数
async function testHybridAPI() {
  console.log('🧪 测试WhatsApp混合检测API...');
  console.log('================================');
  
  // 测试1: 切换检测模式
  console.log('\n1️⃣ 测试检测模式切换...');
  await testToggleMode();
  
  // 等待一下
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 测试2: 检查状态
  console.log('\n2️⃣ 测试状态检查...');
  await testStatusCheck();
  
  // 等待一下
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 测试3: 用户确认状态
  console.log('\n3️⃣ 测试用户状态确认...');
  await testUserConfirmation();
  
  // 等待一下
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 测试4: 再次检查状态
  console.log('\n4️⃣ 再次检查状态...');
  await testStatusCheck();
  
  console.log('\n✅ 所有测试完成！');
}

// 测试切换检测模式
function testToggleMode() {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ action: 'toggle-mode' });
    
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/whatsapp/connect',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      console.log(`状态码: ${res.statusCode}`);
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          console.log('响应数据:', response);
          
          if (response.success) {
            console.log('✅ 检测模式切换成功');
            console.log(`当前模式: ${response.currentMode}`);
            console.log(`检测方法: ${response.methods.join(', ')}`);
          } else {
            console.log('❌ 检测模式切换失败');
          }
        } catch (error) {
          console.error('解析响应失败:', error);
        }
        resolve();
      });
    });

    req.on('error', (error) => {
      console.error('请求失败:', error);
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

// 测试状态检查
function testStatusCheck() {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ action: 'status' });
    
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/whatsapp/connect',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      console.log(`状态码: ${res.statusCode}`);
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          console.log('响应数据:', response);
          
          if (response.success) {
            console.log('✅ 状态检查成功');
            console.log(`状态: ${response.status}`);
            console.log(`置信度: ${response.confidence || 'N/A'}%`);
            console.log(`检测方法: ${response.method || 'N/A'}`);
            
            if (response.details) {
              console.log('检测方法详情:');
              Object.entries(response.details).forEach(([method, success]) => {
                console.log(`  ${method}: ${success ? '✅' : '❌'}`);
              });
            }
          } else {
            console.log('❌ 状态检查失败');
          }
        } catch (error) {
          console.error('解析响应失败:', error);
        }
        resolve();
      });
    });

    req.on('error', (error) => {
      console.error('请求失败:', error);
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

// 测试用户状态确认
function testUserConfirmation() {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ 
      action: 'user-confirm', 
      status: 'connected' 
    });
    
    console.log('发送的用户确认数据:', postData);
    
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/whatsapp/connect',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      console.log(`状态码: ${res.statusCode}`);
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          console.log('响应数据:', response);
          
          if (response.success) {
            console.log('✅ 用户状态确认成功');
            console.log(`确认状态: ${response.confirmedStatus}`);
          } else {
            console.log('❌ 用户状态确认失败');
          }
        } catch (error) {
          console.error('解析响应失败:', error);
        }
        resolve();
      });
    });

    req.on('error', (error) => {
      console.error('请求失败:', error);
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

// 运行测试
testHybridAPI().catch(console.error);
