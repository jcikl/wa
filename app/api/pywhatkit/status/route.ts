import { NextRequest, NextResponse } from 'next/server'
import { spawn } from 'child_process'
import path from 'path'

export async function GET(request: NextRequest) {
  try {
    // 获取脚本路径
    const scriptPath = path.join(process.cwd(), 'scripts', 'check_pywhatkit_status.py')
    
    // 调用 Python 状态检查脚本
    const pythonProcess = spawn('python', [scriptPath], {
      cwd: process.cwd(),
      timeout: 30000 // 30秒超时
    })
    
    let stdout = ''
    let stderr = ''
    
    // 收集输出
    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString()
    })
    
    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString()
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
          reject(new Error(`PyWhatKit 状态检查失败 (退出码: ${code}): ${stderr}`))
        }
      })
      
      pythonProcess.on('error', (error) => {
        reject(new Error(`启动 Python 状态检查进程失败: ${error.message}`))
      })
    })
    
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('PyWhatKit 状态检查失败:', error)
    
    // 如果 Python 脚本执行失败，返回错误信息
    return NextResponse.json({
      success: false,
      message: '状态检查失败',
      error: error instanceof Error ? error.message : '未知错误',
      fallback: {
        // 提供基本的回退信息
        isConnected: false,
        connectionType: 'none',
        pythonVersion: 'unknown',
        pywhatkitVersion: null,
        systemInfo: {
          platform: process.platform,
          pythonPath: process.env.PYTHON_PATH || 'python',
          pywhatkitPath: null
        }
      }
    }, { status: 500 })
  }
}
