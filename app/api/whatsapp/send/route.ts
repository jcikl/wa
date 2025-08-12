import { NextRequest, NextResponse } from 'next/server'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import path from 'path'

interface SendRequest {
  contacts: Array<{
    id: string
    name: string
    phone: string
    tags?: string[]
  }>
  message: string
  templateId?: string
  delayBetweenMessages: number
  maxConcurrent: number
  randomizeDelay: boolean
  delayVariation: number
}

interface SendRecord {
  id: string
  contactName: string
  contactPhone: string
  message: string
  status: 'success' | 'failed' | 'pending'
  sendTime: string
  templateId?: string
  templateName?: string
  errorMessage?: string
  retryCount: number
  sessionId: string
}

export async function POST(request: NextRequest) {
  try {
    const body: SendRequest = await request.json()
    
    // 验证请求数据
    if (!body.contacts || body.contacts.length === 0) {
      return NextResponse.json({
        success: false,
        message: '联系人列表不能为空'
      }, { status: 400 })
    }

    if (!body.message.trim()) {
      return NextResponse.json({
        success: false,
        message: '消息内容不能为空'
      }, { status: 400 })
    }

    // 创建发送会话
    const sessionId = `session_${Date.now()}`
    const session = {
      id: sessionId,
      name: `批量发送_${new Date().toLocaleString()}`,
      startTime: new Date().toISOString(),
      totalContacts: body.contacts.length,
      sentCount: 0,
      failedCount: 0,
      status: 'running' as const,
      templateId: body.templateId,
      message: body.message
    }

    // 创建发送记录
    const records: SendRecord[] = body.contacts.map((contact, index) => ({
      id: `record_${Date.now()}_${index}`,
      contactName: contact.name,
      contactPhone: contact.phone,
      message: body.message,
      status: 'pending' as const,
      sendTime: new Date().toISOString(),
      templateId: body.templateId,
      templateName: body.templateId ? `模板${body.templateId}` : undefined,
      retryCount: 0,
      sessionId
    }))

    // 保存会话和记录到文件
    const sessionsFile = path.join(process.cwd(), 'blast-sessions.json')
    const recordsFile = path.join(process.cwd(), 'blast-records.json')

    // 保存会话
    let sessions = []
    if (existsSync(sessionsFile)) {
      const sessionsData = readFileSync(sessionsFile, 'utf8')
      sessions = JSON.parse(sessionsData)
    }
    sessions.push(session)
    writeFileSync(sessionsFile, JSON.stringify(sessions, null, 2))

    // 保存记录
    let allRecords = []
    if (existsSync(recordsFile)) {
      const recordsData = readFileSync(recordsFile, 'utf8')
      allRecords = JSON.parse(recordsData)
    }
    allRecords.push(...records)
    writeFileSync(recordsFile, JSON.stringify(allRecords, null, 2))

    // 模拟发送过程（在实际应用中，这里应该调用WhatsApp Web API）
    const sendResults = await simulateSending(records, body)

    return NextResponse.json({
      success: true,
      message: '发送任务已创建',
      sessionId,
      totalContacts: body.contacts.length,
      results: sendResults
    })

  } catch (error) {
    console.error('发送消息错误:', error)
    return NextResponse.json({
      success: false,
      message: '发送失败',
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}

// 模拟发送过程
async function simulateSending(records: SendRecord[], config: any) {
  const results = []
  
  for (let i = 0; i < records.length; i++) {
    const record = records[i]
    
    // 模拟发送延迟
    const delay = config.randomizeDelay 
      ? config.delayBetweenMessages + (Math.random() * config.delayVariation * 2 - config.delayVariation)
      : config.delayBetweenMessages
    
    await new Promise(resolve => setTimeout(resolve, Math.max(1000, delay)))
    
    // 模拟发送结果（90%成功率）
    const isSuccess = Math.random() > 0.1
    const updatedRecord: SendRecord = {
      ...record,
      status: isSuccess ? 'success' as const : 'failed' as const,
      errorMessage: isSuccess ? undefined : '网络连接超时',
      sendTime: new Date().toISOString()
    }
    
    results.push(updatedRecord)
    
    // 更新记录文件
    updateRecordFile(updatedRecord)
  }
  
  return results
}

// 更新记录文件
function updateRecordFile(updatedRecord: SendRecord) {
  try {
    const recordsFile = path.join(process.cwd(), 'blast-records.json')
    if (existsSync(recordsFile)) {
      const recordsData = readFileSync(recordsFile, 'utf8')
      const records = JSON.parse(recordsData)
      
      const index = records.findIndex((r: SendRecord) => r.id === updatedRecord.id)
      if (index !== -1) {
        records[index] = updatedRecord
        writeFileSync(recordsFile, JSON.stringify(records, null, 2))
      }
    }
  } catch (error) {
    console.error('更新记录文件失败:', error)
  }
}

export async function GET() {
  try {
    // 获取发送历史
    const recordsFile = path.join(process.cwd(), 'blast-records.json')
    const sessionsFile = path.join(process.cwd(), 'blast-sessions.json')
    
    let records = []
    let sessions = []
    
    if (existsSync(recordsFile)) {
      const recordsData = readFileSync(recordsFile, 'utf8')
      records = JSON.parse(recordsData)
    }
    
    if (existsSync(sessionsFile)) {
      const sessionsData = readFileSync(sessionsFile, 'utf8')
      sessions = JSON.parse(sessionsData)
    }
    
    return NextResponse.json({
      success: true,
      records,
      sessions
    })
    
  } catch (error) {
    console.error('获取发送历史错误:', error)
    return NextResponse.json({
      success: false,
      message: '获取历史失败',
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}
