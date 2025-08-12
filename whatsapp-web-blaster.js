// WhatsApp Web 自动Blasting管理器
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// 兼容性函数：等待指定时间
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

class WhatsAppWebBlaster {
  constructor() {
    this.browser = null;
    this.page = null;
    this.isConnected = false;
    this.contacts = [];
    this.templates = [];
    this.blastSessions = [];
    this.currentSession = null;
    this.status = 'disconnected';
  }

  // 更新状态并输出到控制台
  updateStatus(newStatus, message = '') {
    this.status = newStatus;
    const timestamp = new Date().toISOString();
    const statusMessage = `[${timestamp}] 状态更新: ${newStatus}${message ? ' - ' + message : ''}`;
    console.log(statusMessage);
    
    // 输出状态到 stdout，让 API 能够捕获
    process.stdout.write(`STATUS:${newStatus}:${message}\n`);
  }

  // 启动浏览器并连接到WhatsApp Web
  async initialize() {
    try {
      this.updateStatus('connecting', '启动WhatsApp Web Blasting管理器...');
      
      // 启动浏览器
      this.browser = await puppeteer.launch({
        headless: false,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor'
        ]
      });

      // 创建新页面
      this.page = await this.browser.newPage();
      
      // 设置用户代理
      await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      
      // 设置视口
      await this.page.setViewport({ width: 1280, height: 720 });

      // 导航到WhatsApp Web
      this.updateStatus('connecting', '正在连接到WhatsApp Web...');
      await this.page.goto('https://web.whatsapp.com/', {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      this.updateStatus('qr_ready', '已导航到WhatsApp Web，等待扫描QR码');
      
      // 等待页面加载
      await delay(3000);
      
      // 检查连接状态
      await this.checkConnection();
      
      return true;
    } catch (error) {
      this.updateStatus('error', `初始化失败: ${error.message}`);
      console.error('❌ 初始化失败:', error.message);
      return false;
    }
  }

  // 检查WhatsApp Web连接状态
  async checkConnection() {
    try {
      // 检查是否已登录
      const loginSelectors = [
        'div[data-testid="chat-list"]',
        'div[data-testid="conversation-list"]',
        'div[data-testid="default-user"]'
      ];

      for (const selector of loginSelectors) {
        const element = await this.page.$(selector);
        if (element) {
          this.isConnected = true;
          this.updateStatus('connected', 'WhatsApp Web已连接');
          return true;
        }
      }

      // 检查是否有QR码
      const qrCodeSelectors = [
        'canvas[aria-label="Scan me!"]',
        'canvas[aria-label="扫描我"]',
        'canvas[data-ref]',
        'canvas'
      ];

      for (const selector of qrCodeSelectors) {
        const element = await this.page.$(selector);
        if (element) {
          this.isConnected = false;
          
          // 尝试截图QR码
          try {
            const qrScreenshot = await element.screenshot({
              type: 'png',
              encoding: 'base64'
            });
            
            // 输出QR码数据
            const qrDataUrl = `data:image/png;base64,${qrScreenshot}`;
            this.updateStatus('qr_ready', `QR码已准备就绪: ${qrDataUrl}`);
            
            // 同时输出到stdout供API捕获
            process.stdout.write(`QR_CODE:${qrDataUrl}\n`);
          } catch (screenshotError) {
            console.error('QR码截图失败:', screenshotError.message);
            this.updateStatus('qr_ready', '请扫描QR码登录WhatsApp Web');
          }
          
          return false;
        }
      }

      this.isConnected = false;
      this.updateStatus('connecting', '无法确定连接状态，继续等待...');
      return false;
    } catch (error) {
      this.updateStatus('error', `检查连接状态失败: ${error.message}`);
      console.error('❌ 检查连接状态失败:', error.message);
      return false;
    }
  }

  // 等待登录完成
  async waitForLogin(timeout = 120000) {
    if (this.isConnected) {
      return true;
    }

    this.updateStatus('qr_ready', '等待登录完成...');
    
    try {
      await this.page.waitForSelector('div[data-testid="chat-list"]', { timeout });
      this.isConnected = true;
      this.updateStatus('connected', 'WhatsApp Web登录成功！');
      return true;
    } catch (error) {
      this.updateStatus('error', '等待登录超时');
      console.log('❌ 等待登录超时');
      return false;
    }
  }

  // 搜索并选择联系人
  async selectContact(phoneNumber) {
    try {
      if (!this.isConnected) {
        throw new Error('WhatsApp Web未连接');
      }

      console.log(`🔍 搜索联系人: ${phoneNumber}`);
      
      // 点击搜索框
      const searchBox = await this.page.$('div[data-testid="chat-list-search"]');
      if (searchBox) {
        await searchBox.click();
        await delay(500);
      }

      // 输入电话号码
      await this.page.keyboard.type(phoneNumber);
      await delay(1000);

      // 等待搜索结果
      const contactSelector = 'div[data-testid="cell-phone-number"]';
      await this.page.waitForSelector(contactSelector, { timeout: 10000 });
      
      // 点击联系人
      const contact = await this.page.$(contactSelector);
      if (contact) {
        await contact.click();
        await delay(1000);
        console.log(`✅ 已选择联系人: ${phoneNumber}`);
        return true;
      }

      return false;
    } catch (error) {
      console.error(`❌ 选择联系人失败: ${error.message}`);
      return false;
    }
  }

  // 发送文本消息
  async sendTextMessage(message) {
    try {
      if (!this.isConnected) {
        throw new Error('WhatsApp Web未连接');
      }

      console.log(`📝 发送消息: ${message.substring(0, 50)}...`);

      // 查找消息输入框
      const messageBox = await this.page.$('div[data-testid="conversation-compose-box-input"]');
      if (!messageBox) {
        throw new Error('找不到消息输入框');
      }

      // 点击输入框
      await messageBox.click();
      await delay(500);

      // 输入消息
      await this.page.keyboard.type(message);
      await delay(500);

      // 发送消息
      await this.page.keyboard.press('Enter');
      await delay(1000);

      console.log(`✅ 消息发送成功`);
      return true;
    } catch (error) {
      console.error(`❌ 发送消息失败: ${error.message}`);
      return false;
    }
  }

  // 保存联系人
  saveContacts(contacts) {
    this.contacts = contacts;
    console.log(`✅ 已保存 ${contacts.length} 个联系人`);
  }

  // 保存消息模板
  saveTemplates(templates) {
    this.templates = templates;
    console.log(`✅ 已保存 ${templates.length} 个模板`);
  }

  // 执行批量发送
  async executeBlast(config) {
    try {
      if (!this.isConnected) {
        throw new Error('WhatsApp Web未连接');
      }

      const { contacts, message, delayBetweenMessages, maxConcurrent } = config;
      
      this.updateStatus('running', `开始批量发送，共 ${contacts.length} 个联系人`);
      
      const results = [];
      let successCount = 0;
      let failureCount = 0;

      // 串行发送（为了安全）
      for (let i = 0; i < contacts.length; i++) {
        const contact = contacts[i];
        
        try {
          console.log(`📱 处理联系人 ${i + 1}/${contacts.length}: ${contact.name} (${contact.phone})`);
          
          // 选择联系人
          const contactSelected = await this.selectContact(contact.phone);
          if (!contactSelected) {
            throw new Error('无法选择联系人');
          }

          // 发送消息
          const messageSent = await this.sendTextMessage(message);
          if (!messageSent) {
            throw new Error('消息发送失败');
          }

          results.push({
            contact: contact,
            status: 'success',
            timestamp: new Date().toISOString()
          });
          
          successCount++;
          console.log(`✅ ${contact.name} 消息发送成功`);
          
        } catch (error) {
          results.push({
            contact: contact,
            status: 'failed',
            error: error.message,
            timestamp: new Date().toISOString()
          });
          
          failureCount++;
          console.error(`❌ ${contact.name} 消息发送失败: ${error.message}`);
        }

        // 延迟（避免被限制）
        if (i < contacts.length - 1) {
          const delay = delayBetweenMessages + Math.random() * 2000; // 添加随机延迟
          console.log(`⏳ 等待 ${Math.round(delay / 1000)} 秒后继续...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }

      this.updateStatus('connected', `批量发送完成: 成功 ${successCount} 个，失败 ${failureCount} 个`);
      
      return {
        success: true,
        total: contacts.length,
        successCount,
        failureCount,
        results
      };

    } catch (error) {
      this.updateStatus('error', `批量发送失败: ${error.message}`);
      console.error('❌ 批量发送失败:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 保存会话记录
  saveBlastSessions() {
    try {
      const sessionData = {
        timestamp: new Date().toISOString(),
        sessions: this.blastSessions
      };
      
      const filePath = path.join(process.cwd(), 'blast-sessions.json');
      fs.writeFileSync(filePath, JSON.stringify(sessionData, null, 2));
      
      console.log(`✅ 会话记录已保存到 ${filePath}`);
    } catch (error) {
      console.error('❌ 保存会话记录失败:', error.message);
    }
  }

  // 获取当前状态
  getStatus() {
    return {
      status: this.status,
      isConnected: this.isConnected,
      currentSession: this.currentSession,
      totalSessions: this.blastSessions.length,
      totalContacts: this.contacts.length
    };
  }

  // 关闭浏览器
  async close() {
    try {
      this.updateStatus('disconnected', '正在关闭WhatsApp Web Blaster...');
      
      if (this.page) {
        await this.page.close();
        console.log('✅ 页面已关闭');
      }
      
      if (this.browser) {
        await this.browser.close();
        console.log('✅ 浏览器已关闭');
      }
      
      this.updateStatus('disconnected', 'WhatsApp Web Blaster已关闭');
    } catch (error) {
      this.updateStatus('error', `关闭失败: ${error.message}`);
      console.error('❌ 关闭失败:', error.message);
    }
  }
}

// 主函数
async function main() {
  const blaster = new WhatsAppWebBlaster();
  
  try {
    // 初始化
    const initialized = await blaster.initialize();
    if (!initialized) {
      console.log('❌ 初始化失败');
      return;
    }

    // 等待登录
    const loggedIn = await blaster.waitForLogin();
    if (!loggedIn) {
      console.log('❌ 登录失败');
      return;
    }

    // 示例联系人数据
    const contacts = [
      { name: '张三', phone: '1234567890' },
      { name: '李四', phone: '0987654321' },
      { name: '王五', phone: '1122334455' }
    ];

    // 保存联系人
    blaster.saveContacts(contacts);

    // 执行批量发送
    const blastConfig = {
      contacts: contacts,
      message: '您好！这是一条测试消息。',
      delayBetweenMessages: 5000, // 5秒间隔
      maxConcurrent: 1 // 串行发送
    };

    const result = await blaster.executeBlast(blastConfig);
    console.log('Blasting结果:', result);

    // 保存会话记录
    blaster.saveBlastSessions();

  } catch (error) {
    console.error('示例执行失败:', error.message);
  } finally {
    // 等待用户操作
    console.log('\n⏳ 按Ctrl+C退出...');
    await new Promise(resolve => {
      process.on('SIGINT', () => {
        console.log('\n🔄 正在关闭...');
        resolve();
      });
    });
    
    await blaster.close();
  }
}

// 如果直接运行此文件，执行主函数
if (require.main === module) {
  console.log('🚀 WhatsApp Web Blasting 管理器');
  console.log('================================');
  main().catch(console.error);
}

module.exports = WhatsAppWebBlaster;
