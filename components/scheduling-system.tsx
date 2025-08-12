"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock, Calendar, Play, Pause, Trash2, Plus, Settings } from "lucide-react"
import { useSchedulesSync } from "@/lib/data-sync"
import { FirebaseSchedule } from "@/lib/firebase-data"
import { useAuth } from "@/hooks/use-auth"
import { toast } from "@/hooks/use-toast"

interface Schedule extends FirebaseSchedule {}

export function SchedulingSystem() {
  const { user } = useAuth()
  const { 
    data: schedules, 
    loading, 
    error, 
    createData, 
    updateData, 
    deleteData 
  } = useSchedulesSync()
  
  const [currentSchedule, setCurrentSchedule] = useState<Omit<Schedule, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>({
    name: "",
    startDate: "",
    startTime: "09:00",
    endDate: "",
    endTime: "17:00",
    timezone: "UTC+8",
    delayMin: 30,
    delayMax: 120,
    isActive: true,
    contactsPerHour: 20,
    daysOfWeek: [1, 2, 3, 4, 5]
  })
  
  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const daysOfWeek = [
    { value: 0, label: "Sunday" },
    { value: 1, label: "Monday" },
    { value: 2, label: "Tuesday" },
    { value: 3, label: "Wednesday" },
    { value: 4, label: "Thursday" },
    { value: 5, label: "Friday" },
    { value: 6, label: "Saturday" }
  ]

  const toggleDayOfWeek = (day: number) => {
    setCurrentSchedule(prev => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day)
        ? prev.daysOfWeek.filter(d => d !== day)
        : [...prev.daysOfWeek, day].sort()
    }))
  }

  const saveSchedule = async () => {
    if (!user) {
      toast({
        title: "错误",
        description: "请先登录",
        variant: "destructive"
      })
      return
    }

    if (!currentSchedule.name || !currentSchedule.startDate || !currentSchedule.endDate) {
      toast({
        title: "验证失败",
        description: "请填写调度名称、开始日期和结束日期",
        variant: "destructive"
      })
      return
    }

    if (currentSchedule.daysOfWeek.length === 0) {
      toast({
        title: "验证失败",
        description: "请至少选择一周中的一天",
        variant: "destructive"
      })
      return
    }

    if (currentSchedule.delayMin > currentSchedule.delayMax) {
      toast({
        title: "验证失败",
        description: "最小延迟不能大于最大延迟",
        variant: "destructive"
      })
      return
    }

    try {
      if (isEditing && editingId) {
        await updateData(editingId, currentSchedule)
        toast({
          title: "更新成功",
          description: "调度已更新",
        })
      } else {
        await createData(currentSchedule)
        toast({
          title: "创建成功",
          description: "调度已创建",
        })
      }

      setCurrentSchedule({
        name: "",
        startDate: "",
        startTime: "09:00",
        endDate: "",
        endTime: "17:00",
        timezone: "UTC+8",
        delayMin: 30,
        delayMax: 120,
        isActive: true,
        contactsPerHour: 20,
        daysOfWeek: [1, 2, 3, 4, 5]
      })
      setIsEditing(false)
      setEditingId(null)
    } catch (error) {
      toast({
        title: "操作失败",
        description: "请检查网络连接或重试",
        variant: "destructive"
      })
    }
  }

  const editSchedule = (schedule: Schedule) => {
    setCurrentSchedule({
      name: schedule.name,
      startDate: schedule.startDate,
      startTime: schedule.startTime,
      endDate: schedule.endDate,
      endTime: schedule.endTime,
      timezone: schedule.timezone,
      delayMin: schedule.delayMin,
      delayMax: schedule.delayMax,
      isActive: schedule.isActive,
      contactsPerHour: schedule.contactsPerHour,
      daysOfWeek: schedule.daysOfWeek
    })
    setEditingId(schedule.id || null)
    setIsEditing(true)
  }

  const deleteSchedule = async (id: string) => {
    if (confirm("确定要删除这个调度吗？")) {
      try {
        await deleteData(id)
        toast({
          title: "删除成功",
          description: "调度已删除",
        })
      } catch (error) {
        toast({
          title: "删除失败",
          description: "请检查网络连接或重试",
          variant: "destructive"
        })
      }
    }
  }

  const toggleScheduleStatus = async (id: string) => {
    try {
      const schedule = schedules?.find(s => s.id === id)
      if (schedule) {
        await updateData(id, { isActive: !schedule.isActive })
        toast({
          title: "状态更新成功",
          description: "调度状态已更新",
        })
      }
    } catch (error) {
      toast({
        title: "状态更新失败",
        description: "请检查网络连接或重试",
        variant: "destructive"
      })
    }
  }

  const formatDaysOfWeek = (days: number[]) => {
    return days.map(day => daysOfWeek.find(d => d.value === day)?.label).join(", ")
  }

  const getNextRunTime = (schedule: Schedule) => {
    // This is a simplified calculation - in a real app, you'd calculate the actual next run time
    const now = new Date()
    const startTime = new Date(`${schedule.startDate}T${schedule.startTime}`)
    
    if (now < startTime) {
      return startTime.toLocaleString()
    }
    
    return "Running now"
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p>加载中...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center text-red-600">
          <p>加载失败: {error}</p>
          <Button onClick={() => window.location.reload()} className="mt-4">
            重试
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Schedule Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {isEditing ? "Edit Schedule" : "Create New Schedule"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="schedule-name">Schedule Name *</Label>
              <Input
                id="schedule-name"
                placeholder="e.g., Morning Campaign"
                value={currentSchedule.name}
                onChange={(e) => setCurrentSchedule(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start-date">Start Date *</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={currentSchedule.startDate}
                  onChange={(e) => setCurrentSchedule(prev => ({ ...prev, startDate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="start-time">Start Time</Label>
                <Input
                  id="start-time"
                  type="time"
                  value={currentSchedule.startTime}
                  onChange={(e) => setCurrentSchedule(prev => ({ ...prev, startTime: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="end-date">End Date *</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={currentSchedule.endDate}
                  onChange={(e) => setCurrentSchedule(prev => ({ ...prev, endDate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="end-time">End Time</Label>
                <Input
                  id="end-time"
                  type="time"
                  value={currentSchedule.endTime}
                  onChange={(e) => setCurrentSchedule(prev => ({ ...prev, endTime: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <Label>Days of the Week *</Label>
              <div className="grid grid-cols-4 gap-2 mt-2">
                {daysOfWeek.map((day) => (
                  <Button
                    key={day.value}
                    size="sm"
                    variant={currentSchedule.daysOfWeek.includes(day.value) ? "default" : "outline"}
                    onClick={() => toggleDayOfWeek(day.value)}
                    className="text-xs"
                  >
                    {day.label.slice(0, 3)}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="delay-min">Min Delay (seconds)</Label>
                <Input
                  id="delay-min"
                  type="number"
                  min="0"
                  value={currentSchedule.delayMin}
                  onChange={(e) => setCurrentSchedule(prev => ({ ...prev, delayMin: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <Label htmlFor="delay-max">Max Delay (seconds)</Label>
                <Input
                  id="delay-max"
                  type="number"
                  min="0"
                  value={currentSchedule.delayMax}
                  onChange={(e) => setCurrentSchedule(prev => ({ ...prev, delayMax: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="contacts-per-hour">Contacts per Hour</Label>
              <Input
                id="contacts-per-hour"
                type="number"
                min="1"
                max="100"
                value={currentSchedule.contactsPerHour}
                onChange={(e) => setCurrentSchedule(prev => ({ ...prev, contactsPerHour: parseInt(e.target.value) || 1 }))}
              />
              <p className="text-sm text-muted-foreground mt-1">
                Maximum number of contacts to process per hour
              </p>
            </div>

            <div className="flex gap-2">
              <Button onClick={saveSchedule} className="flex-1">
                {isEditing ? "Update Schedule" : "Create Schedule"}
              </Button>
              {isEditing && (
                <Button 
                  onClick={() => {
                    setCurrentSchedule({
                      name: "",
                      startDate: "",
                      startTime: "09:00",
                      endDate: "",
                      endTime: "17:00",
                      timezone: "UTC+8",
                      delayMin: 30,
                      delayMax: 120,
                      isActive: true,
                      contactsPerHour: 20,
                      daysOfWeek: [1, 2, 3, 4, 5]
                    })
                    setIsEditing(false)
                    setEditingId(null)
                  }}
                  variant="outline"
                >
                  Cancel
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Schedule Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Schedule Preview</CardTitle>
          </CardHeader>
          <CardContent>
            {currentSchedule.name ? (
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-medium mb-2">Schedule Summary</h4>
                  <div className="space-y-2 text-sm">
                    <p><strong>Name:</strong> {currentSchedule.name}</p>
                    <p><strong>Period:</strong> {currentSchedule.startDate} to {currentSchedule.endDate}</p>
                    <p><strong>Time:</strong> {currentSchedule.startTime} - {currentSchedule.endTime}</p>
                    <p><strong>Days:</strong> {formatDaysOfWeek(currentSchedule.daysOfWeek)}</p>
                    <p><strong>Delay:</strong> {currentSchedule.delayMin}s - {currentSchedule.delayMax}s</p>
                    <p><strong>Rate:</strong> {currentSchedule.contactsPerHour} contacts/hour</p>
                  </div>
                </div>
                
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-medium mb-2 text-blue-800">Estimated Timeline</h4>
                  <p className="text-sm text-blue-700">
                    With {currentSchedule.contactsPerHour} contacts per hour and delays between {currentSchedule.delayMin}-{currentSchedule.delayMax} seconds, 
                    this schedule will process approximately {Math.round(currentSchedule.contactsPerHour * 8)} contacts per day.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">
                Fill in the schedule details to see a preview
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Schedules */}
      <Card>
        <CardHeader>
          <CardTitle>Active Schedules ({schedules.filter(s => s.isActive).length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {schedules.map((schedule) => (
              <div key={schedule.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="font-medium">{schedule.name}</h4>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      schedule.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {schedule.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                    <div>
                      <p><strong>Period:</strong></p>
                      <p>{schedule.startDate} - {schedule.endDate}</p>
                    </div>
                    <div>
                      <p><strong>Time:</strong></p>
                      <p>{schedule.startTime} - {schedule.endTime}</p>
                    </div>
                    <div>
                      <p><strong>Days:</strong></p>
                      <p>{formatDaysOfWeek(schedule.daysOfWeek)}</p>
                    </div>
                    <div>
                      <p><strong>Next Run:</strong></p>
                      <p>{getNextRunTime(schedule)}</p>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button 
                    onClick={() => schedule.id && toggleScheduleStatus(schedule.id)}
                    size="sm"
                    variant={schedule.isActive ? "outline" : "default"}
                  >
                    {schedule.isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </Button>
                  <Button onClick={() => editSchedule(schedule)} size="sm" variant="outline">
                    <Settings className="h-4 w-4" />
                  </Button>
                  <Button 
                    onClick={() => schedule.id && deleteSchedule(schedule.id)} 
                    size="sm" 
                    variant="destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            
            {schedules.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No schedules created yet. Create your first schedule to get started!
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Global Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Global Scheduling Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Timezone</h4>
              <p className="text-sm text-muted-foreground">UTC+8 (Asia/Singapore)</p>
            </div>
            
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Default Delay</h4>
              <p className="text-sm text-muted-foreground">30-120 seconds</p>
            </div>
            
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Max Daily Limit</h4>
              <p className="text-sm text-muted-foreground">1000 messages</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
