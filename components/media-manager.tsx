"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Upload, Trash2, Download, Eye, Copy, Search } from "lucide-react"
import { useMediaSync } from "@/lib/data-sync"
import { FirebaseMediaFile } from "@/lib/firebase-data"
import { useAuth } from "@/hooks/use-auth"
import { toast } from "@/hooks/use-toast"

interface MediaFile extends FirebaseMediaFile {}

export function MediaManager() {
  const { user } = useAuth()
  const { 
    data: mediaFiles, 
    loading, 
    error, 
    createData, 
    updateData, 
    deleteData 
  } = useMediaSync()
  
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [newTag, setNewTag] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) {
      toast({
        title: "错误",
        description: "请先登录",
        variant: "destructive"
      })
      return
    }

    const files = event.target.files
    if (!files) return

    try {
      for (const file of Array.from(files)) {
        // 这里应该上传文件到 Firebase Storage，然后获取 URL
        // 为了演示，我们使用本地 URL
        const fileUrl = URL.createObjectURL(file)
        
        const newMedia = {
          name: file.name,
          type: file.type,
          size: file.size,
          url: fileUrl,
          uploadedAt: new Date(),
          tags: []
        }
        
        await createData(newMedia)
      }

      toast({
        title: "上传成功",
        description: `已上传 ${files.length} 个文件`,
      })

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    } catch (error) {
      toast({
        title: "上传失败",
        description: "请检查网络连接或重试",
        variant: "destructive"
      })
    }
  }

  const addTag = async (mediaId: string) => {
    if (!newTag || !mediaFiles?.find(m => m.id === mediaId)?.tags.includes(newTag)) {
      return
    }

    try {
      const media = mediaFiles?.find(m => m.id === mediaId)
      if (media) {
        await updateData(mediaId, {
          tags: [...media.tags, newTag]
        })
        setNewTag("")
        toast({
          title: "标签添加成功",
          description: "标签已添加到媒体文件",
        })
      }
    } catch (error) {
      toast({
        title: "标签添加失败",
        description: "请检查网络连接或重试",
        variant: "destructive"
      })
    }
  }

  const removeTag = async (mediaId: string, tag: string) => {
    try {
      const media = mediaFiles?.find(m => m.id === mediaId)
      if (media) {
        await updateData(mediaId, {
          tags: media.tags.filter(t => t !== tag)
        })
        toast({
          title: "标签删除成功",
          description: "标签已从媒体文件删除",
        })
      }
    } catch (error) {
      toast({
        title: "标签删除失败",
        description: "请检查网络连接或重试",
        variant: "destructive"
      })
    }
  }

  const deleteMedia = async (id: string) => {
    if (confirm("确定要删除这个媒体文件吗？")) {
      try {
        await deleteData(id)
        toast({
          title: "删除成功",
          description: "媒体文件已删除",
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

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url)
    // You could add a toast notification here
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return '🖼️'
    if (type.startsWith('video/')) return '🎥'
    if (type.startsWith('audio/')) return '🎵'
    return '📄'
  }

  const formatDate = (dateValue: any) => {
    if (!dateValue) return '未知日期'
    
    // 如果是 Firestore Timestamp 对象
    if (dateValue.toDate && typeof dateValue.toDate === 'function') {
      return dateValue.toDate().toLocaleDateString()
    }
    
    // 如果是 JavaScript Date 对象
    if (dateValue instanceof Date) {
      return dateValue.toLocaleDateString()
    }
    
    // 如果是时间戳数字
    if (typeof dateValue === 'number') {
      return new Date(dateValue).toLocaleDateString()
    }
    
    // 如果是字符串，尝试解析
    if (typeof dateValue === 'string') {
      try {
        return new Date(dateValue).toLocaleDateString()
      } catch {
        return '无效日期'
      }
    }
    
    return '未知日期'
  }

  const filteredMedia = mediaFiles?.filter(media => {
    const matchesSearch = media.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         media.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesTags = selectedTags.length === 0 || 
                       selectedTags.some(tag => media.tags.includes(tag))
    return matchesSearch && matchesTags
  }) || []

  const allTags = Array.from(new Set(mediaFiles?.flatMap(m => m.tags) || []))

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
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search media..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
          
          {/* Tag Filter */}
          <div className="flex items-center gap-2">
            <Label className="text-sm">Filter by tags:</Label>
            <div className="flex gap-1">
              {allTags.map(tag => (
                <Button
                  key={tag}
                  size="sm"
                  variant={selectedTags.includes(tag) ? "default" : "outline"}
                  onClick={() => setSelectedTags(prev => 
                    prev.includes(tag) 
                      ? prev.filter(t => t !== tag)
                      : [...prev, tag]
                  )}
                  className="h-7 px-2 text-xs"
                >
                  {tag}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <Button onClick={() => fileInputRef.current?.click()} variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Upload Media
          </Button>
        </div>
      </div>

      {/* Upload Area */}
      <Card className="border-dashed border-2">
        <CardContent className="p-8 text-center">
          <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-lg font-medium mb-2">Drag and drop media files here</p>
          <p className="text-muted-foreground mb-4">
            Supports images, videos, and audio files up to 10MB
          </p>
          <Button onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4 mr-2" />
            Choose Files
          </Button>
        </CardContent>
      </Card>

      {/* Media Grid */}
      <Card>
        <CardHeader>
          <CardTitle>Media Library ({filteredMedia.length} files)</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredMedia.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {searchTerm || selectedTags.length > 0 
                ? "No media files match your search criteria."
                : "No media files uploaded yet. Start by uploading some files!"
              }
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredMedia.map((media) => (
                <div key={media.id} className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                  {/* Media Preview */}
                  <div className="aspect-video bg-muted relative group">
                    {media.type.startsWith('image/') ? (
                      <img
                        src={media.url}
                        alt={media.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="text-4xl">{getFileIcon(media.type)}</span>
                      </div>
                    )}
                    
                    {/* Overlay Actions */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button size="sm" variant="secondary" onClick={() => window.open(media.url, '_blank')}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => copyUrl(media.url)}>
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => media.id && deleteMedia(media.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Media Info */}
                  <div className="p-3">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-medium text-sm truncate flex-1" title={media.name}>
                        {media.name}
                      </h4>
                      <Button size="sm" variant="ghost" onClick={() => media.id && deleteMedia(media.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    
                    <div className="text-xs text-muted-foreground mb-2">
                      <p>{formatFileSize(media.size)}</p>
                      <p>{formatDate(media.uploadedAt)}</p>
                    </div>

                    {/* Tags */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="Add tag..."
                          value={newTag}
                          onChange={(e) => setNewTag(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && media.id && addTag(media.id)}
                          size={1}
                          className="h-6 text-xs"
                        />
                                                  <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => media.id && addTag(media.id)}
                            className="h-6 px-2"
                          >
                            +
                          </Button>
                      </div>
                      
                      <div className="flex flex-wrap gap-1">
                        {media.tags.map((tag, index) => (
                          <span key={index} className="px-2 py-1 bg-secondary text-xs rounded flex items-center gap-1">
                            {tag}
                            <Button
                              onClick={() => media.id && removeTag(media.id, tag)}
                              size="sm"
                              variant="ghost"
                              className="h-3 w-3 p-0 hover:bg-destructive hover:text-destructive-foreground"
                            >
                              ×
                            </Button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Storage Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Storage Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {formatFileSize(mediaFiles.reduce((acc, m) => acc + m.size, 0))}
              </div>
              <div className="text-sm text-muted-foreground">Total Storage</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{mediaFiles.length}</div>
              <div className="text-sm text-muted-foreground">Total Files</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {mediaFiles.filter(m => m.type.startsWith('image/')).length}
              </div>
              <div className="text-sm text-muted-foreground">Images</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
