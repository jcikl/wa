#!/usr/bin/env python3
"""
Python 环境检查脚本
用于检查 Python 版本、PyWhatKit 安装状态等
"""

import sys
import subprocess
import importlib
import json
import os
from pathlib import Path

def get_python_version():
    """获取 Python 版本"""
    return f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"

def get_python_path():
    """获取 Python 可执行文件路径"""
    return sys.executable

def check_package_installed(package_name):
    """检查包是否已安装"""
    try:
        importlib.import_module(package_name)
        return True
    except ImportError:
        return False

def get_pip_version():
    """获取 pip 版本"""
    try:
        result = subprocess.run([sys.executable, "-m", "pip", "--version"], 
                              capture_output=True, text=True, timeout=10)
        if result.returncode == 0:
            return result.stdout.strip().split()[1]
        return None
    except Exception:
        return None

def get_package_version(package_name):
    """获取包的版本"""
    try:
        module = importlib.import_module(package_name)
        if hasattr(module, '__version__'):
            return module.__version__
        return "unknown"
    except ImportError:
        return None

def check_virtual_env():
    """检查是否在虚拟环境中"""
    return hasattr(sys, 'real_prefix') or (hasattr(sys, 'base_prefix') and sys.base_prefix != sys.prefix)

def get_requirements_file():
    """查找 requirements.txt 文件"""
    current_dir = Path.cwd()
    for req_file in current_dir.glob("requirements*.txt"):
        return str(req_file)
    return None

def main():
    """主函数"""
    try:
        # 检查基本环境
        environment = {
            "pythonPath": get_python_path(),
            "pythonVersion": get_python_version(),
            "pywhatkitInstalled": check_package_installed("pywhatkit"),
            "pipVersion": get_pip_version(),
            "virtualEnv": str(sys.prefix) if check_virtual_env() else None,
            "requirementsFile": get_requirements_file(),
            "dependencies": []
        }
        
        # 检查关键依赖
        key_dependencies = ["pywhatkit", "selenium", "pillow", "requests"]
        for dep in key_dependencies:
            if check_package_installed(dep):
                version = get_package_version(dep)
                environment["dependencies"].append({
                    "name": dep,
                    "installed": True,
                    "version": version
                })
            else:
                environment["dependencies"].append({
                    "name": dep,
                    "installed": False,
                    "version": None
                })
        
        # 输出 JSON 格式结果
        print(json.dumps({
            "success": True,
            "environment": environment
        }, ensure_ascii=False, indent=2))
        
    except Exception as e:
        print(json.dumps({
            "success": False,
            "error": str(e),
            "environment": None
        }, ensure_ascii=False, indent=2))
        sys.exit(1)

if __name__ == "__main__":
    main()
