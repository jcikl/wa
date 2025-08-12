import { FirebaseContact, FirebaseTemplate } from './firebase-data'

export interface WhatsAppWebConfig {
  sessionPath: string
  headless: boolean
  userAgent: string
  viewport: {
    width: number
    height: number
  }
  timeout: number
  retryAttempts: number
}

export interface WhatsAppWebMessage {
  to: string
  message: string
  type: 'text' | 'image' | 'file'
  mediaPath?: string
}

export interface WhatsAppWebStatus {
  contactId: string
  status: 'pending' | 'sending' | 'sent' | 'failed' | 'delivered'
  messageId?: string
  timestamp: Date
  error?: string
}

export class WhatsAppWebAutomation {
  private config: WhatsAppWebConfig
  private browser: any
  private page: any
  private isConnected: boolean = false
  private messageQueue: WhatsAppWebMessage[] = []
  private isProcessing: boolean = false

  constructor(config: WhatsAppWebConfig) {
    this.config = config
  }

  /**
   * 初始化浏览器
   */
  async initialize(): Promise<void> {
    try {
      // 注意：这里需要在实际项目中安装puppeteer
      // npm install puppeteer
      const puppeteer = await import('puppeteer')
      
      this.browser = await puppeteer.default.launch({
        headless: this.config.headless,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu'
        ],
        userDataDir: this.config.sessionPath
      })

      this.page = await this.browser.newPage()
      
      // 设置用户代理和视口
      await this.page.setUserAgent(this.config.userAgent)
      await this.page.setViewport(this.config.viewport)
      
      // 设置超时
      this.page.setDefaultTimeout(this.config.timeout)
      
      console.log('✅ WhatsApp Web自动化初始化成功')
    } catch (error) {
      console.error('❌ WhatsApp Web自动化初始化失败:', error)
      throw error
    }
  }

  /**
   * 连接到WhatsApp Web
   */
  async connect(): Promise<boolean> {
    try {
      console.log('🔗 正在连接到WhatsApp Web...')
      
      // 导航到WhatsApp Web
      await this.page.goto('https://web.whatsapp.com/', {
        waitUntil: 'networkidle2'
      })

      // 等待QR码出现或已登录
      const qrCodeSelector = 'canvas[aria-label="Scan me!"]'
      const loggedInSelector = 'div[data-testid="chat-list"]'
      
      try {
        // 检查是否已经登录
        await this.page.waitForSelector(loggedInSelector, { timeout: 5000 })
        console.log('✅ 已检测到登录状态')
        this.isConnected = true
        return true
      } catch {
        // 等待QR码扫描
        console.log('📱 请扫描QR码登录...')
        await this.page.waitForSelector(qrCodeSelector, { timeout: 60000 })
        
        // 等待登录完成
        await this.page.waitForSelector(loggedInSelector, { timeout: 120000 })
        console.log('✅ WhatsApp Web登录成功')
        this.isConnected = true
        return true
      }
    } catch (error) {
      console.error('❌ 连接WhatsApp Web失败:', error)
      this.isConnected = false
      return false
    }
  }

  /**
   * 发送文本消息
   */
  async sendTextMessage(to: string, message: string): Promise<boolean> {
    try {
      if (!this.isConnected) {
        throw new Error('WhatsApp Web未连接')
      }

      console.log(`📤 正在发送消息给 ${to}...`)

      // 构建聊天URL
      const chatUrl = `https://web.whatsapp.com/send?phone=${to}&text=${encodeURIComponent(message)}`
      
      // 导航到聊天页面
      await this.page.goto(chatUrl, { waitUntil: 'networkidle2' })
      
      // 等待聊天加载
      await this.page.waitForSelector('div[data-testid="conversation-compose-box-input"]', { timeout: 10000 })
      
      // 等待一下确保页面完全加载
      await this.page.waitForTimeout(2000)
      
      // 点击发送按钮
      const sendButton = await this.page.$('span[data-testid="send"]')
      if (sendButton) {
        await sendButton.click()
        
        // 等待发送完成
        await this.page.waitForTimeout(3000)
        
        // 检查是否发送成功
        const sentStatus = await this.page.$('span[data-testid="msg-meta"]')
        if (sentStatus) {
          console.log(`✅ 消息发送成功: ${to}`)
          return true
        }
      }
      
      console.log(`❌ 消息发送失败: ${to}`)
      return false
      
    } catch (error) {
      console.error(`❌ 发送消息给 ${to} 失败:`, error)
      return false
    }
  }

  /**
   * 发送媒体消息
   */
  async sendMediaMessage(to: string, mediaPath: string, caption?: string): Promise<boolean> {
    try {
      if (!this.isConnected) {
        throw new Error('WhatsApp Web未连接')
      }

      console.log(`📤 正在发送媒体消息给 ${to}...`)

      // 构建聊天URL
      const chatUrl = `https://web.whatsapp.com/send?phone=${to}`
      await this.page.goto(chatUrl, { waitUntil: 'networkidle2' })
      
      // 等待聊天加载
      await this.page.waitForSelector('div[data-testid="conversation-compose-box-input"]', { timeout: 10000 })
      
      // 点击附件按钮
      const attachmentButton = await this.page.$('span[data-testid="attach-menu-plus"]')
      if (attachmentButton) {
        await attachmentButton.click()
        await this.page.waitForTimeout(1000)
        
        // 选择文件
        const fileInput = await this.page.$('input[accept="image/*,video/mp4,video/3gpp,video/quicktime"]')
        if (fileInput) {
          await fileInput.uploadFile(mediaPath)
          await this.page.waitForTimeout(2000)
          
          // 添加说明文字
          if (caption) {
            const captionInput = await this.page.$('div[data-testid="media-caption"]')
            if (captionInput) {
              await captionInput.type(caption)
            }
          }
          
          // 点击发送
          const sendButton = await this.page.$('span[data-testid="send"]')
          if (sendButton) {
            await sendButton.click()
            await this.page.waitForTimeout(3000)
            
            console.log(`✅ 媒体消息发送成功: ${to}`)
            return true
          }
        }
      }
      
      console.log(`❌ 媒体消息发送失败: ${to}`)
      return false
      
    } catch (error) {
      console.error(`❌ 发送媒体消息给 ${to} 失败:`, error)
      return false
    }
  }

  /**
   * 批量发送消息（带延迟和反检测）
   */
  async sendBulkMessages(
    contacts: FirebaseContact[],
    template: FirebaseTemplate,
    options: {
      delayBetweenMessages: number
      maxConcurrent: number
      randomDelay: boolean
      onProgress?: (progress: number, current: number, total: number) => void
      onMessageSent?: (contact: FirebaseContact, success: boolean) => void
    }
  ): Promise<void> {
    const { delayBetweenMessages, maxConcurrent, randomDelay, onProgress, onMessageSent } = options
    const totalContacts = contacts.length
    let completed = 0

    console.log(`🚀 开始批量发送消息，总计 ${totalContacts} 个联系人`)

    // 分批处理，控制并发数
    for (let i = 0; i < totalContacts; i += maxConcurrent) {
      const batch = contacts.slice(i, i + maxConcurrent)
      
      // 并行处理当前批次
      await Promise.all(batch.map(async (contact, batchIndex) => {
        const actualIndex = i + batchIndex
        
        try {
          // 替换模板变量
          let messageText = template.content
          if (template.variables) {
            template.variables.forEach(variable => {
              const value = this.getVariableValue(variable, contact)
              messageText = messageText.replace(new RegExp(`\\{\\{${variable}\\}\\}`, 'g'), value)
            })
          }

          // 发送消息
          const success = await this.sendTextMessage(contact.phone, messageText)
          
          // 调用回调
          onMessageSent?.(contact, success)
          
          completed++
          onProgress?.(Math.round((completed / totalContacts) * 100), completed, totalContacts)

          // 随机延迟（反检测）
          if (randomDelay) {
            const randomDelayTime = delayBetweenMessages + Math.random() * 2000
            await this.page.waitForTimeout(randomDelayTime)
          }

        } catch (error) {
          console.error(`发送消息给 ${contact.name} 失败:`, error)
          onMessageSent?.(contact, false)
          
          completed++
          onProgress?.(Math.round((completed / totalContacts) * 100), completed, totalContacts)
        }
      }))

      // 批次间延迟
      if (i + maxConcurrent < totalContacts) {
        const delay = randomDelay 
          ? delayBetweenMessages + Math.random() * 3000
          : delayBetweenMessages
        
        console.log(`⏳ 批次间延迟 ${Math.round(delay)}ms...`)
        await this.page.waitForTimeout(delay)
      }
    }

    console.log('✅ 批量发送完成')
  }

  /**
   * 获取变量值
   */
  private getVariableValue(variable: string, contact: FirebaseContact): string {
    switch (variable) {
      case 'name':
        return contact.name
      case 'phone':
        return contact.phone
      case 'email':
        return contact.email || ''
      case 'company':
        return contact.company || ''
      case 'offer':
        return '限时8折优惠'
      case 'time':
        return '明天下午2点'
      default:
        return contact.customFields?.[variable] || `[${variable}]`
    }
  }

  /**
   * 检查连接状态
   */
  async checkConnection(): Promise<boolean> {
    try {
      if (!this.page) return false
      
      // 检查页面是否还在WhatsApp Web
      const url = this.page.url()
      if (!url.includes('web.whatsapp.com')) {
        this.isConnected = false
        return false
      }
      
      // 检查是否有聊天列表（表示已登录）
      const chatList = await this.page.$('div[data-testid="chat-list"]')
      this.isConnected = !!chatList
      
      return this.isConnected
    } catch (error) {
      console.error('检查连接状态失败:', error)
      this.isConnected = false
      return false
    }
  }

  /**
   * 重新连接
   */
  async reconnect(): Promise<boolean> {
    try {
      console.log('🔄 正在重新连接...')
      await this.disconnect()
      await this.initialize()
      return await this.connect()
    } catch (error) {
      console.error('重新连接失败:', error)
      return false
    }
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    try {
      this.isConnected = false
      
      if (this.page) {
        await this.page.close()
        this.page = null
      }
      
      if (this.browser) {
        await this.browser.close()
        this.browser = null
      }
      
      console.log('✅ WhatsApp Web连接已断开')
    } catch (error) {
      console.error('断开连接时出错:', error)
    }
  }

  /**
   * 获取会话信息
   */
  async getSessionInfo(): Promise<any> {
    try {
      if (!this.page) return null
      
      // 获取当前用户信息
      const userInfo = await this.page.evaluate(() => {
        const profileElement = document.querySelector('div[data-testid="profile-pic"]')
        const nameElement = document.querySelector('span[data-testid="profile-name"]')
        
        return {
          profilePic: profileElement?.getAttribute('src') || null,
          name: nameElement?.textContent || null,
          timestamp: new Date().toISOString()
        }
      })
      
      return userInfo
    } catch (error) {
      console.error('获取会话信息失败:', error)
      return null
    }
  }

  /**
   * 反检测措施
   */
  async applyAntiDetection(): Promise<void> {
    try {
      if (!this.page) return
      
      // 随机鼠标移动
      await this.page.mouse.move(
        Math.random() * this.config.viewport.width,
        Math.random() * this.config.viewport.height
      )
      
      // 随机滚动
      await this.page.evaluate(() => {
        window.scrollBy(0, Math.random() * 100 - 50)
      })
      
      // 随机延迟
      await this.page.waitForTimeout(Math.random() * 1000)
      
    } catch (error) {
      console.error('应用反检测措施失败:', error)
    }
  }
}

// 创建默认配置
export const createWhatsAppWebAutomation = (): WhatsAppWebAutomation => {
  const config: WhatsAppWebConfig = {
    sessionPath: './whatsapp-session',
    headless: false, // 开发时设为false，生产环境可设为true
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: {
      width: 1280,
      height: 720
    },
    timeout: 30000,
    retryAttempts: 3
  }

  return new WhatsAppWebAutomation(config)
}
