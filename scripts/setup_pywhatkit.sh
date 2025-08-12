#!/bin/bash

echo "正在设置 PyWhatKit 环境..."
echo

# 检查 Python 是否安装
if ! command -v python3 &> /dev/null; then
    echo "错误: 未找到 Python3，请先安装 Python 3.7+"
    exit 1
fi

echo "Python 已安装，版本:"
python3 --version
echo

# 升级 pip
echo "正在升级 pip..."
python3 -m pip install --upgrade pip
echo

# 安装依赖
echo "正在安装 PyWhatKit 及其依赖..."
python3 -m pip install -r requirements.txt
echo

# 验证安装
echo "正在验证安装..."
python3 scripts/check_python_env.py
echo

echo "设置完成！"
