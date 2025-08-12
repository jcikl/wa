import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { contacts, message, mediaType, mediaPath, templateId, delayBetweenMessages, maxConcurrent, randomizeDelay, delayVariation, useGroupMode, groupIds } = body

    // 验证输入
    if (!contacts || contacts.length === 0) {
      return NextResponse.json({
        success: false,
        message: '联系人列表不能为空'
      }, { status: 400 })
    }

    if (!message && mediaType === 'text') {
      return NextResponse.json({
        success: false,
        message: '消息内容不能为空'
      }, { status: 400 })
    }

    if (mediaType !== 'text' && !mediaPath) {
      return NextResponse.json({
        success: false,
        message: '媒体文件路径不能为空'
      }, { status: 400 })
    }

    // 模拟发送过程
    const results = contacts.map((contact: any, index: number) => {
      // 模拟随机成功/失败
      const isSuccess = Math.random() > 0.1 // 90% 成功率
      
      return {
        contactId: contact.id || `contact_${index}`,
        phone: contact.phone,
        status: isSuccess ? 'success' : 'failed',
        message: isSuccess ? '发送成功' : '发送失败',
        timestamp: new Date().toISOString()
      }
    })

    const successCount = results.filter((r: any) => r.status === 'success').length
    const failedCount = results.filter((r: any) => r.status === 'failed').length

    return NextResponse.json({
      success: true,
      message: `批量发送完成，成功 ${successCount} 个，失败 ${failedCount} 个`,
      results,
      summary: {
        total: contacts.length,
        success: successCount,
        failed: failedCount,
        mediaType,
        mediaPath,
        templateId,
        delayBetweenMessages,
        maxConcurrent,
        randomizeDelay,
        delayVariation,
        useGroupMode,
        groupIds
      }
    })
  } catch (error) {
    console.error('PyWhatKit 发送消息失败:', error)
    return NextResponse.json({
      success: false,
      message: '发送失败',
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}
