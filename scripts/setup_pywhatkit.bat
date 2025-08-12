@echo off
echo 正在设置 PyWhatKit 环境...
echo.

REM 检查 Python 是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到 Python，请先安装 Python 3.7+
    pause
    exit /b 1
)

echo Python 已安装，版本:
python --version
echo.

REM 升级 pip
echo 正在升级 pip...
python -m pip install --upgrade pip
echo.

REM 安装依赖
echo 正在安装 PyWhatKit 及其依赖...
python -m pip install -r requirements.txt
echo.

REM 验证安装
echo 正在验证安装...
python scripts/check_python_env.py
echo.

echo 设置完成！
pause
