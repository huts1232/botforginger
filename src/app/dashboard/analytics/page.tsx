'use client'

import { useMemo, useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BarChart3, MessageSquare, Clock, Star, TrendingUp, Users, Eye, ArrowLeft } from 'lucide-react'

interface AnalyticsData {
  totalConversations: number
  avgResponseTime: number
  avgSatisfactionScore: number
  totalMessages: number
  uniqueVisitors: number
  leadsGenerated: number
}

interface ChartData {
  date: string
  conversations: number
  satisfaction: number
}

interface RecentActivity {
  id: string
  type: 'conversation' | 'lead' | 'message'
  title: string
  subtitle: string
  timestamp: string
  score?: number
}

const Spinner = () => (
  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500"></div>
)

const StatsCard = ({ title, value, icon: Icon, trend, trendValue }: {
  title: string
  value: string | number
  icon: any
  trend?: 'up' | 'down'
  trendValue?: string
}) => (
  <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 hover:border-purple-500/30 transition-colors">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-slate-400 text-sm font-medium">{title}</p>
        <p className="text-2xl font-bold text-white mt-1">{value}</p>
        {trend && trendValue && (
          <div className={`flex items-center mt-2 text-sm ${trend === 'up' ? 'text-green-400' : 'text-red-400'}`}>
            <TrendingUp className={`h-4 w-4 mr-1 ${trend === 'down' ? 'rotate-180' : ''}`} />
            {trendValue}
          </div>
        )}
      </div>
      <div className="bg-purple-500/10 p-3 rounded-lg">
        <Icon className="h-6 w-6 text-purple-400" />
      </div>
    </div>
  </div>
)

const BarChart = ({ data }: { data: ChartData[] }) => {
  const maxConversations = Math.max(...data.map(d => d.conversations))
  const maxSatisfaction = Math.max(...data.map(d => d.satisfaction))

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-white mb-6">Daily Conversations & Satisfaction</h3>
      <div className="h-64">
        <svg width="100%" height="100%" className="overflow-visible">
          {data.map((item, index) => {
            const x = (index / (data.length - 1)) * 100
            const barHeight = (item.conversations / maxConversations) * 80
            const satisfactionHeight = (item.satisfaction / 5) * 80
            
            return (
              <g key={item.date}>
                {/* Conversation bars */}
                <rect
                  x={`${x - 2}%`}
                  y={`${100 - barHeight}%`}
                  width="4%"
                  height={`${barHeight}%`}
                  fill="#8b5cf6"
                  className="hover:fill-purple-400 transition-colors"
                />
                {/* Satisfaction line points */}
                <circle
                  cx={`${x}%`}
                  cy={`${100 - satisfactionHeight}%`}
                  r="3"
                  fill="#10b981"
                />
                {/* Date labels */}
                <text
                  x={`${x}%`}
                  y="95%"
                  textAnchor="middle"
                  className="text-xs fill-slate-400"
                >
                  {new Date(item.date).getDate()}
                </text>
              </g>
            )
          })}
          
          {/* Connect satisfaction points with lines */}
          {data.length > 1 && (
            <polyline
              points={data.map((item, index) => {
                const x = (index / (data.length - 1)) * 100
                const y = 100 - (item.satisfaction / 5) * 80
                return `${x},${y}`
              }).join(' ')}
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
              transform="scale(1, 1)"
            />
          )}
        </svg>
      </div>
      <div className="flex items-center justify-center gap-6 mt-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-purple-500 rounded"></div>
          <span className="text-slate-400">Conversations</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
          <span className="text-slate-400">Satisfaction Score</span>
        </div>
      </div>
    </div>
  )
}

const ActivityItem = ({ activity }: { activity: RecentActivity }) => {
  const getIcon = () => {
    switch (activity.type) {
      case 'conversation':
        return <MessageSquare className="h-5 w-5 text-blue-400" />
      case 'lead':
        return <Users className="h-5 w-5 text-green-400" />
      case 'message':
        return <MessageSquare className="h-5 w-5 text-purple-400" />
      default:
        return <Eye className="h-5 w-5 text-slate-400" />
    }
  }

  return (
    <div className="flex items-center gap-4 p-4 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors">
      <div className="bg-slate-700 p-2 rounded-lg">
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white font-medium truncate">{activity.title}</p>
        <p className="text-slate-400 text-sm truncate">{activity.subtitle}</p>
      </div>
      <div className="text-right">
        {activity.score && (
          <div className="flex items-center gap-1 mb-1">
            <Star className="h-4 w-4 text-yellow-400 fill-current" />
            <span className="text-sm text-white">{activity.score}</span>
          </div>
        )}
        <p className="text-xs text-slate-500">{activity.timestamp}</p>
      </div>
    </div>
  )
}

export default function AnalyticsPage() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>({
    totalConversations: 0,
    avgResponseTime: 0,
    avgSatisfactionScore: 0,
    totalMessages: 0,
    uniqueVisitors: 0,
    leadsGenerated: 0
  })
  const [chartData, setChartData] = useState<ChartData[]>([])
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [dateRange, setDateRange] = useState('7d')
  const router = useRouter()

  const supabase = useMemo(() => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ), [])

  const checkAuth = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setUser(session.user)
    } catch (error) {
      console.error('Auth error:', error)
      router.push('/login')
    }
  }

  const fetchAnalyticsData = async () => {
    if (!user) return

    try {
      const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - days)

      // Get user's chatbots
      const { data: chatbots } = await supabase
        .from('chatbots')
        .select('id')
        .eq('user_id', user.id)

      if (!chatbots || chatbots.length === 0) return

      const chatbotIds = chatbots.map(bot => bot.id)

      // Get analytics summary
      const { data: analytics } = await supabase
        .from('analytics')
        .select('*')
        .in('chatbot_id', chatbotIds)
        .gte('date', startDate.toISOString().split('T')[0])

      if (analytics) {
        const summary = analytics.reduce((acc, curr) => ({
          totalConversations: acc.totalConversations + (curr.total_conversations || 0),
          avgResponseTime: acc.avgResponseTime + (curr.response_time_avg || 0),
          avgSatisfactionScore: acc.avgSatisfactionScore + (curr.avg_satisfaction_score || 0),
          totalMessages: acc.totalMessages + (curr.total_messages || 0),
          uniqueVisitors: acc.uniqueVisitors + (curr.unique_visitors || 0),
          leadsGenerated: acc.leadsGenerated + (curr.leads_captured || 0)
        }), {
          totalConversations: 0,
          avgResponseTime: 0,
          avgSatisfactionScore: 0,
          totalMessages: 0,
          uniqueVisitors: 0,
          leadsGenerated: 0
        })

        // Calculate averages
        const count = analytics.length || 1
        summary.avgResponseTime = Math.round(summary.avgResponseTime / count)
        summary.avgSatisfactionScore = Math.round((summary.avgSatisfactionScore / count) * 10) / 10

        setAnalyticsData(summary)

        // Prepare chart data
        const chartDataMap = new Map<string, { conversations: number, satisfaction: number }>()
        analytics.forEach(item => {
          const existing = chartDataMap.get(item.date) || { conversations: 0, satisfaction: 0 }
          chartDataMap.set(item.date, {
            conversations: existing.conversations + (item.total_conversations || 0),
            satisfaction: Math.max(existing.satisfaction, item.avg_satisfaction_score || 0)
          })
        })

        const sortedChartData = Array.from(chartDataMap.entries())
          .map(([date, data]) => ({ date, ...data }))
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .slice(-7)

        setChartData(sortedChartData)
      }

      // Get recent activity
      const { data: conversations } = await supabase
        .from('conversations')
        .select(`
          id,
          satisfaction_score,
          created_at,
          chatbots(name),
          visitor_name,
          visitor_email
        `)
        .in('chatbot_id', chatbotIds)
        .order('created_at', { ascending: false })
        .limit(10)

      const { data: leads } = await supabase
        .from('leads')
        .select(`
          id,
          name,
          email,
          created_at,
          chatbots(name)
        `)
        .in('chatbot_id', chatbotIds)
        .order('created_at', { ascending: false })
        .limit(5)

      const activities: RecentActivity[] = []

      conversations?.forEach(conv => {
        activities.push({
          id: conv.id,
          type: 'conversation',
          title: `New conversation on ${conv.chatbots?.name || 'Unknown Bot'}`,
          subtitle: conv.visitor_name || conv.visitor_email || 'Anonymous visitor',
          timestamp: formatTime(conv.created_at),
          score: conv.satisfaction_score
        })
      })

      leads?.forEach(lead => {
        activities.push({
          id: lead.id,
          type: 'lead',
          title: `New lead captured: ${lead.name}`,
          subtitle: `${lead.email} via ${lead.chatbots?.name || 'Unknown Bot'}`,
          timestamp: formatTime(lead.created_at)
        })
      })

      activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      setRecentActivity(activities.slice(0, 10))

    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (user) {
      fetchAnalyticsData()
    }
  }, [user, dateRange])

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                className="text-slate-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div>
                <h1 className="text-xl font-semibold text-white">Analytics</h1>
                <p className="text-sm text-slate-400">Track your chatbot performance</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="bg-slate-700 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <StatsCard
            title="Total Conversations"
            value={analyticsData.totalConversations.toLocaleString()}
            icon={MessageSquare}
            trend="up"
            trendValue="+12%"
          />
          <StatsCard
            title="Avg Response Time"
            value={`${analyticsData.avgResponseTime}s`}
            icon={Clock}
            trend="down"
            trendValue="-5%"
          />
          <StatsCard
            title="Satisfaction Score"
            value={analyticsData.avgSatisfactionScore || 'N/A'}
            icon={Star}
            trend="up"
            trendValue="+0.2"
          />
          <StatsCard
            title="Total Messages"
            value={analyticsData.totalMessages.toLocaleString()}
            icon={MessageSquare}
          />
          <StatsCard
            title="Unique Visitors"
            value={analyticsData.uniqueVisitors.toLocaleString()}
            icon={Users}
          />
          <StatsCard
            title="Leads Generated"
            value={analyticsData.leadsGenerated.toLocaleString()}
            icon={TrendingUp}
            trend="up"
            trendValue="+8%"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chart */}
          <div className="lg:col-span-2">
            {chartData.length > 0 ? (
              <BarChart data={chartData} />
            ) : (
              <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-6">Daily Conversations & Satisfaction</h3>
                <div className="h-64 flex items-center justify-center">
                  <div className="text-center">
                    <BarChart3 className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400">No data available for selected period</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-6">Recent Activity</h3>
            <div className="space-y-3">
              {recentActivity.length > 0 ? (
                recentActivity.map((activity) => (
                  <ActivityItem key={activity.id} activity={activity} />
                ))
              ) : (
                <div className="text-center py-8">
                  <Eye className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">No recent activity</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}