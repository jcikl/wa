import { spawn, execSync } from 'child_process'
import path from 'path'
import fs from 'fs'

export interface DetectionMethod {
  name: string
  description: string
  confidence: number
  enabled: boolean
  lastCheck?: Date
  lastResult?: any
}

export interface EnhancedStatus {
  status: string
  qrCode?: string | null
  error?: string
  lastCheck: Date
  confidence: number
  method: string
  details: any
  detectionMethods: DetectionMethod[]
}

export class EnhancedWhatsAppManager {
  private detectionMethods: DetectionMethod[]
  private currentMode: string
  private userConfirmation: string | null = null
  private lastUserConfirmation: Date | null = null
  private processOutput: string[] = []
  private maxOutputLines = 100

  constructor() {
    this.currentMode = 'auto'
    this.detectionMethods = [
      {
        name: 'process_output',
        description: '进程输出解析',
        confidence: 80,
        enabled: true
      },
      {
        name: 'process_status',
        description: '进程状态检查',
        confidence: 70,
        enabled: true
      },
      {
        name: 'user_confirmation',
        description: '用户手动确认',
        confidence: 95,
        enabled: true
      },
      {
        name: 'browser_detection',
        description: '浏览器状态检测',
        confidence: 85,
        enabled: true // 已启用
      },
      {
        name: 'network_analysis',
        description: '网络连接分析',
        confidence: 60,
        enabled: true // 已启用
      }
    ]
  }

  // 获取当前检测模式
  getCurrentDetectionMode(): string {
    return this.currentMode
  }

  // 获取所有检测方法
  getDetectionMethods(): DetectionMethod[] {
    return this.detectionMethods
  }

  // 切换检测模式
  toggleDetectionMode(): void {
    this.currentMode = this.currentMode === 'auto' ? 'manual' : 'auto'
    console.log(`检测模式已切换为: ${this.currentMode}`)
  }

  // 启用/禁用特定检测方法
  toggleDetectionMethod(methodName: string): void {
    const method = this.detectionMethods.find(m => m.name === methodName)
    if (method) {
      method.enabled = !method.enabled
      console.log(`检测方法 ${methodName} 已${method.enabled ? '启用' : '禁用'}`)
    }
  }

  // 设置用户确认状态
  setUserConfirmation(status: string): void {
    this.userConfirmation = status
    this.lastUserConfirmation = new Date()
    
    // 更新用户确认方法的置信度
    const userMethod = this.detectionMethods.find(m => m.name === 'user_confirmation')
    if (userMethod) {
      userMethod.lastCheck = this.lastUserConfirmation
      userMethod.lastResult = status
    }
    
    console.log(`用户确认状态: ${status}`)
  }

  // 添加进程输出
  addProcessOutput(output: string): void {
    this.processOutput.push(output)
    
    // 保持输出行数在限制内
    if (this.processOutput.length > this.maxOutputLines) {
      this.processOutput.shift()
    }
  }

  // 进程输出解析检测
  private async detectFromProcessOutput(): Promise<{ status: string; confidence: number; details: any }> {
    try {
      const method = this.detectionMethods.find(m => m.name === 'process_output')
      if (!method || !method.enabled) {
        return { status: 'unknown', confidence: 0, details: {} }
      }

      let detectedStatus = 'unknown'
      let confidence = 0
      let details: any = {}

      // 分析最近的输出
      const recentOutput = this.processOutput.slice(-20).join('\n')
      
      // 检测状态关键词
      if (recentOutput.includes('STATUS:connecting')) {
        detectedStatus = 'connecting'
        confidence = 75
        details = { method: 'output_parsing', keyword: 'connecting' }
      } else if (recentOutput.includes('STATUS:qr_ready')) {
        detectedStatus = 'qr_ready'
        confidence = 85
        
        // 尝试提取QR码数据
        const qrMatch = recentOutput.match(/QR_CODE:(data:image[^;\s]+)/)
        if (qrMatch) {
          details = { method: 'output_parsing', keyword: 'qr_ready', qrCode: qrMatch[1] }
        } else {
          details = { method: 'output_parsing', keyword: 'qr_ready' }
        }
      } else if (recentOutput.includes('STATUS:connected')) {
        detectedStatus = 'connected'
        confidence = 90
        details = { method: 'output_parsing', keyword: 'connected' }
      } else if (recentOutput.includes('STATUS:error')) {
        detectedStatus = 'error'
        confidence = 80
        details = { method: 'output_parsing', keyword: 'error' }
      } else if (recentOutput.includes('STATUS:disconnected')) {
        detectedStatus = 'disconnected'
        confidence = 85
        details = { method: 'output_parsing', keyword: 'disconnected' }
      }

      // 更新方法状态
      method.lastCheck = new Date()
      method.lastResult = detectedStatus
      method.confidence = confidence

      return { status: detectedStatus, confidence, details }
         } catch (error) {
       console.error('进程输出检测失败:', error)
       return { status: 'unknown', confidence: 0, details: { error: error instanceof Error ? error.message : '未知错误' } }
    }
  }

  // 进程状态检测
  private async detectFromProcessStatus(): Promise<{ status: string; confidence: number; details: any }> {
    try {
      const method = this.detectionMethods.find(m => m.name === 'process_status')
      if (!method || !method.enabled) {
        return { status: 'unknown', confidence: 0, details: {} }
      }

      // 这里可以添加更复杂的进程状态检测逻辑
      // 比如检查特定端口、进程树等
      
      const detectedStatus = 'unknown'
      const confidence = 50
      const details = { method: 'process_status', note: '基础进程状态检测' }

      // 更新方法状态
      method.lastCheck = new Date()
      method.lastResult = detectedStatus
      method.confidence = confidence

      return { status: detectedStatus, confidence, details }
         } catch (error) {
       console.error('进程状态检测失败:', error)
       return { status: 'unknown', confidence: 0, details: { error: error instanceof Error ? error.message : '未知错误' } }
    }
  }

  // 用户确认检测
  private async detectFromUserConfirmation(): Promise<{ status: string; confidence: number; details: any }> {
    try {
      const method = this.detectionMethods.find(m => m.name === 'user_confirmation')
      if (!method || !method.enabled) {
        return { status: 'unknown', confidence: 0, details: {} }
      }

      if (!this.userConfirmation || !this.lastUserConfirmation) {
        return { status: 'unknown', confidence: 0, details: {} }
      }

      // 检查用户确认是否过期（超过5分钟）
      const now = new Date()
      const timeDiff = now.getTime() - this.lastUserConfirmation.getTime()
      const isExpired = timeDiff > 5 * 60 * 1000 // 5分钟

      if (isExpired) {
        this.userConfirmation = null
        this.lastUserConfirmation = null
        return { status: 'unknown', confidence: 0, details: { note: '用户确认已过期' } }
      }

      const confidence = 95
      const details = { 
        method: 'user_confirmation', 
        userStatus: this.userConfirmation,
        confirmedAt: this.lastUserConfirmation,
        timeSinceConfirmation: Math.round(timeDiff / 1000) + '秒'
      }

      // 更新方法状态
      method.lastCheck = new Date()
      method.lastResult = this.userConfirmation
      method.confidence = confidence

      return { status: this.userConfirmation, confidence, details }
         } catch (error) {
       console.error('用户确认检测失败:', error)
       return { status: 'unknown', confidence: 0, details: { error: error instanceof Error ? error.message : '未知错误' } }
    }
  }

  // 浏览器状态检测
  private async detectFromBrowser(): Promise<{ status: string; confidence: number; details: any }> {
    try {
      const method = this.detectionMethods.find(m => m.name === 'browser_detection')
      if (!method || !method.enabled) {
        return { status: 'unknown', confidence: 0, details: {} }
      }

      // 检查Chrome/Chromium进程
      const { execSync } = require('child_process')
      let detectedStatus = 'unknown'
      let confidence = 60
      let details: any = { method: 'browser_detection' }

      try {
        if (process.platform === 'win32') {
          // Windows: 检查Chrome进程
          const result = execSync('tasklist /FI "IMAGENAME eq chrome.exe" /FO CSV', { encoding: 'utf8' })
          if (result.includes('chrome.exe')) {
            detectedStatus = 'browser_running'
            confidence = 85
            details.chromeProcesses = result.split('\n').filter((line: string) => line.includes('chrome.exe')).length
            details.platform = 'windows'
          }
                 } else if (process.platform === 'linux') {
           // Linux: 检查Chrome进程
           const result = execSync('ps aux | grep -i chrome | grep -v grep', { encoding: 'utf8' })
           if (result.trim()) {
             detectedStatus = 'browser_running'
             confidence = 85
             details.chromeProcesses = result.split('\n').filter((line: string) => line.trim()).length
             details.platform = 'linux'
           }
                 } else if (process.platform === 'darwin') {
           // macOS: 检查Chrome进程
           const result = execSync('ps aux | grep -i "Google Chrome" | grep -v grep', { encoding: 'utf8' })
           if (result.trim()) {
             detectedStatus = 'browser_running'
             confidence = 85
             details.chromeProcesses = result.split('\n').filter((line: string) => line.trim()).length
             details.platform = 'macos'
           }
        }

        // 检查端口占用情况（WhatsApp Web通常使用特定端口）
        try {
          const netstatResult = execSync('netstat -an | findstr :3000', { encoding: 'utf8' })
          if (netstatResult.includes('LISTENING')) {
            details.localPort = 3000
            details.portStatus = 'listening'
            confidence += 10 // 端口监听增加置信度
          }
        } catch (portError) {
          details.portStatus = 'not_listening'
        }

      } catch (execError) {
        detectedStatus = 'browser_unknown'
        confidence = 40
        details.error = '无法检测浏览器进程'
      }

      // 更新方法状态
      method.lastCheck = new Date()
      method.lastResult = detectedStatus
      method.confidence = confidence

      return { status: detectedStatus, confidence, details }
    } catch (error) {
      console.error('浏览器检测失败:', error)
      return { status: 'unknown', confidence: 0, details: { error: error instanceof Error ? error.message : '未知错误' } }
    }
  }

  // 网络分析检测
  private async detectFromNetwork(): Promise<{ status: string; confidence: number; details: any }> {
    try {
      const method = this.detectionMethods.find(m => m.name === 'network_analysis')
      if (!method || !method.enabled) {
        return { status: 'unknown', confidence: 0, details: {} }
      }

      // 网络连接分析
      const { execSync } = require('child_process')
      let detectedStatus = 'unknown'
      let confidence = 50
      let details: any = { method: 'network_analysis' }

      try {
        // 检查网络连接状态
        if (process.platform === 'win32') {
          // Windows: 检查网络连接
          const netstatResult = execSync('netstat -an | findstr ESTABLISHED', { encoding: 'utf8' })
          const connections = netstatResult.split('\n').filter((line: string) => line.trim())
          details.totalConnections = connections.length
          
          // 检查是否有到WhatsApp相关域名的连接
          const whatsappConnections = connections.filter((line: string) => 
            line.includes('whatsapp') || line.includes('facebook') || line.includes('443')
          )
          details.whatsappConnections = whatsappConnections.length
          
          if (whatsappConnections.length > 0) {
            detectedStatus = 'network_active'
            confidence = 75
            details.status = 'whatsapp_connections_found'
          } else {
            detectedStatus = 'network_available'
            confidence = 60
            details.status = 'general_connections_only'
          }
        } else {
          // Linux/macOS: 检查网络连接
          const netstatResult = execSync('netstat -an | grep ESTABLISHED', { encoding: 'utf8' })
          const connections = netstatResult.split('\n').filter((line: string) => line.trim())
          details.totalConnections = connections.length
          
          // 检查WhatsApp相关连接
          const whatsappConnections = connections.filter((line: string) => 
            line.includes('whatsapp') || line.includes('facebook') || line.includes('443')
          )
          details.whatsappConnections = whatsappConnections.length
          
          if (whatsappConnections.length > 0) {
            detectedStatus = 'network_active'
            confidence = 75
            details.status = 'whatsapp_connections_found'
          } else {
            detectedStatus = 'network_available'
            confidence = 60
            details.status = 'general_connections_only'
          }
        }

        // 检查本地端口监听状态
        try {
          const localPorts = execSync('netstat -an | grep LISTEN', { encoding: 'utf8' })
          const listeningPorts = localPorts.split('\n').filter((line: string) => line.trim())
          details.listeningPorts = listeningPorts.length
          
          // 检查开发服务器端口
          if (localPorts.includes(':3000') || localPorts.includes(':3001')) {
            details.devServerPort = true
            confidence += 10
          }
        } catch (portError) {
          details.portCheck = 'failed'
        }

      } catch (execError) {
        detectedStatus = 'network_unknown'
        confidence = 40
        details.error = '无法检测网络状态'
      }

      // 更新方法状态
      method.lastCheck = new Date()
      method.lastResult = detectedStatus
      method.confidence = confidence

      return { status: detectedStatus, confidence, details }
    } catch (error) {
      console.error('网络分析失败:', error)
      return { status: 'unknown', confidence: 0, details: { error: error instanceof Error ? error.message : '未知错误' } }
    }
  }

  // 获取增强状态
  async getEnhancedStatus(): Promise<EnhancedStatus> {
    try {
      const results = await Promise.all([
        this.detectFromProcessOutput(),
        this.detectFromProcessStatus(),
        this.detectFromUserConfirmation(),
        this.detectFromBrowser(),
        this.detectFromNetwork()
      ])

      // 过滤有效结果
      const validResults = results.filter(r => r.confidence > 0)
      
      if (validResults.length === 0) {
        return {
          status: 'unknown',
          lastCheck: new Date(),
          confidence: 0,
          method: 'none',
          details: { note: '没有可用的检测方法' },
          detectionMethods: this.detectionMethods
        }
      }

      // 按置信度排序，选择最高置信度的结果
      validResults.sort((a, b) => b.confidence - a.confidence)
      const bestResult = validResults[0]

      // 计算综合置信度
      const totalConfidence = validResults.reduce((sum, r) => sum + r.confidence, 0)
      const averageConfidence = totalConfidence / validResults.length
      const finalConfidence = Math.min(95, averageConfidence + (bestResult.confidence * 0.1))

      // 合并所有检测方法的详细信息
      const allDetails = validResults.reduce((acc, r, index) => {
        acc[`method_${index + 1}`] = {
          method: r.details.method,
          status: r.status,
          confidence: r.confidence
        }
        return acc
      }, {} as any)

      return {
        status: bestResult.status,
        lastCheck: new Date(),
        confidence: Math.round(finalConfidence),
        method: bestResult.details.method,
        details: {
          ...bestResult.details,
          allMethods: allDetails,
          totalMethods: validResults.length,
          averageConfidence: Math.round(averageConfidence)
        },
        detectionMethods: this.detectionMethods
      }

         } catch (error) {
       console.error('获取增强状态失败:', error)
       return {
         status: 'error',
         lastCheck: new Date(),
         confidence: 0,
         method: 'error',
         details: { error: error instanceof Error ? error.message : '未知错误' },
         detectionMethods: this.detectionMethods
       }
    }
  }

  // 重置所有检测方法
  resetDetectionMethods(): void {
    this.detectionMethods.forEach(method => {
      method.lastCheck = undefined
      method.lastResult = undefined
    })
    this.userConfirmation = null
    this.lastUserConfirmation = null
    this.processOutput = []
    console.log('所有检测方法已重置')
  }

  // 获取检测统计信息
  getDetectionStats(): any {
    const enabledMethods = this.detectionMethods.filter(m => m.enabled)
    const totalChecks = enabledMethods.reduce((sum, m) => sum + (m.lastCheck ? 1 : 0), 0)
    
    return {
      totalMethods: this.detectionMethods.length,
      enabledMethods: enabledMethods.length,
      totalChecks,
      lastCheck: enabledMethods.reduce((latest, m) => {
        if (!m.lastCheck) return latest
        if (!latest || m.lastCheck > latest) return m.lastCheck
        return latest
      }, null as Date | null),
      averageConfidence: Math.round(
        enabledMethods.reduce((sum, m) => sum + m.confidence, 0) / enabledMethods.length
      )
    }
  }
}

export default EnhancedWhatsAppManager
