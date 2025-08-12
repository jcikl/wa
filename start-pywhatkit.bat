@echo off
echo ========================================
echo    PyWhatKit 自动安装启动器
echo ========================================
echo.

REM 检查 Python 是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 错误: 未找到 Python
    echo.
    echo 请先安装 Python 3.7+ 并确保添加到 PATH
    echo 下载地址: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)

echo ✅ Python 已安装
python --version
echo.

REM 检查项目文件
if not exist "scripts\setup_pywhatkit.bat" (
    echo ❌ 错误: 未找到安装脚本
    echo 请确保在项目根目录运行此脚本
    echo.
    pause
    exit /b 1
)

echo ✅ 安装脚本已找到
echo.

REM 开始安装
echo 🚀 开始自动安装 PyWhatKit...
echo 这可能需要几分钟时间，请耐心等待...
echo.

REM 运行安装脚本
call scripts\setup_pywhatkit.bat

echo.
echo ========================================
echo    安装完成！
echo ========================================
echo.
echo 现在您可以:
echo 1. 启动 Next.js 应用: npm run dev
echo 2. 访问 PyWhatKit 管理器
echo 3. 开始使用 WhatsApp 自动化功能
echo.
pause
