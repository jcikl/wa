// 简单的Puppeteer测试
const puppeteer = require('puppeteer');

async function simpleTest() {
  console.log('🧪 开始简单测试...');
  
  let browser = null;
  
  try {
    console.log('🔧 启动浏览器...');
    browser = await puppeteer.launch({
      headless: false,
      args: ['--no-sandbox']
    });
    
    console.log('✅ 浏览器启动成功');
    
    const page = await browser.newPage();
    console.log('✅ 页面创建成功');
    
    console.log('🔗 访问百度...');
    await page.goto('https://www.baidu.com');
    
    console.log('✅ 页面加载成功');
    console.log('📄 页面标题:', await page.title());
    
    // 截图
    await page.screenshot({ path: 'test-screenshot.png' });
    console.log('📸 截图保存成功');
    
    console.log('🎉 测试完成！');
    
    // 等待用户操作
    console.log('⏳ 按Ctrl+C退出...');
    await new Promise(resolve => {
      process.on('SIGINT', resolve);
    });
    
  } catch (error) {
    console.error('❌ 错误:', error.message);
  } finally {
    if (browser) {
      await browser.close();
      console.log('✅ 浏览器已关闭');
    }
  }
}

simpleTest();
