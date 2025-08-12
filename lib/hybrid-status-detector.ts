import { Client, LocalAuth } from 'whatsapp-web.js';
import * as qrcode from 'qrcode-terminal';

export interface ConnectionStatus {
  status: 'disconnected' | 'connecting' | 'qr_ready' | 'connected' | 'error' | 'unknown';
  confidence: number; // 0-100 置信度
  lastCheck: Date;
  method: string;
  qrCode?: string;
  error?: string;
  details?: {
    pageElements: boolean;
    networkStatus: boolean;
    userConfirmation: boolean;
    behavioralAnalysis: boolean;
  };
}

export interface DetectionResult {
  method: string;
  success: boolean;
  status?: string;
  confidence?: number;
  error?: string;
  data?: any;
}

export class HybridStatusDetector {
  private client: Client | null = null;
  private detectionMethods: string[] = [
    'pageElements',      // 页面元素检测
    'networkStatus',     // 网络状态检测
    'userConfirmation',  // 用户手动确认
    'behavioralAnalysis' // 行为分析
  ];
  
  private userConfirmedStatus: string | null = null;
  private lastBehavioralCheck: Date | null = null;
  private connectionAttempts: number = 0;
  
  constructor() {
    this.initializeWhatsAppClient();
  }
  
  // 初始化WhatsApp Web客户端
  private async initializeWhatsAppClient() {
    try {
      this.client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: {
          headless: false,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu'
          ]
        }
      });
      
      this.setupEventHandlers();
      await this.client.initialize();
    } catch (error) {
      console.error('WhatsApp客户端初始化失败:', error);
    }
  }
  
  // 设置事件处理器
  private setupEventHandlers() {
    if (!this.client) return;
    
    this.client.on('qr', async (qr) => {
      console.log('🔐 WhatsApp Web QR码已生成');
      try {
        // 生成QR码到终端
        qrcode.generate(qr, { small: true });
        console.log('QR码已在终端中生成');
      } catch (error) {
        console.error('QR码生成失败:', error);
      }
    });
    
    this.client.on('ready', () => {
      console.log('✅ WhatsApp Web已连接');
    });
    
    this.client.on('auth_failure', (msg) => {
      console.log('❌ WhatsApp认证失败:', msg);
    });
    
    this.client.on('disconnected', (reason) => {
      console.log('🔌 WhatsApp连接断开:', reason);
    });
  }
  
  // 主要状态检测方法
  async detectStatus(): Promise<ConnectionStatus> {
    console.log('🔍 开始混合状态检测...');
    
    const results = await Promise.allSettled([
      this.detectByPageElements(),
      this.detectByNetworkStatus(),
      this.detectByUserConfirmation(),
      this.detectByBehavioralAnalysis()
    ]);
    
    return this.calculateConfidenceScore(results);
  }
  
  // 1. 页面元素检测
  private async detectByPageElements(): Promise<DetectionResult> {
    try {
      if (!this.client) {
        return { method: 'pageElements', success: false, error: '客户端未初始化' };
      }
      
      const page = this.client.pupPage;
      if (!page) {
        return { method: 'pageElements', success: false, error: '页面未加载' };
      }
      
      // 检查登录成功标志
      const loginSelectors = [
        'div[data-testid="chat-list"]',
        'div[data-testid="conversation-list"]',
        'div[data-testid="default-user"]',
        'div[data-testid="chat-list-search"]'
      ];
      
      let loginConfirmed = false;
      for (const selector of loginSelectors) {
        try {
          const element = await page.$(selector);
          if (element) {
            loginConfirmed = true;
            break;
          }
        } catch (error) {
          // 忽略选择器错误
        }
      }
      
      // 检查QR码
      const qrSelectors = [
        'canvas[aria-label="Scan me!"]',
        'canvas[aria-label="扫描我"]',
        'canvas[data-ref]'
      ];
      
      let qrDetected = false;
      for (const selector of qrSelectors) {
        try {
          const element = await page.$(selector);
          if (element) {
            qrDetected = true;
            break;
          }
        } catch (error) {
          // 忽略选择器错误
        }
      }
      
      if (loginConfirmed) {
        return {
          method: 'pageElements',
          success: true,
          status: 'connected',
          confidence: 85
        };
      } else if (qrDetected) {
        return {
          method: 'pageElements',
          success: true,
          status: 'qr_ready',
          confidence: 80
        };
      } else {
        return {
          method: 'pageElements',
          success: true,
          status: 'connecting',
          confidence: 60
        };
      }
      
    } catch (error) {
      return {
        method: 'pageElements',
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      };
    }
  }
  
  // 2. 网络状态检测
  private async detectByNetworkStatus(): Promise<DetectionResult> {
    try {
      if (!this.client) {
        return { method: 'networkStatus', success: false, error: '客户端未初始化' };
      }
      
      const page = this.client.pupPage;
      if (!page) {
        return { method: 'networkStatus', success: false, error: '页面未加载' };
      }
      
      // 检查页面加载状态
      const pageState = await page.evaluate(() => {
        return {
          readyState: document.readyState,
          hasError: !!document.querySelector('div[data-testid="error"]'),
          hasNetworkError: !!document.querySelector('div[data-testid="connection-error"]'),
          url: window.location.href
        };
      });
      
      if (pageState.readyState === 'complete') {
        if (pageState.hasError || pageState.hasNetworkError) {
          return {
            method: 'networkStatus',
            success: true,
            status: 'error',
            confidence: 75
          };
        } else {
          return {
            method: 'networkStatus',
            success: true,
            status: 'connecting',
            confidence: 70
          };
        }
      } else {
        return {
          method: 'networkStatus',
          success: true,
          status: 'connecting',
          confidence: 50
        };
      }
      
    } catch (error) {
      return {
        method: 'networkStatus',
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      };
    }
  }
  
  // 3. 用户手动确认
  private async detectByUserConfirmation(): Promise<DetectionResult> {
    if (this.userConfirmedStatus) {
      return {
        method: 'userConfirmation',
        success: true,
        status: this.userConfirmedStatus as any,
        confidence: 95 // 用户确认的置信度最高
      };
    }
    
    return {
      method: 'userConfirmation',
      success: true,
      status: 'unknown',
      confidence: 0
    };
  }
  
  // 4. 行为分析检测
  private async detectByBehavioralAnalysis(): Promise<DetectionResult> {
    try {
      if (!this.client) {
        return { method: 'behavioralAnalysis', success: false, error: '客户端未初始化' };
      }
      
      const now = new Date();
      const timeSinceLastCheck = this.lastBehavioralCheck 
        ? now.getTime() - this.lastBehavioralCheck.getTime() 
        : 0;
      
      // 如果距离上次检查时间太短，返回缓存结果
      if (timeSinceLastCheck < 5000) { // 5秒内
        return {
          method: 'behavioralAnalysis',
          success: true,
          status: 'connecting',
          confidence: 40
        };
      }
      
      this.lastBehavioralCheck = now;
      
      // 分析连接尝试次数
      if (this.connectionAttempts > 5) {
        return {
          method: 'behavioralAnalysis',
          success: true,
          status: 'error',
          confidence: 70
        };
      }
      
      // 基于时间模式分析
      const hour = now.getHours();
      if (hour >= 22 || hour <= 6) {
        // 深夜时段，可能网络不稳定
        return {
          method: 'behavioralAnalysis',
          success: true,
          status: 'connecting',
          confidence: 45
        };
      }
      
      return {
        method: 'behavioralAnalysis',
        success: true,
        status: 'connecting',
        confidence: 55
      };
      
    } catch (error) {
      return {
        method: 'behavioralAnalysis',
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      };
    }
  }
  
  // 计算综合置信度分数
  private calculateConfidenceScore(results: PromiseSettledResult<DetectionResult>[]): ConnectionStatus {
    console.log('📊 计算综合置信度分数...');
    
    let totalConfidence = 0;
    let validResults = 0;
    let statusCounts: { [key: string]: number } = {};
    let methodDetails: {
      pageElements: boolean;
      networkStatus: boolean;
      userConfirmation: boolean;
      behavioralAnalysis: boolean;
    } = {
      pageElements: false,
      networkStatus: false,
      userConfirmation: false,
      behavioralAnalysis: false
    };
    
    // 分析各个检测结果
    results.forEach((result, index) => {
      const method = this.detectionMethods[index];
      
      if (result.status === 'fulfilled' && result.value.success) {
        const detection = result.value;
        totalConfidence += detection.confidence || 0;
        validResults++;
        
        // 统计状态出现次数
        if (detection.status) {
          statusCounts[detection.status] = (statusCounts[detection.status] || 0) + 1;
        }
        
        // 记录检测方法结果
        if (method in methodDetails) {
          methodDetails[method as keyof typeof methodDetails] = true;
        }
      } else {
        if (method in methodDetails) {
          methodDetails[method as keyof typeof methodDetails] = false;
        }
        console.log(`❌ ${method} 检测失败:`, result.status === 'rejected' ? result.reason : result.value?.error);
      }
    });
    
    // 计算平均置信度
    const averageConfidence = validResults > 0 ? totalConfidence / validResults : 0;
    
    // 确定最终状态（基于多数投票）
    let finalStatus: string = 'unknown';
    if (Object.keys(statusCounts).length > 0) {
      const sortedStatuses = Object.entries(statusCounts)
        .sort(([,a], [,b]) => b - a);
      finalStatus = sortedStatuses[0][0];
    }
    
    // 特殊处理：如果用户确认了状态，优先使用
    if (this.userConfirmedStatus && this.userConfirmedStatus !== 'unknown') {
      finalStatus = this.userConfirmedStatus;
    }
    
    // 根据置信度调整状态
    if (averageConfidence < 30) {
      finalStatus = 'error';
    } else if (averageConfidence < 50) {
      finalStatus = 'connecting';
    }
    
    console.log(`📈 检测结果: ${finalStatus} (置信度: ${Math.round(averageConfidence)}%)`);
    
    return {
      status: finalStatus as any,
      confidence: Math.round(averageConfidence),
      lastCheck: new Date(),
      method: 'hybrid',
      details: methodDetails
    };
  }
  
  // 用户手动确认状态
  setUserConfirmation(status: string) {
    this.userConfirmedStatus = status;
    console.log(`👤 用户确认状态: ${status}`);
  }
  
  // 增加连接尝试计数
  incrementConnectionAttempts() {
    this.connectionAttempts++;
  }
  
  // 重置连接尝试计数
  resetConnectionAttempts() {
    this.connectionAttempts = 0;
  }
  
  // 获取WhatsApp客户端
  getClient(): Client | null {
    return this.client;
  }
  
  // 清理资源
  async cleanup() {
    if (this.client) {
      try {
        await this.client.destroy();
      } catch (error) {
        console.error('清理WhatsApp客户端失败:', error);
      }
    }
  }
}

export default HybridStatusDetector;
