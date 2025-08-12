'use client'

import { useState, useEffect, createContext, useContext } from 'react'
import { 
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile
} from 'firebase/auth'
import { auth } from '@/lib/firebase'

interface AuthContextType {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, displayName: string) => Promise<void>
  signOutUser: () => Promise<void>
  signInWithGoogle: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  updateUserProfile: (displayName: string) => Promise<void>
  signInAsAdmin: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // 创建默认管理员账户
  const createDefaultAdmin = async () => {
    try {
      const adminEmail = 'admin@jcikl.com'
      const adminPassword = 'admin123'
      
      console.log('🔐 检查默认管理员账户...')
      
      // 尝试创建管理员账户
      const result = await createUserWithEmailAndPassword(auth, adminEmail, adminPassword)
      await updateProfile(result.user, { displayName: '管理员' })
      console.log('✅ 默认管理员账户创建成功:', result.user.email)
    } catch (error: any) {
      // 如果账户已存在，这是正常情况，不需要显示错误
      if (error.code === 'auth/email-already-in-use') {
        console.log('ℹ️ 默认管理员账户已存在，可以直接使用')
      } else {
        // 其他错误才显示
        console.error('❌ 创建默认管理员账户失败:', error.message, '错误代码:', error.code)
      }
    }
  }

  useEffect(() => {
    console.log('🚀 AuthProvider 初始化...')
    
    // 应用启动时创建默认管理员账户
    createDefaultAdmin()
    
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log('✅ 用户已登录:', user.email)
      } else {
        console.log('🔒 用户未登录')
      }
      setUser(user)
      setLoading(false)
    })

    return unsubscribe
  }, [])

  const signIn = async (email: string, password: string) => {
    try {
      console.log('🔐 尝试登录:', email)
      
      const result = await signInWithEmailAndPassword(auth, email, password)
      console.log('✅ 登录成功:', result.user.email)
    } catch (error: any) {
      console.error('❌ 登录失败:', error.message, '错误代码:', error.code)
      throw new Error(getErrorMessage(error.code))
    }
  }

  const signUp = async (email: string, password: string, displayName: string) => {
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(result.user, { displayName })
    } catch (error: any) {
      throw new Error(getErrorMessage(error.code))
    }
  }

  const signOutUser = async () => {
    try {
      await signOut(auth)
    } catch (error: any) {
      throw new Error(getErrorMessage(error.code))
    }
  }

  const signInWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider()
      await signInWithPopup(auth, provider)
    } catch (error: any) {
      throw new Error(getErrorMessage(error.code))
    }
  }

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email)
    } catch (error: any) {
      throw new Error(getErrorMessage(error.code))
    }
  }

  const updateUserProfile = async (displayName: string) => {
    if (!user) throw new Error('用户未登录')
    
    try {
      await updateProfile(user, { displayName })
    } catch (error: any) {
      throw new Error(getErrorMessage(error.code))
    }
  }

  // 使用默认管理员账户登录
  const signInAsAdmin = async () => {
    try {
      console.log('👑 尝试使用管理员账户登录...')
      await signIn('admin@jcikl.com', 'admin123')
      console.log('✅ 管理员登录成功')
    } catch (error: any) {
      console.error('❌ 管理员登录失败:', error.message)
      throw new Error(getErrorMessage(error.code))
    }
  }

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signOutUser,
    signInWithGoogle,
    resetPassword,
    updateUserProfile,
    signInAsAdmin
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// 错误消息本地化
function getErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case 'auth/user-not-found':
      return '用户不存在'
    case 'auth/wrong-password':
      return '密码错误'
    case 'auth/email-already-in-use':
      return '邮箱已被使用'
    case 'auth/weak-password':
      return '密码强度太弱'
    case 'auth/invalid-email':
      return '邮箱格式无效'
    case 'auth/too-many-requests':
      return '请求过于频繁，请稍后再试'
    case 'auth/network-request-failed':
      return '网络连接失败'
    default:
      return '认证失败，请重试'
  }
}
