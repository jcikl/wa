import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, description, contacts, message, mediaPath, mediaType, scheduledTime, repeatType, repeatConfig } = body

    // 验证输入
    if (!name || !contacts || !message || !scheduledTime) {
      return NextResponse.json({
        success: false,
        message: '缺少必要参数'
      }, { status: 400 })
    }

    // 模拟创建定时任务
    const task = {
      id: id || Date.now().toString(),
      name,
      description,
      contacts,
      message,
      mediaPath,
      mediaType,
      scheduledTime: new Date(scheduledTime),
      status: 'pending',
      repeatType: repeatType || 'once',
      repeatConfig: repeatConfig || null,
      createdAt: new Date(),
      nextRun: new Date(scheduledTime)
    }

    return NextResponse.json({
      success: true,
      message: '定时任务创建成功',
      task
    })
  } catch (error) {
    console.error('PyWhatKit 创建定时任务失败:', error)
    return NextResponse.json({
      success: false,
      message: '创建失败',
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const taskId = url.pathname.split('/').pop()

    if (!taskId) {
      return NextResponse.json({
        success: false,
        message: '任务ID不能为空'
      }, { status: 400 })
    }

    // 模拟删除定时任务
    return NextResponse.json({
      success: true,
      message: '定时任务删除成功',
      taskId
    })
  } catch (error) {
    console.error('PyWhatKit 删除定时任务失败:', error)
    return NextResponse.json({
      success: false,
      message: '删除失败',
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}
