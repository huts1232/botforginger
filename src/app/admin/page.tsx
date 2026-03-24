'use client'
import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Users, DollarSign, Activity, TrendingUp, Bot, MessageSquare, Loader2, AlertCircle } from 'lucide-react'

interface User {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  subscription_status: string
  subscription_plan: string
  stripe_customer_id: string | null
  created_at: string
  updated_at: string
}

interface Stats {
  totalUsers: number
  totalRevenue: number
  totalChatbots: number
  totalConversations: number
  activeUsers: number
  monthlyGrowth: number
}

interface ActivityItem {
  id: string
  type: 'user_signup' | 'chatbot_created' | 'subscription_started' | 'conversation'
  user_email: string
  description: string
  timestamp: string
}

const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-8">
    <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
  </div>
)

const StatsCard = ({ icon: Icon, title, value, change }: {
  icon: any
  title: string
  value: string | number
  change?: string
}) => (
  <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-slate-400 text-sm font-medium">{title}</p>
        <p className="text-2xl font-bold text-white mt-1">{value}</p>
        {change && (
          <p className="text-green-400 text-sm mt-1 flex items-center">
            <TrendingUp className="w-4 h-4 mr-1" />
            {change}
          </p>
        )}
      </div>
      <div className="bg-purple-500/10 p-3 rounded-lg">
        <Icon className="w-6 h-6 text-purple-400" />
      </div>
    </div>
  </div>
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

export default function AdminPage() {
  const [loading, setLoading] = useState(true)
  const [authLoading, setAuthLoading] = useState(true)
  const [users, setUsers] = useState<User[]>([])
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalRevenue: 0,
    totalChatbots: 0,
    totalConversations: 0,
    activeUsers: 0,
    monthlyGrowth: 0
  })
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const supabase = useMemo(() => 
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!), 
    []
  )

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser()
        
        if (error || !user) {
          router.push('/login')
          return
        }

        // Check if user is admin (you might want to add an admin role to your users table)
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single()

        if (userError || !userData || userData.email !== 'admin@botforginger.com') {
          router.push('/dashboard')
          return
        }

        setAuthLoading(false)
        await loadDashboardData()
      } catch (err) {
        console.error('Auth check error:', err)
        router.push('/login')
      }
    }

    checkAuth()
  }, [supabase, router])

  const loadDashboardData = async () => {
    setLoading(true)
    setError(null)

    try {
      // Load users
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false })

      if (usersError) throw usersError

      setUsers(usersData || [])

      // Load chatbots count
      const { count: chatbotsCount, error: chatbotsError } = await supabase
        .from('chatbots')
        .select('*', { count: 'exact' })

      if (chatbotsError) throw chatbotsError

      // Load conversations count
      const { count: conversationsCount, error: conversationsError } = await supabase
        .from('conversations')
        .select('*', { count: 'exact' })

      if (conversationsError) throw conversationsError

      // Calculate stats
      const totalUsers = usersData?.length || 0
      const activeUsers = usersData?.filter(u => u.subscription_status === 'active').length || 0
      const totalRevenue = activeUsers * 29 // $29/month

      // Get users from last month for growth calculation
      const lastMonth = new Date()
      lastMonth.setMonth(lastMonth.getMonth() - 1)
      
      const { count: lastMonthUsers, error: growthError } = await supabase
        .from('users')
        .select('*', { count: 'exact' })
        .lt('created_at', lastMonth.toISOString())

      const monthlyGrowth = lastMonthUsers ? 
        Math.round(((totalUsers - lastMonthUsers) / lastMonthUsers) * 100) : 0

      setStats({
        totalUsers,
        totalRevenue,
        totalChatbots: chatbotsCount || 0,
        totalConversations: conversationsCount || 0,
        activeUsers,
        monthlyGrowth
      })

      // Generate recent activity (since we don't have an activity table)
      const recentUsers = usersData?.slice(0, 10).map(user => ({
        id: user.id,
        type: 'user_signup' as const,
        user_email: user.email,
        description: `${user.full_name || user.email} signed up`,
        timestamp: user.created_at
      })) || []

      setRecentActivity(recentUsers)

    } catch (err: any) {
      console.error('Error loading dashboard data:', err)
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <Link href="/dashboard" className="flex items-center">
                <Bot className="w-8 h-8 text-purple-400 mr-2" />
                <span className="text-xl font-bold text-white">BotForginger</span>
              </Link>
              <div className="ml-4 px-3 py-1 bg-purple-500/20 text-purple-300 text-sm rounded-full">
                Admin Panel
              </div>
            </div>
            <Link
              href="/dashboard"
              className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Title */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
          <p className="text-slate-400">Monitor users, revenue, and platform activity</p>
        </div>

        {error && (
          <div className="mb-8 bg-red-500/10 border border-red-500/20 rounded-lg p-4 flex items-center">
            <AlertCircle className="w-5 h-5 text-red-400 mr-2" />
            <span className="text-red-300">{error}</span>
          </div>
        )}

        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8">
              <StatsCard
                icon={Users}
                title="Total Users"
                value={stats.totalUsers}
                change={`${stats.monthlyGrowth}% this month`}
              />
              <StatsCard
                icon={Users}
                title="Active Subscribers"
                value={stats.activeUsers}
              />
              <StatsCard
                icon={DollarSign}
                title="Monthly Revenue"
                value={`$${stats.totalRevenue.toLocaleString()}`}
              />
              <StatsCard
                icon={Bot}
                title="Total Chatbots"
                value={stats.totalChatbots}
              />
              <StatsCard
                icon={MessageSquare}
                title="Total Conversations"
                value={stats.totalConversations}
              />
              <StatsCard
                icon={Activity}
                title="Conversion Rate"
                value={`${stats.totalUsers > 0 ? Math.round((stats.activeUsers / stats.totalUsers) * 100) : 0}%`}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Users Table */}
              <div className="lg:col-span-2">
                <div className="bg-slate-800 rounded-xl border border-slate-700">
                  <div className="p-6 border-b border-slate-700">
                    <h2 className="text-xl font-semibold text-white">All Users</h2>
                    <p className="text-slate-400 text-sm mt-1">Manage user accounts and subscriptions</p>
                  </div>
                  
                  <div className="overflow-x-auto">
                    {users.length === 0 ? (
                      <div className="p-8 text-center">
                        <Users className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                        <p className="text-slate-400">No users found</p>
                      </div>
                    ) : (
                      <table className="w-full">
                        <thead className="bg-slate-700/50">
                          <tr>
                            <th className="text-left py-3 px-6 text-slate-300 font-medium">User</th>
                            <th className="text-left py-3 px-6 text-slate-300 font-medium">Status</th>
                            <th className="text-left py-3 px-6 text-slate-300 font-medium">Plan</th>
                            <th className="text-left py-3 px-6 text-slate-300 font-medium">Joined</th>
                          </tr>
                        </thead>
                        <tbody>
                          {users.map((user) => (
                            <tr key={user.id} className="border-b border-slate-700 hover:bg-slate-700/30">
                              <td className="py-4 px-6">
                                <div className="flex items-center">
                                  <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center mr-3">
                                    <span className="text-white text-sm font-medium">
                                      {(user.full_name || user.email)[0].toUpperCase()}
                                    </span>
                                  </div>
                                  <div>
                                    <p className="text-white font-medium">{user.full_name || 'No name'}</p>
                                    <p className="text-slate-400 text-sm">{user.email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-6">
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  user.subscription_status === 'active' 
                                    ? 'bg-green-500/20 text-green-300'
                                    : user.subscription_status === 'trialing'
                                    ? 'bg-yellow-500/20 text-yellow-300'
                                    : 'bg-gray-500/20 text-gray-300'
                                }`}>
                                  {user.subscription_status}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <span className="text-slate-300">{user.subscription_plan || 'Free'}</span>
                              </td>
                              <td className="py-4 px-6">
                                <span className="text-slate-400 text-sm">
                                  {formatDate(user.created_at)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="lg:col-span-1">
                <div className="bg-slate-800 rounded-xl border border-slate-700">
                  <div className="p-6 border-b border-slate-700">
                    <h2 className="text-xl font-semibold text-white">Recent Activity</h2>
                    <p className="text-slate-400 text-sm mt-1">Latest platform events</p>
                  </div>
                  
                  <div className="p-6">
                    {recentActivity.length === 0 ? (
                      <div className="text-center py-8">
                        <Activity className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                        <p className="text-slate-400 text-sm">No recent activity</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {recentActivity.map((activity) => (
                          <div key={activity.id} className="flex items-start">
                            <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center mr-3 mt-1">
                              <Users className="w-4 h-4 text-purple-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-white text-sm font-medium">{activity.description}</p>
                              <p className="text-slate-400 text-xs mt-1">
                                {formatDate(activity.timestamp)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}