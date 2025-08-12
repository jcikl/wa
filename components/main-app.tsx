'use client'

import { MessageTemplateBuilder } from "@/components/message-template-builder"
import { ContactManager } from "@/components/contact-manager"
import { MediaManager } from "@/components/media-manager"
import { WhatsAppWebManager } from "@/components/whatsapp-web-manager"
import { PyWhatKitManager } from "@/components/pywhatkit-manager"
import { SendHistory } from "@/components/send-history"
import { SchedulingSystem } from "@/components/scheduling-system"
import { CampaignDashboard } from "@/components/campaign-dashboard"
import { FirebaseTest } from "@/components/firebase-test"
import { BrowserViewport } from "@/components/browser-viewport"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useAuth } from '@/hooks/use-auth'
import { LogOut, User, Settings } from 'lucide-react'

export function MainApp() {
  const { user, signOutUser } = useAuth()

  const handleSignOut = async () => {
    try {
      await signOutUser()
    } catch (error) {
      console.error('登出失败:', error)
    }
  }

  const getUserInitials = (displayName: string | null) => {
    if (!displayName) return 'U'
    return displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">W</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">WhatsApp Blaster</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                欢迎，{user?.displayName || user?.email}
              </span>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.photoURL || ''} alt={user?.displayName || ''} />
                      <AvatarFallback>{getUserInitials(user?.displayName || null)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user?.displayName || '用户'}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user?.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <User className="mr-2 h-4 w-4" />
                    <span>个人资料</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>设置</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>登出</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto p-4">
        <Tabs defaultValue="templates" className="w-full">
          <TabsList className="grid w-full grid-cols-10">
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="contacts">Contacts</TabsTrigger>
            <TabsTrigger value="media">Media</TabsTrigger>
            <TabsTrigger value="whatsapp-web">WhatsApp Web</TabsTrigger>
            <TabsTrigger value="pywhatkit">PyWhatKit</TabsTrigger>
            <TabsTrigger value="scheduling">Scheduling</TabsTrigger>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="history">发送历史</TabsTrigger>
            <TabsTrigger value="firebase-test">Firebase 测试</TabsTrigger>
            <TabsTrigger value="browser">浏览器视窗</TabsTrigger>
          </TabsList>

          <TabsContent value="templates" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Message Templates</CardTitle>
                <CardDescription>
                  Create customizable message templates with placeholders and conditional logic
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MessageTemplateBuilder />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="contacts" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Contact Management</CardTitle>
                <CardDescription>Manage your contact list with custom fields</CardDescription>
              </CardHeader>
              <CardContent>
                <ContactManager />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="media" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Media Upload</CardTitle>
                <CardDescription>Upload and manage photos for your campaigns</CardDescription>
              </CardHeader>
              <CardContent>
                <MediaManager />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="whatsapp-web" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>WhatsApp Web 自动化管理器</CardTitle>
                <CardDescription>连接WhatsApp Web并实现自动化消息发送</CardDescription>
              </CardHeader>
              <CardContent>
                <WhatsAppWebManager />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pywhatkit" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>PyWhatKit 管理器</CardTitle>
                <CardDescription>
                  使用 PyWhatKit 进行 WhatsApp 消息发送和自动化，支持 Python 环境管理和定时任务
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PyWhatKitManager />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="scheduling" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Scheduling System</CardTitle>
                <CardDescription>Set up random delays and scheduling for your campaigns</CardDescription>
              </CardHeader>
              <CardContent>
                <SchedulingSystem />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="dashboard" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Campaign Dashboard</CardTitle>
                <CardDescription>Monitor and manage your WhatsApp campaigns</CardDescription>
              </CardHeader>
              <CardContent>
                <CampaignDashboard />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>发送历史记录</CardTitle>
                <CardDescription>查看和管理所有消息发送的历史记录</CardDescription>
              </CardHeader>
              <CardContent>
                <SendHistory />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="firebase-test" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Firebase 集成测试</CardTitle>
                <CardDescription>测试 Firebase 数据存储和同步功能</CardDescription>
              </CardHeader>
              <CardContent>
                <FirebaseTest />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="browser" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>浏览器视窗</CardTitle>
                <CardDescription>在应用内浏览网页，支持前进、后退、刷新等基本功能</CardDescription>
              </CardHeader>
              <CardContent>
                <BrowserViewport />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
