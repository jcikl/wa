'use client'

import React, { useState } from 'react'
import { LoginForm } from './login-form'
import { SignUpForm } from './signup-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Mail, Lock } from 'lucide-react'

type AuthMode = 'login' | 'signup'

export function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('login')

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center mr-3">
              <Mail className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">WhatsApp Blaster</h1>
          </div>
          <p className="text-gray-600">
            专业的 WhatsApp 营销工具，助您轻松管理联系人和群发消息
          </p>
        </div>

        {/* Auth Forms */}
        {mode === 'login' ? (
          <LoginForm
            onSwitchToSignUp={() => setMode('signup')}
            onForgotPassword={() => {
              // TODO: 实现忘记密码功能
              console.log('忘记密码')
            }}
          />
        ) : (
          <SignUpForm
            onSwitchToLogin={() => setMode('login')}
          />
        )}

        {/* Features */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-center">主要功能</CardTitle>
            <CardDescription className="text-center">
              体验完整的 WhatsApp 营销解决方案
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>联系人管理</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>消息模板</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>批量群发</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>进度跟踪</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
