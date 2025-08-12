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
  limit,
  onSnapshot,
  Timestamp,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore'
import { db } from './firebase'

// 数据类型定义
export interface Contact {
  id?: string
  userId: string
  name: string
  phone: string
  email?: string
  company?: string
  tags?: string[]
  notes?: string
  createdAt: any
  updatedAt: any
}

export interface MessageTemplate {
  id?: string
  userId: string
  name: string
  content: string
  variables: string[]
  category?: string
  isActive: boolean
  createdAt: any
  updatedAt: any
}

export interface BlastSession {
  id?: string
  userId: string
  name: string
  templateId: string
  templateName: string
  status: 'idle' | 'running' | 'paused' | 'completed' | 'cancelled'
  progress: number
  totalContacts: number
  sentCount: number
  failedCount: number
  deliveredCount: number
  settings: {
    delayBetweenMessages: number
    maxConcurrent: number
    retryFailed: boolean
    startTime?: Date
    endTime?: Date
  }
  createdAt: any
  updatedAt: any
}

export interface BlastResult {
  id?: string
  sessionId: string
  userId: string
  contactId: string
  contactName: string
  contactPhone: string
  status: 'pending' | 'sending' | 'sent' | 'failed' | 'delivered'
  error?: string
  sentAt?: any
  deliveredAt?: any
  createdAt: any
}

// 联系人服务
export const contactService = {
  // 添加联系人
  async add(contact: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'contacts'), {
      ...contact,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    return docRef.id
  },

  // 更新联系人
  async update(id: string, updates: Partial<Contact>): Promise<void> {
    const docRef = doc(db, 'contacts', id)
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp()
    })
  },

  // 删除联系人
  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'contacts', id)
    await deleteDoc(docRef)
  },

  // 获取单个联系人
  async get(id: string): Promise<Contact | null> {
    const docRef = doc(db, 'contacts', id)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as Contact
    }
    return null
  },

  // 获取用户的所有联系人
  async getByUserId(userId: string): Promise<Contact[]> {
    const q = query(
      collection(db, 'contacts'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Contact[]
  },

  // 批量导入联系人
  async batchAdd(contacts: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<string[]> {
    const batch = writeBatch(db)
    const ids: string[] = []

    contacts.forEach(contact => {
      const docRef = doc(collection(db, 'contacts'))
      batch.set(docRef, {
        ...contact,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      ids.push(docRef.id)
    })

    await batch.commit()
    return ids
  },

  // 实时监听联系人变化
  subscribeToUserContacts(userId: string, callback: (contacts: Contact[]) => void) {
    const q = query(
      collection(db, 'contacts'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    
    return onSnapshot(q, (querySnapshot) => {
      const contacts = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Contact[]
      callback(contacts)
    })
  }
}

// 模板服务
export const templateService = {
  // 添加模板
  async add(template: Omit<MessageTemplate, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'templates'), {
      ...template,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    return docRef.id
  },

  // 更新模板
  async update(id: string, updates: Partial<MessageTemplate>): Promise<void> {
    const docRef = doc(db, 'templates', id)
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp()
    })
  },

  // 删除模板
  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'templates', id)
    await deleteDoc(docRef)
  },

  // 获取单个模板
  async get(id: string): Promise<MessageTemplate | null> {
    const docRef = doc(db, 'templates', id)
    const docSnap = await getDoc(docRef)
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as MessageTemplate
    }
    return null
  },

  // 获取用户的所有模板
  async getByUserId(userId: string): Promise<MessageTemplate[]> {
    const q = query(
      collection(db, 'templates'),
      where('userId', '==', userId),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as MessageTemplate[]
  },

  // 实时监听模板变化
  subscribeToUserTemplates(userId: string, callback: (templates: MessageTemplate[]) => void) {
    const q = query(
      collection(db, 'templates'),
      where('userId', '==', userId),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc')
    )
    
    return onSnapshot(q, (querySnapshot) => {
      const templates = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MessageTemplate[]
      callback(templates)
    })
  }
}

// 群发会话服务
export const blastSessionService = {
  // 创建群发会话
  async create(session: Omit<BlastSession, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'blastSessions'), {
      ...session,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    return docRef.id
  },

  // 更新会话状态
  async updateStatus(id: string, status: BlastSession['status'], progress?: number): Promise<void> {
    const docRef = doc(db, 'blastSessions', id)
    const updates: any = { 
      status,
      updatedAt: serverTimestamp()
    }
    if (progress !== undefined) {
      updates.progress = progress
    }
    await updateDoc(docRef, updates)
  },

  // 更新会话进度
  async updateProgress(id: string, progress: number, counts: {
    sentCount?: number
    failedCount?: number
    deliveredCount?: number
  }): Promise<void> {
    const docRef = doc(db, 'blastSessions', id)
    await updateDoc(docRef, {
      progress,
      ...counts,
      updatedAt: serverTimestamp()
    })
  },

  // 获取用户的所有会话
  async getByUserId(userId: string): Promise<BlastSession[]> {
    const q = query(
      collection(db, 'blastSessions'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as BlastSession[]
  },

  // 实时监听会话变化
  subscribeToUserSessions(userId: string, callback: (sessions: BlastSession[]) => void) {
    const q = query(
      collection(db, 'blastSessions'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    )
    
    return onSnapshot(q, (querySnapshot) => {
      const sessions = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BlastSession[]
      callback(sessions)
    })
  }
}

// 群发结果服务
export const blastResultService = {
  // 添加结果记录
  async add(result: Omit<BlastResult, 'id' | 'createdAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'blastResults'), {
      ...result,
      createdAt: serverTimestamp()
    })
    return docRef.id
  },

  // 批量添加结果记录
  async batchAdd(results: Omit<BlastResult, 'id' | 'createdAt'>[]): Promise<string[]> {
    const batch = writeBatch(db)
    const ids: string[] = []

    results.forEach(result => {
      const docRef = doc(collection(db, 'blastResults'))
      batch.set(docRef, {
        ...result,
        createdAt: serverTimestamp()
      })
      ids.push(docRef.id)
    })

    await batch.commit()
    return ids
  },

  // 更新结果状态
  async updateStatus(id: string, status: BlastResult['status'], updates?: Partial<BlastResult>): Promise<void> {
    const docRef = doc(db, 'blastResults', id)
    await updateDoc(docRef, {
      status,
      ...updates
    })
  },

  // 获取会话的所有结果
  async getBySessionId(sessionId: string): Promise<BlastResult[]> {
    const q = query(
      collection(db, 'blastResults'),
      where('sessionId', '==', sessionId),
      orderBy('createdAt', 'asc')
    )
    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as BlastResult[]
  },

  // 实时监听结果变化
  subscribeToSessionResults(sessionId: string, callback: (results: BlastResult[]) => void) {
    const q = query(
      collection(db, 'blastResults'),
      where('sessionId', '==', sessionId),
      orderBy('createdAt', 'asc')
    )
    
    return onSnapshot(q, (querySnapshot) => {
      const results = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BlastResult[]
      callback(results)
    })
  }
}
