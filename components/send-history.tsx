'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Search, 
  Filter, 
  Download, 
  Trash2, 
  Eye, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Calendar,
  MessageSquare,
  User
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface SendRecord {
  id: string
  contactName: string
  contactPhone: string
  message: string
  status: 'success' | 'failed' | 'pending'
  sendTime: Date
  templateId?: string
  templateName?: string
  errorMessage?: string
  retryCount: number
  sessionId: string
}

interface SendSession {
  id: string
  name: string
  startTime: Date
  endTime?: Date
  totalContacts: number
  sentCount: number
  failedCount: number
  status: 'running' | 'completed' | 'failed' | 'paused'
  templateId?: string
  message: string
}

export function SendHistory() {
  const { toast } = useToast()
  const [records, setRecords] = useState<SendRecord[]>([])
  const [sessions, setSessions] = useState<SendSession[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<string>('all')
  const [selectedSession, setSelectedSession] = useState<string>('all')

  // 加载数据
  useEffect(() => {
    const loadData = async () => {
      try {
        const response = await fetch('/api/whatsapp/send')
        const data = await response.json()
        
        if (data.success) {
          // 转换数据格式
          const formattedRecords: SendRecord[] = data.records.map((record: any) => ({
            ...record,
            sendTime: new Date(record.sendTime)
          }))
          
          const formattedSessions: SendSession[] = data.sessions.map((session: any) => ({
            ...session,
            startTime: new Date(session.startTime),
            endTime: session.endTime ? new Date(session.endTime) : undefined
          }))
          
          setRecords(formattedRecords)
          setSessions(formattedSessions)
        }
      } catch (error) {
        console.error('加载数据失败:', error)
        // 如果API失败，使用模拟数据
        const mockRecords: SendRecord[] = [
          {
            id: '1',
            contactName: '张三',
            contactPhone: '13800138001',
            message: '您好！这是一条问候消息。',
            status: 'success',
            sendTime: new Date(Date.now() - 1000 * 60 * 30),
            templateId: '1',
            templateName: '问候模板',
            retryCount: 0,
            sessionId: 'session1'
          }
        ]

        const mockSessions: SendSession[] = [
          {
            id: 'session1',
            name: '问候消息发送',
            startTime: new Date(Date.now() - 1000 * 60 * 35),
            endTime: new Date(Date.now() - 1000 * 60 * 18),
            totalContacts: 3,
            sentCount: 2,
            failedCount: 1,
            status: 'completed',
            templateId: '1',
            message: '问候消息'
          }
        ]

        setRecords(mockRecords)
        setSessions(mockSessions)
      }
    }

    loadData()
  }, [])

  // 过滤记录
  const filteredRecords = records.filter(record => {
    const matchesSearch = 
      record.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.contactPhone.includes(searchTerm) ||
      record.message.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === 'all' || record.status === statusFilter
    const matchesSession = selectedSession === 'all' || record.sessionId === selectedSession
    
    let matchesDate = true
    if (dateFilter === 'today') {
      const today = new Date()
      const recordDate = new Date(record.sendTime)
      matchesDate = recordDate.toDateString() === today.toDateString()
    } else if (dateFilter === 'week') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      matchesDate = record.sendTime >= weekAgo
    } else if (dateFilter === 'month') {
      const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      matchesDate = record.sendTime >= monthAgo
    }

    return matchesSearch && matchesStatus && matchesSession && matchesDate
  })

  // 获取状态图标
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-600" />
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-600" />
    }
  }

  // 获取状态标签
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge variant="default" className="bg-green-100 text-green-800">成功</Badge>
      case 'failed':
        return <Badge variant="destructive">失败</Badge>
      case 'pending':
        return <Badge variant="secondary">待发送</Badge>
      default:
        return <Badge variant="outline">未知</Badge>
    }
  }

  // 导出数据
  const exportData = () => {
    const csvContent = [
      '联系人姓名,电话号码,消息内容,状态,发送时间,模板名称,错误信息',
      ...filteredRecords.map(record => [
        record.contactName,
        record.contactPhone,
        record.message,
        record.status === 'success' ? '成功' : record.status === 'failed' ? '失败' : '待发送',
        record.sendTime.toLocaleString(),
        record.templateName || '',
        record.errorMessage || ''
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `发送记录_${new Date().toISOString().split('T')[0]}.csv`
    link.click()

    toast({
      title: "导出成功",
      description: `已导出 ${filteredRecords.length} 条记录`,
    })
  }

  // 删除记录
  const deleteRecord = (id: string) => {
    setRecords(prev => prev.filter(record => record.id !== id))
    toast({
      title: "删除成功",
      description: "记录已删除",
    })
  }

  // 重试发送
  const retrySend = (record: SendRecord) => {
    // 这里应该调用实际的发送API
    toast({
      title: "重试发送",
      description: `正在重新发送给 ${record.contactName}`,
    })
  }

  return (
    <div className="space-y-6">
      {/* 统计概览 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">总发送</p>
                <p className="text-2xl font-bold">{records.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">成功</p>
                <p className="text-2xl font-bold text-green-600">
                  {records.filter(r => r.status === 'success').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <XCircle className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">失败</p>
                <p className="text-2xl font-bold text-red-600">
                  {records.filter(r => r.status === 'failed').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">待发送</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {records.filter(r => r.status === 'pending').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 发送会话概览 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            发送会话概览
          </CardTitle>
          <CardDescription>
            查看所有发送会话的状态和统计信息
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sessions.map(session => (
              <div key={session.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium">{session.name}</h4>
                  <Badge variant={
                    session.status === 'running' ? 'default' :
                    session.status === 'completed' ? 'default' :
                    session.status === 'failed' ? 'destructive' : 'secondary'
                  }>
                    {session.status === 'running' ? '进行中' :
                     session.status === 'completed' ? '已完成' :
                     session.status === 'failed' ? '失败' : '已暂停'}
                  </Badge>
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>开始时间: {session.startTime.toLocaleString()}</p>
                  {session.endTime && (
                    <p>结束时间: {session.endTime.toLocaleString()}</p>
                  )}
                  <p>总联系人: {session.totalContacts}</p>
                  <p>成功: {session.sentCount} | 失败: {session.failedCount}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 过滤和搜索 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            筛选和搜索
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">搜索</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="搜索联系人、消息内容..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">状态</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="选择状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="success">成功</SelectItem>
                  <SelectItem value="failed">失败</SelectItem>
                  <SelectItem value="pending">待发送</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">时间范围</Label>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="选择时间范围" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部时间</SelectItem>
                  <SelectItem value="today">今天</SelectItem>
                  <SelectItem value="week">最近7天</SelectItem>
                  <SelectItem value="month">最近30天</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="session">发送会话</Label>
              <Select value={selectedSession} onValueChange={setSelectedSession}>
                <SelectTrigger>
                  <SelectValue placeholder="选择会话" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部会话</SelectItem>
                  {sessions.map(session => (
                    <SelectItem key={session.id} value={session.id}>
                      {session.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">
              显示 {filteredRecords.length} 条记录
            </span>
            <Button onClick={exportData} variant="outline" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              导出数据
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 发送记录表格 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            发送记录详情
          </CardTitle>
          <CardDescription>
            查看所有消息发送的详细记录和状态
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>联系人</TableHead>
                <TableHead>消息内容</TableHead>
                <TableHead>模板</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>发送时间</TableHead>
                <TableHead>重试次数</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.map(record => (
                <TableRow key={record.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{record.contactName}</div>
                      <div className="text-sm text-gray-500">{record.contactPhone}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-xs truncate" title={record.message}>
                      {record.message}
                    </div>
                  </TableCell>
                  <TableCell>
                    {record.templateName ? (
                      <Badge variant="outline">{record.templateName}</Badge>
                    ) : (
                      <span className="text-gray-500">自定义消息</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(record.status)}
                      {getStatusBadge(record.status)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {record.sendTime.toLocaleDateString()}
                      <br />
                      {record.sendTime.toLocaleTimeString()}
                    </div>
                  </TableCell>
                  <TableCell>
                    {record.retryCount > 0 ? (
                      <Badge variant="secondary">{record.retryCount} 次</Badge>
                    ) : (
                      <span className="text-gray-500">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      {record.status === 'failed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => retrySend(record)}
                        >
                          重试
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteRecord(record.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredRecords.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              没有找到匹配的记录
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
