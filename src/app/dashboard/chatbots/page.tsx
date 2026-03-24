'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bot, Plus, Edit, Trash2, Globe, Calendar, Power, PowerOff, X } from 'lucide-react'

interface Chatbot {
  id: string
  user_id: string
  name: string
  description: string
  website_url: string
  welcome_message: string
  is_active: boolean
  created_at: string
}

const Spinner = () => (
  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
)

export default function ChatbotsPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!), [])
  
  const [chatbots, setChatbots] = useState<Chatbot[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formLoading, setFormLoading] = useState(false)
  const [error, setError] = useState('')
  const [user, setUser] = useState<any>(null)
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    website_url: '',
    welcome_message: 'Hello! How can I help you today?'
  })

  useEffect(() => {
    checkAuth()
    fetchChatbots()
  }, [])

  const checkAuth = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUser(user)
    } catch (error) {
      console.error('Auth check failed:', error)
      router.push('/login')
    }
  }

  const fetchChatbots = async () => {
    try {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('chatbots')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setChatbots(data || [])
    } catch (error) {
      console.error('Error fetching chatbots:', error)
      setError('Failed to load chatbots')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    try {
      setFormLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('chatbots')
        .insert([
          {
            user_id: user.id,
            name: formData.name,
            description: formData.description,
            website_url: formData.website_url,
            welcome_message: formData.welcome_message,
            is_active: true
          }
        ])
        .select()

      if (error) throw error

      setChatbots([...data, ...chatbots])
      setShowModal(false)
      setFormData({
        name: '',
        description: '',
        website_url: '',
        welcome_message: 'Hello! How can I help you today?'
      })
    } catch (error: any) {
      setError(error.message || 'Failed to create chatbot')
    } finally {
      setFormLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this chatbot? This action cannot be undone.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('chatbots')
        .delete()
        .eq('id', id)

      if (error) throw error

      setChatbots(chatbots.filter(bot => bot.id !== id))
    } catch (error) {
      console.error('Error deleting chatbot:', error)
      alert('Failed to delete chatbot')
    }
  }

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('chatbots')
        .update({ is_active: !currentStatus })
        .eq('id', id)

      if (error) throw error

      setChatbots(chatbots.map(bot => 
        bot.id === id ? { ...bot, is_active: !currentStatus } : bot
      ))
    } catch (error) {
      console.error('Error updating chatbot status:', error)
      alert('Failed to update chatbot status')
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Spinner />
          <p className="text-white mt-4">Loading chatbots...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">My Chatbots</h1>
            <p className="text-slate-400">Create and manage your AI chatbots</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-all"
          >
            <Plus className="w-5 h-5" />
            Create New Chatbot
          </button>
        </div>

        {/* Navigation */}
        <nav className="mb-8">
          <div className="flex space-x-1">
            <Link href="/dashboard" className="text-slate-400 hover:text-white px-3 py-2 rounded-md">Dashboard</Link>
            <span className="text-slate-600 px-3 py-2">/</span>
            <span className="text-white px-3 py-2 bg-slate-800 rounded-md">Chatbots</span>
          </div>
        </nav>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Chatbots Grid */}
        {chatbots.length === 0 ? (
          <div className="text-center py-12">
            <Bot className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No chatbots yet</h3>
            <p className="text-slate-400 mb-6">Create your first chatbot to get started</p>
            <button
              onClick={() => setShowModal(true)}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-6 py-3 rounded-lg font-medium inline-flex items-center gap-2 transition-all"
            >
              <Plus className="w-5 h-5" />
              Create Your First Chatbot
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {chatbots.map((chatbot) => (
              <div key={chatbot.id} className="bg-slate-800 border border-slate-700 rounded-lg p-6 hover:border-slate-600 transition-colors">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                      <Bot className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{chatbot.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          onClick={() => toggleStatus(chatbot.id, chatbot.is_active)}
                          className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                            chatbot.is_active 
                              ? 'bg-green-900/50 text-green-300 hover:bg-green-900/70' 
                              : 'bg-red-900/50 text-red-300 hover:bg-red-900/70'
                          }`}
                        >
                          {chatbot.is_active ? (
                            <>
                              <Power className="w-3 h-3" />
                              Active
                            </>
                          ) : (
                            <>
                              <PowerOff className="w-3 h-3" />
                              Inactive
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-slate-300 text-sm mb-4 line-clamp-2">
                  {chatbot.description || 'No description provided'}
                </p>

                <div className="space-y-2 mb-4">
                  {chatbot.website_url && (
                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                      <Globe className="w-4 h-4" />
                      <span className="truncate">{chatbot.website_url}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <Calendar className="w-4 h-4" />
                    <span>Created {formatDate(chatbot.created_at)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-4 border-t border-slate-700">
                  <Link
                    href={`/dashboard/chatbots/${chatbot.id}`}
                    className="flex-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(chatbot.id)}
                    className="bg-red-900/50 hover:bg-red-900/70 text-red-300 px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Chatbot Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 rounded-lg p-6 w-full max-w-md border border-slate-700">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Create New Chatbot</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Chatbot Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter chatbot name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent h-20"
                  placeholder="Describe what your chatbot does"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Website URL
                </label>
                <input
                  type="url"
                  value={formData.website_url}
                  onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="https://yourwebsite.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Welcome Message
                </label>
                <textarea
                  value={formData.welcome_message}
                  onChange={(e) => setFormData({ ...formData, welcome_message: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent h-20"
                  placeholder="Hello! How can I help you today?"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md font-medium transition-colors"
                  disabled={formLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-md font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  disabled={formLoading}
                >
                  {formLoading ? <Spinner /> : 'Create Chatbot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}