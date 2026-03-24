'use client'

import { useState, useEffect, useMemo, Fragment } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@supabase/supabase-js'
import { Bot, Plus, Settings, Home, Users, MessageSquare, TrendingUp, Activity, X, Upload, ExternalLink } from 'lucide-react'

// Utility functions
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

const formatNumber = (num: number) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

// Loading Spinner Component
const Spinner = () => (
  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
)

// Modal Component
const Modal = ({ isOpen, onClose, title, children }: {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}) => {
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-lg p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// Stat Card Component
const StatCard = ({ title, value, change, icon: Icon, trend }: {
  title: string
  value: string | number
  change?: string
  icon: any
  trend?: 'up' | 'down'
}) => (
  <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
    <div className="flex items-center justify-between mb-2">
      <Icon className="w-8 h-8 text-purple-500" />
      {change && (
        <span className={`text-sm font-medium ${trend === 'up' ? 'text-green-400' : 'text-red-400'}`}>
          {change}
        </span>
      )}
    </div>
    <div className="text-2xl font-bold text-white mb-1">{value}</div>
    <div className="text-sm text-gray-400">{title}</div>
  </div>
)

// Sidebar Component
const Sidebar = ({ activePath }: { activePath: string }) => {
  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Chatbots', href: '/dashboard/chatbots', icon: Bot },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings }
  ]

  return (
    <div className="w-64 bg-slate-900 border-r border-slate-700 min-h-screen">
      <div className="p-6">
        <Link href="/dashboard" className="flex items-center space-x-2">
          <Bot className="w-8 h-8 text-purple-500" />
          <span className="text-xl font-bold text-white">BotForginger</span>
        </Link>
      </div>
      
      <nav className="mt-8">
        {navigation.map((item) => {
          const Icon = item.icon
          const isActive = activePath === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center space-x-3 px-6 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? 'text-purple-400 bg-purple-900/20 border-r-2 border-purple-500'
                  : 'text-gray-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.name}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

export default function DashboardPage() {
  const router = useRouter()
  const supabase = useMemo(() => 
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!), []
  )
  
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [stats, setStats] = useState({
    totalChatbots: 0,
    totalConversations: 0,
    totalLeads: 0,
    avgSatisfaction: 0
  })
  const [recentChatbots, setRecentChatbots] = useState<any[]>([])
  const [recentConversations, setRecentConversations] = useState<any[]>([])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    website_url: '',
    welcome_message: ''
  })

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUser(user)
      await fetchDashboardData(user.id)
    } catch (error) {
      console.error('Auth error:', error)
      router.push('/login')
    } finally {
      setLoading(false)
    }
  }

  const fetchDashboardData = async (userId: string) => {
    try {
      // Fetch chatbots count
      const { data: chatbots, error: chatbotsError } = await supabase
        .from('chatbots')
        .select('*')
        .eq('user_id', userId)
      
      if (chatbotsError) throw chatbotsError

      // Fetch recent chatbots
      const { data: recentBots, error: recentBotsError } = await supabase
        .from('chatbots')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(5)
      
      if (recentBotsError) throw recentBotsError
      setRecentChatbots(recentBots || [])

      // Fetch conversations count
      const chatbotIds = chatbots?.map(bot => bot.id) || []
      let totalConversations = 0
      let totalLeads = 0
      let avgSatisfaction = 0
      let recentConversationsData: any[] = []

      if (chatbotIds.length > 0) {
        const { data: conversations, error: conversationsError } = await supabase
          .from('conversations')
          .select('*')
          .in('chatbot_id', chatbotIds)
        
        if (!conversationsError && conversations) {
          totalConversations = conversations.length
          
          // Calculate average satisfaction
          const satisfactionScores = conversations
            .filter(conv => conv.satisfaction_score !== null)
            .map(conv => conv.satisfaction_score)
          
          if (satisfactionScores.length > 0) {
            avgSatisfaction = satisfactionScores.reduce((a, b) => a + b, 0) / satisfactionScores.length
          }

          // Get recent conversations with chatbot names
          const { data: recentConvs, error: recentConvsError } = await supabase
            .from('conversations')
            .select(`
              *,
              chatbots (name)
            `)
            .in('chatbot_id', chatbotIds)
            .order('created_at', { ascending: false })
            .limit(5)
          
          if (!recentConvsError) {
            recentConversationsData = recentConvs || []
          }
        }

        // Fetch leads count
        const { data: leads, error: leadsError } = await supabase
          .from('leads')
          .select('id')
          .in('chatbot_id', chatbotIds)
        
        if (!leadsError && leads) {
          totalLeads = leads.length
        }
      }

      setStats({
        totalChatbots: chatbots?.length || 0,
        totalConversations,
        totalLeads,
        avgSatisfaction
      })
      
      setRecentConversations(recentConversationsData)
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    }
  }

  const handleCreateChatbot = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setCreateLoading(true)
    try {
      const { data, error } = await supabase
        .from('chatbots')
        .insert({
          user_id: user.id,
          name: formData.name,
          description: formData.description,
          website_url: formData.website_url,
          welcome_message: formData.welcome_message || `Hi! I'm ${formData.name}. How can I help you today?`,
          is_active: true
        })
        .select()
        .single()

      if (error) throw error

      // Reset form and close modal
      setFormData({ name: '', description: '', website_url: '', welcome_message: '' })
      setShowCreateModal(false)
      
      // Refresh dashboard data
      await fetchDashboardData(user.id)
    } catch (error) {
      console.error('Error creating chatbot:', error)
    } finally {
      setCreateLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 flex">
      <Sidebar activePath="/dashboard" />
      
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-slate-800 border-b border-slate-700 px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-white">Dashboard</h1>
              <p className="text-gray-400 mt-1">
                Welcome back, {user?.user_metadata?.full_name || user?.email}
              </p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-purple-500 to-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:from-purple-600 hover:to-blue-700 transition-all duration-200 flex items-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>Create Chatbot</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              title="Total Chatbots"
              value={stats.totalChatbots}
              icon={Bot}
              change="+12%"
              trend="up"
            />
            <StatCard
              title="Conversations"
              value={formatNumber(stats.totalConversations)}
              icon={MessageSquare}
              change="+23%"
              trend="up"
            />
            <StatCard
              title="Leads Captured"
              value={formatNumber(stats.totalLeads)}
              icon={Users}
              change="+8%"
              trend="up"
            />
            <StatCard
              title="Satisfaction Score"
              value={`${stats.avgSatisfaction.toFixed(1)}/5`}
              icon={TrendingUp}
              change="+0.3"
              trend="up"
            />
          </div>

          {/* Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Chatbots */}
            <div className="bg-slate-800 rounded-lg border border-slate-700">
              <div className="p-6 border-b border-slate-700">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-white">Recent Chatbots</h2>
                  <Link
                    href="/dashboard/chatbots"
                    className="text-purple-400 hover:text-purple-300 text-sm font-medium"
                  >
                    View all
                  </Link>
                </div>
              </div>
              <div className="p-6">
                {recentChatbots.length === 0 ? (
                  <div className="text-center py-8">
                    <Bot className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                    <p className="text-gray-400 mb-4">No chatbots yet</p>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="text-purple-400 hover:text-purple-300 font-medium"
                    >
                      Create your first chatbot
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentChatbots.map((chatbot) => (
                      <div key={chatbot.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-700">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                            <Bot className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-medium text-white">{chatbot.name}</h3>
                            <p className="text-sm text-gray-400">
                              {chatbot.description?.substring(0, 50)}...
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${chatbot.is_active ? 'bg-green-500' : 'bg-red-500'}`}></div>
                          <Link
                            href={`/dashboard/chatbots/${chatbot.id}`}
                            className="text-purple-400 hover:text-purple-300"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Conversations */}
            <div className="bg-slate-800 rounded-lg border border-slate-700">
              <div className="p-6 border-b border-slate-700">
                <h2 className="text-lg font-semibold text-white">Recent Conversations</h2>
              </div>
              <div className="p-6">
                {recentConversations.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageSquare className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                    <p className="text-gray-400">No conversations yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentConversations.map((conversation) => (
                      <div key={conversation.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-700">
                        <div>
                          <h3 className="font-medium text-white">
                            {conversation.visitor_name || 'Anonymous'}
                          </h3>
                          <p className="text-sm text-gray-400">
                            {conversation.chatbots?.name} • {formatDate(conversation.created_at)}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          {conversation.satisfaction_score && (
                            <span className="text-xs bg-purple-900 text-purple-300 px-2 py-1 rounded">
                              {conversation.satisfaction_score}/5
                            </span>
                          )}
                          <div className={`w-2 h-2 rounded-full ${
                            conversation.status === 'active' ? 'bg-green-500' : 'bg-gray-500'
                          }`}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Create Chatbot Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Chatbot"
      >
        <form onSubmit={handleCreateChatbot} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Chatbot Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="e.g., Support Bot"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="Describe what your chatbot does"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Website URL
            </label>
            <input
              type="url"
              value={formData.website_url}
              onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="https://example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Welcome Message
            </label>
            <textarea
              value={formData.welcome_message}
              onChange={(e) => setFormData({ ...formData, welcome_message: e.target.value })}
              rows={2}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="Hi! How can I help you today?"
            />
          </div>

          <div className="flex justify-end space-x-4 pt-4">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="px-6 py-3 text-gray-400 hover:text-white transition-colors"
              disabled={createLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createLoading || !formData.name.trim()}
              className="bg-gradient-to-r from-purple-500 to-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:from-purple-600 hover:to-blue-700 transition-all duration-200 flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createLoading ? <Spinner /> : <Plus className="w-5 h-5" />}
              <span>{createLoading ? 'Creating...' : 'Create Chatbot'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}