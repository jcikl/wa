#!/usr/bin/env python3
"""
PyWhatKit 安装脚本
用于安装 PyWhatKit 及其依赖
"""

import sys
import subprocess
import json
import os
from pathlib import Path

def run_command(command, timeout=300):
    """运行命令并返回结果"""
    try:
        result = subprocess.run(
            command,
            shell=True,
            capture_output=True,
            text=True,
            timeout=timeout,
            cwd=os.getcwd()
        )
        return {
            "success": result.returncode == 0,
            "stdout": result.stdout,
            "stderr": result.stderr,
            "returncode": result.returncode
        }
    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "stdout": "",
            "stderr": "命令执行超时",
            "returncode": -1
        }
    except Exception as e:
        return {
            "success": False,
            "stdout": "",
            "stderr": str(e),
            "returncode": -1
        }

def install_package(package_name, upgrade=False):
    """安装 Python 包"""
    cmd = f"{sys.executable} -m pip install"
    if upgrade:
        cmd += " --upgrade"
    cmd += f" {package_name}"
    
    print(f"正在安装 {package_name}...")
    result = run_command(cmd)
    
    if result["success"]:
        print(f"✅ {package_name} 安装成功")
    else:
        print(f"❌ {package_name} 安装失败: {result['stderr']}")
    
    return result

def main():
    """主函数"""
    try:
        print("开始安装 PyWhatKit 及其依赖...")
        
        # 升级 pip
        print("升级 pip...")
        pip_upgrade = run_command(f"{sys.executable} -m pip install --upgrade pip")
        
        # 安装核心依赖
        dependencies = [
            "pywhatkit",
            "selenium",
            "pillow",
            "requests",
            "webdriver-manager"
        ]
        
        results = {}
        all_success = True
        
        for dep in dependencies:
            result = install_package(dep)
            results[dep] = result
            if not result["success"]:
                all_success = False
        
        # 验证安装
        print("验证安装结果...")
        verification_results = {}
        
        for dep in dependencies:
            try:
                module = __import__(dep)
                version = getattr(module, '__version__', 'unknown')
                verification_results[dep] = {
                    "installed": True,
                    "version": version
                }
            except ImportError:
                verification_results[dep] = {
                    "installed": False,
                    "version": None
                }
                all_success = False
        
        # 输出结果
        output = {
            "success": all_success,
            "message": "PyWhatKit 安装完成" if all_success else "部分包安装失败",
            "installation_results": results,
            "verification_results": verification_results,
            "python_path": sys.executable,
            "python_version": f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
        }
        
        print(json.dumps(output, ensure_ascii=False, indent=2))
        
        if all_success:
            print("🎉 所有依赖安装成功！")
        else:
            print("⚠️ 部分依赖安装失败，请检查错误信息")
            sys.exit(1)
            
    except Exception as e:
        error_output = {
            "success": False,
            "error": str(e),
            "message": "安装过程中发生错误"
        }
        print(json.dumps(error_output, ensure_ascii=False, indent=2))
        sys.exit(1)

if __name__ == "__main__":
    main()
