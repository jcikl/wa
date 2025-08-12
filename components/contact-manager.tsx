"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Trash2, Edit, Download, Upload, Search } from "lucide-react"
import { useContactsSync } from "@/lib/data-sync"
import { FirebaseContact } from "@/lib/firebase-data"

interface Contact extends FirebaseContact {}

export function ContactManager() {
  const { 
    data: contacts, 
    loading, 
    error, 
    createData, 
    updateData, 
    deleteData 
  } = useContactsSync()
  
  // 明确指定 contacts 的类型
  const typedContacts: Contact[] = contacts as Contact[]
  
  const [currentContact, setCurrentContact] = useState<Omit<Contact, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>({
    name: "",
    phone: "",
    email: "",
    company: "",
    tags: [],
    customFields: {}
  })
  
  const [editingId, setEditingId] = useState<string | null>(null)
  
  const [isEditing, setIsEditing] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [newTag, setNewTag] = useState("")
  const [newCustomField, setNewCustomField] = useState({ key: "", value: "" })

  const addTag = () => {
    if (newTag && !currentContact.tags.includes(newTag)) {
      setCurrentContact(prev => ({
        ...prev,
        tags: [...prev.tags, newTag]
      }))
      setNewTag("")
    }
  }

  const removeTag = (tag: string) => {
    setCurrentContact(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }))
  }

  const addCustomField = () => {
    if (newCustomField.key && newCustomField.value) {
      setCurrentContact(prev => ({
        ...prev,
        customFields: {
          ...prev.customFields,
          [newCustomField.key]: newCustomField.value
        }
      }))
      setNewCustomField({ key: "", value: "" })
    }
  }

  const removeCustomField = (key: string) => {
    const newCustomFields = { ...currentContact.customFields }
    delete newCustomFields[key]
    setCurrentContact(prev => ({
      ...prev,
      customFields: newCustomFields
    }))
  }

  const saveContact = async () => {
    if (!currentContact.name || !currentContact.phone) {
      alert("请填写姓名和电话号码")
      return
    }

    try {
      if (isEditing && editingId) {
        await updateData(editingId, currentContact)
      } else {
        await createData(currentContact)
      }

      setCurrentContact({ name: "", phone: "", email: "", company: "", tags: [], customFields: {} })
      setEditingId(null)
      setIsEditing(false)
    } catch (error) {
      console.error('保存联系人失败:', error)
      alert('保存失败，请重试')
    }
  }

  const editContact = (contact: Contact) => {
    setCurrentContact({
      name: contact.name,
      phone: contact.phone,
      email: contact.email,
      company: contact.company,
      tags: contact.tags,
      customFields: contact.customFields
    })
    setEditingId(contact.id || null)
    setIsEditing(true)
  }

  const deleteContact = async (id: string) => {
    if (confirm("确定要删除这个联系人吗？")) {
      try {
        await deleteData(id)
      } catch (error) {
        console.error('删除联系人失败:', error)
        alert('删除失败，请重试')
      }
    }
  }

  const filteredContacts = typedContacts.filter((contact: Contact) =>
    contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.phone.includes(searchTerm) ||
    contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.company.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const exportContacts = () => {
    const csvContent = "data:text/csv;charset=utf-8," + 
      "Name,Phone,Email,Company,Tags,Custom Fields\n" +
      typedContacts.map((contact: Contact) => 
        `${contact.name},${contact.phone},${contact.email},${contact.company},"${contact.tags.join(';')}","${Object.entries(contact.customFields).map(([k,v]) => `${k}:${v}`).join(';')}"`
      ).join("\n")
    
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", "contacts.csv")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) {
    return <div className="text-center py-8">加载联系人中...</div>
  }

  if (error) {
    return <div className="text-center py-8 text-red-500">错误: {error}</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search contacts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={exportContacts} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contact Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {isEditing ? "Edit Contact" : "Add New Contact"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contact-name">Name *</Label>
                <Input
                  id="contact-name"
                  placeholder="Full Name"
                  value={currentContact.name}
                  onChange={(e) => setCurrentContact(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="contact-phone">Phone *</Label>
                <Input
                  id="contact-phone"
                  placeholder="+1234567890"
                  value={currentContact.phone}
                  onChange={(e) => setCurrentContact(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contact-email">Email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  placeholder="email@example.com"
                  value={currentContact.email}
                  onChange={(e) => setCurrentContact(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="contact-company">Company</Label>
                <Input
                  id="contact-company"
                  placeholder="Company Name"
                  value={currentContact.company}
                  onChange={(e) => setCurrentContact(prev => ({ ...prev, company: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <Label>Tags</Label>
              <div className="flex items-center gap-2 mt-2">
                <Input
                  placeholder="Add tag..."
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addTag()}
                />
                <Button onClick={addTag} size="sm" variant="outline">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {currentContact.tags.map((tag: string, index: number) => (
                  <div key={index} className="flex items-center gap-1 bg-secondary px-2 py-1 rounded-md">
                    <span className="text-sm">{tag}</span>
                    <Button
                      onClick={() => removeTag(tag)}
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

            <div>
              <Label>Custom Fields</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <Input
                  placeholder="Field name"
                  value={newCustomField.key}
                  onChange={(e) => setNewCustomField(prev => ({ ...prev, key: e.target.value }))}
                />
                <Input
                  placeholder="Field value"
                  value={newCustomField.value}
                  onChange={(e) => setNewCustomField(prev => ({ ...prev, value: e.target.value }))}
                />
              </div>
              <Button onClick={addCustomField} size="sm" variant="outline" className="mt-2">
                <Plus className="h-4 w-4 mr-1" />
                Add Field
              </Button>
              <div className="flex flex-wrap gap-2 mt-2">
                {Object.entries(currentContact.customFields).map(([key, value]) => (
                  <div key={key} className="flex items-center gap-1 bg-secondary px-2 py-1 rounded-md">
                    <span className="text-sm">{key}: {value}</span>
                    <Button
                      onClick={() => removeCustomField(key)}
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
              <Button onClick={saveContact} className="flex-1">
                {isEditing ? "Update Contact" : "Add Contact"}
              </Button>
              {isEditing && (
                <Button 
                  onClick={() => {
                    setCurrentContact({ name: "", phone: "", email: "", company: "", tags: [], customFields: {} })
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

        {/* Contact Stats */}
        <Card>
          <CardHeader>
            <CardTitle>Contact Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-primary">{typedContacts.length}</div>
                <div className="text-sm text-muted-foreground">Total Contacts</div>
              </div>
              <div className="text-center p-4 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-primary">
                  {new Set(typedContacts.map((c: Contact) => c.company).filter(Boolean)).size}
                </div>
                <div className="text-sm text-muted-foreground">Companies</div>
              </div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {new Set(typedContacts.flatMap((c: Contact) => c.tags)).size}
              </div>
              <div className="text-sm text-muted-foreground">Unique Tags</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Contacts List */}
      <Card>
        <CardHeader>
          <CardTitle>Contacts ({filteredContacts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredContacts.map((contact: Contact) => (
              <div key={contact.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h4 className="font-medium">{contact.name}</h4>
                    {contact.tags.includes("VIP") && (
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                        VIP
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{contact.phone}</p>
                  {contact.email && (
                    <p className="text-sm text-muted-foreground">{contact.email}</p>
                  )}
                  {contact.company && (
                    <p className="text-sm text-muted-foreground">{contact.company}</p>
                  )}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {contact.tags.map((tag: string, index: number) => (
                      <span key={index} className="px-2 py-1 bg-secondary text-xs rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => editContact(contact)} size="sm" variant="outline">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    onClick={() => deleteContact(contact.id!)} 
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
    </div>
  )
}
