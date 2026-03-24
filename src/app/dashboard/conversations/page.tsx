'use client'

import { useMemo, useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MessageSquare, Clock, User, Bot, Calendar, Search, Filter } from 'lucide-react'

interface Message {
  id: string
  conversation_id: string
  sender_type: 'user' | 'bot'
  message: string
  timestamp: string
  metadata: any
}

interface Chatbot {
  id: string
  name: string
}

interface Conversation {
  id: string
  chatbot_id: string
  visitor_name: string | null
  visitor_email: string | null
  created_at: string
  updated_at: string
  chatbots: Chatbot
  messages: Message[]
}

const Spinner = () => (
  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
)

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const calculateDuration = (createdAt: string, updatedAt: string) => {
  const start = new Date(createdAt)
  const end = new Date(updatedAt)
  const durationMs = end.getTime() - start.getTime()
  const minutes = Math.floor(durationMs / 60000)
  const seconds = Math.floor((durationMs % 60000) / 1000)
  
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`
  }
  return `${seconds}s`
}

const getFirstUserMessage = (messages: Message[]) => {
  const userMessage = messages.find(msg => msg.sender_type === 'user')
  return userMessage ? userMessage.message : 'No message'
}

const getFirstBotResponse = (messages: Message[]) => {
  const botMessage = messages.find(msg => msg.sender_type === 'bot')
  return botMessage ? botMessage.message : 'No response'
}

export default function ConversationsPage() {
  const supabase = useMemo(() => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!), [])
  const router = useRouter()
  
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedChatbot, setSelectedChatbot] = useState('')
  const [chatbots, setChatbots] = useState<Chatbot[]>([])

  const checkAuth = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return false
      }
      return true
    } catch (error) {
      console.error('Auth error:', error)
      router.push('/login')
      return false
    }
  }

  const fetchChatbots = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('chatbots')
        .select('id, name')
        .eq('user_id', user.id)

      if (error) throw error
      setChatbots(data || [])
    } catch (error) {
      console.error('Error fetching chatbots:', error)
    }
  }

  const fetchConversations = async () => {
    try {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      let query = supabase
        .from('conversations')
        .select(`
          id,
          chatbot_id,
          visitor_name,
          visitor_email,
          created_at,
          updated_at,
          chatbots!inner(id, name, user_id),
          messages(id, conversation_id, sender_type, message, timestamp, metadata)
        `)
        .eq('chatbots.user_id', user.id)
        .order('created_at', { ascending: false })

      if (selectedChatbot) {
        query = query.eq('chatbot_id', selectedChatbot)
      }

      const { data, error } = await query

      if (error) throw error

      let filteredData = data || []

      if (searchTerm) {
        filteredData = filteredData.filter(conv => 
          conv.chatbots.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          conv.visitor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          conv.visitor_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          conv.messages.some(msg => msg.message.toLowerCase().includes(searchTerm.toLowerCase()))
        )
      }

      setConversations(filteredData)
    } catch (error) {
      console.error('Error fetching conversations:', error)
      setError('Failed to load conversations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const init = async () => {
      const isAuthenticated = await checkAuth()
      if (isAuthenticated) {
        await fetchChatbots()
        await fetchConversations()
      }
    }
    init()
  }, [])

  useEffect(() => {
    if (chatbots.length > 0) {
      fetchConversations()
    }
  }, [searchTerm, selectedChatbot, chatbots])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    fetchConversations()
  }

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedChatbot(e.target.value)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <Spinner />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-blue-500 bg-clip-text text-transparent">
                Conversations
              </h1>
              <p className="text-slate-400 mt-2">View and manage all chatbot conversations</p>
            </div>
            <Link
              href="/dashboard"
              className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>

          {/* Search and Filter */}
          <div className="bg-slate-800 rounded-lg p-6 mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <form onSubmit={handleSearch} className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search conversations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              </form>
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                <select
                  value={selectedChatbot}
                  onChange={handleFilterChange}
                  className="pl-10 pr-8 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none min-w-[200px]"
                >
                  <option value="">All Chatbots</option>
                  {chatbots.map((chatbot) => (
                    <option key={chatbot.id} value={chatbot.id}>
                      {chatbot.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {conversations.length === 0 ? (
          <div className="bg-slate-800 rounded-lg p-12 text-center">
            <MessageSquare className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-300 mb-2">No conversations yet</h3>
            <p className="text-slate-400 mb-6 max-w-md mx-auto">
              Your chatbots haven't had any conversations yet. Once visitors start chatting with your chatbots, they'll appear here.
            </p>
            <Link
              href="/dashboard/chatbots"
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-600 text-white rounded-lg hover:from-purple-600 hover:to-blue-700 transition-all duration-200"
            >
              View Your Chatbots
            </Link>
          </div>
        ) : (
          <div className="bg-slate-800 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-700">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-medium text-slate-300">Chatbot</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-slate-300">Visitor</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-slate-300">First Message</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-slate-300">Response</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-slate-300">Date</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-slate-300">Duration</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-slate-300">Messages</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {conversations.map((conversation) => (
                    <tr key={conversation.id} className="hover:bg-slate-700/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <Bot className="w-5 h-5 text-purple-400 mr-2" />
                          <span className="font-medium text-white">{conversation.chatbots.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <User className="w-4 h-4 text-slate-400 mr-2" />
                          <div>
                            <div className="text-white">
                              {conversation.visitor_name || 'Anonymous'}
                            </div>
                            {conversation.visitor_email && (
                              <div className="text-sm text-slate-400">{conversation.visitor_email}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="max-w-xs">
                          <p className="text-white truncate" title={getFirstUserMessage(conversation.messages)}>
                            {getFirstUserMessage(conversation.messages)}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="max-w-xs">
                          <p className="text-slate-300 truncate" title={getFirstBotResponse(conversation.messages)}>
                            {getFirstBotResponse(conversation.messages)}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center text-slate-400">
                          <Calendar className="w-4 h-4 mr-2" />
                          <span className="text-sm">{formatDate(conversation.created_at)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center text-slate-400">
                          <Clock className="w-4 h-4 mr-2" />
                          <span className="text-sm">
                            {calculateDuration(conversation.created_at, conversation.updated_at)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900 text-blue-200">
                          {conversation.messages.length} messages
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {conversations.length > 0 && (
          <div className="mt-6 text-center">
            <p className="text-slate-400">
              Showing {conversations.length} conversation{conversations.length !== 1 ? 's' : ''}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}