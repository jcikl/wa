"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, AlertCircle, Copy, RefreshCw, TestTube } from "lucide-react"

export function WhatsAppIntegration() {
  const [isConnected, setIsConnected] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [testMessage, setTestMessage] = useState('')
  const [testResult, setTestResult] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')

  const handleConnect = async () => {
    setConnectionStatus('connecting')
    // Simulate API connection
    setTimeout(() => {
      setIsConnected(true)
      setConnectionStatus('connected')
    }, 2000)
  }

  const handleDisconnect = () => {
    setIsConnected(false)
    setConnectionStatus('idle')
  }

  const handleTestMessage = async () => {
    if (!testMessage.trim()) return
    
    setTestResult('sending')
    // Simulate sending test message
    setTimeout(() => {
      setTestResult('success')
      setTimeout(() => setTestResult('idle'), 3000)
    }, 1500)
  }

  const copyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookUrl)
  }

  return (
    <div className="space-y-6">
      {/* Connection Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            WhatsApp Business API Connection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              connectionStatus === 'connected' ? 'bg-green-500' :
              connectionStatus === 'connecting' ? 'bg-yellow-500' :
              connectionStatus === 'error' ? 'bg-red-500' : 'bg-gray-400'
            }`} />
            <span className="font-medium">
              {connectionStatus === 'connected' ? 'Connected' :
               connectionStatus === 'connecting' ? 'Connecting...' :
               connectionStatus === 'error' ? 'Connection Failed' : 'Not Connected'}
            </span>
          </div>

          {!isConnected ? (
            <Button onClick={handleConnect} disabled={connectionStatus === 'connecting'}>
              {connectionStatus === 'connecting' ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                'Connect to WhatsApp Business API'
              )}
            </Button>
          ) : (
            <Button onClick={handleDisconnect} variant="destructive">
              Disconnect
            </Button>
          )}
        </CardContent>
      </Card>

      {/* API Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>API Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="webhook-url">Webhook URL</Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="webhook-url"
                placeholder="https://your-domain.com/webhook"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
              />
              <Button onClick={copyWebhookUrl} variant="outline" size="sm">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              This URL will receive delivery reports and message status updates
            </p>
          </div>

          <div>
            <Label htmlFor="api-key">API Key</Label>
            <Input
              id="api-key"
              type="password"
              placeholder="Enter your WhatsApp Business API key"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="phone-number">Phone Number ID</Label>
            <Input
              id="phone-number"
              placeholder="1234567890"
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Test Message */}
      <Card>
        <CardHeader>
          <CardTitle>Test Message</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="test-message">Test Message Content</Label>
            <Textarea
              id="test-message"
              placeholder="Enter a test message to verify your connection..."
              value={testMessage}
              onChange={(e) => setTestMessage(e.target.value)}
              rows={3}
              className="mt-1"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button 
              onClick={handleTestMessage} 
              disabled={!isConnected || testResult === 'sending'}
            >
              {testResult === 'sending' ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <TestTube className="h-4 w-4 mr-2" />
                  Send Test Message
                </>
              )}
            </Button>

            {testResult === 'success' && (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm">Message sent successfully!</span>
              </div>
            )}

            {testResult === 'error' && (
              <div className="flex items-center gap-2 text-red-600">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">Failed to send message</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Connection Info */}
      <Card>
        <CardHeader>
          <CardTitle>Connection Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">API Status</h4>
              <p className="text-sm text-muted-foreground">
                {isConnected ? 'Active and ready to send messages' : 'Not connected'}
              </p>
            </div>
            
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Rate Limits</h4>
              <p className="text-sm text-muted-foreground">
                {isConnected ? '1000 messages per hour' : 'Not available'}
              </p>
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Message Types</h4>
              <p className="text-sm text-muted-foreground">
                Text, Media, Templates, Interactive
              </p>
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Webhook Status</h4>
              <p className="text-sm text-muted-foreground">
                {webhookUrl ? 'Configured' : 'Not configured'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
