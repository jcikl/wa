// 测试WhatsApp Web自动化功能
const puppeteer = require('puppeteer');

// 兼容性函数：等待指定时间
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testWhatsAppWebAutomation() {
  console.log('🧪 开始测试WhatsApp Web自动化...');
  
  let browser = null;
  let page = null;
  
  try {
    // 启动浏览器
    console.log('🔧 正在启动Chrome浏览器...');
    browser = await puppeteer.launch({
      headless: false,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    });
    
    console.log('✅ Chrome浏览器启动成功');
    
    // 创建新页面
    page = await browser.newPage();
    
    // 设置用户代理
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    // 设置视口
    await page.setViewport({ width: 1280, height: 720 });
    
    console.log('🔗 正在连接到WhatsApp Web...');
    
    // 导航到WhatsApp Web
    await page.goto('https://web.whatsapp.com/', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    console.log('✅ 已导航到WhatsApp Web');
    
    // 等待页面加载
    console.log('⏳ 等待页面加载...');
    await delay(3000);
    
    // 获取页面信息
    const title = await page.title();
    const url = page.url();
    console.log('📄 页面标题:', title);
    console.log('🔗 当前URL:', url);
    
    // 检查页面状态
    console.log('🔍 正在分析页面状态...');
    
    // 尝试查找QR码
    const qrCodeSelectors = [
      'canvas[aria-label="Scan me!"]',
      'canvas[aria-label="扫描我"]',
      'canvas[data-ref]',
      'canvas'
    ];
    
    let qrCodeFound = false;
    for (const selector of qrCodeSelectors) {
      try {
        const element = await page.$(selector);
        if (element) {
          console.log(`✅ 找到QR码元素: ${selector}`);
          qrCodeFound = true;
          break;
        }
      } catch (e) {
        // 继续检查下一个选择器
      }
    }
    
    // 尝试查找已登录状态
    const loginSelectors = [
      'div[data-testid="chat-list"]',
      'div[data-testid="conversation-list"]',
      'div[data-testid="default-user"]'
    ];
    
    let isLoggedIn = false;
    for (const selector of loginSelectors) {
      try {
        const element = await page.$(selector);
        if (element) {
          console.log(`✅ 找到已登录元素: ${selector}`);
          isLoggedIn = true;
          break;
        }
      } catch (e) {
        // 继续检查下一个选择器
      }
    }
    
    // 保存页面截图
    try {
      await page.screenshot({ path: 'whatsapp-web-status.png', fullPage: true });
      console.log('📸 页面截图已保存: whatsapp-web-status.png');
    } catch (e) {
      console.log('⚠️ 截图保存失败:', e.message);
    }
    
    // 显示状态信息
    if (isLoggedIn) {
      console.log('🎉 WhatsApp Web已登录！');
      console.log('✅ 测试完成：自动化功能正常');
    } else if (qrCodeFound) {
      console.log('📱 发现QR码，请用手机扫描登录');
      console.log('⏳ 等待登录完成...');
      
      // 等待登录完成
      try {
        await page.waitForSelector('div[data-testid="chat-list"]', { timeout: 120000 });
        console.log('✅ 登录成功！WhatsApp Web自动化工作正常');
      } catch (error) {
        console.log('❌ 等待登录超时');
        console.log('💡 请手动完成登录，然后按Ctrl+C退出');
      }
    } else {
      console.log('⚠️ 未找到QR码或登录状态');
      console.log('💡 页面可能正在加载，请稍等...');
      
      // 等待更长时间
      console.log('⏳ 等待页面完全加载...');
      await delay(10000);
      
      // 再次检查
      const canvasElements = await page.$$('canvas');
      console.log(`🔍 页面上的canvas元素数量: ${canvasElements.length}`);
      
      if (canvasElements.length > 0) {
        console.log('✅ 找到canvas元素，可能是QR码');
        console.log('📱 请检查页面是否显示QR码');
      }
      
      // 再次尝试查找登录状态
      for (const selector of loginSelectors) {
        try {
          const element = await page.$(selector);
          if (element) {
            console.log(`✅ 延迟后找到已登录元素: ${selector}`);
            isLoggedIn = true;
            break;
          }
        } catch (e) {
          // 继续检查下一个选择器
        }
      }
    }
    
    // 显示连接信息
    console.log('\n📊 连接信息:');
    console.log('- 浏览器: Chrome');
    console.log('- 页面: WhatsApp Web');
    console.log('- 状态:', isLoggedIn ? '已登录' : (qrCodeFound ? '等待扫描' : '未知'));
    console.log('- 页面标题:', title);
    console.log('- URL:', url);
    
    // 等待用户操作
    console.log('\n⏳ 请手动操作WhatsApp Web...');
    console.log('⏳ 按Ctrl+C退出测试');
    
    // 保持程序运行
    await new Promise(resolve => {
      process.on('SIGINT', () => {
        console.log('\n🔄 正在关闭浏览器...');
        resolve();
      });
    });
    
  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error.message);
    
    if (error.name === 'TimeoutError') {
      console.log('💡 提示: 页面加载超时，可能是网络问题');
    } else if (error.name === 'NavigationError') {
      console.log('💡 提示: 页面导航失败，请检查网络连接');
    }
    
    // 保存错误截图
    if (page) {
      try {
        await page.screenshot({ path: 'whatsapp-web-error.png', fullPage: true });
        console.log('📸 错误截图已保存: whatsapp-web-error.png');
      } catch (e) {
        console.log('❌ 无法保存错误截图');
      }
    }
    
  } finally {
    // 清理资源
    if (page) {
      await page.close();
      console.log('✅ 页面已关闭');
    }
    
    if (browser) {
      await browser.close();
      console.log('✅ 浏览器已关闭');
    }
    
    console.log('✅ 测试完成，资源已清理');
  }
}

// 运行测试
console.log('🚀 WhatsApp Web自动化测试工具');
console.log('================================');
testWhatsAppWebAutomation().catch(console.error);
