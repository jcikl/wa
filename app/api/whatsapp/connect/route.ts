import { NextRequest, NextResponse } from 'next/server'
import { spawn, execSync } from 'child_process'
import path from 'path'
import fs from 'fs'
import EnhancedWhatsAppManager from '@/lib/enhanced-whatsapp-manager'

// 使用增强的WhatsApp管理器
let enhancedManager: EnhancedWhatsAppManager | null = null
let currentProcess: any = null
let processStatus = 'disconnected'
let qrCodeData: string | null = null
let lastStatusCheck = new Date()

// 检查进程是否还在运行
function isProcessRunning(pid: number): boolean {
  try {
    // 在 Windows 上使用 tasklist 命令
    if (process.platform === 'win32') {
      // 使用同步方式检查进程
      try {
        const result = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV`, { encoding: 'utf8' })
        return result.includes(pid.toString())
      } catch {
        return false
      }
    } else {
      // 在 Unix 系统上使用 kill 命令
      process.kill(pid, 0)
      return true
    }
  } catch {
    return false
  }
}

// 初始化增强管理器
function getEnhancedManager(): EnhancedWhatsAppManager {
  if (!enhancedManager) {
    enhancedManager = new EnhancedWhatsAppManager()
  }
  return enhancedManager
}

// 检查 WhatsApp Web 连接状态
async function checkWhatsAppStatus(): Promise<{ status: string; qrCode?: string | null; error?: string; lastCheck?: Date; confidence?: number; method?: string; details?: any }> {
  try {
    // 优先使用增强管理器
    const manager = getEnhancedManager()
    const enhancedStatus = await manager.getEnhancedStatus()
    
    // 如果增强检测成功，返回增强状态
    if (enhancedStatus.confidence > 30) {
      return {
        status: enhancedStatus.status,
        qrCode: enhancedStatus.qrCode,
        error: enhancedStatus.error,
        lastCheck: enhancedStatus.lastCheck,
        confidence: enhancedStatus.confidence,
        method: enhancedStatus.method,
        details: enhancedStatus.details
      }
    }
    
    // 回退到原有检测方式
    if (!currentProcess || !currentProcess.pid) {
      return { status: 'disconnected' }
    }

    // 检查进程是否还在运行
    if (!isProcessRunning(currentProcess.pid)) {
      processStatus = 'disconnected'
      currentProcess = null
      qrCodeData = null
      return { status: 'disconnected', error: '进程已停止' }
    }

    // 返回当前存储的状态
    return { 
      status: processStatus, 
      qrCode: qrCodeData,
      lastCheck: lastStatusCheck,
      confidence: 50, // 原有检测的默认置信度
      method: 'legacy'
    }
  } catch (error) {
    return { 
      status: 'error', 
      error: error instanceof Error ? error.message : '状态检查失败' 
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === 'connect') {
      // 如果已有进程在运行，先停止它
      if (currentProcess) {
        try {
          currentProcess.kill()
        } catch (error) {
          console.log('停止旧进程失败:', error)
        }
        currentProcess = null
      }

      // 启动WhatsApp Web连接进程
      const scriptPath = path.join(process.cwd(), 'whatsapp-web-blaster.js')
      
      // 检查脚本文件是否存在
      if (!fs.existsSync(scriptPath)) {
        return NextResponse.json({
          success: false,
          message: 'WhatsApp Web脚本文件不存在',
          error: 'Script file not found'
        }, { status: 404 })
      }

      const child = spawn('node', [scriptPath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        detached: false
      })

      currentProcess = child
      processStatus = 'connecting'
      lastStatusCheck = new Date()

      // 获取增强管理器并重置
      const manager = getEnhancedManager()
      manager.resetDetectionMethods()

      let output = ''
      let errorOutput = ''

      child.stdout.on('data', (data) => {
        output += data.toString()
        console.log('WhatsApp Web输出:', data.toString())
        
        // 将输出添加到增强管理器
        manager.addProcessOutput(data.toString())
        
        // 解析脚本的输出
        const lines = data.toString().split('\n')
        for (const line of lines) {
          // 解析STATUS:格式输出
          if (line.startsWith('STATUS:')) {
            const parts = line.split(':')
            if (parts.length >= 3) {
              const status = parts[1]
              const message = parts.slice(2).join(':')
              
              console.log('检测到状态更新:', status, message)
              
              switch (status) {
                case 'connecting':
                  processStatus = 'connecting'
                  break
                case 'qr_ready':
                  processStatus = 'qr_ready'
                  // 从消息中提取QR码数据（如果有的话）
                  if (message.includes('data:image')) {
                    const qrMatch = message.match(/data:image[^;]+;base64,[^\s]+/)
                    if (qrMatch) {
                      qrCodeData = qrMatch[0]
                    }
                  }
                  break
                case 'connected':
                  processStatus = 'connected'
                  qrCodeData = null
                  break
                case 'error':
                  processStatus = 'error'
                  break
                case 'disconnected':
                  processStatus = 'disconnected'
                  break
                default:
                  console.log('未知状态:', status)
              }
              
              lastStatusCheck = new Date()
            }
          }
          
          // 解析QR_CODE:格式输出
          if (line.startsWith('QR_CODE:')) {
            const qrData = line.substring(8) // 移除 'QR_CODE:' 前缀
            console.log('检测到QR码数据')
            qrCodeData = qrData
            processStatus = 'qr_ready'
            lastStatusCheck = new Date()
          }
        }
      })

      child.stderr.on('data', (data) => {
        errorOutput += data.toString()
        console.error('WhatsApp Web错误:', data.toString())
        
        // 将错误输出也添加到增强管理器
        manager.addProcessOutput(`ERROR: ${data.toString()}`)
        
        // 检查错误输出中的关键词
        const errorText = data.toString().toLowerCase()
        if (errorText.includes('error') || errorText.includes('失败') || errorText.includes('failed')) {
          processStatus = 'error'
          lastStatusCheck = new Date()
        }
      })

      child.on('close', (code) => {
        console.log(`WhatsApp Web进程结束，退出码: ${code}`)
        processStatus = 'disconnected'
        currentProcess = null
        qrCodeData = null
        
        // 通知增强管理器进程已关闭
        manager.addProcessOutput('PROCESS_CLOSED')
      })

      child.on('error', (error) => {
        console.error('WhatsApp Web进程错误:', error)
        processStatus = 'error'
        currentProcess = null
        
        // 通知增强管理器进程出错
        manager.addProcessOutput(`PROCESS_ERROR: ${error.message}`)
      })

      // 等待一段时间让进程启动
      await new Promise(resolve => setTimeout(resolve, 3000))

      return NextResponse.json({
        success: true,
        message: 'WhatsApp Web连接进程已启动',
        processId: child.pid,
        status: processStatus
      })

    } else if (action === 'status') {
      // 检查连接状态
      const status = await checkWhatsAppStatus()
      lastStatusCheck = new Date()
      
      return NextResponse.json({
        success: true,
        ...status,
        lastCheck: lastStatusCheck,
        processId: currentProcess?.pid
      })
      
    } else if (action === 'toggle-mode') {
      // 切换检测模式
      const manager = getEnhancedManager()
      manager.toggleDetectionMode()
      
      return NextResponse.json({
        success: true,
        message: '检测模式已切换',
        currentMode: manager.getCurrentDetectionMode(),
        methods: manager.getDetectionMethods().map(method => method.name)
      })
      
    } else if (action === 'user-confirm') {
      // 用户手动确认状态
      console.log('收到用户确认请求')
      
      if (!body || !body.status) {
        return NextResponse.json({
          success: false,
          message: '缺少状态参数',
          error: 'Missing status parameter'
        }, { status: 400 })
      }
      
      try {
        const manager = getEnhancedManager()
        manager.setUserConfirmation(body.status)
        
        return NextResponse.json({
          success: true,
          message: '用户状态确认已记录',
          confirmedStatus: body.status
        })
        
      } catch (error) {
        console.error('用户确认请求处理失败:', error)
        return NextResponse.json({
          success: false,
          message: '请求处理失败',
          error: error instanceof Error ? error.message : '未知错误'
        }, { status: 500 })
      }

    } else if (action === 'disconnect') {
      // 断开连接
      if (currentProcess) {
        try {
          currentProcess.kill()
          currentProcess = null
          processStatus = 'disconnected'
          qrCodeData = null
          
          // 重置增强管理器
          const manager = getEnhancedManager()
          manager.resetDetectionMethods()
          
          return NextResponse.json({
            success: true,
            message: 'WhatsApp Web连接已断开',
            status: 'disconnected'
          })
        } catch (error) {
          return NextResponse.json({
            success: false,
            message: '断开连接失败',
            error: error instanceof Error ? error.message : '未知错误'
          }, { status: 500 })
        }
      } else {
        return NextResponse.json({
          success: true,
          message: '没有活动的连接',
          status: 'disconnected'
        })
      }

    } else if (action === 'get-stats') {
      // 获取检测统计信息
      try {
        const manager = getEnhancedManager()
        const stats = manager.getDetectionStats()
        
              return NextResponse.json({
        success: true,
        stats,
        methods: manager.getDetectionMethods().map(method => method.name)
      })
        
      } catch (error) {
        console.error('获取统计信息失败:', error)
        return NextResponse.json({
          success: false,
          message: '获取统计信息失败',
          error: error instanceof Error ? error.message : '未知错误'
        }, { status: 500 })
      }

    } else {
      return NextResponse.json({
        success: false,
        message: '无效的操作',
        error: 'Invalid action'
      }, { status: 400 })
    }

  } catch (error) {
    console.error('WhatsApp Web连接错误:', error)
    return NextResponse.json({
      success: false,
      message: '连接失败',
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}

export async function GET() {
  try {
    // 获取连接状态
    const status = await checkWhatsAppStatus()
    
    return NextResponse.json({
      success: true,
      ...status,
      lastCheck: lastStatusCheck,
      processId: currentProcess?.pid
    })
  } catch (error) {
    console.error('获取状态错误:', error)
    return NextResponse.json({
      success: false,
      message: '获取状态失败',
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}
