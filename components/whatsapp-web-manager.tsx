'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { 
  QrCode, 
  MessageSquare, 
  Users, 
  Clock, 
  Play, 
  Pause, 
  Square, 
  Settings, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Loader2,
  Send,
  Zap,
  RefreshCw,
  BarChart3,
  UserCheck,
  Brain
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useContactsSync } from '@/lib/data-sync'
import { useTemplatesSync } from '@/lib/data-sync'
import { FirebaseContact, FirebaseTemplate } from '@/lib/firebase-data'

interface WhatsAppStatus {
  isConnected: boolean
  isConnecting: boolean
  qrCode?: string
  error?: string
  connectionTime?: Date
  lastStatusCheck?: Date
  processId?: string
  connectionState: 'disconnected' | 'connecting' | 'qr_ready' | 'connected' | 'error'
  confidence?: number
  method?: string
  details?: any
}

interface SendConfig {
  message: string
  templateId?: string
  delayBetweenMessages: number
  maxConcurrent: number
  randomizeDelay: boolean
  delayVariation: number
  maxMessagesPerHour: number
  maxMessagesPerDay: number
  filterTags: string[]
  excludeInactive: boolean
}

interface SendProgress {
  total: number
  sent: number
  failed: number
  current: string
  status: 'idle' | 'running' | 'paused' | 'completed' | 'error'
  startTime?: Date
  estimatedTime?: number
}

interface DetectionMethod {
  name: string
  description: string
  confidence: number
  enabled: boolean
  lastCheck?: Date
  lastResult?: any
}

export function WhatsAppWebManager() {
  const { toast } = useToast()
  
  // Firebase数据同步
  const { 
    data: firebaseContacts, 
    loading: contactsLoading, 
    error: contactsError 
  } = useContactsSync()
  
  const { 
    data: firebaseTemplates, 
    loading: templatesLoading, 
    error: templatesError 
  } = useTemplatesSync()
  const [status, setStatus] = useState<WhatsAppStatus>({
    isConnected: false,
    isConnecting: false,
    connectionState: 'disconnected'
  })
  const [sendConfig, setSendConfig] = useState<SendConfig>({
    message: '',
    delayBetweenMessages: 5000,
    maxConcurrent: 1,
    randomizeDelay: true,
    delayVariation: 2000,
    maxMessagesPerHour: 50,
    maxMessagesPerDay: 200,
    filterTags: [],
    excludeInactive: true
  })
  const [progress, setProgress] = useState<SendProgress>({
    total: 0,
    sent: 0,
    failed: 0,
    current: '',
    status: 'idle'
  })
  const [contacts, setContacts] = useState<FirebaseContact[]>([])
  const [templates, setTemplates] = useState<FirebaseTemplate[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showAdvancedInfo, setShowAdvancedInfo] = useState(false)
  const [detectionMethods, setDetectionMethods] = useState<DetectionMethod[]>([])
  const [detectionStats, setDetectionStats] = useState<any>(null)
  
  // 状态轮询定时器
  const statusPollingRef = useRef<NodeJS.Timeout | null>(null)
  const isPollingRef = useRef(false)

  // 开始状态轮询
  const startStatusPolling = useCallback(() => {
    if (isPollingRef.current) return
    
    isPollingRef.current = true
    const pollStatus = async () => {
      if (!isPollingRef.current) return
      
      try {
        await checkConnectionStatus()
      } catch (error) {
        console.error('状态检查失败:', error)
      }
      
      // 继续轮询
      if (isPollingRef.current) {
        statusPollingRef.current = setTimeout(pollStatus, 3000) // 每3秒检查一次
      }
    }
    
    pollStatus()
  }, [])

  // 停止状态轮询
  const stopStatusPolling = useCallback(() => {
    isPollingRef.current = false
    if (statusPollingRef.current) {
      clearTimeout(statusPollingRef.current)
      statusPollingRef.current = null
    }
  }, [])

  // 检查连接状态
  const checkConnectionStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/whatsapp/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'status' })
      })

      const data = await response.json()
      
      if (data.success) {
        setStatus(prev => ({
          ...prev,
          lastStatusCheck: new Date(),
          connectionState: data.status,
          isConnected: data.status === 'connected',
          qrCode: data.qrCode || prev.qrCode,
          error: data.error || prev.error,
          confidence: data.confidence,
          method: data.method,
          details: data.details
        }))
      }
    } catch (error) {
      console.error('状态检查失败:', error)
    }
  }, [])

  // 获取检测统计信息
  const getDetectionStats = useCallback(async () => {
    try {
      const response = await fetch('/api/whatsapp/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'get-stats' })
      })

      const data = await response.json()
      
      if (data.success) {
        setDetectionMethods(data.methods || [])
        setDetectionStats(data.stats || null)
      }
    } catch (error) {
      console.error('获取检测统计失败:', error)
    }
  }, [])

  // Firebase数据加载状态处理
  const handleContactsError = useCallback(() => {
    if (contactsError) {
      toast({
        title: "联系人加载失败",
        description: contactsError,
        variant: "destructive"
      })
    }
  }, [contactsError, toast])

  const handleTemplatesError = useCallback(() => {
    if (templatesError) {
      toast({
        title: "模板加载失败",
        description: templatesError,
        variant: "destructive"
      })
    }
  }, [templatesError, toast])

  // 切换检测模式
  const toggleDetectionMode = useCallback(async () => {
    try {
      const response = await fetch('/api/whatsapp/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'toggle-mode' })
      })

      const data = await response.json()
      
      if (data.success) {
        toast({
          title: "检测模式已切换",
          description: `当前模式: ${data.currentMode}`,
        })
        
        // 刷新检测统计
        await getDetectionStats()
      }
    } catch (error) {
      toast({
        title: "切换检测模式失败",
        description: "请检查网络连接",
        variant: "destructive"
      })
    }
  }, [toast, getDetectionStats])

  // 用户手动确认状态
  const confirmStatus = useCallback(async (confirmedStatus: string) => {
    try {
      const response = await fetch('/api/whatsapp/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          action: 'user-confirm',
          status: confirmedStatus
        })
      })

      const data = await response.json()
      
      if (data.success) {
        toast({
          title: "状态确认已记录",
          description: `已确认状态: ${confirmedStatus}`,
        })
        
        // 立即检查状态
        await checkConnectionStatus()
      }
    } catch (error) {
      toast({
        title: "状态确认失败",
        description: "请检查网络连接",
        variant: "destructive"
      })
    }
  }, [toast, checkConnectionStatus])

  // 连接WhatsApp Web
  const connectWhatsApp = useCallback(async () => {
    setStatus(prev => ({ 
      ...prev, 
      isConnecting: true,
      connectionState: 'connecting',
      error: undefined
    }))
    setIsLoading(true)
    
    try {
      const response = await fetch('/api/whatsapp/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'connect' })
      })

      const data = await response.json()
      
      if (data.success) {
        setStatus(prev => ({
          ...prev,
          isConnecting: false,
          connectionState: 'qr_ready',
          processId: data.processId,
          error: undefined
        }))
        
        toast({
          title: "连接进程已启动",
          description: "WhatsApp Web连接进程正在运行，请扫描QR码",
        })
        
        // 开始状态轮询
        startStatusPolling()
        
        // 获取检测统计
        await getDetectionStats()
      } else {
        throw new Error(data.message || '连接失败')
      }
      
    } catch (error) {
      setStatus(prev => ({
        ...prev,
        isConnecting: false,
        connectionState: 'error',
        error: '连接失败，请重试'
      }))
      toast({
        title: "连接失败",
        description: "无法连接到WhatsApp Web，请检查网络连接",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }, [toast, startStatusPolling, getDetectionStats])

  // 手动检查状态
  const manualStatusCheck = useCallback(async () => {
    setIsLoading(true)
    try {
      await checkConnectionStatus()
      await getDetectionStats()
      toast({
        title: "状态已更新",
        description: "连接状态和检测统计已刷新",
      })
    } catch (error) {
      toast({
        title: "状态检查失败",
        description: "无法获取最新状态",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }, [checkConnectionStatus, getDetectionStats, toast])

  // 断开连接
  const disconnectWhatsApp = useCallback(async () => {
    try {
      const response = await fetch('/api/whatsapp/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'disconnect' })
      })

      const data = await response.json()
      
      if (data.success) {
        setStatus(prev => ({
          ...prev,
          isConnected: false,
          connectionState: 'disconnected',
          qrCode: undefined,
          connectionTime: undefined,
          processId: undefined,
          error: undefined,
          confidence: undefined,
          method: undefined,
          details: undefined
        }))
        
        // 停止状态轮询
        stopStatusPolling()
        
        // 清空检测统计
        setDetectionMethods([])
        setDetectionStats(null)
        
        toast({
          title: "已断开连接",
          description: "WhatsApp Web连接已断开",
        })
      }
    } catch (error) {
      toast({
        title: "断开连接失败",
        description: "请检查网络连接",
        variant: "destructive"
      })
    }
  }, [stopStatusPolling, toast])

  // 开始发送
  const startSending = useCallback(async () => {
    if (!status.isConnected) {
      toast({
        title: "未连接",
        description: "请先连接WhatsApp Web",
        variant: "destructive"
      })
      return
    }

    if (!sendConfig.message.trim()) {
      toast({
        title: "消息为空",
        description: "请输入要发送的消息内容",
        variant: "destructive"
      })
      return
    }

    setProgress(prev => ({
      ...prev,
      status: 'running',
      startTime: new Date()
    }))

    try {
      const response = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contacts: contacts,
          message: sendConfig.message,
          templateId: sendConfig.templateId,
          delayBetweenMessages: sendConfig.delayBetweenMessages,
          maxConcurrent: sendConfig.maxConcurrent,
          randomizeDelay: sendConfig.randomizeDelay,
          delayVariation: sendConfig.delayVariation
        })
      })

      const data = await response.json()
      
      if (data.success) {
        setProgress(prev => ({ 
          ...prev, 
          total: contacts.length,
          status: 'completed',
          sent: data.results.filter((r: any) => r.status === 'success').length,
          failed: data.results.filter((r: any) => r.status === 'failed').length
        }))
        
        toast({
          title: "发送任务已创建",
          description: `已创建发送任务，共 ${contacts.length} 个联系人`,
        })
      } else {
        throw new Error(data.message || '发送失败')
      }
      
    } catch (error) {
      setProgress(prev => ({ ...prev, status: 'error' }))
      toast({
        title: "发送失败",
        description: error instanceof Error ? error.message : '发送过程中出现错误',
        variant: "destructive"
      })
    }
  }, [status.isConnected, sendConfig, contacts, toast])

  // 暂停发送
  const pauseSending = () => {
    setProgress(prev => ({ ...prev, status: 'paused' }))
    toast({
      title: "已暂停",
      description: "消息发送已暂停",
    })
  }

  // 停止发送
  const stopSending = () => {
    setProgress(prev => ({ ...prev, status: 'idle' }))
    toast({
      title: "已停止",
      description: "消息发送已停止",
    })
  }

  // 获取连接状态文本
  const getConnectionStateText = (state: string) => {
    switch (state) {
      case 'disconnected': return '未连接'
      case 'connecting': return '连接中'
      case 'qr_ready': return '等待扫描'
      case 'connected': return '已连接'
      case 'error': return '连接错误'
      default: return '未知状态'
    }
  }

  // 获取连接状态颜色
  const getConnectionStateColor = (state: string) => {
    switch (state) {
      case 'disconnected': return 'secondary'
      case 'connecting': return 'default'
      case 'qr_ready': return 'default'
      case 'connected': return 'default'
      case 'error': return 'destructive'
      default: return 'secondary'
    }
  }

  // 同步Firebase数据到本地状态
  useEffect(() => {
    if (firebaseContacts) {
      setContacts(firebaseContacts)
    }
  }, [firebaseContacts])
  
  useEffect(() => {
    if (firebaseTemplates) {
      setTemplates(firebaseTemplates)
    }
  }, [firebaseTemplates])
  
  // 处理Firebase数据加载错误
  useEffect(() => {
    handleContactsError()
  }, [handleContactsError])
  
  useEffect(() => {
    handleTemplatesError()
  }, [handleTemplatesError])

  // 组件卸载时清理轮询
  useEffect(() => {
    return () => {
      stopStatusPolling()
    }
  }, [stopStatusPolling])

  return (
    <div className="space-y-6">
      {/* 连接状态 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            WhatsApp Web 连接状态
          </CardTitle>
          <CardDescription>
            管理WhatsApp Web连接和认证状态
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Badge variant={getConnectionStateColor(status.connectionState)}>
                {getConnectionStateText(status.connectionState)}
              </Badge>
              {status.confidence && (
                <Badge variant="outline" className="text-xs">
                  置信度: {status.confidence}%
                </Badge>
              )}
              {status.method && (
                <Badge variant="outline" className="text-xs">
                  方法: {status.method}
                </Badge>
              )}
              {status.connectionTime && (
                <span className="text-sm text-gray-500">
                  连接时间: {status.connectionTime.toLocaleString()}
                </span>
              )}
              {status.lastStatusCheck && (
                <span className="text-sm text-gray-500">
                  最后检查: {status.lastStatusCheck.toLocaleTimeString()}
                </span>
              )}
            </div>
            
            <div className="flex gap-2">
              {status.connectionState === 'disconnected' && (
                <Button 
                  onClick={connectWhatsApp} 
                  disabled={isLoading}
                  className="flex items-center gap-2"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <QrCode className="h-4 w-4" />
                  )}
                  连接WhatsApp Web
                </Button>
              )}
              
              {status.connectionState === 'qr_ready' && (
                <div className="flex gap-2">
                  <Button onClick={manualStatusCheck} variant="outline" className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    检查状态
                  </Button>
                  <Button onClick={disconnectWhatsApp} variant="outline">
                    断开连接
                  </Button>
                </div>
              )}
              
              {status.connectionState === 'connected' && (
                <div className="flex gap-2">
                  <Button onClick={manualStatusCheck} variant="outline" className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    检查状态
                  </Button>
                  <Button onClick={disconnectWhatsApp} variant="outline">
                    断开连接
                  </Button>
                </div>
              )}
              
              {status.connectionState === 'error' && (
                <div className="flex gap-2">
                  <Button onClick={connectWhatsApp} variant="outline">
                    重试连接
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* 高级信息切换 */}
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAdvancedInfo(!showAdvancedInfo)}
              className="flex items-center gap-2"
            >
              <Brain className="h-4 w-4" />
              {showAdvancedInfo ? '隐藏' : '显示'}高级信息
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={toggleDetectionMode}
              className="flex items-center gap-2"
            >
              <BarChart3 className="h-4 w-4" />
              切换检测模式
            </Button>
          </div>

          {/* 高级信息面板 */}
          {showAdvancedInfo && (
            <div className="space-y-4 p-4 bg-muted rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">检测方法状态</h4>
                  <div className="space-y-2">
                    {detectionMethods.map((method) => (
                      <div key={method.name} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <Badge variant={method.enabled ? "default" : "secondary"} className="text-xs">
                            {method.enabled ? "启用" : "禁用"}
                          </Badge>
                          {method.description}
                        </span>
                        <span className="text-muted-foreground">
                          置信度: {method.confidence}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">检测统计</h4>
                  {detectionStats ? (
                    <div className="space-y-2 text-sm">
                      <div>总方法数: {detectionStats.totalMethods}</div>
                      <div>启用方法: {detectionStats.enabledMethods}</div>
                      <div>总检查次数: {detectionStats.totalChecks}</div>
                      <div>平均置信度: {detectionStats.averageConfidence}%</div>
                      {detectionStats.lastCheck && (
                        <div>最后检查: {new Date(detectionStats.lastCheck).toLocaleString()}</div>
                      )}
                    </div>
                  ) : (
                    <div className="text-muted-foreground text-sm">暂无统计数据</div>
                  )}
                </div>
              </div>

              {/* 用户手动确认 */}
              <div className="border-t pt-4">
                <h4 className="font-medium mb-2">手动状态确认</h4>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => confirmStatus('connected')}
                    className="flex items-center gap-2"
                  >
                    <UserCheck className="h-3 w-3" />
                    确认已连接
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => confirmStatus('qr_ready')}
                    className="flex items-center gap-2"
                  >
                    <QrCode className="h-3 w-3" />
                    确认QR码就绪
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => confirmStatus('error')}
                    className="flex items-center gap-2"
                  >
                    <AlertCircle className="h-3 w-3" />
                    确认连接错误
                  </Button>
                </div>
              </div>
            </div>
          )}

          {status.connectionState === 'qr_ready' && (
            <Alert>
              <QrCode className="h-4 w-4" />
              <AlertDescription>
                请用手机扫描QR码登录WhatsApp Web。系统会自动检测登录状态。
              </AlertDescription>
            </Alert>
          )}

          {status.connectionState === 'connected' && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                WhatsApp Web已连接，可以开始发送消息！
              </AlertDescription>
            </Alert>
          )}

          {status.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{status.error}</AlertDescription>
            </Alert>
          )}

          {status.processId && (
            <div className="text-sm text-gray-600">
              进程ID: {status.processId}
            </div>
          )}

          {/* 检测详情 */}
          {status.details && showAdvancedInfo && (
            <div className="p-3 bg-muted rounded text-sm">
              <div className="font-medium mb-2">检测详情:</div>
              <pre className="text-xs overflow-auto">
                {JSON.stringify(status.details, null, 2)}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 发送配置 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            发送配置
          </CardTitle>
          <CardDescription>
            配置消息发送参数和限制
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="template">消息模板</Label>
              <Select 
                value={sendConfig.templateId} 
                onValueChange={(value) => setSendConfig(prev => ({ ...prev, templateId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择消息模板" />
                </SelectTrigger>
                <SelectContent>
                  {templates.map(template => (
                    <SelectItem key={template.id || 'temp'} value={template.id?.toString() || ''}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="delay">消息间隔 (毫秒)</Label>
              <Input
                id="delay"
                type="number"
                value={sendConfig.delayBetweenMessages}
                onChange={(e) => setSendConfig(prev => ({ 
                  ...prev, 
                  delayBetweenMessages: parseInt(e.target.value) || 5000 
                }))}
                min="1000"
                step="1000"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="concurrent">最大并发数</Label>
              <Input
                id="concurrent"
                type="number"
                value={sendConfig.maxConcurrent}
                onChange={(e) => setSendConfig(prev => ({ 
                  ...prev, 
                  maxConcurrent: parseInt(e.target.value) || 1 
                }))}
                min="1"
                max="5"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hourly">每小时限制</Label>
              <Input
                id="hourly"
                type="number"
                value={sendConfig.maxMessagesPerHour}
                onChange={(e) => setSendConfig(prev => ({ 
                  ...prev, 
                  maxMessagesPerHour: parseInt(e.target.value) || 50 
                }))}
                min="10"
                max="100"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="daily">每日限制</Label>
              <Input
                id="daily"
                type="number"
                value={sendConfig.maxMessagesPerDay}
                onChange={(e) => setSendConfig(prev => ({ 
                  ...prev, 
                  maxMessagesPerDay: parseInt(e.target.value) || 200 
                }))}
                min="50"
                max="500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">自定义消息</Label>
            <Textarea
              id="message"
              placeholder="输入要发送的消息内容，支持变量 {{name}}, {{phone}}, {{company}}"
              value={sendConfig.message}
              onChange={(e) => setSendConfig(prev => ({ ...prev, message: e.target.value }))}
              rows={3}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="randomize"
              checked={sendConfig.randomizeDelay}
              onCheckedChange={(checked) => setSendConfig(prev => ({ 
                ...prev, 
                randomizeDelay: checked 
              }))}
            />
            <Label htmlFor="randomize">随机化延迟时间</Label>
          </div>

          {sendConfig.randomizeDelay && (
            <div className="space-y-2">
              <Label htmlFor="variation">延迟变化范围 (毫秒)</Label>
              <Input
                id="variation"
                type="number"
                value={sendConfig.delayVariation}
                onChange={(e) => setSendConfig(prev => ({ 
                  ...prev, 
                  delayVariation: parseInt(e.target.value) || 2000 
                }))}
                min="500"
                step="500"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* 发送控制 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            发送控制
          </CardTitle>
          <CardDescription>
            控制消息发送的开始、暂停和停止
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button 
              onClick={startSending}
              disabled={status.connectionState !== 'connected' || progress.status === 'running'}
              className="flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              开始发送
            </Button>
            
            <Button 
              onClick={pauseSending}
              disabled={progress.status !== 'running'}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Pause className="h-4 w-4" />
              暂停
            </Button>
            
            <Button 
              onClick={stopSending}
              disabled={progress.status === 'idle'}
              variant="destructive"
              className="flex items-center gap-2"
            >
              <Square className="h-4 w-4" />
              停止
            </Button>
          </div>

          {/* 发送进度 */}
          {progress.status !== 'idle' && (
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>发送进度</span>
                <span>{progress.sent}/{progress.total}</span>
              </div>
              
              <Progress value={(progress.sent / progress.total) * 100} />
              
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="font-medium">成功</div>
                  <div className="text-green-600">{progress.sent}</div>
                </div>
                <div>
                  <div className="font-medium">失败</div>
                  <div className="text-red-600">{progress.failed}</div>
                </div>
                <div>
                  <div className="font-medium">状态</div>
                  <Badge variant={
                    progress.status === 'running' ? 'default' : 
                    progress.status === 'completed' ? 'default' : 
                    progress.status === 'paused' ? 'secondary' : 'destructive'
                  }>
                    {progress.status === 'running' ? '发送中' :
                     progress.status === 'completed' ? '已完成' :
                     progress.status === 'paused' ? '已暂停' : '错误'}
                  </Badge>
                </div>
              </div>

              {progress.current && (
                <div className="text-sm text-gray-600">
                  当前处理: {progress.current}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 联系人和模板信息 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              联系人信息
            </CardTitle>
            <CardDescription>
              当前可用的联系人数量
            </CardDescription>
          </CardHeader>
          <CardContent>
            {contactsLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                <span className="text-blue-600">加载中...</span>
              </div>
            ) : contactsError ? (
              <div className="text-red-600 text-sm">加载失败</div>
            ) : (
              <>
                <div className="text-3xl font-bold text-blue-600">{contacts.length}</div>
                <p className="text-sm text-gray-600 mt-1">个联系人</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              消息模板
            </CardTitle>
            <CardDescription>
              可用的消息模板数量
            </CardDescription>
          </CardHeader>
          <CardContent>
            {templatesLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-green-600" />
                <span className="text-green-600">加载中...</span>
              </div>
            ) : templatesError ? (
              <div className="text-red-600 text-sm">加载失败</div>
            ) : (
              <>
                <div className="text-3xl font-bold text-green-600">{templates.length}</div>
                <p className="text-sm text-gray-600 mt-1">个模板</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
