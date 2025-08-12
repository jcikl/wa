import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { 
  contactService, 
  campaignService, 
  scheduleService, 
  mediaService, 
  templateService, 
  blastSessionService,
  batchService,
  FirebaseContact,
  FirebaseCampaign,
  FirebaseSchedule,
  FirebaseMediaFile,
  FirebaseTemplate,
  FirebaseBlastSession
} from './firebase-data'
import { toast } from '@/hooks/use-toast'

// 数据同步 Hook
export function useDataSync<T>(
  service: any,
  collectionName: string
) {
  const { user } = useAuth()
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 加载数据
  const loadData = useCallback(async () => {
    if (!user) return
    
    try {
      setLoading(true)
      setError(null)
      const result = await service.getAll(user.uid)
      setData(result)
    } catch (err: any) {
      setError(err.message)
      toast({
        title: `加载${collectionName}失败`,
        description: err.message,
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }, [user, service, collectionName])

  // 创建数据
  const createData = useCallback(async (newData: any) => {
    if (!user) throw new Error('用户未登录')
    
    try {
      const id = await service.create({
        ...newData,
        userId: user.uid
      })
      await loadData() // 重新加载数据
      toast({
        title: `${collectionName}创建成功`,
        description: `已成功创建新的${collectionName}`,
      })
      return id
    } catch (err: any) {
      toast({
        title: `${collectionName}创建失败`,
        description: err.message,
        variant: "destructive"
      })
      throw err
    }
  }, [user, service, collectionName, loadData])

  // 更新数据
  const updateData = useCallback(async (id: string, updates: any) => {
    try {
      await service.update(id, updates)
      await loadData() // 重新加载数据
      toast({
        title: `${collectionName}更新成功`,
        description: `已成功更新${collectionName}`,
      })
    } catch (err: any) {
      toast({
        title: `${collectionName}更新失败`,
        description: err.message,
        variant: "destructive"
      })
      throw err
    }
  }, [service, collectionName, loadData])

  // 删除数据
  const deleteData = useCallback(async (id: string) => {
    try {
      await service.delete(id)
      await loadData() // 重新加载数据
      toast({
        title: `${collectionName}删除成功`,
        description: `已成功删除${collectionName}`,
      })
    } catch (err: any) {
      toast({
        title: `${collectionName}删除失败`,
        description: err.message,
        variant: "destructive"
      })
      throw err
    }
  }, [service, collectionName, loadData])

  // 初始加载
  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user, loadData])

  return {
    data,
    loading,
    error,
    loadData,
    createData,
    updateData,
    deleteData
  }
}

// 联系人同步 Hook
export function useContactsSync() {
  return useDataSync<FirebaseContact>(contactService, '联系人')
}

// 活动同步 Hook
export function useCampaignsSync() {
  return useDataSync<FirebaseCampaign>(campaignService, '活动')
}

// 调度同步 Hook
export function useSchedulesSync() {
  return useDataSync<FirebaseSchedule>(scheduleService, '调度')
}

// 媒体文件同步 Hook
export function useMediaSync() {
  return useDataSync<FirebaseMediaFile>(mediaService, '媒体文件')
}

// 模板同步 Hook
export function useTemplatesSync() {
  return useDataSync<FirebaseTemplate>(templateService, '模板')
}

// 群发会话同步 Hook
export function useBlastSessionsSync() {
  return useDataSync<FirebaseBlastSession>(blastSessionService, '群发会话')
}

// 批量操作 Hook
export function useBatchOperations() {
  const { user } = useAuth()

  const batchImportContacts = useCallback(async (contacts: any[]) => {
    if (!user) throw new Error('用户未登录')
    
    try {
      const contactData = contacts.map(contact => ({
        ...contact,
        userId: user.uid
      }))
      
      const ids = await batchService.batchImportContacts(contactData)
      toast({
        title: '批量导入成功',
        description: `已成功导入 ${ids.length} 个联系人`,
      })
      return ids
    } catch (err: any) {
      toast({
        title: '批量导入失败',
        description: err.message,
        variant: "destructive"
      })
      throw err
    }
  }, [user])

  const batchUpdateCampaignStatus = useCallback(async (campaignIds: string[], status: any) => {
    try {
      await batchService.batchUpdateCampaignStatus(campaignIds, status)
      toast({
        title: '批量更新成功',
        description: `已成功更新 ${campaignIds.length} 个活动状态`,
      })
    } catch (err: any) {
      toast({
        title: '批量更新失败',
        description: err.message,
        variant: "destructive"
      })
      throw err
    }
  }, [])

  return {
    batchImportContacts,
    batchUpdateCampaignStatus
  }
}
