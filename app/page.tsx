'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { uploadAndTrainDocument, getDocuments, deleteDocuments } from '@/lib/ragKnowledgeBase'
import type { RAGDocument } from '@/lib/ragKnowledgeBase'
import parseLLMJson from '@/lib/jsonParser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Sword,
  Shield,
  ShoppingCart,
  Trophy,
  Gamepad2,
  Send,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  ChevronDown,
  ChevronUp,
  User,
  Star,
  Zap,
  Target,
  Crosshair,
  Heart,
  Flame,
  BookOpen,
  Map,
  Crown,
  Upload,
  FileText,
  MessageSquare,
  BarChart3,
  Package,
  RefreshCw,
  Loader2,
  ArrowUp,
  ArrowDown,
  Check,
  Trash2,
} from 'lucide-react'

// --- Constants ---
const SHOP_TRADE_AGENT_ID = '69999707c0124996c6a94b48'
const STATS_LEADERBOARD_AGENT_ID = '699997078358f4c926898240'
const GAME_GUIDE_AGENT_ID = '6999970882d9195c9e524ce6'
const RAG_ID = '699996d53dc9e9e528270e30'

// --- Types ---
type PageType = 'dashboard' | 'shop' | 'leaderboard' | 'gameinfo'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  data?: any
  timestamp: Date
}

interface ShopItem {
  name: string
  price: number
  rarity: string
  category: string
  description: string
}

interface Trade {
  id: string
  offering_player: string
  item_offered: string
  item_wanted: string
  status: string
}

interface LeaderboardEntry {
  rank: number
  player_name: string
  kills: number
  deaths: number
  kd_ratio: number
  elo: number
  win_streak: number
}

interface PersonalStats {
  total_kills: number
  total_deaths: number
  kd_ratio: number
  highest_streak: number
  current_elo: number
  games_played: number
  rank: number
  trend: string
}

interface ComparisonPlayer {
  name: string
  kills: number
  deaths: number
  kd_ratio: number
  elo: number
  win_streak: number
  games_played: number
}

interface InfoCard {
  info_type: string
  title: string
  content: string
  details: string[]
}

// --- Mock Data ---
const MOCK_FEATURED_ITEMS: ShopItem[] = [
  { name: 'Diamond Sword', price: 500, rarity: 'Rare', category: 'Weapons', description: 'A sharp diamond blade for close combat.' },
  { name: 'Netherite Axe', price: 1200, rarity: 'Legendary', category: 'Weapons', description: 'The most powerful axe forged in the Nether.' },
  { name: 'Protection IV Book', price: 800, rarity: 'Epic', category: 'Special', description: 'Enchantment book for maximum armor protection.' },
  { name: 'Golden Apple', price: 50, rarity: 'Common', category: 'Potions', description: 'Restores health and grants absorption hearts.' },
  { name: 'Ender Pearl', price: 25, rarity: 'Common', category: 'Special', description: 'Teleport to wherever the pearl lands.' },
]

const MOCK_TRADES: Trade[] = [
  { id: 'T001', offering_player: 'xDarkSlayer', item_offered: 'Sharpness V Book', item_wanted: 'Protection IV Book', status: 'Open' },
  { id: 'T002', offering_player: 'PixelKnight', item_offered: 'Iron Set', item_wanted: 'Diamond Helmet', status: 'Pending' },
  { id: 'T003', offering_player: 'CraftMaster99', item_offered: 'Stack of Ender Pearls', item_wanted: 'Golden Apples x5', status: 'Completed' },
  { id: 'T004', offering_player: 'StoneWall', item_offered: 'Bow (Power III)', item_wanted: 'Netherite Ingot', status: 'Open' },
]

const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, player_name: 'xDarkSlayer', kills: 3542, deaths: 1201, kd_ratio: 2.95, elo: 2150, win_streak: 18 },
  { rank: 2, player_name: 'PixelKnight', kills: 3210, deaths: 1480, kd_ratio: 2.17, elo: 2080, win_streak: 12 },
  { rank: 3, player_name: 'CraftMaster99', kills: 2890, deaths: 1350, kd_ratio: 2.14, elo: 1990, win_streak: 9 },
  { rank: 4, player_name: 'ShadowBlade', kills: 2650, deaths: 1520, kd_ratio: 1.74, elo: 1870, win_streak: 7 },
  { rank: 5, player_name: 'NetherQueen', kills: 2480, deaths: 1600, kd_ratio: 1.55, elo: 1810, win_streak: 5 },
  { rank: 6, player_name: 'DragonFury', kills: 2200, deaths: 1700, kd_ratio: 1.29, elo: 1750, win_streak: 4 },
  { rank: 7, player_name: 'BlazeMaster', kills: 2050, deaths: 1650, kd_ratio: 1.24, elo: 1700, win_streak: 3 },
  { rank: 8, player_name: 'IronGolem42', kills: 1900, deaths: 1580, kd_ratio: 1.20, elo: 1650, win_streak: 6 },
  { rank: 9, player_name: 'EndermanX', kills: 1750, deaths: 1500, kd_ratio: 1.17, elo: 1600, win_streak: 2 },
  { rank: 10, player_name: 'Player_One', kills: 1247, deaths: 892, kd_ratio: 1.40, elo: 1580, win_streak: 4 },
]

const MOCK_PERSONAL_STATS: PersonalStats = {
  total_kills: 1247,
  total_deaths: 892,
  kd_ratio: 1.40,
  highest_streak: 12,
  current_elo: 1580,
  games_played: 2139,
  rank: 42,
  trend: 'up',
}

const MOCK_GAME_MODES = [
  { name: 'Duels', description: '1v1 combat in dedicated arenas. Test your skills against a single opponent with matched Elo ratings.', players: '2 Players' },
  { name: 'FFA', description: 'Free-for-all combat with up to 16 players. Last player standing wins. Respawn enabled.', players: '2-16 Players' },
  { name: 'Ranked', description: 'Competitive matches that affect your Elo rating. Win streaks grant bonus Elo.', players: '2 Players' },
  { name: 'Practice', description: 'Hone your skills with bots and training dummies. No stats recorded.', players: '1 Player' },
]

const MOCK_KITS = [
  { name: 'Diamond', items: ['Diamond Sword', 'Diamond Armor Set', 'Shield', 'Golden Apples x3'], strategy: 'Balanced all-rounder. Strong in both offense and defense.' },
  { name: 'Iron', items: ['Iron Sword', 'Iron Armor Set', 'Bow + 16 Arrows', 'Golden Apples x5'], strategy: 'Ranged advantage with extra healing. Keep distance and chip away.' },
  { name: 'Archer', items: ['Stone Sword', 'Leather Armor', 'Power III Bow + 32 Arrows', 'Ender Pearls x2'], strategy: 'Maximum range. Use pearls to escape melee range.' },
  { name: 'Tank', items: ['Netherite Sword', 'Netherite Armor', 'No Bow', 'Golden Apples x2'], strategy: 'Maximum armor. Close the gap fast and overwhelm with damage.' },
]

const MOCK_RULES = [
  'No hacking, cheating, or use of unauthorized mods.',
  'No teaming in FFA or solo game modes.',
  'Respect all players. No harassment, hate speech, or toxicity.',
  'No exploiting map glitches or unintended mechanics.',
  'Report bugs via /report. Exploiting known bugs is bannable.',
]

const MOCK_MAPS = [
  { name: 'Nether Fortress', description: 'A crumbling fortress suspended over lava lakes. Watch your step near the edges.' },
  { name: 'Sky Islands', description: 'Floating islands connected by narrow bridges. Knockback is deadly here.' },
  { name: 'Ancient Ruins', description: 'Dense stone ruins with tight corridors. Close-quarters combat favored.' },
  { name: 'Crystal Caverns', description: 'Underground caves lit by crystals. Vertical gameplay with multiple levels.' },
]

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Markdown Renderer ---
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// --- Rarity badge helper ---
function getRarityClasses(rarity: string): string {
  const r = (rarity ?? '').toLowerCase()
  if (r === 'legendary') return 'bg-amber-900/40 text-amber-300 border-amber-700/30'
  if (r === 'epic') return 'bg-purple-900/40 text-purple-300 border-purple-700/30'
  if (r === 'rare') return 'bg-blue-900/40 text-blue-300 border-blue-700/30'
  return 'bg-muted text-muted-foreground border-border'
}

function getStatusClasses(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'open') return 'bg-green-900/30 text-green-400 border-green-700/30'
  if (s === 'pending') return 'bg-yellow-900/30 text-yellow-400 border-yellow-700/30'
  return 'bg-muted text-muted-foreground border-border'
}

// --- Chat Panel ---
function ChatPanel({
  agentId,
  placeholder,
  onDataReceived,
  activeAgentId,
  setActiveAgentId,
}: {
  agentId: string
  placeholder: string
  onDataReceived?: (data: any) => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const sendMessage = useCallback(async () => {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    const userMsg: ChatMessage = { role: 'user', content: text, timestamp: new Date() }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)
    setActiveAgentId(agentId)

    try {
      const result = await callAIAgent(text, agentId)
      if (result.success) {
        const rawResult = result?.response?.result
        const parsed = parseLLMJson(rawResult)
        const responseText = parsed?.response_text ?? parsed?.text ?? (typeof rawResult === 'string' ? rawResult : 'Response received.')
        const assistantMsg: ChatMessage = { role: 'assistant', content: responseText, data: parsed, timestamp: new Date() }
        setMessages(prev => [...prev, assistantMsg])
        if (onDataReceived && parsed) {
          onDataReceived(parsed)
        }
      } else {
        const errMsg: ChatMessage = { role: 'assistant', content: result?.error ?? 'An error occurred. Please try again.', timestamp: new Date() }
        setMessages(prev => [...prev, errMsg])
      }
    } catch {
      const errMsg: ChatMessage = { role: 'assistant', content: 'Network error. Please try again.', timestamp: new Date() }
      setMessages(prev => [...prev, errMsg])
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [input, loading, agentId, onDataReceived, setActiveAgentId])

  return (
    <div className="flex flex-col h-full border border-border rounded-lg bg-card overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-secondary/50">
        <MessageSquare className="h-4 w-4 text-accent-foreground" />
        <span className="text-sm font-sans font-medium text-foreground">Agent Chat</span>
        {loading && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground ml-auto" />}
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground py-8">
            <MessageSquare className="h-8 w-8 mb-2 opacity-40" />
            <p className="text-sm">{placeholder}</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${msg.role === 'user' ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground'}`}>
              {renderMarkdown(msg.content)}
              {msg.data && renderChatData(msg.data)}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-secondary text-secondary-foreground rounded-lg px-3 py-2 text-sm flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Thinking...</span>
            </div>
          </div>
        )}
      </div>
      <div className="p-2 border-t border-border flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          className="flex-1 text-sm bg-input border-border"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
          disabled={loading}
        />
        <Button size="sm" onClick={sendMessage} disabled={loading || !input.trim()} className="bg-accent text-accent-foreground hover:bg-accent/80">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

function renderChatData(data: any) {
  if (!data) return null
  return (
    <div className="mt-2 space-y-2">
      {Array.isArray(data?.items) && data.items.length > 0 && (
        <div className="space-y-1">
          {data.items.slice(0, 5).map((item: any, i: number) => (
            <div key={i} className="flex items-center justify-between bg-background/50 rounded px-2 py-1 text-xs">
              <span className="font-medium">{item?.name ?? 'Unknown'}</span>
              <div className="flex items-center gap-2">
                <span className="font-mono">{item?.price ?? 0} coins</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${getRarityClasses(item?.rarity ?? '')}`}>{item?.rarity ?? 'Common'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      {Array.isArray(data?.trades) && data.trades.length > 0 && (
        <div className="space-y-1">
          {data.trades.slice(0, 4).map((trade: any, i: number) => (
            <div key={i} className="bg-background/50 rounded px-2 py-1 text-xs">
              <div className="flex justify-between">
                <span>{trade?.offering_player ?? 'Unknown'}: {trade?.item_offered ?? '?'}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${getStatusClasses(trade?.status ?? '')}`}>{trade?.status ?? 'Unknown'}</span>
              </div>
              <span className="text-muted-foreground">Wants: {trade?.item_wanted ?? '?'}</span>
            </div>
          ))}
        </div>
      )}
      {Array.isArray(data?.leaderboard) && data.leaderboard.length > 0 && (
        <div className="space-y-1">
          {data.leaderboard.slice(0, 5).map((entry: any, i: number) => (
            <div key={i} className="flex items-center justify-between bg-background/50 rounded px-2 py-1 text-xs">
              <span>#{entry?.rank ?? i + 1} {entry?.player_name ?? 'Unknown'}</span>
              <span className="font-mono">Elo: {entry?.elo ?? 0}</span>
            </div>
          ))}
        </div>
      )}
      {Array.isArray(data?.info_cards) && data.info_cards.length > 0 && (
        <div className="space-y-1">
          {data.info_cards.slice(0, 4).map((card: any, i: number) => (
            <div key={i} className="bg-background/50 rounded px-2 py-1 text-xs">
              <span className="font-medium">{card?.title ?? 'Info'}</span>
              {card?.content && <p className="text-muted-foreground mt-0.5">{card.content.slice(0, 120)}</p>}
            </div>
          ))}
        </div>
      )}
      {data?.action_result && typeof data.action_result === 'string' && (
        <div className="bg-green-900/20 border border-green-700/30 rounded px-2 py-1 text-xs text-green-400">
          {data.action_result}
        </div>
      )}
    </div>
  )
}

// --- Dashboard Screen ---
function DashboardScreen({
  setActivePage,
  sampleData,
  activeAgentId,
}: {
  setActivePage: (p: PageType) => void
  sampleData: boolean
  activeAgentId: string | null
}) {
  const stats = sampleData
    ? [
        { label: 'Kills', value: '1,247', trend: 'up', change: '+34' },
        { label: 'Deaths', value: '892', trend: 'down', change: '-12' },
        { label: 'K/D Ratio', value: '1.40', trend: 'up', change: '+0.05' },
        { label: 'Server Rank', value: '#42', trend: 'up', change: '+3' },
      ]
    : [
        { label: 'Kills', value: '--', trend: 'neutral', change: '' },
        { label: 'Deaths', value: '--', trend: 'neutral', change: '' },
        { label: 'K/D Ratio', value: '--', trend: 'neutral', change: '' },
        { label: 'Server Rank', value: '--', trend: 'neutral', change: '' },
      ]

  const statIcons = [Crosshair, Heart, Target, Crown]

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const Icon = statIcons[i]
          return (
            <div key={i} className="bg-card border border-border rounded-lg p-4 flex items-center gap-4">
              <div className="p-2.5 rounded-lg bg-accent/20">
                <Icon className="h-5 w-5 text-accent-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-sans text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                <p className="text-2xl font-mono font-bold text-foreground">{stat.value}</p>
              </div>
              {stat.trend !== 'neutral' && (
                <div className={`flex items-center gap-0.5 text-xs font-mono ${stat.trend === 'up' ? 'text-green-400' : 'text-red-400'}`}>
                  {stat.trend === 'up' ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                  {stat.change}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Middle: Trades + Top Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Trades */}
        <div className="bg-card border border-border rounded-lg">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold">Recent Trades</h3>
            <Package className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="p-4 space-y-2">
            {sampleData ? MOCK_TRADES.map((trade, i) => (
              <div key={i} className="flex items-center justify-between py-2 px-3 rounded bg-secondary/40">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-sans font-medium truncate">{trade.offering_player}</p>
                  <p className="text-xs text-muted-foreground truncate">{trade.item_offered} for {trade.item_wanted}</p>
                </div>
                <Badge variant="outline" className={`text-[10px] ml-2 shrink-0 ${getStatusClasses(trade.status)}`}>{trade.status}</Badge>
              </div>
            )) : (
              <p className="text-sm text-muted-foreground text-center py-4">No recent trades. Enable sample data or visit the Shop.</p>
            )}
          </div>
        </div>

        {/* Top 5 Leaderboard */}
        <div className="bg-card border border-border rounded-lg">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold">Top 5 Leaderboard</h3>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="p-4">
            {sampleData ? (
              <table className="w-full text-sm font-sans">
                <thead>
                  <tr className="text-xs text-muted-foreground uppercase tracking-wider">
                    <th className="text-left pb-2 pl-2">Rank</th>
                    <th className="text-left pb-2">Player</th>
                    <th className="text-right pb-2">Elo</th>
                    <th className="text-right pb-2 pr-2">K/D</th>
                  </tr>
                </thead>
                <tbody>
                  {MOCK_LEADERBOARD.slice(0, 5).map((entry, i) => (
                    <tr key={i} className={`border-t border-border/50 ${i < 3 ? 'border-l-2 border-l-accent' : ''}`}>
                      <td className="py-2 pl-2 font-mono text-accent-foreground">#{entry.rank}</td>
                      <td className="py-2">{entry.player_name}</td>
                      <td className="py-2 text-right font-mono">{entry.elo}</td>
                      <td className="py-2 text-right font-mono pr-2">{entry.kd_ratio.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No leaderboard data. Enable sample data to preview.</p>
            )}
          </div>
        </div>
      </div>

      {/* Featured Shop Items */}
      <div className="bg-card border border-border rounded-lg">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold">Featured Shop Items</h3>
          <ShoppingCart className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="p-4">
          {sampleData ? (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {MOCK_FEATURED_ITEMS.map((item, i) => (
                <div key={i} className="flex-shrink-0 w-44 bg-secondary/40 border border-border rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Sword className="h-5 w-5 text-muted-foreground" />
                    <Badge variant="outline" className={`text-[10px] ${getRarityClasses(item.rarity)}`}>{item.rarity}</Badge>
                  </div>
                  <p className="text-sm font-sans font-medium truncate">{item.name}</p>
                  <p className="text-lg font-mono font-bold text-accent-foreground">{item.price} <span className="text-xs text-muted-foreground">coins</span></p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No items to display. Enable sample data or browse the Shop.</p>
          )}
        </div>
      </div>

      {/* Quick CTA Buttons */}
      <div className="flex gap-3">
        <Button onClick={() => setActivePage('shop')} className="bg-accent text-accent-foreground hover:bg-accent/80 font-sans">
          <ShoppingCart className="h-4 w-4 mr-2" /> Browse Shop
        </Button>
        <Button onClick={() => setActivePage('leaderboard')} variant="outline" className="font-sans border-border text-foreground hover:bg-secondary">
          <Trophy className="h-4 w-4 mr-2" /> View Full Leaderboard
        </Button>
      </div>
    </div>
  )
}

// --- Shop & Trading Screen ---
function ShopScreen({
  sampleData,
  activeAgentId,
  setActiveAgentId,
}: {
  sampleData: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [shopItems, setShopItems] = useState<ShopItem[]>(sampleData ? MOCK_FEATURED_ITEMS : [])
  const [trades, setTrades] = useState<Trade[]>(sampleData ? MOCK_TRADES : [])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [tradeFormOpen, setTradeFormOpen] = useState(false)
  const [tradeOffering, setTradeOffering] = useState('')
  const [tradeWanting, setTradeWanting] = useState('')
  const [actionStatus, setActionStatus] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    if (sampleData) {
      setShopItems(MOCK_FEATURED_ITEMS)
      setTrades(MOCK_TRADES)
    }
  }, [sampleData])

  const categories = ['Weapons', 'Armor', 'Potions', 'Blocks', 'Special']

  const filteredItems = shopItems.filter(item => {
    const matchSearch = !searchTerm || (item?.name ?? '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchCategory = !selectedCategory || (item?.category ?? '') === selectedCategory
    return matchSearch && matchCategory
  })

  const handleShopAction = async (action: string) => {
    setActionLoading(true)
    setActiveAgentId(SHOP_TRADE_AGENT_ID)
    try {
      const result = await callAIAgent(action, SHOP_TRADE_AGENT_ID)
      if (result.success) {
        const parsed = parseLLMJson(result?.response?.result)
        if (parsed?.action_result) {
          setActionStatus(parsed.action_result)
        } else {
          setActionStatus('Action completed successfully.')
        }
        if (Array.isArray(parsed?.items) && parsed.items.length > 0) setShopItems(parsed.items)
        if (Array.isArray(parsed?.trades) && parsed.trades.length > 0) setTrades(parsed.trades)
      } else {
        setActionStatus(result?.error ?? 'Action failed.')
      }
    } catch {
      setActionStatus('Network error.')
    } finally {
      setActionLoading(false)
      setActiveAgentId(null)
      setTimeout(() => setActionStatus(''), 4000)
    }
  }

  const handleDataFromChat = useCallback((data: any) => {
    if (Array.isArray(data?.items) && data.items.length > 0) setShopItems(data.items)
    if (Array.isArray(data?.trades) && data.trades.length > 0) setTrades(data.trades)
  }, [])

  return (
    <div className="flex gap-4 h-[calc(100vh-80px)]">
      {/* Left: Category Filter */}
      <div className="w-48 shrink-0 bg-card border border-border rounded-lg p-3 space-y-3 overflow-y-auto">
        <h3 className="text-sm font-sans font-semibold text-muted-foreground uppercase tracking-wider">Categories</h3>
        <button onClick={() => setSelectedCategory(null)} className={`w-full text-left px-3 py-2 rounded text-sm font-sans transition-colors ${!selectedCategory ? 'bg-accent text-accent-foreground' : 'text-foreground hover:bg-secondary'}`}>
          All Items
        </button>
        {categories.map(cat => (
          <button key={cat} onClick={() => setSelectedCategory(cat === selectedCategory ? null : cat)} className={`w-full text-left px-3 py-2 rounded text-sm font-sans transition-colors ${selectedCategory === cat ? 'bg-accent text-accent-foreground' : 'text-foreground hover:bg-secondary'}`}>
            {cat}
          </button>
        ))}
        <Separator className="bg-border" />
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search..." className="pl-8 text-xs bg-input border-border" />
        </div>
      </div>

      {/* Center: Items & Trades */}
      <div className="flex-1 overflow-y-auto space-y-4 min-w-0">
        {actionStatus && (
          <div className="bg-green-900/20 border border-green-700/30 rounded-lg px-4 py-2 text-sm text-green-400 flex items-center gap-2">
            <Check className="h-4 w-4" />
            {actionStatus}
          </div>
        )}

        {/* Item Grid */}
        <div>
          <h3 className="font-serif text-lg font-semibold mb-3">Shop Items</h3>
          {filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredItems.map((item, i) => (
                <div key={i} className="bg-card border border-border rounded-lg p-3 space-y-2 hover:border-accent/50 transition-colors">
                  <div className="flex items-start justify-between">
                    <h4 className="text-sm font-sans font-semibold">{item?.name ?? 'Unknown'}</h4>
                    <Badge variant="outline" className={`text-[10px] ${getRarityClasses(item?.rarity ?? '')}`}>{item?.rarity ?? 'Common'}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{item?.description ?? ''}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-base font-bold text-accent-foreground">{item?.price ?? 0} <span className="text-xs text-muted-foreground">coins</span></span>
                    <Button size="sm" className="h-7 text-xs bg-accent text-accent-foreground hover:bg-accent/80" disabled={actionLoading} onClick={() => handleShopAction(`Buy ${item?.name ?? 'item'}`)}>
                      {actionLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Buy'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p>No items found. Try adjusting filters or ask the agent.</p>
            </div>
          )}
        </div>

        <Separator className="bg-border" />

        {/* Trade Listings */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif text-lg font-semibold">Active Trades</h3>
            <Button size="sm" variant="outline" className="text-xs border-border" onClick={() => setTradeFormOpen(!tradeFormOpen)}>
              {tradeFormOpen ? <ChevronUp className="h-3 w-3 mr-1" /> : <ChevronDown className="h-3 w-3 mr-1" />}
              Post Trade
            </Button>
          </div>

          {tradeFormOpen && (
            <div className="bg-secondary/40 border border-border rounded-lg p-3 mb-3 space-y-2">
              <Input value={tradeOffering} onChange={e => setTradeOffering(e.target.value)} placeholder="Item you're offering" className="text-sm bg-input border-border" />
              <Input value={tradeWanting} onChange={e => setTradeWanting(e.target.value)} placeholder="Item you want" className="text-sm bg-input border-border" />
              <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/80 text-xs" disabled={actionLoading || !tradeOffering.trim() || !tradeWanting.trim()} onClick={() => { handleShopAction(`Post trade: offering ${tradeOffering} for ${tradeWanting}`); setTradeOffering(''); setTradeWanting(''); setTradeFormOpen(false) }}>
                {actionLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null} Submit Trade
              </Button>
            </div>
          )}

          {trades.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm font-sans">
                <thead>
                  <tr className="text-xs text-muted-foreground uppercase tracking-wider border-b border-border">
                    <th className="text-left pb-2 pl-2">Player</th>
                    <th className="text-left pb-2">Offering</th>
                    <th className="text-left pb-2">Wants</th>
                    <th className="text-center pb-2">Status</th>
                    <th className="text-right pb-2 pr-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((trade, i) => (
                    <tr key={i} className="border-b border-border/30 hover:bg-secondary/30">
                      <td className="py-2 pl-2">{trade?.offering_player ?? 'Unknown'}</td>
                      <td className="py-2">{trade?.item_offered ?? '?'}</td>
                      <td className="py-2">{trade?.item_wanted ?? '?'}</td>
                      <td className="py-2 text-center"><Badge variant="outline" className={`text-[10px] ${getStatusClasses(trade?.status ?? '')}`}>{trade?.status ?? 'Unknown'}</Badge></td>
                      <td className="py-2 text-right pr-2">
                        {(trade?.status ?? '').toLowerCase() === 'open' && (
                          <Button size="sm" variant="outline" className="h-6 text-[10px] border-border" disabled={actionLoading} onClick={() => handleShopAction(`Accept trade ${trade?.id ?? ''}`)}>
                            Accept
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No trades posted yet.</p>
          )}
        </div>
      </div>

      {/* Right: Chat */}
      <div className="w-80 shrink-0 hidden xl:flex">
        <ChatPanel agentId={SHOP_TRADE_AGENT_ID} placeholder="Ask about items or trades..." onDataReceived={handleDataFromChat} activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
      </div>
    </div>
  )
}

// --- Leaderboard & Stats Screen ---
function LeaderboardScreen({
  sampleData,
  activeAgentId,
  setActiveAgentId,
}: {
  sampleData: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(sampleData ? MOCK_LEADERBOARD : [])
  const [personalStats, setPersonalStats] = useState<PersonalStats | null>(sampleData ? MOCK_PERSONAL_STATS : null)
  const [comparison, setComparison] = useState<{ player1: ComparisonPlayer; player2: ComparisonPlayer } | null>(null)
  const [sortKey, setSortKey] = useState<string>('rank')
  const [sortAsc, setSortAsc] = useState(true)
  const [activeTab, setActiveTab] = useState('overall')

  useEffect(() => {
    if (sampleData) {
      setLeaderboard(MOCK_LEADERBOARD)
      setPersonalStats(MOCK_PERSONAL_STATS)
    }
  }, [sampleData])

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc)
    } else {
      setSortKey(key)
      setSortAsc(key === 'rank')
    }
  }

  const sortedLeaderboard = [...leaderboard].sort((a: any, b: any) => {
    const valA = a?.[sortKey] ?? 0
    const valB = b?.[sortKey] ?? 0
    return sortAsc ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1)
  })

  const handleDataFromChat = useCallback((data: any) => {
    if (Array.isArray(data?.leaderboard) && data.leaderboard.length > 0) setLeaderboard(data.leaderboard)
    if (data?.personal_stats && typeof data.personal_stats === 'object') setPersonalStats(data.personal_stats)
    if (data?.comparison && typeof data.comparison === 'object') setComparison(data.comparison)
  }, [])

  const statCards = personalStats
    ? [
        { label: 'Total Kills', value: personalStats.total_kills ?? 0, icon: Crosshair },
        { label: 'Total Deaths', value: personalStats.total_deaths ?? 0, icon: Heart },
        { label: 'K/D Ratio', value: (personalStats.kd_ratio ?? 0).toFixed(2), icon: Target },
        { label: 'Highest Streak', value: personalStats.highest_streak ?? 0, icon: Flame },
        { label: 'Current Elo', value: personalStats.current_elo ?? 0, icon: Star },
        { label: 'Games Played', value: personalStats.games_played ?? 0, icon: Gamepad2 },
      ]
    : []

  return (
    <div className="flex gap-4 h-[calc(100vh-80px)]">
      {/* Left: Leaderboard Table */}
      <div className="flex-1 overflow-y-auto min-w-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-secondary border border-border mb-3">
            <TabsTrigger value="overall" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">Overall</TabsTrigger>
            <TabsTrigger value="weekly" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">Weekly</TabsTrigger>
            <TabsTrigger value="kd" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">K/D</TabsTrigger>
            <TabsTrigger value="streak" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">Win Streak</TabsTrigger>
            <TabsTrigger value="elo" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">Elo</TabsTrigger>
          </TabsList>
          <TabsContent value={activeTab} className="mt-0">
            <div className="bg-card border border-border rounded-lg overflow-hidden">
              {sortedLeaderboard.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm font-sans">
                    <thead>
                      <tr className="text-xs text-muted-foreground uppercase tracking-wider bg-secondary/50">
                        {[
                          { key: 'rank', label: 'Rank' },
                          { key: 'player_name', label: 'Player' },
                          { key: 'kills', label: 'Kills' },
                          { key: 'deaths', label: 'Deaths' },
                          { key: 'kd_ratio', label: 'K/D' },
                          { key: 'elo', label: 'Elo' },
                          { key: 'win_streak', label: 'Streak' },
                        ].map(col => (
                          <th key={col.key} className={`py-2.5 px-3 cursor-pointer hover:text-foreground transition-colors ${col.key === 'player_name' ? 'text-left' : 'text-right'}`} onClick={() => handleSort(col.key)}>
                            <span className="flex items-center gap-1 justify-end">
                              {col.key === 'player_name' && <span className="mr-auto">{col.label}</span>}
                              {col.key !== 'player_name' && col.label}
                              {sortKey === col.key && (sortAsc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sortedLeaderboard.map((entry, i) => {
                        const rankNum = entry?.rank ?? (i + 1)
                        const isTop3 = rankNum <= 3
                        return (
                          <tr key={i} className={`border-t border-border/30 hover:bg-secondary/30 transition-colors ${isTop3 ? 'border-l-2 border-l-accent' : ''} ${i % 2 === 1 ? 'bg-muted/30' : ''}`}>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {isTop3 ? (
                                <span className="text-accent-foreground font-bold">#{rankNum}</span>
                              ) : (
                                <span>#{rankNum}</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-left font-medium">
                              {isTop3 && <Crown className="h-3 w-3 inline mr-1 text-amber-400" />}
                              {entry?.player_name ?? 'Unknown'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">{(entry?.kills ?? 0).toLocaleString()}</td>
                            <td className="py-2.5 px-3 text-right font-mono">{(entry?.deaths ?? 0).toLocaleString()}</td>
                            <td className="py-2.5 px-3 text-right font-mono">{(entry?.kd_ratio ?? 0).toFixed(2)}</td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold">{entry?.elo ?? 0}</td>
                            <td className="py-2.5 px-3 text-right font-mono">{entry?.win_streak ?? 0}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Trophy className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No leaderboard data. Enable sample data or query the Stats agent.</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Right: Stats + Chat */}
      <div className="w-96 shrink-0 hidden lg:flex flex-col gap-4 overflow-y-auto">
        {/* Personal Stats */}
        <div className="bg-card border border-border rounded-lg">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-serif text-base font-semibold">Your Stats</h3>
            <div className="flex items-center gap-1">
              {personalStats?.trend === 'up' && <ArrowUpRight className="h-4 w-4 text-green-400" />}
              {personalStats?.trend === 'down' && <ArrowDownRight className="h-4 w-4 text-red-400" />}
              {personalStats && <span className="text-xs text-muted-foreground font-sans">Rank #{personalStats?.rank ?? '--'}</span>}
            </div>
          </div>
          {statCards.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 p-3">
              {statCards.map((sc, i) => {
                const SIcon = sc.icon
                return (
                  <div key={i} className="bg-secondary/40 rounded-lg p-2.5 flex items-center gap-2.5">
                    <SIcon className="h-4 w-4 text-accent-foreground shrink-0" />
                    <div>
                      <p className="text-[10px] font-sans text-muted-foreground uppercase tracking-wider">{sc.label}</p>
                      <p className="text-base font-mono font-bold">{typeof sc.value === 'number' ? sc.value.toLocaleString() : sc.value}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="p-4 text-center text-sm text-muted-foreground">No stats yet.</div>
          )}
        </div>

        {/* Player Comparison */}
        {comparison?.player1 && comparison?.player2 && (
          <div className="bg-card border border-border rounded-lg p-3">
            <h3 className="font-serif text-sm font-semibold mb-2">Player Comparison</h3>
            <div className="grid grid-cols-3 gap-1 text-center text-xs font-sans">
              <div className="font-medium text-accent-foreground">{comparison.player1?.name ?? 'P1'}</div>
              <div className="text-muted-foreground">vs</div>
              <div className="font-medium text-accent-foreground">{comparison.player2?.name ?? 'P2'}</div>
            </div>
            {['kills', 'deaths', 'kd_ratio', 'elo', 'win_streak', 'games_played'].map(stat => {
              const v1 = (comparison.player1 as any)?.[stat] ?? 0
              const v2 = (comparison.player2 as any)?.[stat] ?? 0
              const max = Math.max(v1, v2, 1)
              return (
                <div key={stat} className="mt-2">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider text-center mb-0.5">{stat.replace('_', ' ')}</p>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-mono w-12 text-right">{typeof v1 === 'number' ? (stat === 'kd_ratio' ? v1.toFixed(2) : v1.toLocaleString()) : v1}</span>
                    <div className="flex-1 h-2 bg-secondary rounded overflow-hidden flex">
                      <div className="h-full bg-accent/80 rounded-l" style={{ width: `${(v1 / max) * 100}%` }} />
                    </div>
                    <div className="flex-1 h-2 bg-secondary rounded overflow-hidden flex justify-end">
                      <div className="h-full bg-blue-500/60 rounded-r" style={{ width: `${(v2 / max) * 100}%` }} />
                    </div>
                    <span className="text-xs font-mono w-12">{typeof v2 === 'number' ? (stat === 'kd_ratio' ? v2.toFixed(2) : v2.toLocaleString()) : v2}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Chat */}
        <div className="flex-1 min-h-[300px]">
          <ChatPanel agentId={STATS_LEADERBOARD_AGENT_ID} placeholder="Query your stats..." onDataReceived={handleDataFromChat} activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
        </div>
      </div>
    </div>
  )
}

// --- Game Info Screen ---
function GameInfoScreen({
  sampleData,
  activeAgentId,
  setActiveAgentId,
}: {
  sampleData: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [infoCards, setInfoCards] = useState<InfoCard[]>([])
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({ modes: true, kits: false, rules: false, maps: false, tips: false })
  const [ragDocs, setRagDocs] = useState<RAGDocument[]>([])
  const [ragLoading, setRagLoading] = useState(false)
  const [ragStatus, setRagStatus] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleDataFromChat = useCallback((data: any) => {
    if (Array.isArray(data?.info_cards) && data.info_cards.length > 0) {
      setInfoCards(prev => [...prev, ...data.info_cards])
    }
  }, [])

  const loadDocs = useCallback(async () => {
    setRagLoading(true)
    try {
      const res = await getDocuments(RAG_ID)
      if (res.success && Array.isArray(res.documents)) {
        setRagDocs(res.documents)
      }
    } catch {
      // ignore
    } finally {
      setRagLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDocs()
  }, [loadDocs])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setRagLoading(true)
    setRagStatus('')
    try {
      const result = await uploadAndTrainDocument(RAG_ID, file)
      if (result.success) {
        setRagStatus('Uploaded successfully')
        await loadDocs()
      } else {
        setRagStatus(result.error ?? 'Upload failed')
      }
    } catch {
      setRagStatus('Upload error')
    } finally {
      setRagLoading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setTimeout(() => setRagStatus(''), 4000)
    }
  }

  const handleDeleteDoc = async (fileName: string) => {
    setRagLoading(true)
    try {
      await deleteDocuments(RAG_ID, [fileName])
      await loadDocs()
    } catch {
      // ignore
    } finally {
      setRagLoading(false)
    }
  }

  const agentInfoCards = infoCards.filter(c => c && c.title)

  return (
    <div className="flex gap-4 h-[calc(100vh-80px)]">
      {/* Left: Content Sections */}
      <div className="flex-1 overflow-y-auto space-y-3 min-w-0 pr-1">
        {/* Game Modes */}
        <CollapsibleSection title="Game Modes" icon={<Gamepad2 className="h-4 w-4" />} expanded={expandedSections.modes ?? false} onToggle={() => toggleSection('modes')}>
          {sampleData ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MOCK_GAME_MODES.map((mode, i) => (
                <div key={i} className="bg-secondary/40 border border-border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-sm font-sans font-semibold">{mode.name}</h4>
                    <Badge variant="outline" className="text-[10px] border-border text-muted-foreground">{mode.players}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{mode.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Enable sample data or ask the Game Guide for mode info.</p>
          )}
          {agentInfoCards.filter(c => (c?.info_type ?? '').toLowerCase().includes('mode')).map((card, i) => (
            <div key={`agent-mode-${i}`} className="bg-accent/10 border border-accent/30 rounded-lg p-3 mt-2">
              <h4 className="text-sm font-sans font-semibold mb-1">{card.title}</h4>
              <div className="text-xs text-muted-foreground">{renderMarkdown(card?.content ?? '')}</div>
              {Array.isArray(card?.details) && card.details.length > 0 && (
                <ul className="mt-1 space-y-0.5">{card.details.map((d, j) => <li key={j} className="text-xs text-muted-foreground ml-3 list-disc">{d}</li>)}</ul>
              )}
            </div>
          ))}
        </CollapsibleSection>

        {/* Maps */}
        <CollapsibleSection title="Maps" icon={<Map className="h-4 w-4" />} expanded={expandedSections.maps ?? false} onToggle={() => toggleSection('maps')}>
          {sampleData ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MOCK_MAPS.map((m, i) => (
                <div key={i} className="bg-secondary/40 border border-border rounded-lg p-3">
                  <h4 className="text-sm font-sans font-semibold mb-1">{m.name}</h4>
                  <p className="text-xs text-muted-foreground">{m.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Enable sample data or ask the Game Guide about maps.</p>
          )}
          {agentInfoCards.filter(c => (c?.info_type ?? '').toLowerCase().includes('map')).map((card, i) => (
            <div key={`agent-map-${i}`} className="bg-accent/10 border border-accent/30 rounded-lg p-3 mt-2">
              <h4 className="text-sm font-sans font-semibold mb-1">{card.title}</h4>
              <div className="text-xs text-muted-foreground">{renderMarkdown(card?.content ?? '')}</div>
            </div>
          ))}
        </CollapsibleSection>

        {/* Kits */}
        <CollapsibleSection title="Kits" icon={<Shield className="h-4 w-4" />} expanded={expandedSections.kits ?? false} onToggle={() => toggleSection('kits')}>
          {sampleData ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MOCK_KITS.map((kit, i) => (
                <div key={i} className="bg-secondary/40 border border-border rounded-lg p-3">
                  <h4 className="text-sm font-sans font-semibold mb-1">{kit.name} Kit</h4>
                  <div className="flex flex-wrap gap-1 mb-1.5">
                    {kit.items.map((item, j) => (
                      <Badge key={j} variant="outline" className="text-[10px] border-border text-muted-foreground">{item}</Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">{kit.strategy}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Enable sample data or ask the Game Guide about kits.</p>
          )}
          {agentInfoCards.filter(c => (c?.info_type ?? '').toLowerCase().includes('kit')).map((card, i) => (
            <div key={`agent-kit-${i}`} className="bg-accent/10 border border-accent/30 rounded-lg p-3 mt-2">
              <h4 className="text-sm font-sans font-semibold mb-1">{card.title}</h4>
              <div className="text-xs text-muted-foreground">{renderMarkdown(card?.content ?? '')}</div>
            </div>
          ))}
        </CollapsibleSection>

        {/* Rules & Commands */}
        <CollapsibleSection title="Rules & Commands" icon={<BookOpen className="h-4 w-4" />} expanded={expandedSections.rules ?? false} onToggle={() => toggleSection('rules')}>
          {sampleData ? (
            <ol className="space-y-1.5 list-decimal list-inside">
              {MOCK_RULES.map((rule, i) => (
                <li key={i} className="text-sm text-foreground/90">{rule}</li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">Enable sample data or ask the Game Guide about rules.</p>
          )}
          {agentInfoCards.filter(c => (c?.info_type ?? '').toLowerCase().includes('rule') || (c?.info_type ?? '').toLowerCase().includes('command')).map((card, i) => (
            <div key={`agent-rule-${i}`} className="bg-accent/10 border border-accent/30 rounded-lg p-3 mt-2">
              <h4 className="text-sm font-sans font-semibold mb-1">{card.title}</h4>
              <div className="text-xs text-muted-foreground">{renderMarkdown(card?.content ?? '')}</div>
            </div>
          ))}
        </CollapsibleSection>

        {/* PvP Tips */}
        <CollapsibleSection title="PvP Tips" icon={<Zap className="h-4 w-4" />} expanded={expandedSections.tips ?? false} onToggle={() => toggleSection('tips')}>
          {sampleData ? (
            <div className="space-y-2">
              <div className="bg-secondary/40 border border-border rounded-lg p-3">
                <h4 className="text-sm font-sans font-semibold mb-1">Strafing</h4>
                <p className="text-xs text-muted-foreground">Move left and right unpredictably to make yourself harder to hit. Combine with sprint-resetting for maximum damage.</p>
              </div>
              <div className="bg-secondary/40 border border-border rounded-lg p-3">
                <h4 className="text-sm font-sans font-semibold mb-1">W-Tapping</h4>
                <p className="text-xs text-muted-foreground">Release and re-press W between hits to reset your sprint, dealing more knockback and keeping the combo going.</p>
              </div>
              <div className="bg-secondary/40 border border-border rounded-lg p-3">
                <h4 className="text-sm font-sans font-semibold mb-1">Block Hitting</h4>
                <p className="text-xs text-muted-foreground">Use your shield between sword swings to reduce incoming damage while maintaining offensive pressure.</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Enable sample data or ask the Game Guide for PvP tips.</p>
          )}
          {agentInfoCards.filter(c => (c?.info_type ?? '').toLowerCase().includes('tip') || (c?.info_type ?? '').toLowerCase().includes('pvp')).map((card, i) => (
            <div key={`agent-tip-${i}`} className="bg-accent/10 border border-accent/30 rounded-lg p-3 mt-2">
              <h4 className="text-sm font-sans font-semibold mb-1">{card.title}</h4>
              <div className="text-xs text-muted-foreground">{renderMarkdown(card?.content ?? '')}</div>
              {Array.isArray(card?.details) && card.details.length > 0 && (
                <ul className="mt-1 space-y-0.5">{card.details.map((d, j) => <li key={j} className="text-xs text-muted-foreground ml-3 list-disc">{d}</li>)}</ul>
              )}
            </div>
          ))}
        </CollapsibleSection>

        {/* Generic agent info cards that don't match any section */}
        {agentInfoCards.filter(c => {
          const t = (c?.info_type ?? '').toLowerCase()
          return !t.includes('mode') && !t.includes('map') && !t.includes('kit') && !t.includes('rule') && !t.includes('command') && !t.includes('tip') && !t.includes('pvp')
        }).length > 0 && (
          <div className="bg-card border border-border rounded-lg p-4 space-y-2">
            <h3 className="font-serif text-base font-semibold">Additional Info</h3>
            {agentInfoCards.filter(c => {
              const t = (c?.info_type ?? '').toLowerCase()
              return !t.includes('mode') && !t.includes('map') && !t.includes('kit') && !t.includes('rule') && !t.includes('command') && !t.includes('tip') && !t.includes('pvp')
            }).map((card, i) => (
              <div key={`agent-other-${i}`} className="bg-accent/10 border border-accent/30 rounded-lg p-3">
                <h4 className="text-sm font-sans font-semibold mb-1">{card.title}</h4>
                <div className="text-xs text-muted-foreground">{renderMarkdown(card?.content ?? '')}</div>
                {Array.isArray(card?.details) && card.details.length > 0 && (
                  <ul className="mt-1 space-y-0.5">{card.details.map((d, j) => <li key={j} className="text-xs text-muted-foreground ml-3 list-disc">{d}</li>)}</ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right: Chat + KB */}
      <div className="w-96 shrink-0 hidden lg:flex flex-col gap-3 overflow-hidden">
        {/* Knowledge Base */}
        <div className="bg-card border border-border rounded-lg p-3 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-sans font-semibold">Manage Knowledge Base</h3>
            <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={loadDocs} disabled={ragLoading}>
              <RefreshCw className={`h-3 w-3 ${ragLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleFileUpload} />
          <Button size="sm" variant="outline" className="w-full text-xs border-border mb-2" onClick={() => fileInputRef.current?.click()} disabled={ragLoading}>
            {ragLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Upload className="h-3 w-3 mr-1" />}
            Upload Document (PDF, DOCX, TXT)
          </Button>
          {ragStatus && (
            <p className={`text-xs mb-2 ${ragStatus.includes('success') || ragStatus.includes('Success') ? 'text-green-400' : 'text-red-400'}`}>{ragStatus}</p>
          )}
          {ragDocs.length > 0 && (
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {ragDocs.map((doc, i) => (
                <div key={i} className="flex items-center justify-between bg-secondary/40 rounded px-2 py-1 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <FileText className="h-3 w-3 text-muted-foreground shrink-0" />
                    <span className="truncate">{doc?.fileName ?? 'Unknown'}</span>
                  </div>
                  <Button size="sm" variant="ghost" className="h-5 w-5 p-0 shrink-0" onClick={() => handleDeleteDoc(doc?.fileName ?? '')}>
                    <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chat */}
        <div className="flex-1 min-h-0">
          <ChatPanel agentId={GAME_GUIDE_AGENT_ID} placeholder="Ask about game modes..." onDataReceived={handleDataFromChat} activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
        </div>
      </div>
    </div>
  )
}

// --- Collapsible Section Helper ---
function CollapsibleSection({
  title,
  icon,
  expanded,
  onToggle,
  children,
}: {
  title: string
  icon: React.ReactNode
  expanded: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <button className="w-full flex items-center gap-2 px-4 py-3 hover:bg-secondary/30 transition-colors" onClick={onToggle}>
        <span className="text-accent-foreground">{icon}</span>
        <h3 className="font-serif text-base font-semibold flex-1 text-left">{title}</h3>
        {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>
      {expanded && (
        <div className="px-4 pb-4">
          {children}
        </div>
      )}
    </div>
  )
}

// --- Agent Info Panel ---
function AgentInfoPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: SHOP_TRADE_AGENT_ID, name: 'Shop & Trade Assistant', purpose: 'Browse items, manage trades', icon: ShoppingCart },
    { id: STATS_LEADERBOARD_AGENT_ID, name: 'Stats & Leaderboard', purpose: 'Rankings and player stats', icon: BarChart3 },
    { id: GAME_GUIDE_AGENT_ID, name: 'Game Guide', purpose: 'Game info and PvP tips', icon: BookOpen },
  ]

  return (
    <div className="bg-card border border-border rounded-lg p-3">
      <h3 className="text-xs font-sans font-semibold text-muted-foreground uppercase tracking-wider mb-2">Agents</h3>
      <div className="space-y-1.5">
        {agents.map(agent => {
          const AIcon = agent.icon
          const isActive = activeAgentId === agent.id
          return (
            <div key={agent.id} className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs transition-colors ${isActive ? 'bg-accent/20 border border-accent/30' : 'bg-transparent'}`}>
              <div className="relative">
                <AIcon className="h-3.5 w-3.5 text-muted-foreground" />
                {isActive && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-green-400 animate-pulse" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{agent.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
              </div>
              <div className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-green-400' : 'bg-muted-foreground/30'}`} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

// --- Nav items ---
const NAV_ITEMS: { key: PageType; label: string; icon: React.ComponentType<any> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { key: 'shop', label: 'Shop & Trading', icon: ShoppingCart },
  { key: 'leaderboard', label: 'Leaderboards & Stats', icon: Trophy },
  { key: 'gameinfo', label: 'Game Info', icon: BookOpen },
]

const PAGE_TITLES: Record<PageType, string> = {
  dashboard: 'Dashboard',
  shop: 'Shop & Trading',
  leaderboard: 'Leaderboards & Stats',
  gameinfo: 'Game Info',
}

// --- Main Page ---
export default function Page() {
  const [activePage, setActivePage] = useState<PageType>('dashboard')
  const [sampleData, setSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <aside className={`${sidebarOpen ? 'w-[260px]' : 'w-0'} shrink-0 bg-card border-r border-border flex flex-col transition-all duration-300 overflow-hidden`}>
          {/* Logo */}
          <div className="px-5 py-5 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-accent/20">
                <Sword className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <h1 className="font-serif text-lg font-bold leading-tight">MC Bedrock PvP</h1>
                <p className="text-[10px] font-sans text-muted-foreground uppercase tracking-widest">Server Companion</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            {NAV_ITEMS.map(item => {
              const NIcon = item.icon
              const isActive = activePage === item.key
              return (
                <button key={item.key} onClick={() => setActivePage(item.key)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-sans transition-all ${isActive ? 'bg-accent text-accent-foreground font-medium' : 'text-foreground/70 hover:bg-secondary hover:text-foreground'}`}>
                  <NIcon className="h-4 w-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>

          {/* Agent Info */}
          <div className="px-3 pb-3">
            <AgentInfoPanel activeAgentId={activeAgentId} />
          </div>

          {/* Player Badge */}
          <div className="px-3 pb-4">
            <div className="bg-secondary/50 border border-border rounded-lg p-3 flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-accent/20 flex items-center justify-center">
                <User className="h-4 w-4 text-accent-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-sans font-medium truncate">Player_One</p>
                <div className="flex items-center gap-1">
                  <Crown className="h-3 w-3 text-amber-400" />
                  <span className="text-[10px] font-sans text-muted-foreground">Rank #42</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Header */}
          <header className="shrink-0 h-14 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-5">
            <div className="flex items-center gap-3">
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0 lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
                <Sword className="h-4 w-4" />
              </Button>
              <h2 className="font-serif text-xl font-bold">{PAGE_TITLES[activePage]}</h2>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs font-sans text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch id="sample-toggle" checked={sampleData} onCheckedChange={setSampleData} className="data-[state=checked]:bg-accent" />
            </div>
          </header>

          {/* Page Content */}
          <div className="flex-1 overflow-y-auto p-5">
            {activePage === 'dashboard' && (
              <DashboardScreen setActivePage={setActivePage} sampleData={sampleData} activeAgentId={activeAgentId} />
            )}
            {activePage === 'shop' && (
              <ShopScreen sampleData={sampleData} activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
            )}
            {activePage === 'leaderboard' && (
              <LeaderboardScreen sampleData={sampleData} activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
            )}
            {activePage === 'gameinfo' && (
              <GameInfoScreen sampleData={sampleData} activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
