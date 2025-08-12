'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useContactsSync, useTemplatesSync } from '@/lib/data-sync'
import { toast } from '@/hooks/use-toast'

export function FirebaseTest() {
  const { 
    data: contacts, 
    loading: contactsLoading, 
    error: contactsError, 
    createData: createContact 
  } = useContactsSync()
  
  const { 
    data: templates, 
    loading: templatesLoading, 
    error: templatesError, 
    createData: createTemplate 
  } = useTemplatesSync()

  const [newContact, setNewContact] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    tags: [] as string[],
    customFields: {} as Record<string, string>
  })

  const [newTemplate, setNewTemplate] = useState({
    name: '',
    content: '',
    variables: [] as string[]
  })

  const handleCreateContact = async () => {
    try {
      await createContact(newContact)
      setNewContact({
        name: '',
        phone: '',
        email: '',
        company: '',
        tags: [],
        customFields: {}
      })
      toast({
        title: "联系人创建成功",
        description: "联系人已保存到 Firebase",
      })
    } catch (error) {
      console.error('创建联系人失败:', error)
      toast({
        title: "创建失败",
        description: "请检查控制台错误信息",
        variant: "destructive"
      })
    }
  }

  const handleCreateTemplate = async () => {
    try {
      await createTemplate(newTemplate)
      setNewTemplate({
        name: '',
        content: '',
        variables: []
      })
      toast({
        title: "模板创建成功",
        description: "模板已保存到 Firebase",
      })
    } catch (error) {
      console.error('创建模板失败:', error)
      toast({
        title: "创建失败",
        description: "请检查控制台错误信息",
        variant: "destructive"
      })
    }
  }

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-bold">Firebase 集成测试</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 联系人测试 */}
        <Card>
          <CardHeader>
            <CardTitle>测试联系人存储</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="contact-name">姓名</Label>
              <Input
                id="contact-name"
                value={newContact.name}
                onChange={(e) => setNewContact(prev => ({ ...prev, name: e.target.value }))}
                placeholder="输入姓名"
              />
            </div>
            <div>
              <Label htmlFor="contact-phone">电话</Label>
              <Input
                id="contact-phone"
                value={newContact.phone}
                onChange={(e) => setNewContact(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="输入电话"
              />
            </div>
            <div>
              <Label htmlFor="contact-email">邮箱</Label>
              <Input
                id="contact-email"
                value={newContact.email}
                onChange={(e) => setNewContact(prev => ({ ...prev, email: e.target.value }))}
                placeholder="输入邮箱"
              />
            </div>
            <div>
              <Label htmlFor="contact-company">公司</Label>
              <Input
                id="contact-company"
                value={newContact.company}
                onChange={(e) => setNewContact(prev => ({ ...prev, company: e.target.value }))}
                placeholder="输入公司"
              />
            </div>
            <Button onClick={handleCreateContact} className="w-full">
              创建联系人
            </Button>
            
            <div className="mt-4">
              <h3 className="font-semibold mb-2">当前联系人 ({contacts?.length || 0})</h3>
              {contactsLoading && <p>加载中...</p>}
              {contactsError && <p className="text-red-500">错误: {contactsError}</p>}
              {contacts && contacts.length > 0 ? (
                <div className="space-y-2">
                  {contacts.map(contact => (
                    <div key={contact.id} className="p-2 bg-gray-100 rounded">
                      <p><strong>{contact.name}</strong> - {contact.phone}</p>
                      <p className="text-sm text-gray-600">{contact.email} | {contact.company}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">暂无联系人</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 模板测试 */}
        <Card>
          <CardHeader>
            <CardTitle>测试模板存储</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="template-name">模板名称</Label>
              <Input
                id="template-name"
                value={newTemplate.name}
                onChange={(e) => setNewTemplate(prev => ({ ...prev, name: e.target.value }))}
                placeholder="输入模板名称"
              />
            </div>
            <div>
              <Label htmlFor="template-content">模板内容</Label>
              <textarea
                id="template-content"
                value={newTemplate.content}
                onChange={(e) => setNewTemplate(prev => ({ ...prev, content: e.target.value }))}
                placeholder="输入模板内容"
                className="w-full p-2 border rounded"
                rows={3}
              />
            </div>
            <Button onClick={handleCreateTemplate} className="w-full">
              创建模板
            </Button>
            
            <div className="mt-4">
              <h3 className="font-semibold mb-2">当前模板 ({templates?.length || 0})</h3>
              {templatesLoading && <p>加载中...</p>}
              {templatesError && <p className="text-red-500">错误: {templatesError}</p>}
              {templates && templates.length > 0 ? (
                <div className="space-y-2">
                  {templates.map(template => (
                    <div key={template.id} className="p-2 bg-gray-100 rounded">
                      <p><strong>{template.name}</strong></p>
                      <p className="text-sm text-gray-600">{template.content}</p>
                      {template.variables.length > 0 && (
                        <p className="text-xs text-blue-600">
                          变量: {template.variables.join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">暂无模板</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded">
        <h3 className="font-semibold text-blue-800">使用说明</h3>
        <ul className="mt-2 text-blue-700 space-y-1">
          <li>• 填写表单并点击创建按钮</li>
          <li>• 数据会自动保存到 Firebase</li>
          <li>• 查看下方列表确认数据是否同步</li>
          <li>• 检查浏览器控制台是否有错误信息</li>
        </ul>
      </div>
    </div>
  )
}
