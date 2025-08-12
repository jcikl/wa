import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  getDoc, 
  query, 
  where, 
  orderBy,
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore'
import { db } from './firebase'

// 数据类型定义
export interface FirebaseContact {
  id?: string
  name: string
  phone: string
  email: string
  company: string
  tags: string[]
  customFields: Record<string, string>
  userId: string
  createdAt: any
  updatedAt: any
}

export interface FirebaseCampaign {
  id?: string
  name: string
  status: 'draft' | 'running' | 'paused' | 'completed' | 'failed'
  template: string
  contacts: number
  sent: number
  delivered: number
  failed: number
  startDate: string
  endDate?: string
  progress: number
  userId: string
  createdAt: any
  updatedAt: any
}

export interface FirebaseSchedule {
  id?: string
  name: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  timezone: string
  delayMin: number
  delayMax: number
  isActive: boolean
  contactsPerHour: number
  daysOfWeek: number[]
  userId: string
  createdAt: any
  updatedAt: any
}

export interface FirebaseMediaFile {
  id?: string
  name: string
  type: string
  size: number
  url: string
  uploadedAt: any
  tags: string[]
  userId: string
  createdAt: any
  updatedAt: any
}

export interface FirebaseTemplate {
  id?: string
  name: string
  content: string
  variables: string[]
  userId: string
  createdAt: any
  updatedAt: any
}

export interface FirebaseBlastSession {
  id?: string
  name: string
  contacts: any[]
  template: any
  status: 'idle' | 'running' | 'paused' | 'completed'
  progress: number
  startTime: any
  endTime?: any
  settings: {
    delayBetweenMessages: number
    maxConcurrent: number
    retryFailed: boolean
  }
  userId: string
  createdAt: any
  updatedAt: any
}

// 联系人管理
export const contactService = {
  // 创建联系人
  async create(contact: Omit<FirebaseContact, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'contacts'), {
      ...contact,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    return docRef.id
  },

  // 更新联系人
  async update(id: string, contact: Partial<FirebaseContact>): Promise<void> {
    const docRef = doc(db, 'contacts', id)
    await updateDoc(docRef, {
      ...contact,
      updatedAt: serverTimestamp()
    })
  },

  // 删除联系人
  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'contacts', id)
    await deleteDoc(docRef)
  },

  // 获取所有联系人
  async getAll(userId: string): Promise<FirebaseContact[]> {
    const q = query(
      collection(db, 'contacts'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as FirebaseContact[]
  },

  // 根据ID获取联系人
  async getById(id: string): Promise<FirebaseContact | null> {
    const docRef = doc(db, 'contacts', id)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as FirebaseContact
    }
    return null
  }
}

// 活动管理
export const campaignService = {
  async create(campaign: Omit<FirebaseCampaign, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'campaigns'), {
      ...campaign,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    return docRef.id
  },

  async update(id: string, campaign: Partial<FirebaseCampaign>): Promise<void> {
    const docRef = doc(db, 'campaigns', id)
    await updateDoc(docRef, {
      ...campaign,
      updatedAt: serverTimestamp()
    })
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'campaigns', id)
    await deleteDoc(docRef)
  },

  async getAll(userId: string): Promise<FirebaseCampaign[]> {
    const q = query(
      collection(db, 'campaigns'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as FirebaseCampaign[]
  },

  async getById(id: string): Promise<FirebaseCampaign | null> {
    const docRef = doc(db, 'campaigns', id)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as FirebaseCampaign
    }
    return null
  }
}

// 调度管理
export const scheduleService = {
  async create(schedule: Omit<FirebaseSchedule, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'schedules'), {
      ...schedule,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    return docRef.id
  },

  async update(id: string, schedule: Partial<FirebaseSchedule>): Promise<void> {
    const docRef = doc(db, 'schedules', id)
    await updateDoc(docRef, {
      ...schedule,
      updatedAt: serverTimestamp()
    })
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'schedules', id)
    await deleteDoc(docRef)
  },

  async getAll(userId: string): Promise<FirebaseSchedule[]> {
    const q = query(
      collection(db, 'schedules'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as FirebaseSchedule[]
  },

  async getById(id: string): Promise<FirebaseSchedule | null> {
    const docRef = doc(db, 'schedules', id)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as FirebaseSchedule
    }
    return null
  }
}

// 媒体文件管理
export const mediaService = {
  async create(media: Omit<FirebaseMediaFile, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'media'), {
      ...media,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    return docRef.id
  },

  async update(id: string, media: Partial<FirebaseMediaFile>): Promise<void> {
    const docRef = doc(db, 'media', id)
    await updateDoc(docRef, {
      ...media,
      updatedAt: serverTimestamp()
    })
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'media', id)
    await deleteDoc(docRef)
  },

  async getAll(userId: string): Promise<FirebaseMediaFile[]> {
    const q = query(
      collection(db, 'media'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as FirebaseMediaFile[]
  },

  async getById(id: string): Promise<FirebaseMediaFile | null> {
    const docRef = doc(db, 'media', id)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as FirebaseMediaFile
    }
    return null
  }
}

// 模板管理
export const templateService = {
  async create(template: Omit<FirebaseTemplate, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'templates'), {
      ...template,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    return docRef.id
  },

  async update(id: string, template: Partial<FirebaseTemplate>): Promise<void> {
    const docRef = doc(db, 'templates', id)
    await updateDoc(docRef, {
      ...template,
      updatedAt: serverTimestamp()
    })
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'templates', id)
    await deleteDoc(docRef)
  },

  async getAll(userId: string): Promise<FirebaseTemplate[]> {
    const q = query(
      collection(db, 'templates'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as FirebaseTemplate[]
  },

  async getById(id: string): Promise<FirebaseTemplate | null> {
    const docRef = doc(db, 'templates', id)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as FirebaseTemplate
    }
    return null
  }
}

// 群发会话管理
export const blastSessionService = {
  async create(session: Omit<FirebaseBlastSession, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'blastSessions'), {
      ...session,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    return docRef.id
  },

  async update(id: string, session: Partial<FirebaseBlastSession>): Promise<void> {
    const docRef = doc(db, 'blastSessions', id)
    await updateDoc(docRef, {
      ...session,
      updatedAt: serverTimestamp()
    })
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'blastSessions', id)
    await deleteDoc(docRef)
  },

  async getAll(userId: string): Promise<FirebaseBlastSession[]> {
    const q = query(
      collection(db, 'blastSessions'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as FirebaseBlastSession[]
  },

  async getById(id: string): Promise<FirebaseBlastSession | null> {
    const docRef = doc(db, 'blastSessions', id)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as FirebaseBlastSession
    }
    return null
  }
}

// 批量操作服务
export const batchService = {
  // 批量导入联系人
  async batchImportContacts(contacts: Omit<FirebaseContact, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<string[]> {
    const batch = contacts.map(contact => 
      addDoc(collection(db, 'contacts'), {
        ...contact,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
    )
    const results = await Promise.all(batch)
    return results.map(doc => doc.id)
  },

  // 批量更新活动状态
  async batchUpdateCampaignStatus(campaignIds: string[], status: FirebaseCampaign['status']): Promise<void> {
    const batch = campaignIds.map(id => {
      const docRef = doc(db, 'campaigns', id)
      return updateDoc(docRef, { 
        status, 
        updatedAt: serverTimestamp() 
      })
    })
    await Promise.all(batch)
  }
}
