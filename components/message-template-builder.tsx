"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Trash2, Save } from "lucide-react"
import { useTemplatesSync } from "@/lib/data-sync"
import { FirebaseTemplate } from "@/lib/firebase-data"

interface Template extends FirebaseTemplate {}

export function MessageTemplateBuilder() {
  const { 
    data: templates, 
    loading, 
    error, 
    createData, 
    updateData, 
    deleteData 
  } = useTemplatesSync()
  
  const [currentTemplate, setCurrentTemplate] = useState<Omit<Template, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>({
    name: "",
    content: "",
    variables: []
  })
  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const addVariable = () => {
    const variableName = prompt("Enter variable name (e.g., name, company):")
    if (variableName && !currentTemplate.variables.includes(variableName)) {
      setCurrentTemplate(prev => ({
        ...prev,
        variables: [...prev.variables, variableName]
      }))
    }
  }

  const removeVariable = (variable: string) => {
    setCurrentTemplate(prev => ({
      ...prev,
      variables: prev.variables.filter(v => v !== variable)
    }))
  }

  const saveTemplate = async () => {
    if (!currentTemplate.name || !currentTemplate.content) {
      alert("请填写模板名称和内容")
      return
    }

    try {
      if (isEditing && editingId) {
        await updateData(editingId, currentTemplate)
      } else {
        await createData(currentTemplate)
      }

      setCurrentTemplate({ name: "", content: "", variables: [] })
      setEditingId(null)
      setIsEditing(false)
    } catch (error) {
      console.error('保存模板失败:', error)
      alert('保存失败，请重试')
    }
  }

  const editTemplate = (template: Template) => {
    setCurrentTemplate({
      name: template.name,
      content: template.content,
      variables: template.variables
    })
    setEditingId(template.id || null)
    setIsEditing(true)
  }

  const deleteTemplate = async (id: string) => {
    if (confirm("确定要删除这个模板吗？")) {
      try {
        await deleteData(id)
      } catch (error) {
        console.error('删除模板失败:', error)
        alert('删除失败，请重试')
      }
    }
  }

  if (loading) {
    return <div className="text-center py-8">加载模板中...</div>
  }

  if (error) {
    return <div className="text-center py-8 text-red-500">错误: {error}</div>
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Template Editor */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {isEditing ? "Edit Template" : "Create New Template"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="template-name">Template Name</Label>
              <Input
                id="template-name"
                placeholder="e.g., Welcome Message"
                value={currentTemplate.name}
                onChange={(e) => setCurrentTemplate(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            
            <div>
              <Label htmlFor="template-content">Message Content</Label>
              <Textarea
                id="template-content"
                placeholder="Hello {{name}}, welcome to {{company}}! We're excited to have you on board."
                value={currentTemplate.content}
                onChange={(e) => setCurrentTemplate(prev => ({ ...prev, content: e.target.value }))}
                rows={6}
              />
                             <p className="text-sm text-muted-foreground mt-1">
                 Use {'{{variable_name}}'} for dynamic content
               </p>
            </div>

            <div>
              <Label>Variables</Label>
              <div className="flex items-center gap-2 mt-2">
                <Button onClick={addVariable} size="sm" variant="outline">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Variable
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {currentTemplate.variables.map((variable, index) => (
                  <div key={index} className="flex items-center gap-1 bg-secondary px-2 py-1 rounded-md">
                    <span className="text-sm">{`{{${variable}}}`}</span>
                    <Button
                      onClick={() => removeVariable(variable)}
                      size="sm"
                      variant="ghost"
                      className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={saveTemplate} className="flex-1">
                <Save className="h-4 w-4 mr-2" />
                {isEditing ? "Update Template" : "Save Template"}
              </Button>
              {isEditing && (
                <Button 
                  onClick={() => {
                                         setCurrentTemplate({ name: "", content: "", variables: [] })
                    setIsEditing(false)
                  }}
                  variant="outline"
                >
                  Cancel
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Template Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Template Preview</CardTitle>
          </CardHeader>
          <CardContent>
            {currentTemplate.content ? (
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-medium mb-2">Sample Output:</h4>
                  <p className="text-sm">
                    {currentTemplate.content
                      .replace(/\{\{name\}\}/g, "John Doe")
                      .replace(/\{\{company\}\}/g, "Acme Corp")
                      .replace(/\{\{(\w+)\}\}/g, "Sample Value")}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Variables Used:</h4>
                  <div className="flex flex-wrap gap-2">
                    {currentTemplate.variables.map((variable, index) => (
                      <span key={index} className="px-2 py-1 bg-primary text-primary-foreground rounded text-sm">
                        {variable}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">
                Start typing to see a preview of your template
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Saved Templates */}
      {templates.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Saved Templates</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {templates.map((template) => (
                <div key={template.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-medium">{template.name}</h4>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {template.content}
                    </p>
                    <div className="flex gap-2 mt-2">
                      {template.variables.map((variable, index) => (
                                           <span key={index} className="px-2 py-1 bg-secondary text-xs rounded">
                     {`{{${variable}}}`}
                   </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={() => editTemplate(template)} size="sm" variant="outline">
                      Edit
                    </Button>
                    <Button 
                                             onClick={() => template.id && deleteTemplate(template.id)} 
                      size="sm" 
                      variant="destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
