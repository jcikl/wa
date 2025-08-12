'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, ArrowRight, RotateCcw, Home, ExternalLink, AlertCircle, Globe, Shield } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function BrowserViewport() {
  const [url, setUrl] = useState('https://www.google.com')
  const [currentUrl, setCurrentUrl] = useState('https://www.google.com')
  const [history, setHistory] = useState<string[]>(['https://www.google.com'])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [iframeError, setIframeError] = useState(false)
  const [browserMode, setBrowserMode] = useState<'iframe' | 'proxy'>('iframe')
  const [proxyContent, setProxyContent] = useState<string>('')

  const handleNavigate = () => {
    if (url && url !== currentUrl) {
      setIsLoading(true)
      setIframeError(false)
      
      if (browserMode === 'proxy') {
        // 代理模式：尝试通过代理获取内容
        fetchProxyContent(url)
      } else {
        // iframe 模式：直接加载
        setTimeout(() => {
          setCurrentUrl(url)
          const newHistory = history.slice(0, currentIndex + 1)
          newHistory.push(url)
          setHistory(newHistory)
          setCurrentIndex(newHistory.length - 1)
          setIsLoading(false)
        }, 1000)
      }
    }
  }

  const fetchProxyContent = async (targetUrl: string) => {
    try {
      // 这里使用一个公共的 CORS 代理服务
      const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`
      const response = await fetch(proxyUrl)
      const data = await response.json()
      
      if (data.contents) {
        // 重写 HTML 内容，移除安全限制
        const rewrittenContent = rewriteHtmlContent(data.contents, targetUrl)
        setProxyContent(rewrittenContent)
        setCurrentUrl(targetUrl)
        const newHistory = history.slice(0, currentIndex + 1)
        newHistory.push(targetUrl)
        setHistory(newHistory)
        setCurrentIndex(newHistory.length - 1)
        setIsLoading(false)
      } else {
        throw new Error('无法获取内容')
      }
    } catch (error) {
      console.error('代理获取失败:', error)
      setIframeError(true)
      setIsLoading(false)
    }
  }

  const rewriteHtmlContent = (html: string, baseUrl: string) => {
    // 重写 HTML 内容，移除 X-Frame-Options 等安全限制
    let rewritten = html
    
    // 移除 meta 标签中的安全策略
    rewritten = rewritten.replace(/<meta[^>]*http-equiv=["']X-Frame-Options["'][^>]*>/gi, '')
    rewritten = rewritten.replace(/<meta[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/gi, '')
    
    // 重写相对链接为绝对链接
    rewritten = rewritten.replace(/href=["']\//g, `href="${baseUrl}/`)
    rewritten = rewritten.replace(/src=["']\//g, `src="${baseUrl}/`)
    
    // 添加样式以改善显示效果
    const styleTag = `
      <style>
        body { margin: 0; padding: 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
        img { max-width: 100%; height: auto; }
        a { color: #0066cc; text-decoration: none; }
        a:hover { text-decoration: underline; }
      </style>
    `
    rewritten = rewritten.replace('</head>', `${styleTag}</head>`)
    
    return rewritten
  }

  const handleBack = () => {
    if (currentIndex > 0) {
      const newIndex = currentIndex - 1
      setCurrentIndex(newIndex)
      setCurrentUrl(history[newIndex])
      setUrl(history[newIndex])
      setIframeError(false)
      if (browserMode === 'proxy') {
        fetchProxyContent(history[newIndex])
      }
    }
  }

  const handleForward = () => {
    if (currentIndex < history.length - 1) {
      const newIndex = currentIndex + 1
      setCurrentIndex(newIndex)
      setCurrentUrl(history[newIndex])
      setUrl(history[newIndex])
      setIframeError(false)
      if (browserMode === 'proxy') {
        fetchProxyContent(history[newIndex])
      }
    }
  }

  const handleRefresh = () => {
    setIsLoading(true)
    setIframeError(false)
    if (browserMode === 'proxy') {
      fetchProxyContent(currentUrl)
    } else {
      setTimeout(() => {
        setIsLoading(false)
      }, 1000)
    }
  }

  const handleHome = () => {
    const homeUrl = 'https://www.google.com'
    setUrl(homeUrl)
    setCurrentUrl(homeUrl)
    const newHistory = [...history, homeUrl]
    setHistory(newHistory)
    setCurrentIndex(newHistory.length - 1)
    setIframeError(false)
    if (browserMode === 'proxy') {
      fetchProxyContent(homeUrl)
    }
  }

  const handleExternalOpen = () => {
    window.open(currentUrl, '_blank')
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNavigate()
    }
  }

  const handleIframeError = () => {
    setIframeError(true)
  }

  const handleModeChange = (mode: 'iframe' | 'proxy') => {
    setBrowserMode(mode)
    setIframeError(false)
    if (mode === 'proxy' && currentUrl) {
      fetchProxyContent(currentUrl)
    }
  }

  // 推荐的可以嵌入的网站列表
  const recommendedSites = [
    { name: 'WhatsApp Web', url: 'https://web.whatsapp.com' },
    { name: 'Wikipedia', url: 'https://www.wikipedia.org' },
    { name: 'GitHub', url: 'https://github.com' },
    { name: 'Stack Overflow', url: 'https://stackoverflow.com' },
    { name: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
    { name: 'W3Schools', url: 'https://www.w3schools.com' }
  ]

  const handleRecommendedSiteClick = (site: any) => {
    // 所有网站统一处理
    setUrl(site.url)
    setCurrentUrl(site.url)
    const newHistory = [...history, site.url]
    setHistory(newHistory)
    setCurrentIndex(newHistory.length - 1)
    setIframeError(false)
    if (browserMode === 'proxy') {
      fetchProxyContent(site.url)
    }
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">正在加载网页...</p>
          </div>
        </div>
      )
    }



    if (iframeError && browserMode === 'iframe') {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <div className="text-center max-w-md mx-auto p-6">
            <AlertCircle className="h-16 w-16 text-orange-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-800 mb-2">无法在应用内显示此网页</h3>
            <p className="text-gray-600 mb-4">
              由于安全策略限制，此网站不允许在 iframe 中嵌入显示。
            </p>
            <div className="space-y-3">
              <Button 
                onClick={() => handleModeChange('proxy')} 
                className="w-full bg-blue-500 hover:bg-blue-600"
              >
                <Shield className="h-4 w-4 mr-2" />
                尝试代理模式
              </Button>
              <Button 
                onClick={handleExternalOpen} 
                className="w-full"
                variant="outline"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                在新标签页中打开
              </Button>
              <p className="text-xs text-gray-500">
                代理模式可能能够绕过某些安全限制
              </p>
            </div>
          </div>
        </div>
      )
    }

    if (browserMode === 'proxy' && proxyContent) {
      return (
        <div 
          className="w-full h-full overflow-auto p-4"
          dangerouslySetInnerHTML={{ __html: proxyContent }}
        />
      )
    }

    return (
      <iframe
        src={currentUrl}
        className="w-full h-full border-0"
        title="Browser Viewport"
        sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals"
        onError={handleIframeError}
      />
    )
  }

  return (
    <div className="w-full space-y-4">
      {/* 浏览器模式选择 */}
      <Card className="bg-purple-50 border-purple-200">
        <CardContent className="pt-4">
          <h3 className="font-semibold text-purple-800 mb-3">浏览器模式选择：</h3>
          <Tabs value={browserMode} onValueChange={(value) => handleModeChange(value as 'iframe' | 'proxy')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="iframe" className="flex items-center space-x-2">
                <Globe className="h-4 w-4" />
                <span>iframe 模式</span>
              </TabsTrigger>
              <TabsTrigger value="proxy" className="flex items-center space-x-2">
                <Shield className="h-4 w-4" />
                <span>代理模式</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="mt-3 text-sm text-purple-700">
            <p><strong>iframe 模式：</strong>直接嵌入网页，兼容性好但受安全策略限制</p>
            <p><strong>代理模式：</strong>通过代理服务器获取内容，可能绕过某些限制但功能有限</p>
          </div>
        </CardContent>
      </Card>

      {/* 浏览器控制栏 */}
      <div className="flex items-center space-x-2 p-3 bg-gray-100 rounded-lg">
        <Button
          variant="outline"
          size="sm"
          onClick={handleBack}
          disabled={currentIndex === 0}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          onClick={handleForward}
          disabled={currentIndex === history.length - 1}
        >
          <ArrowRight className="h-4 w-4" />
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          onClick={handleHome}
        >
          <Home className="h-4 w-4" />
        </Button>
        
        <div className="flex-1">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="输入网址..."
            className="w-full"
          />
        </div>
        
        <Button
          variant="outline"
          size="sm"
          onClick={handleNavigate}
        >
          前往
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          onClick={handleExternalOpen}
        >
          <ExternalLink className="h-4 w-4" />
        </Button>
      </div>

      {/* 浏览器视窗 */}
      <Card className="w-full">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-gray-600">
            {isLoading ? '加载中...' : currentUrl}
            {browserMode === 'proxy' && ' (代理模式)'}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="w-full h-[600px] bg-white border rounded-lg overflow-hidden">
            {renderContent()}
          </div>
        </CardContent>
      </Card>

      {/* 推荐网站 */}
      <Card className="bg-green-50 border-green-200">
        <CardContent className="pt-4">
          <h3 className="font-semibold text-green-800 mb-3">推荐可以嵌入的网站：</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {recommendedSites.map((site, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                onClick={() => handleRecommendedSiteClick(site)}
                className="text-xs h-8"
              >
                {site.name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 使用说明 */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-4">
          <h3 className="font-semibold text-blue-800 mb-2">使用说明：</h3>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• 选择浏览器模式：iframe 模式或代理模式</li>
            <li>• iframe 模式：直接嵌入，兼容性好但受安全策略限制</li>
            <li>• 代理模式：通过代理获取内容，可能绕过某些限制</li>
            <li>• 在地址栏输入网址，按回车键或点击"前往"按钮</li>
            <li>• 使用前进/后退按钮浏览历史记录</li>
            <li>• 如果网站无法显示，可以尝试切换模式</li>

          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
