import { WhatsAppBusinessAPI, createWhatsAppBusinessAPI } from './whatsapp-business-api'
import { WhatsAppWebAutomation, createWhatsAppWebAutomation } from './whatsapp-web-automation'
import { FirebaseContact, FirebaseTemplate } from './firebase-data'

export type WhatsAppIntegrationType = 'business-api' | 'web-automation'

export interface WhatsAppConfig {
  type: WhatsAppIntegrationType
  businessAPI?: {
    accessToken: string
    phoneNumberId: string
    businessAccountId: string
    webhookVerifyToken: string
  }
  webAutomation?: {
    sessionPath: string
    headless: boolean
    userAgent: string
  }
}

export interface MessageResult {
  contactId: string
  success: boolean
  messageId?: string
  error?: string
  timestamp: Date
}

export interface BulkMessageOptions {
  delayBetweenMessages: number
  maxConcurrent: number
  randomDelay?: boolean
  onProgress?: (progress: number, current: number, total: number) => void
  onMessageResult?: (result: MessageResult) => void
}

export class WhatsAppManager {
  private config: WhatsAppConfig
  private businessAPI: WhatsAppBusinessAPI | null = null
  private webAutomation: WhatsAppWebAutomation | null = null
  private currentType: WhatsAppIntegrationType | null = null

  constructor(config: WhatsAppConfig) {
    this.config = config
  }

  /**
   * 初始化WhatsApp集成
   */
  async initialize(): Promise<boolean> {
    try {
      if (this.config.type === 'business-api') {
        return await this.initializeBusinessAPI()
      } else if (this.config.type === 'web-automation') {
        return await this.initializeWebAutomation()
      } else {
        throw new Error('不支持的集成类型')
      }
    } catch (error) {
      console.error('初始化WhatsApp集成失败:', error)
      return false
    }
  }

  /**
   * 初始化Business API
   */
  private async initializeBusinessAPI(): Promise<boolean> {
    try {
      if (!this.config.businessAPI) {
        throw new Error('Business API配置缺失')
      }

      this.businessAPI = createWhatsAppBusinessAPI()
      this.currentType = 'business-api'
      
      console.log('✅ WhatsApp Business API初始化成功')
      return true
    } catch (error) {
      console.error('初始化Business API失败:', error)
      return false
    }
  }

  /**
   * 初始化Web自动化
   */
  private async initializeWebAutomation(): Promise<boolean> {
    try {
      if (!this.config.webAutomation) {
        throw new Error('Web自动化配置缺失')
      }

      this.webAutomation = createWhatsAppWebAutomation()
      await this.webAutomation.initialize()
      
      const connected = await this.webAutomation.connect()
      if (connected) {
        this.currentType = 'web-automation'
        console.log('✅ WhatsApp Web自动化初始化成功')
        return true
      } else {
        throw new Error('无法连接到WhatsApp Web')
      }
    } catch (error) {
      console.error('初始化Web自动化失败:', error)
      return false
    }
  }

  /**
   * 发送单条消息
   */
  async sendMessage(to: string, message: string): Promise<MessageResult> {
    try {
      if (this.currentType === 'business-api' && this.businessAPI) {
        const response = await this.businessAPI.sendTextMessage(to, message)
        return {
          contactId: to,
          success: true,
          messageId: response.messages[0].id,
          timestamp: new Date()
        }
      } else if (this.currentType === 'web-automation' && this.webAutomation) {
        const success = await this.webAutomation.sendTextMessage(to, message)
        return {
          contactId: to,
          success,
          timestamp: new Date(),
          error: success ? undefined : '发送失败'
        }
      } else {
        throw new Error('WhatsApp集成未初始化')
      }
    } catch (error) {
      return {
        contactId: to,
        success: false,
        timestamp: new Date(),
        error: error instanceof Error ? error.message : '未知错误'
      }
    }
  }

  /**
   * 批量发送消息
   */
  async sendBulkMessages(
    contacts: FirebaseContact[],
    template: FirebaseTemplate,
    options: BulkMessageOptions
  ): Promise<void> {
    try {
      if (this.currentType === 'business-api' && this.businessAPI) {
        await this.businessAPI.sendBulkMessages(contacts, template, {
          delayBetweenMessages: options.delayBetweenMessages,
          maxConcurrent: options.maxConcurrent,
          onProgress: options.onProgress,
          onMessageSent: (contact, messageId) => {
            options.onMessageResult?.({
              contactId: contact.id || contact.phone,
              success: true,
              messageId,
              timestamp: new Date()
            })
          },
          onMessageFailed: (contact, error) => {
            options.onMessageResult?.({
              contactId: contact.id || contact.phone,
              success: false,
              timestamp: new Date(),
              error
            })
          }
        })
      } else if (this.currentType === 'web-automation' && this.webAutomation) {
        await this.webAutomation.sendBulkMessages(contacts, template, {
          delayBetweenMessages: options.delayBetweenMessages,
          maxConcurrent: options.maxConcurrent,
          randomDelay: options.randomDelay || false,
          onProgress: options.onProgress,
          onMessageSent: (contact, success) => {
            options.onMessageResult?.({
              contactId: contact.id || contact.phone,
              success,
              timestamp: new Date(),
              error: success ? undefined : '发送失败'
            })
          }
        })
      } else {
        throw new Error('WhatsApp集成未初始化')
      }
    } catch (error) {
      console.error('批量发送消息失败:', error)
      throw error
    }
  }

  /**
   * 发送媒体消息
   */
  async sendMediaMessage(
    to: string, 
    mediaType: 'image' | 'video' | 'audio' | 'document',
    mediaUrl: string,
    caption?: string
  ): Promise<MessageResult> {
    try {
      if (this.currentType === 'business-api' && this.businessAPI) {
        const response = await this.businessAPI.sendMediaMessage(to, mediaType, mediaUrl, caption)
        return {
          contactId: to,
          success: true,
          messageId: response.messages[0].id,
          timestamp: new Date()
        }
      } else if (this.currentType === 'web-automation' && this.webAutomation) {
        const success = await this.webAutomation.sendMediaMessage(to, mediaUrl, caption)
        return {
          contactId: to,
          success,
          timestamp: new Date(),
          error: success ? undefined : '发送失败'
        }
      } else {
        throw new Error('WhatsApp集成未初始化')
      }
    } catch (error) {
      return {
        contactId: to,
        success: false,
        timestamp: new Date(),
        error: error instanceof Error ? error.message : '未知错误'
      }
    }
  }

  /**
   * 查询消息状态
   */
  async getMessageStatus(messageId: string): Promise<any> {
    try {
      if (this.currentType === 'business-api' && this.businessAPI) {
        return await this.businessAPI.getMessageStatus(messageId)
      } else if (this.currentType === 'web-automation' && this.webAutomation) {
        // Web自动化无法查询消息状态，返回模拟数据
        return {
          messageId,
          status: 'sent',
          timestamp: new Date().toISOString(),
          note: 'Web自动化模式无法查询详细状态'
        }
      } else {
        throw new Error('WhatsApp集成未初始化')
      }
    } catch (error) {
      console.error('查询消息状态失败:', error)
      throw error
    }
  }

  /**
   * 检查连接状态
   */
  async checkConnection(): Promise<boolean> {
    try {
      if (this.currentType === 'business-api' && this.businessAPI) {
        // Business API总是连接的
        return true
      } else if (this.currentType === 'web-automation' && this.webAutomation) {
        return await this.webAutomation.checkConnection()
      } else {
        return false
      }
    } catch (error) {
      console.error('检查连接状态失败:', error)
      return false
    }
  }

  /**
   * 重新连接
   */
  async reconnect(): Promise<boolean> {
    try {
      if (this.currentType === 'web-automation' && this.webAutomation) {
        return await this.webAutomation.reconnect()
      } else {
        // Business API不需要重新连接
        return true
      }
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
      if (this.currentType === 'web-automation' && this.webAutomation) {
        await this.webAutomation.disconnect()
      }
      // Business API不需要断开连接
    } catch (error) {
      console.error('断开连接失败:', error)
    }
  }

  /**
   * 获取当前集成类型
   */
  getCurrentType(): WhatsAppIntegrationType | null {
    return this.currentType
  }

  /**
   * 获取集成信息
   */
  getIntegrationInfo(): any {
    if (this.currentType === 'business-api') {
      return {
        type: 'business-api',
        status: 'connected',
        features: ['text', 'media', 'templates', 'webhooks', 'status-tracking'],
        rateLimit: '1000 messages/hour',
        compliance: 'Official API'
      }
    } else if (this.currentType === 'web-automation') {
      return {
        type: 'web-automation',
        status: this.webAutomation ? 'connected' : 'disconnected',
        features: ['text', 'basic-media'],
        rateLimit: 'No official limit (use with caution)',
        compliance: 'Unofficial (use at own risk)'
      }
    } else {
      return {
        type: 'none',
        status: 'not-initialized',
        features: [],
        rateLimit: 'N/A',
        compliance: 'N/A'
      }
    }
  }

  /**
   * 切换集成类型
   */
  async switchIntegrationType(newType: WhatsAppIntegrationType): Promise<boolean> {
    try {
      // 断开当前连接
      await this.disconnect()
      
      // 更新配置
      this.config.type = newType
      
      // 重新初始化
      return await this.initialize()
    } catch (error) {
      console.error('切换集成类型失败:', error)
      return false
    }
  }
}

// 创建默认配置的WhatsApp管理器
export const createWhatsAppManager = (type: WhatsAppIntegrationType): WhatsAppManager => {
  const config: WhatsAppConfig = {
    type,
    businessAPI: type === 'business-api' ? {
      accessToken: process.env.NEXT_PUBLIC_WHATSAPP_ACCESS_TOKEN || '',
      phoneNumberId: process.env.NEXT_PUBLIC_WHATSAPP_PHONE_NUMBER_ID || '',
      businessAccountId: process.env.NEXT_PUBLIC_WHATSAPP_BUSINESS_ACCOUNT_ID || '',
      webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || ''
    } : undefined,
    webAutomation: type === 'web-automation' ? {
      sessionPath: './whatsapp-session',
      headless: false,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    } : undefined
  }

  return new WhatsAppManager(config)
}
