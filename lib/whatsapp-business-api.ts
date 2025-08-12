import { FirebaseContact, FirebaseTemplate } from './firebase-data'

export interface WhatsAppBusinessAPIConfig {
  accessToken: string
  phoneNumberId: string
  businessAccountId: string
  webhookVerifyToken: string
  apiVersion: string
}

export interface WhatsAppMessage {
  messaging_product: 'whatsapp'
  recipient_type: 'individual'
  to: string
  type: 'text' | 'image' | 'video' | 'audio' | 'document' | 'template' | 'interactive'
  text?: {
    body: string
    preview_url?: boolean
  }
  template?: {
    name: string
    language: {
      code: string
    }
    components?: any[]
  }
  image?: {
    link: string
    caption?: string
  }
}

export interface WhatsAppResponse {
  messaging_product: string
  contacts: Array<{
    input: string
    wa_id: string
  }>
  messages: Array<{
    id: string
  }>
}

export interface MessageStatus {
  messageId: string
  status: 'sent' | 'delivered' | 'read' | 'failed'
  timestamp: string
  recipientId: string
  pricing?: {
    billable: boolean
    pricing_model: string
    category: string
  }
}

export class WhatsAppBusinessAPI {
  private config: WhatsAppBusinessAPIConfig
  private baseUrl: string

  constructor(config: WhatsAppBusinessAPIConfig) {
    this.config = config
    this.baseUrl = `https://graph.facebook.com/v${config.apiVersion}/${config.phoneNumberId}`
  }

  /**
   * 发送文本消息
   */
  async sendTextMessage(to: string, text: string): Promise<WhatsAppResponse> {
    const message: WhatsAppMessage = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: { body: text }
    }

    return this.sendMessage(message)
  }

  /**
   * 发送模板消息
   */
  async sendTemplateMessage(
    to: string, 
    templateName: string, 
    languageCode: string = 'zh_CN',
    components?: any[]
  ): Promise<WhatsAppResponse> {
    const message: WhatsAppMessage = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'template',
      template: {
        name: templateName,
        language: { code: languageCode },
        components
      }
    }

    return this.sendMessage(message)
  }

  /**
   * 发送媒体消息
   */
  async sendMediaMessage(
    to: string, 
    mediaType: 'image' | 'video' | 'audio' | 'document',
    mediaUrl: string,
    caption?: string
  ): Promise<WhatsAppResponse> {
    const message: WhatsAppMessage = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: mediaType,
      [mediaType]: {
        link: mediaUrl,
        ...(caption && { caption })
      }
    } as any

    return this.sendMessage(message)
  }

  /**
   * 发送消息的核心方法
   */
  private async sendMessage(message: WhatsAppMessage): Promise<WhatsAppResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(message)
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(`WhatsApp API Error: ${error.error?.message || response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('发送WhatsApp消息失败:', error)
      throw error
    }
  }

  /**
   * 查询消息状态
   */
  async getMessageStatus(messageId: string): Promise<MessageStatus> {
    try {
      const response = await fetch(`${this.baseUrl}/messages?ids=${messageId}`, {
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`
        }
      })

      if (!response.ok) {
        throw new Error(`查询消息状态失败: ${response.statusText}`)
      }

      const data = await response.json()
      return data.messages[0] as MessageStatus
    } catch (error) {
      console.error('查询消息状态失败:', error)
      throw error
    }
  }

  /**
   * 验证webhook
   */
  verifyWebhook(mode: string, token: string, challenge: string): string | null {
    if (mode === 'subscribe' && token === this.config.webhookVerifyToken) {
      return challenge
    }
    return null
  }

  /**
   * 处理webhook事件
   */
  async handleWebhookEvent(event: any): Promise<void> {
    try {
      if (event.entry && event.entry[0]?.changes) {
        const change = event.entry[0].changes[0]
        
        if (change.value?.messages) {
          // 处理接收到的消息
          for (const message of change.value.messages) {
            await this.processIncomingMessage(message)
          }
        }

        if (change.value?.statuses) {
          // 处理消息状态更新
          for (const status of change.value.statuses) {
            await this.processMessageStatus(status)
          }
        }
      }
    } catch (error) {
      console.error('处理webhook事件失败:', error)
    }
  }

  /**
   * 处理接收到的消息
   */
  private async processIncomingMessage(message: any): Promise<void> {
    console.log('收到新消息:', message)
    // 这里可以添加消息处理逻辑，比如自动回复、消息存储等
  }

  /**
   * 处理消息状态更新
   */
  private async processMessageStatus(status: any): Promise<void> {
    console.log('消息状态更新:', status)
    // 这里可以更新数据库中的消息状态
  }

  /**
   * 批量发送消息（带延迟和限流）
   */
  async sendBulkMessages(
    contacts: FirebaseContact[],
    template: FirebaseTemplate,
    options: {
      delayBetweenMessages: number
      maxConcurrent: number
      onProgress?: (progress: number, current: number, total: number) => void
      onMessageSent?: (contact: FirebaseContact, messageId: string) => void
      onMessageFailed?: (contact: FirebaseContact, error: string) => void
    }
  ): Promise<void> {
    const { delayBetweenMessages, maxConcurrent, onProgress, onMessageSent, onMessageFailed } = options
    const totalContacts = contacts.length
    let completed = 0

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
          const response = await this.sendTextMessage(contact.phone, messageText)
          const messageId = response.messages[0].id

          // 调用成功回调
          onMessageSent?.(contact, messageId)
          
          completed++
          onProgress?.(Math.round((completed / totalContacts) * 100), completed, totalContacts)

        } catch (error) {
          console.error(`发送消息给 ${contact.name} 失败:`, error)
          onMessageFailed?.(contact, error instanceof Error ? error.message : '未知错误')
          
          completed++
          onProgress?.(Math.round((completed / totalContacts) * 100), completed, totalContacts)
        }
      }))

      // 批次间延迟
      if (i + maxConcurrent < totalContacts) {
        await new Promise(resolve => setTimeout(resolve, delayBetweenMessages))
      }
    }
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
   * 获取API使用统计
   */
  async getAPIUsage(): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/insights?metric=phone_quality_rating`, {
        headers: {
          'Authorization': `Bearer ${this.config.accessToken}`
        }
      })

      if (!response.ok) {
        throw new Error(`获取API使用统计失败: ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('获取API使用统计失败:', error)
      throw error
    }
  }
}

// 创建默认配置
export const createWhatsAppBusinessAPI = (): WhatsAppBusinessAPI => {
  const config: WhatsAppBusinessAPIConfig = {
    accessToken: process.env.NEXT_PUBLIC_WHATSAPP_ACCESS_TOKEN || '',
    phoneNumberId: process.env.NEXT_PUBLIC_WHATSAPP_PHONE_NUMBER_ID || '',
    businessAccountId: process.env.NEXT_PUBLIC_WHATSAPP_BUSINESS_ACCOUNT_ID || '',
    webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '',
    apiVersion: '18.0'
  }

  return new WhatsAppBusinessAPI(config)
}
