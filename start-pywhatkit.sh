#!/bin/bash

echo "========================================"
echo "    PyWhatKit 自动安装启动器"
echo "========================================"
echo

# 检查 Python 是否安装
if ! command -v python3 &> /dev/null; then
    echo "❌ 错误: 未找到 Python3"
    echo
    echo "请先安装 Python 3.7+ 并确保添加到 PATH"
    echo "Ubuntu/Debian: sudo apt install python3 python3-pip"
    echo "CentOS/RHEL: sudo yum install python3 python3-pip"
    echo "macOS: brew install python3"
    echo
    exit 1
fi

echo "✅ Python 已安装"
python3 --version
echo

# 检查项目文件
if [ ! -f "scripts/setup_pywhatkit.sh" ]; then
    echo "❌ 错误: 未找到安装脚本"
    echo "请确保在项目根目录运行此脚本"
    echo
    exit 1
fi

echo "✅ 安装脚本已找到"
echo

# 给脚本执行权限
chmod +x scripts/setup_pywhatkit.sh

# 开始安装
echo "🚀 开始自动安装 PyWhatKit..."
echo "这可能需要几分钟时间，请耐心等待..."
echo

# 运行安装脚本
./scripts/setup_pywhatkit.sh

echo
echo "========================================"
echo "    安装完成！"
echo "========================================"
echo
echo "现在您可以:"
echo "1. 启动 Next.js 应用: npm run dev"
echo "2. 访问 PyWhatKit 管理器"
echo "3. 开始使用 WhatsApp 自动化功能"
echo
