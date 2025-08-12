import { NextRequest, NextResponse } from 'next/server'
import { spawn } from 'child_process'
import path from 'path'
import os from 'os'

export async function POST(request: NextRequest) {
  try {
    const platform = os.platform()
    let scriptPath: string
    let command: string
    let args: string[]

    // 根据操作系统选择相应的脚本
    if (platform === 'win32') {
      // Windows
      scriptPath = path.join(process.cwd(), 'scripts', 'setup_pywhatkit.bat')
      command = 'cmd'
      args = ['/c', scriptPath]
    } else {
      // Linux/Mac
      scriptPath = path.join(process.cwd(), 'scripts', 'setup_pywhatkit.sh')
      command = 'bash'
      args = [scriptPath]
    }

    console.log(`开始自动安装 PyWhatKit，平台: ${platform}`)
    console.log(`执行脚本: ${scriptPath}`)

    // 调用安装脚本
    const installProcess = spawn(command, args, {
      cwd: process.cwd(),
      timeout: 900000, // 15分钟超时
      stdio: ['pipe', 'pipe', 'pipe']
    })

    let stdout = ''
    let stderr = ''
    let isCompleted = false

    // 收集输出
    installProcess.stdout.on('data', (data) => {
      const output = data.toString()
      stdout += output
      console.log('安装输出:', output)
    })

    installProcess.stderr.on('data', (data) => {
      const output = data.toString()
      stderr += output
      console.error('安装错误:', output)
    })

    // 等待进程完成
    const result = await new Promise((resolve, reject) => {
      installProcess.on('close', (code) => {
        isCompleted = true
        if (code === 0) {
          resolve({
            success: true,
            message: 'PyWhatKit 自动安装完成',
            platform,
            scriptPath,
            exitCode: code,
            stdout,
            stderr
          })
        } else {
          reject(new Error(`安装脚本执行失败 (退出码: ${code}): ${stderr}`))
        }
      })

      installProcess.on('error', (error) => {
        isCompleted = true
        reject(new Error(`启动安装进程失败: ${error.message}`))
      })

      // 超时处理
      setTimeout(() => {
        if (!isCompleted) {
          installProcess.kill()
          reject(new Error('安装超时，请检查网络连接或手动运行安装脚本'))
        }
      }, 900000) // 15分钟超时
    })

    return NextResponse.json(result)

  } catch (error) {
    console.error('PyWhatKit 自动安装失败:', error)
    return NextResponse.json({
      success: false,
      message: '自动安装失败',
      error: error instanceof Error ? error.message : '未知错误',
      platform: os.platform(),
      fallback: {
        manualSteps: [
          'Windows: 双击 scripts/setup_pywhatkit.bat',
          'Linux/Mac: 运行 chmod +x scripts/setup_pywhatkit.sh && ./scripts/setup_pywhatkit.sh',
          '手动安装: pip install -r requirements.txt'
        ]
      }
    }, { status: 500 })
  }
}
