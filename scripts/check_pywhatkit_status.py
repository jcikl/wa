#!/usr/bin/env python3
"""
PyWhatKit 状态检查脚本
用于检查 PyWhatKit 连接状态和系统信息
"""

import sys
import json
import os
import platform
from pathlib import Path

def get_system_info():
    """获取系统信息"""
    return {
        "platform": platform.system(),
        "platform_version": platform.version(),
        "architecture": platform.architecture()[0],
        "machine": platform.machine(),
        "processor": platform.processor()
    }

def check_pywhatkit_import():
    """检查 PyWhatKit 是否可以正常导入"""
    try:
        import pywhatkit
        return {
            "importable": True,
            "version": getattr(pywhatkit, '__version__', 'unknown'),
            "path": os.path.dirname(pywhatkit.__file__)
        }
    except ImportError as e:
        return {
            "importable": False,
            "error": str(e),
            "version": None,
            "path": None
        }

def check_selenium_status():
    """检查 Selenium 状态"""
    try:
        from selenium import webdriver
        from selenium.webdriver.chrome.service import Service
        from webdriver_manager.chrome import ChromeDriverManager
        
        # 检查 Chrome 驱动
        try:
            driver_path = ChromeDriverManager().install()
            return {
                "available": True,
                "driver_path": driver_path,
                "version": webdriver.__version__
            }
        except Exception as e:
            return {
                "available": False,
                "error": str(e),
                "driver_path": None,
                "version": webdriver.__version__
            }
    except ImportError:
        return {
            "available": False,
            "error": "Selenium 未安装",
            "driver_path": None,
            "version": None
        }

def check_whatsapp_web_access():
    """检查 WhatsApp Web 访问状态"""
    try:
        import requests
        from urllib.parse import urlparse
        
        # 尝试访问 WhatsApp Web
        whatsapp_url = "https://web.whatsapp.com"
        response = requests.get(whatsapp_url, timeout=10)
        
        return {
            "accessible": response.status_code == 200,
            "status_code": response.status_code,
            "url": whatsapp_url
        }
    except Exception as e:
        return {
            "accessible": False,
            "error": str(e),
            "status_code": None,
            "url": None
        }

def main():
    """主函数"""
    try:
        # 检查 Python 环境
        python_info = {
            "executable": sys.executable,
            "version": f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
            "path": os.path.dirname(sys.executable)
        }
        
        # 检查 PyWhatKit
        pywhatkit_info = check_pywhatkit_import()
        
        # 检查 Selenium
        selenium_info = check_selenium_status()
        
        # 检查 WhatsApp Web 访问
        whatsapp_info = check_whatsapp_web_access()
        
        # 获取系统信息
        system_info = get_system_info()
        
        # 综合状态评估
        overall_status = {
            "isConnected": pywhatkit_info["importable"] and selenium_info["available"],
            "connectionType": "whatsapp_web" if pywhatkit_info["importable"] else "none",
            "pythonVersion": python_info["version"],
            "pywhatkitVersion": pywhatkit_info.get("version"),
            "systemInfo": {
                **system_info,
                "pythonPath": python_info["executable"],
                "pywhatkitPath": pywhatkit_info.get("path")
            }
        }
        
        # 输出结果
        output = {
            "success": True,
            **overall_status,
            "details": {
                "python": python_info,
                "pywhatkit": pywhatkit_info,
                "selenium": selenium_info,
                "whatsapp_web": whatsapp_info
            }
        }
        
        print(json.dumps(output, ensure_ascii=False, indent=2))
        
    except Exception as e:
        error_output = {
            "success": False,
            "error": str(e),
            "message": "状态检查过程中发生错误"
        }
        print(json.dumps(error_output, ensure_ascii=False, indent=2))
        sys.exit(1)

if __name__ == "__main__":
    main()
