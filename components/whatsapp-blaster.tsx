'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Send, 
  Upload, 
  Users, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Download,
  Trash2,
  Play,
  Pause,
  RotateCcw
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { useContactsSync, useTemplatesSync, useBlastSessionsSync } from '@/lib/data-sync'
import { FirebaseContact, FirebaseTemplate, FirebaseBlastSession } from '@/lib/firebase-data'

interface Contact extends FirebaseContact {
  status: 'pending' | 'sending' | 'sent' | 'failed' | 'delivered'
  error?: string
  sentAt?: Date
  deliveredAt?: Date
}

interface MessageTemplate extends FirebaseTemplate {}

interface BlastSession extends FirebaseBlastSession {
  contacts: Contact[]
  template: MessageTemplate
}

export function WhatsAppBlaster() {
  const { data: firebaseContacts } = useContactsSync()
  const { data: firebaseTemplates } = useTemplatesSync()
  const { data: blastSessions, createData: createBlastSession, updateData: updateBlastSession } = useBlastSessionsSync()
  
  const [contacts, setContacts] = useState<Contact[]>([])
  const [templates, setTemplates] = useState<MessageTemplate[]>([])
  const [currentSession, setCurrentSession] = useState<BlastSession | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [currentTemplate, setCurrentTemplate] = useState<MessageTemplate | null>(null)
  const [messageContent, setMessageContent] = useState('')
  const [delayBetweenMessages, setDelayBetweenMessages] = useState(2000)
  const [maxConcurrent, setMaxConcurrent] = useState(3)

  // 同步 Firebase 数据
  useEffect(() => {
    if (firebaseContacts) {
      const contactsWithStatus = firebaseContacts.map(contact => ({
        ...contact,
        status: 'pending' as const
      }))
      setContacts(contactsWithStatus)
    }
  }, [firebaseContacts])

  useEffect(() => {
    if (firebaseTemplates) {
      setTemplates(firebaseTemplates)
    }
  }, [firebaseTemplates])

  // 初始化空模板
  useEffect(() => {
    setCurrentTemplate(null)
  }, [])

  // 处理联系人文件上传
  const handleContactUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        const lines = content.split('\n').filter(line => line.trim())
        
        const newContacts: Contact[] = lines.map((line, index) => {
          const [name, phone] = line.split(',').map(s => s.trim())
          return {
            id: `contact-${Date.now()}-${index}`,
            name: name || `联系人${index + 1}`,
            phone: phone || `+86${Math.random().toString().slice(2, 12)}`,
            email: '',
            company: '',
            tags: [],
            customFields: {},
            userId: '',
            createdAt: new Date(),
            updatedAt: new Date(),
            status: 'pending'
          }
        })

        setContacts(newContacts)
        toast({
          title: "联系人导入成功",
          description: `已导入 ${newContacts.length} 个联系人`,
        })
      } catch (error) {
        toast({
          title: "导入失败",
          description: "请确保文件格式为 CSV（姓名,电话）",
          variant: "destructive"
        })
      }
    }
    reader.readAsText(file)
  }, [])

  // 添加单个联系人
  const addContact = useCallback(() => {
    const name = prompt('请输入联系人姓名：')
    const phone = prompt('请输入联系人电话：')
    
    if (name && phone) {
      const newContact: Contact = {
        id: `contact-${Date.now()}`,
        name,
        phone,
        email: '',
        company: '',
        tags: [],
        customFields: {},
        userId: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        status: 'pending'
      }
      setContacts(prev => [...prev, newContact])
      toast({
        title: "联系人添加成功",
        description: `已添加 ${name}`,
      })
    }
  }, [])

  // 删除联系人
  const removeContact = useCallback((contactId: string) => {
    setContacts(prev => prev.filter(c => c.id !== contactId))
  }, [])

  // 创建新模板
  const createTemplate = useCallback(() => {
    const name = prompt('请输入模板名称：')
    if (name) {
      const newTemplate: MessageTemplate = {
        id: `template-${Date.now()}`,
        name,
        content: messageContent || '请输入模板内容',
        variables: extractVariables(messageContent),
        userId: '',
        createdAt: new Date(),
        updatedAt: new Date()
      }
      setTemplates(prev => [...prev, newTemplate])
      setCurrentTemplate(newTemplate)
      toast({
        title: "模板创建成功",
        description: `已创建模板：${name}`,
      })
    }
  }, [messageContent])

  // 提取变量
  const extractVariables = (content: string): string[] => {
    const matches = content.match(/\{\{(\w+)\}\}/g) || []
    return matches.map(match => match.replace(/\{\{|\}\}/g, ''))
  }

  // 预览消息
  const previewMessage = useCallback((contact: Contact) => {
    if (!currentTemplate) return '请选择模板'
    
    let preview = currentTemplate.content
    currentTemplate.variables.forEach(variable => {
      const value = getVariableValue(variable, contact)
      preview = preview.replace(new RegExp(`\\{\\{${variable}\\}\\}`, 'g'), value)
    })
    return preview
  }, [currentTemplate])

  // 获取变量值
  const getVariableValue = (variable: string, contact: Contact): string => {
    switch (variable) {
      case 'name':
        return contact.name
      case 'phone':
        return contact.phone
      case 'offer':
        return '限时8折优惠'
      case 'time':
        return '明天下午2点'
      default:
        return `[${variable}]`
    }
  }

  // 开始群发
  const startBlasting = useCallback(async () => {
    if (!currentTemplate || contacts.length === 0) {
      toast({
        title: "无法开始群发",
        description: "请选择模板并添加联系人",
        variant: "destructive"
      })
      return
    }

    const session: BlastSession = {
      id: `session-${Date.now()}`,
      name: `群发会话 ${new Date().toLocaleString()}`,
      contacts: contacts.map(c => ({ ...c, status: 'pending' as const })),
      template: currentTemplate,
      status: 'running',
      progress: 0,
      startTime: new Date(),
      userId: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      settings: {
        delayBetweenMessages,
        maxConcurrent,
        retryFailed: true
      }
    }

    setCurrentSession(session)
    setIsRunning(true)

    // 模拟群发过程
    await simulateBlasting(session)
  }, [currentTemplate, contacts, delayBetweenMessages, maxConcurrent])

  // 模拟群发过程
  const simulateBlasting = async (session: BlastSession) => {
    const totalContacts = session.contacts.length
    let completed = 0

    for (let i = 0; i < totalContacts; i += maxConcurrent) {
      const batch = session.contacts.slice(i, i + maxConcurrent)
      
      // 并行处理批次
      await Promise.all(batch.map(async (contact, batchIndex) => {
        const actualIndex = i + batchIndex
        
        // 更新状态为发送中
        setCurrentSession(prev => {
          if (!prev) return prev
          const updatedContacts = [...prev.contacts]
          updatedContacts[actualIndex] = { ...updatedContacts[actualIndex], status: 'sending' }
          return { ...prev, contacts: updatedContacts }
        })

        // 模拟发送延迟
        await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000))

        // 模拟发送结果（90% 成功率）
        const success = Math.random() > 0.1
        const status: Contact['status'] = success ? 'sent' : 'failed'
        
        setCurrentSession(prev => {
          if (!prev) return prev
          const updatedContacts = [...prev.contacts]
          updatedContacts[actualIndex] = {
            ...updatedContacts[actualIndex],
            status,
            sentAt: new Date(),
            error: status === 'failed' ? '网络错误' : undefined
          }
          return { ...prev, contacts: updatedContacts }
        })

        completed++
        const progress = Math.round((completed / totalContacts) * 100)
        
        setCurrentSession(prev => {
          if (!prev) return prev
          return { ...prev, progress }
        })

        // 模拟送达延迟
        if (success) {
          setTimeout(() => {
            setCurrentSession(prev => {
              if (!prev) return prev
              const updatedContacts = [...prev.contacts]
              updatedContacts[actualIndex] = {
                ...updatedContacts[actualIndex],
                status: 'delivered',
                deliveredAt: new Date()
              }
              return { ...prev, contacts: updatedContacts }
            })
          }, 2000 + Math.random() * 3000)
        }
      }))

      // 批次间延迟
      if (i + maxConcurrent < totalContacts) {
        await new Promise(resolve => setTimeout(resolve, delayBetweenMessages))
      }
    }

    // 完成
    setCurrentSession(prev => {
      if (!prev) return prev
      return { ...prev, status: 'completed', endTime: new Date() }
    })
    setIsRunning(false)

    toast({
      title: "群发完成",
      description: "所有消息已处理完成",
    })
  }

  // 暂停群发
  const pauseBlasting = useCallback(() => {
    setCurrentSession(prev => {
      if (!prev) return prev
      return { ...prev, status: 'paused' }
    })
    setIsRunning(false)
  }, [])

  // 重置会话
  const resetSession = useCallback(() => {
    setCurrentSession(null)
    setIsRunning(false)
    setContacts(prev => prev.map(c => ({ ...c, status: 'pending' })))
  }, [])

  // 导出结果
  const exportResults = useCallback(() => {
    if (!currentSession) return

    const csvContent = [
      '姓名,电话,状态,发送时间,送达时间,错误信息',
      ...currentSession.contacts.map(contact => 
        `${contact.name},${contact.phone},${contact.status},${contact.sentAt?.toLocaleString() || ''},${contact.deliveredAt?.toLocaleString() || ''},${contact.error || ''}`
      )
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `群发结果_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }, [currentSession])

  const getStatusColor = (status: Contact['status']) => {
    switch (status) {
      case 'pending': return 'bg-gray-100 text-gray-800'
      case 'sending': return 'bg-blue-100 text-blue-800'
      case 'sent': return 'bg-yellow-100 text-yellow-800'
      case 'delivered': return 'bg-green-100 text-green-800'
      case 'failed': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status: Contact['status']) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4" />
      case 'sending': return <AlertCircle className="w-4 h-4" />
      case 'sent': return <CheckCircle className="w-4 h-4" />
      case 'delivered': return <CheckCircle className="w-4 h-4" />
      case 'failed': return <XCircle className="w-4 h-4" />
      default: return <Clock className="w-4 h-4" />
    }
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="setup" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="setup">设置</TabsTrigger>
          <TabsTrigger value="contacts">联系人</TabsTrigger>
          <TabsTrigger value="templates">模板</TabsTrigger>
          <TabsTrigger value="progress">进度</TabsTrigger>
        </TabsList>

        {/* 设置标签页 */}
        <TabsContent value="setup" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>群发设置</CardTitle>
              <CardDescription>配置群发参数和选项</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">消息间延迟 (毫秒)</label>
                  <Input
                    type="number"
                    value={delayBetweenMessages}
                    onChange={(e) => setDelayBetweenMessages(Number(e.target.value))}
                    min="1000"
                    max="10000"
                    step="500"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">最大并发数</label>
                  <Input
                    type="number"
                    value={maxConcurrent}
                    onChange={(e) => setMaxConcurrent(Number(e.target.value))}
                    min="1"
                    max="10"
                    step="1"
                  />
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button 
                  onClick={startBlasting} 
                  disabled={isRunning || !currentTemplate || contacts.length === 0}
                  className="flex-1"
                >
                  <Play className="w-4 h-4 mr-2" />
                  开始群发
                </Button>
                {isRunning && (
                  <Button onClick={pauseBlasting} variant="outline">
                    <Pause className="w-4 h-4 mr-2" />
                    暂停
                  </Button>
                )}
                <Button onClick={resetSession} variant="outline">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  重置
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 联系人标签页 */}
        <TabsContent value="contacts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>联系人管理</CardTitle>
              <CardDescription>管理要发送消息的联系人列表</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Button onClick={addContact} variant="outline">
                  <Users className="w-4 h-4 mr-2" />
                  添加联系人
                </Button>
                <Button variant="outline" onClick={() => document.getElementById('contact-upload')?.click()}>
                  <Upload className="w-4 h-4 mr-2" />
                  批量导入
                </Button>
                <input
                  id="contact-upload"
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleContactUpload}
                  className="hidden"
                />
              </div>

              {contacts.length > 0 && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">共 {contacts.length} 个联系人</span>
                    <Button variant="outline" size="sm" onClick={() => setContacts([])}>
                      <Trash2 className="w-4 h-4 mr-2" />
                      清空列表
                    </Button>
                  </div>
                  
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {contacts.map((contact) => (
                      <div key={contact.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <div className="font-medium">{contact.name}</div>
                          <div className="text-sm text-gray-600">{contact.phone}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(contact.status)}>
                            {getStatusIcon(contact.status)}
                            {contact.status === 'pending' && '待发送'}
                            {contact.status === 'sending' && '发送中'}
                            {contact.status === 'sent' && '已发送'}
                            {contact.status === 'delivered' && '已送达'}
                            {contact.status === 'failed' && '发送失败'}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => contact.id && removeContact(contact.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 模板标签页 */}
        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>消息模板</CardTitle>
              <CardDescription>创建和管理消息模板，支持变量替换</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">选择模板</label>
                  <select
                    className="w-full p-2 border rounded-md"
                    value={currentTemplate?.id || ''}
                    onChange={(e) => {
                      const template = templates.find(t => t.id === e.target.value)
                      setCurrentTemplate(template || null)
                    }}
                  >
                    <option value="">请选择模板</option>
                    {templates.map(template => (
                      <option key={template.id} value={template.id}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">模板内容</label>
                  <Textarea
                    value={messageContent}
                    onChange={(e) => setMessageContent(e.target.value)}
                    placeholder="输入模板内容，使用 {{变量名}} 格式插入变量"
                    rows={4}
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    支持的变量：&#123;&#123;name&#125;&#125;, &#123;&#123;phone&#125;&#125;, &#123;&#123;offer&#125;&#125;, &#123;&#123;time&#125;&#125;
                  </div>
                </div>

                <Button onClick={createTemplate} variant="outline">
                  <Send className="w-4 h-4 mr-2" />
                  保存为新模板
                </Button>

                {currentTemplate && (
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium mb-2">模板预览</h4>
                    <div className="space-y-2">
                      {contacts.slice(0, 3).map(contact => (
                        <div key={contact.id} className="text-sm">
                          <div className="font-medium">{contact.name}:</div>
                          <div className="text-gray-600">{previewMessage(contact)}</div>
                        </div>
                      ))}
                      {contacts.length > 3 && (
                        <div className="text-xs text-gray-500">... 还有 {contacts.length - 3} 个联系人</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 进度标签页 */}
        <TabsContent value="progress" className="space-y-4">
          {currentSession ? (
            <Card>
              <CardHeader>
                <CardTitle>群发进度</CardTitle>
                <CardDescription>
                  {currentSession.status === 'running' && '正在发送消息...'}
                  {currentSession.status === 'paused' && '群发已暂停'}
                  {currentSession.status === 'completed' && '群发已完成'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>进度</span>
                    <span>{currentSession.progress}%</span>
                  </div>
                  <Progress value={currentSession.progress} />
                </div>

                <div className="grid grid-cols-4 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-blue-600">
                      {currentSession.contacts.filter(c => c.status === 'pending').length}
                    </div>
                    <div className="text-sm text-gray-600">待发送</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-yellow-600">
                      {currentSession.contacts.filter(c => c.status === 'sent').length}
                    </div>
                    <div className="text-sm text-gray-600">已发送</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600">
                      {currentSession.contacts.filter(c => c.status === 'delivered').length}
                    </div>
                    <div className="text-sm text-gray-600">已送达</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-red-600">
                      {currentSession.contacts.filter(c => c.status === 'failed').length}
                    </div>
                    <div className="text-sm text-gray-600">失败</div>
                  </div>
                </div>

                {currentSession.status === 'completed' && (
                  <div className="flex gap-2">
                    <Button onClick={exportResults} className="flex-1">
                      <Download className="w-4 h-4 mr-2" />
                      导出结果
                    </Button>
                    <Button onClick={resetSession} variant="outline">
                      <RotateCcw className="w-4 h-4 mr-2" />
                      重新开始
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-gray-500">
                还没有开始群发，请先在"设置"标签页中配置并开始群发
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
