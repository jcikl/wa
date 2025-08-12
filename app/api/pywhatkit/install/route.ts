import { NextRequest, NextResponse } from 'next/server'
import { spawn } from 'child_process'
import path from 'path'

export async function POST(request: NextRequest) {
  try {
    // 获取脚本路径
    const scriptPath = path.join(process.cwd(), 'scripts', 'install_pywhatkit.py')
    
    // 调用 Python 安装脚本
    const pythonProcess = spawn('python', [scriptPath], {
      cwd: process.cwd(),
      timeout: 600000 // 10分钟超时（安装可能需要较长时间）
    })
    
    let stdout = ''
    let stderr = ''
    
    // 收集输出
    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString()
      console.log('PyWhatKit 安装输出:', data.toString())
    })
    
    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString()
      console.error('PyWhatKit 安装错误:', data.toString())
    })
    
    // 等待进程完成
    const result = await new Promise((resolve, reject) => {
      pythonProcess.on('close', (code) => {
        if (code === 0) {
          try {
            const output = JSON.parse(stdout)
            resolve(output)
          } catch (parseError) {
            reject(new Error(`Python 脚本输出解析失败: ${parseError}`))
          }
        } else {
          reject(new Error(`PyWhatKit 安装失败 (退出码: ${code}): ${stderr}`))
        }
      })
      
      pythonProcess.on('error', (error) => {
        reject(new Error(`启动 Python 安装进程失败: ${error.message}`))
      })
    })
    
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('PyWhatKit 安装失败:', error)
    return NextResponse.json({
      success: false,
      message: '安装失败',
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}
