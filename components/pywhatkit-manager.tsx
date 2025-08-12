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
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { 
  Code2, 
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
  Calendar as CalendarIcon,
  FileText,
  Image,
  Video,
  Music,
  Globe,
  Smartphone,
  Laptop,
  Database,
  Code,
  Terminal
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useContactsSync } from '@/lib/data-sync'
import { useTemplatesSync } from '@/lib/data-sync'
import { FirebaseContact, FirebaseTemplate } from '@/lib/firebase-data'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'

interface PyWhatKitStatus {
  isConnected: boolean
  isConnecting: boolean
  connectionType: 'whatsapp_web' | 'api' | 'none'
  error?: string
  connectionTime?: Date
  lastStatusCheck?: Date
  pythonVersion?: string
  pywhatkitVersion?: string
  systemInfo?: any
}

interface SendConfig {
  message: string
  templateId?: string
  mediaType: 'text' | 'image' | 'video' | 'audio' | 'document'
  mediaPath?: string
  delayBetweenMessages: number
  maxConcurrent: number
  randomizeDelay: boolean
  delayVariation: number
  maxMessagesPerHour: number
  maxMessagesPerDay: number
  filterTags: string[]
  excludeInactive: boolean
  useGroupMode: boolean
  groupIds: string[]
}

interface ScheduledTask {
  id: string
  name: string
  description: string
  contacts: string[]
  message: string
  mediaPath?: string
  mediaType: 'text' | 'image' | 'video' | 'audio' | 'document'
  scheduledTime: Date
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  repeatType: 'once' | 'daily' | 'weekly' | 'monthly'
  repeatConfig?: any
  createdAt: Date
  lastRun?: Date
  nextRun?: Date
  results?: any[]
}

interface SendProgress {
  total: number
  sent: number
  failed: number
  current: string
  status: 'idle' | 'running' | 'paused' | 'completed' | 'error'
  startTime?: Date
  estimatedTime?: number
  currentBatch: number
  totalBatches: number
}

interface PythonEnvironment {
  pythonPath: string
  pywhatkitInstalled: boolean
  dependencies: string[]
  virtualEnv?: string
  pipVersion?: string
  requirementsFile?: string
}

export function PyWhatKitManager() {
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

  const [status, setStatus] = useState<PyWhatKitStatus>({
    isConnected: false,
    isConnecting: false,
    connectionType: 'none'
  })

  const [sendConfig, setSendConfig] = useState<SendConfig>({
    message: '',
    mediaType: 'text',
    delayBetweenMessages: 5000,
    maxConcurrent: 1,
    randomizeDelay: true,
    delayVariation: 2000,
    maxMessagesPerHour: 50,
    maxMessagesPerDay: 200,
    filterTags: [],
    excludeInactive: true,
    useGroupMode: false,
    groupIds: []
  })

  const [progress, setProgress] = useState<SendProgress>({
    total: 0,
    sent: 0,
    failed: 0,
    current: '',
    status: 'idle',
    currentBatch: 0,
    totalBatches: 0
  })

  const [contacts, setContacts] = useState<FirebaseContact[]>([])
  const [templates, setTemplates] = useState<FirebaseTemplate[]>([])
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showAdvancedInfo, setShowAdvancedInfo] = useState(false)
  const [pythonEnv, setPythonEnv] = useState<PythonEnvironment | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [selectedTime, setSelectedTime] = useState('12:00')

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
        await checkPyWhatKitStatus()
      } catch (error) {
        console.error('状态检查失败:', error)
      }
      
      // 继续轮询
      if (isPollingRef.current) {
        statusPollingRef.current = setTimeout(pollStatus, 5000) // 每5秒检查一次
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

  // 检查PyWhatKit状态
  const checkPyWhatKitStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/pywhatkit/status', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      const data = await response.json()
      
      if (data.success) {
        setStatus(prev => ({
          ...prev,
          lastStatusCheck: new Date(),
          isConnected: data.isConnected,
          connectionType: data.connectionType,
          pythonVersion: data.pythonVersion,
          pywhatkitVersion: data.pywhatkitVersion,
          systemInfo: data.systemInfo
        }))
      }
    } catch (error) {
      console.error('状态检查失败:', error)
    }
  }, [])

  // 检查Python环境
  const checkPythonEnvironment = useCallback(async () => {
    try {
      const response = await fetch('/api/pywhatkit/check-env', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      const data = await response.json()
      
      if (data.success) {
        setPythonEnv(data.environment)
        toast({
          title: "Python环境检查完成",
          description: `Python ${data.environment.pythonPath} 已就绪`,
        })
      }
    } catch (error) {
      toast({
        title: "环境检查失败",
        description: "无法检查Python环境",
        variant: "destructive"
      })
    }
  }, [toast])

  // 安装PyWhatKit
  const installPyWhatKit = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/pywhatkit/install', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      const data = await response.json()
      
      if (data.success) {
        toast({
          title: "安装成功",
          description: "PyWhatKit 已成功安装",
        })
        
        // 重新检查环境
        await checkPythonEnvironment()
      } else {
        throw new Error(data.message || '安装失败')
      }
    } catch (error) {
      toast({
        title: "安装失败",
        description: error instanceof Error ? error.message : '安装过程中出现错误',
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }, [toast, checkPythonEnvironment])

  // 自动安装PyWhatKit
  const autoSetupPyWhatKit = useCallback(async () => {
    setIsLoading(true)
    try {
      toast({
        title: "开始自动安装",
        description: "正在自动检测系统并安装 PyWhatKit，请耐心等待...",
      })

      const response = await fetch('/api/pywhatkit/auto-setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      const data = await response.json()
      
      if (data.success) {
        toast({
          title: "自动安装完成",
          description: `PyWhatKit 已在 ${data.platform} 平台上成功安装`,
        })
        
        // 重新检查环境
        await checkPythonEnvironment()
      } else {
        throw new Error(data.message || '自动安装失败')
      }
    } catch (error) {
      toast({
        title: "自动安装失败",
        description: error instanceof Error ? error.message : '自动安装过程中出现错误',
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }, [toast, checkPythonEnvironment])

  // 连接PyWhatKit
  const connectPyWhatKit = useCallback(async () => {
    setStatus(prev => ({ 
      ...prev, 
      isConnecting: true,
      error: undefined
    }))
    setIsLoading(true)
    
    try {
      const response = await fetch('/api/pywhatkit/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          action: 'connect',
          connectionType: 'whatsapp_web'
        })
      })

      const data = await response.json()
      
      if (data.success) {
        setStatus(prev => ({
          ...prev,
          isConnecting: false,
          isConnected: true,
          connectionType: 'whatsapp_web',
          connectionTime: new Date(),
          error: undefined
        }))
        
        toast({
          title: "连接成功",
          description: "PyWhatKit 已连接到 WhatsApp Web",
        })
        
        // 开始状态轮询
        startStatusPolling()
      } else {
        throw new Error(data.message || '连接失败')
      }
      
    } catch (error) {
      setStatus(prev => ({
        ...prev,
        isConnecting: false,
        error: '连接失败，请重试'
      }))
      toast({
        title: "连接失败",
        description: "无法连接到 PyWhatKit，请检查Python环境",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }, [toast, startStatusPolling])

  // 断开连接
  const disconnectPyWhatKit = useCallback(async () => {
    try {
      const response = await fetch('/api/pywhatkit/connect', {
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
          connectionType: 'none',
          connectionTime: undefined,
          error: undefined
        }))
        
        // 停止状态轮询
        stopStatusPolling()
        
        toast({
          title: "已断开连接",
          description: "PyWhatKit 连接已断开",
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
        description: "请先连接 PyWhatKit",
        variant: "destructive"
      })
      return
    }

    if (!sendConfig.message.trim() && sendConfig.mediaType === 'text') {
      toast({
        title: "消息为空",
        description: "请输入要发送的消息内容",
        variant: "destructive"
      })
      return
    }

    if (sendConfig.mediaType !== 'text' && !sendConfig.mediaPath) {
      toast({
        title: "媒体文件缺失",
        description: "请选择要发送的媒体文件",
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
      const response = await fetch('/api/pywhatkit/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contacts: contacts,
          message: sendConfig.message,
          mediaType: sendConfig.mediaType,
          mediaPath: sendConfig.mediaPath,
          templateId: sendConfig.templateId,
          delayBetweenMessages: sendConfig.delayBetweenMessages,
          maxConcurrent: sendConfig.maxConcurrent,
          randomizeDelay: sendConfig.randomizeDelay,
          delayVariation: sendConfig.delayVariation,
          useGroupMode: sendConfig.useGroupMode,
          groupIds: sendConfig.groupIds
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

  // 创建定时任务
  const createScheduledTask = useCallback(async () => {
    if (!selectedDate || !sendConfig.message.trim()) {
      toast({
        title: "信息不完整",
        description: "请选择日期和输入消息内容",
        variant: "destructive"
      })
      return
    }

    const scheduledTime = new Date(selectedDate)
    const [hours, minutes] = selectedTime.split(':')
    scheduledTime.setHours(parseInt(hours), parseInt(minutes), 0, 0)

    const task: ScheduledTask = {
      id: Date.now().toString(),
      name: `定时任务 ${new Date().toLocaleString()}`,
      description: sendConfig.message.substring(0, 50) + '...',
      contacts: contacts.map(c => c.phone || ''),
      message: sendConfig.message,
      mediaPath: sendConfig.mediaPath,
      mediaType: sendConfig.mediaType,
      scheduledTime,
      status: 'pending',
      repeatType: 'once',
      createdAt: new Date(),
      nextRun: scheduledTime
    }

    try {
      const response = await fetch('/api/pywhatkit/schedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(task)
      })

      const data = await response.json()
      
      if (data.success) {
        setScheduledTasks(prev => [...prev, task])
        toast({
          title: "定时任务已创建",
          description: `任务将在 ${scheduledTime.toLocaleString()} 执行`,
        })
      } else {
        throw new Error(data.message || '创建失败')
      }
    } catch (error) {
      toast({
        title: "创建定时任务失败",
        description: error instanceof Error ? error.message : '创建过程中出现错误',
        variant: "destructive"
      })
    }
  }, [selectedDate, selectedTime, sendConfig, contacts, toast])

  // 取消定时任务
  const cancelScheduledTask = useCallback(async (taskId: string) => {
    try {
      const response = await fetch(`/api/pywhatkit/schedule/${taskId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      const data = await response.json()
      
      if (data.success) {
        setScheduledTasks(prev => prev.map(task => 
          task.id === taskId ? { ...task, status: 'cancelled' } : task
        ))
        toast({
          title: "任务已取消",
          description: "定时任务已成功取消",
        })
      }
    } catch (error) {
      toast({
        title: "取消任务失败",
        description: "无法取消定时任务",
        variant: "destructive"
      })
    }
  }, [toast])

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
  const getConnectionStateText = () => {
    if (status.isConnecting) return '连接中'
    if (status.isConnected) return '已连接'
    return '未连接'
  }

  // 获取连接状态颜色
  const getConnectionStateColor = () => {
    if (status.isConnecting) return 'default'
    if (status.isConnected) return 'default'
    return 'secondary'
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

  // 组件挂载时检查环境
  useEffect(() => {
    checkPythonEnvironment()
  }, [checkPythonEnvironment])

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
            <Code2 className="h-5 w-5" />
            PyWhatKit 连接状态
          </CardTitle>
          <CardDescription>
            管理 PyWhatKit 连接和 Python 环境状态
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Badge variant={getConnectionStateColor()}>
                {getConnectionStateText()}
              </Badge>
              {status.connectionType !== 'none' && (
                <Badge variant="outline" className="text-xs">
                  类型: {status.connectionType === 'whatsapp_web' ? 'WhatsApp Web' : 'API'}
                </Badge>
              )}
              {status.pythonVersion && (
                <Badge variant="outline" className="text-xs">
                  Python {status.pythonVersion}
                </Badge>
              )}
              {status.pywhatkitVersion && (
                <Badge variant="outline" className="text-xs">
                  PyWhatKit {status.pywhatkitVersion}
                </Badge>
              )}
              {status.connectionTime && (
                <span className="text-sm text-gray-500">
                  连接时间: {status.connectionTime.toLocaleString()}
                </span>
              )}
            </div>
            
            <div className="flex gap-2">
              {!status.isConnected && !status.isConnecting && (
                <>
                  <Button 
                    onClick={checkPythonEnvironment} 
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <Terminal className="h-4 w-4" />
                    检查环境
                  </Button>
                  <Button 
                    onClick={connectPyWhatKit} 
                    disabled={isLoading}
                    className="flex items-center gap-2"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Zap className="h-4 w-4" />
                    )}
                    连接 PyWhatKit
                  </Button>
                </>
              )}
              
              {status.isConnected && (
                <Button onClick={disconnectPyWhatKit} variant="outline">
                  断开连接
                </Button>
              )}
            </div>
          </div>

          {/* Python环境信息 */}
          {pythonEnv && (
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Python 环境信息</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-medium">Python 路径</div>
                  <div className="text-muted-foreground">{pythonEnv.pythonPath}</div>
                </div>
                <div>
                  <div className="font-medium">PyWhatKit 状态</div>
                  <div className={cn(
                    "font-medium",
                    pythonEnv.pywhatkitInstalled ? "text-green-600" : "text-red-600"
                  )}>
                    {pythonEnv.pywhatkitInstalled ? "已安装" : "未安装"}
                  </div>
                </div>
                {pythonEnv.virtualEnv && (
                  <div>
                    <div className="font-medium">虚拟环境</div>
                    <div className="text-muted-foreground">{pythonEnv.virtualEnv}</div>
                  </div>
                )}
                {pythonEnv.pipVersion && (
                  <div>
                    <div className="font-medium">Pip 版本</div>
                    <div className="text-muted-foreground">{pythonEnv.pipVersion}</div>
                  </div>
                )}
              </div>
              
              {!pythonEnv.pywhatkitInstalled && (
                <div className="mt-3 space-y-2">
                  <Button 
                    onClick={installPyWhatKit} 
                    size="sm"
                    className="flex items-center gap-2 w-full"
                  >
                    <Code className="h-4 w-4" />
                    手动安装 PyWhatKit
                  </Button>
                  
                  <Button 
                    onClick={autoSetupPyWhatKit} 
                    size="sm"
                    variant="outline"
                    className="flex items-center gap-2 w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Zap className="h-4 w-4" />
                    )}
                    自动安装 PyWhatKit
                  </Button>
                </div>
              )}
            </div>
          )}

          {status.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{status.error}</AlertDescription>
            </Alert>
          )}

          {status.isConnected && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                PyWhatKit 已连接，可以开始发送消息！
              </AlertDescription>
            </Alert>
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
            配置消息发送参数和媒体类型
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="mediaType">媒体类型</Label>
              <Select 
                value={sendConfig.mediaType} 
                onValueChange={(value: any) => setSendConfig(prev => ({ ...prev, mediaType: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择媒体类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      文本消息
                    </div>
                  </SelectItem>
                  <SelectItem value="image">
                    <div className="flex items-center gap-2">
                      <Image className="h-4 w-4" />
                      图片
                    </div>
                  </SelectItem>
                  <SelectItem value="video">
                    <div className="flex items-center gap-2">
                      <Video className="h-4 w-4" />
                      视频
                    </div>
                  </SelectItem>
                  <SelectItem value="audio">
                    <div className="flex items-center gap-2">
                      <Music className="h-4 w-4" />
                      音频
                    </div>
                  </SelectItem>
                  <SelectItem value="document">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      文档
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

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
          </div>

          {sendConfig.mediaType !== 'text' && (
            <div className="space-y-2">
              <Label htmlFor="mediaPath">媒体文件路径</Label>
              <Input
                id="mediaPath"
                placeholder="输入媒体文件的完整路径"
                value={sendConfig.mediaPath || ''}
                onChange={(e) => setSendConfig(prev => ({ ...prev, mediaPath: e.target.value }))}
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">消息内容</Label>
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

          <div className="flex items-center space-x-2">
            <Switch
              id="groupMode"
              checked={sendConfig.useGroupMode}
              onCheckedChange={(checked) => setSendConfig(prev => ({ 
                ...prev, 
                useGroupMode: checked 
              }))}
            />
            <Label htmlFor="groupMode">群组模式</Label>
          </div>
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
              disabled={!status.isConnected || progress.status === 'running'}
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
              
              <div className="grid grid-cols-4 gap-4 text-sm">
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
                <div>
                  <div className="font-medium">批次</div>
                  <div className="text-blue-600">{progress.currentBatch}/{progress.totalBatches}</div>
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

      {/* 定时任务 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            定时任务
          </CardTitle>
          <CardDescription>
            创建和管理定时发送任务
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>选择日期</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP") : "选择日期"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="time">选择时间</Label>
              <Input
                id="time"
                type="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>&nbsp;</Label>
              <Button 
                onClick={createScheduledTask}
                disabled={!selectedDate || !sendConfig.message.trim()}
                className="w-full"
              >
                <Clock className="h-4 w-4 mr-2" />
                创建定时任务
              </Button>
            </div>
          </div>

          {/* 任务列表 */}
          {scheduledTasks.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium">已创建的任务</h4>
              {scheduledTasks.map((task) => (
                <div key={task.id} className="p-3 border rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{task.name}</div>
                      <div className="text-sm text-muted-foreground">{task.description}</div>
                      <div className="text-xs text-muted-foreground">
                        计划时间: {task.scheduledTime.toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={
                        task.status === 'pending' ? 'secondary' :
                        task.status === 'running' ? 'default' :
                        task.status === 'completed' ? 'default' :
                        task.status === 'failed' ? 'destructive' : 'secondary'
                      }>
                        {task.status === 'pending' ? '等待中' :
                         task.status === 'running' ? '执行中' :
                         task.status === 'completed' ? '已完成' :
                         task.status === 'failed' ? '失败' : '已取消'}
                      </Badge>
                      {task.status === 'pending' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelScheduledTask(task.id)}
                        >
                          取消
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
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
