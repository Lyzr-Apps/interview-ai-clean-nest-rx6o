'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import {
  FiUser, FiLock, FiMail, FiArrowRight, FiArrowLeft, FiHome, FiFileText, FiMic, FiVideo,
  FiCheckCircle, FiAlertCircle, FiPlay, FiCalendar, FiClock, FiUsers,
  FiStar, FiLogOut, FiChevronRight, FiBarChart2,
  FiCheck, FiX, FiUpload, FiTarget
} from 'react-icons/fi'
import {
  HiOutlineSparkles, HiOutlineClipboardList, HiOutlineUserGroup,
  HiOutlineCog
} from 'react-icons/hi'
import InterviewRoom from './sections/InterviewRoom'
import ResumeSection from './sections/ResumeSection'
import EvaluationSection from './sections/EvaluationSection'

// ============================================================
// TYPES
// ============================================================
type AppScreen =
  | 'auth'
  | 'candidate-dashboard'
  | 'resume-upload'
  | 'instructions'
  | 'device-setup'
  | 'interview-room'
  | 'thank-you'
  | 'mock-dashboard'
  | 'recruiter-dashboard'
  | 'interview-review'

type UserRole = 'candidate' | 'recruiter'

interface TranscriptEntry {
  role: string
  text: string
}

interface ResumeAnalysis {
  candidate_profile?: {
    name?: string
    email?: string
    summary?: string
    total_experience_years?: number
    technical_skills?: string[]
    soft_skills?: string[]
    education?: { degree: string; institution: string; year: string }[]
    work_experience?: { title: string; company: string; duration: string; highlights: string[] }[]
    certifications?: string[]
  }
  question_bank?: { question: string; category: string; difficulty: string; related_resume_section: string }[]
  analysis_summary?: string
}

interface EvalData {
  overall_score?: number
  recommendation?: string
  executive_summary?: string
  dimension_scores?: { dimension: string; score: number; feedback: string }[]
  red_flags?: { moment: string; timestamp: string; severity: string }[]
  noteworthy_moments?: { moment: string; timestamp: string; impact: string }[]
  strengths?: string[]
  improvement_areas?: string[]
}

interface MockSession {
  id: string
  date: string
  score: number
  status: string
}

interface CandidateEntry {
  id: string
  name: string
  role: string
  status: string
  date: string
  score?: number
}

// ============================================================
// CONSTANTS
// ============================================================
const EVALUATOR_AGENT_ID = '69a19dcf78bb4ecc77c12e2e'

const SAMPLE_MOCK_SESSIONS: MockSession[] = [
  { id: 'm1', date: '2026-02-25', score: 7.5, status: 'Completed' },
  { id: 'm2', date: '2026-02-20', score: 6.8, status: 'Completed' },
  { id: 'm3', date: '2026-02-15', score: 8.2, status: 'Completed' },
]

const SAMPLE_CANDIDATES: CandidateEntry[] = [
  { id: 'c1', name: 'Sarah Chen', role: 'Senior Frontend Engineer', status: 'Scheduled', date: '2026-02-28' },
  { id: 'c2', name: 'Marcus Johnson', role: 'Full Stack Developer', status: 'Completed', date: '2026-02-26', score: 8.1 },
  { id: 'c3', name: 'Priya Patel', role: 'ML Engineer', status: 'Pending Review', date: '2026-02-24', score: 7.4 },
  { id: 'c4', name: 'Alex Rivera', role: 'DevOps Engineer', status: 'Scheduled', date: '2026-03-01' },
  { id: 'c5', name: 'Lisa Wang', role: 'Backend Developer', status: 'Completed', date: '2026-02-22', score: 9.0 },
]

const SAMPLE_EVAL: EvalData = {
  overall_score: 7.8,
  recommendation: 'Hire',
  executive_summary: 'The candidate demonstrated strong technical knowledge in frontend development with React and TypeScript. Communication was clear and structured. Some hesitation was noted when discussing system design at scale, but overall performance was above the hiring bar.',
  dimension_scores: [
    { dimension: 'Technical Knowledge', score: 8, feedback: 'Solid understanding of React, TypeScript, and modern frontend patterns.' },
    { dimension: 'Problem Solving', score: 7, feedback: 'Good approach to breaking down problems, but could improve on edge case analysis.' },
    { dimension: 'Communication', score: 8, feedback: 'Clear, structured responses. Good use of examples.' },
    { dimension: 'System Design', score: 6, feedback: 'Basic understanding shown, but lacked depth on scalability.' },
    { dimension: 'Cultural Fit', score: 9, feedback: 'Strong alignment with team values and collaboration style.' },
  ],
  red_flags: [
    { moment: 'Struggled to explain caching strategies', timestamp: '12:45', severity: 'Medium' },
  ],
  noteworthy_moments: [
    { moment: 'Excellent explanation of React concurrent features', timestamp: '05:30', impact: 'Positive' },
    { moment: 'Shared a relevant project example unprompted', timestamp: '18:20', impact: 'Positive' },
  ],
  strengths: ['Strong React and TypeScript expertise', 'Clear communication style', 'Good cultural alignment', 'Proactive problem solver'],
  improvement_areas: ['System design depth', 'Caching and distributed systems knowledge', 'Edge case analysis'],
}

// ============================================================
// ERROR BOUNDARY
// ============================================================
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
            <button onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// HELPER: RENDER MARKDOWN
// ============================================================
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ============================================================
// STATUS BADGE HELPER
// ============================================================
function StatusBadge({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase()
  let cls = 'bg-gray-100 text-gray-600 border-gray-200'
  if (s === 'scheduled') cls = 'bg-blue-100 text-blue-700 border-blue-200'
  else if (s === 'completed') cls = 'bg-green-100 text-green-700 border-green-200'
  else if (s.includes('pending') || s.includes('review')) cls = 'bg-amber-100 text-amber-700 border-amber-200'
  else if (s === 'in progress') cls = 'bg-indigo-100 text-indigo-700 border-indigo-200'
  return <Badge className={`text-xs border ${cls}`}>{status}</Badge>
}

// ============================================================
// AUTH PAGE
// ============================================================
function AuthPage({ onLogin }: { onLogin: (role: UserRole, name: string) => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [role, setRole] = useState<UserRole>('candidate')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const displayName = name || email.split('@')[0] || 'User'
    onLogin(role, displayName)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'linear-gradient(135deg, hsl(210 20% 97%) 0%, hsl(220 25% 95%) 35%, hsl(200 20% 96%) 70%, hsl(230 15% 97%) 100%)' }}>
      <Card className="w-full max-w-md backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-xl">
        <CardHeader className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mx-auto mb-2 shadow-lg shadow-blue-500/20">
            <HiOutlineSparkles className="w-6 h-6 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">InterviewAI</CardTitle>
          <CardDescription>{mode === 'login' ? 'Sign in to your account' : 'Create a new account'}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <Tabs value={role} onValueChange={(v) => setRole(v as UserRole)}>
              <TabsList className="w-full bg-secondary/50">
                <TabsTrigger value="candidate" className="flex-1 gap-1.5"><FiUser className="w-3.5 h-3.5" />Candidate</TabsTrigger>
                <TabsTrigger value="recruiter" className="flex-1 gap-1.5"><HiOutlineUserGroup className="w-3.5 h-3.5" />Recruiter</TabsTrigger>
              </TabsList>
            </Tabs>

            {mode === 'signup' && (
              <div className="space-y-1.5">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="name" placeholder="John Smith" className="pl-9" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input id="email" type="email" placeholder="you@example.com" className="pl-9" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input id="password" type="password" placeholder="Enter password" className="pl-9" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>

            <Button type="submit" className="w-full">
              {mode === 'login' ? 'Sign In' : 'Create Account'}
              <FiArrowRight className="ml-2 w-4 h-4" />
            </Button>

            <div className="text-center">
              <button type="button" className="text-sm text-muted-foreground hover:text-foreground transition-colors" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
                {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// SIDEBAR
// ============================================================
function AppSidebar({ role, currentScreen, onNavigate, userName }: {
  role: UserRole
  currentScreen: AppScreen
  onNavigate: (screen: AppScreen) => void
  userName: string
}) {
  const candidateNav = [
    { id: 'candidate-dashboard' as AppScreen, label: 'Dashboard', icon: FiHome },
    { id: 'resume-upload' as AppScreen, label: 'Resume', icon: FiFileText },
    { id: 'mock-dashboard' as AppScreen, label: 'Mock Interviews', icon: FiPlay },
  ]

  const recruiterNav = [
    { id: 'recruiter-dashboard' as AppScreen, label: 'Pipeline', icon: FiUsers },
    { id: 'interview-review' as AppScreen, label: 'Review', icon: FiBarChart2 },
  ]

  const navItems = role === 'candidate' ? candidateNav : recruiterNav

  return (
    <div className="w-64 h-full flex flex-col bg-card/50 backdrop-blur-[16px] border-r border-border/50 flex-shrink-0">
      <div className="p-6 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20">
          <HiOutlineSparkles className="w-5 h-5 text-white" />
        </div>
        <span className="font-bold text-lg tracking-tight">InterviewAI</span>
      </div>

      <Separator />

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentScreen === item.id
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all',
                isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
            {userName ? userName.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{userName || 'User'}</p>
            <p className="text-xs text-muted-foreground capitalize">{role}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// TOP NAV
// ============================================================
function TopNav({ role, userName, showSample, onToggleSample, onLogout }: {
  role: UserRole
  userName: string
  showSample: boolean
  onToggleSample: () => void
  onLogout: () => void
}) {
  return (
    <div className="h-16 border-b border-border/50 bg-card/50 backdrop-blur-[16px] flex items-center justify-between px-6 flex-shrink-0">
      <div className="flex items-center gap-3">
        <Badge variant="outline" className="capitalize text-xs">{role}</Badge>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
          <Switch id="sample-toggle" checked={showSample} onCheckedChange={onToggleSample} />
        </div>
        <Separator orientation="vertical" className="h-6" />
        <button onClick={onLogout} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <FiLogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </div>
  )
}

// ============================================================
// CANDIDATE DASHBOARD
// ============================================================
function CandidateDashboard({ onNavigate, showSample, userName }: {
  onNavigate: (screen: AppScreen) => void
  showSample: boolean
  userName: string
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Welcome back, {userName || 'there'}</h1>
        <p className="text-muted-foreground">Prepare for your next interview and track your progress.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => onNavigate('resume-upload')}>
          <CardContent className="pt-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <FiUpload className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold">Upload Resume</h3>
              <p className="text-xs text-muted-foreground mt-1">Get AI-powered analysis</p>
            </div>
          </CardContent>
        </Card>

        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => onNavigate('instructions')}>
          <CardContent className="pt-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <FiPlay className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-semibold">Start Interview</h3>
              <p className="text-xs text-muted-foreground mt-1">Begin your AI interview</p>
            </div>
          </CardContent>
        </Card>

        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => onNavigate('mock-dashboard')}>
          <CardContent className="pt-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <FiTarget className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold">Mock Practice</h3>
              <p className="text-xs text-muted-foreground mt-1">Practice with past sessions</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FiCalendar className="w-4 h-4" />Upcoming Interviews</CardTitle>
          </CardHeader>
          <CardContent>
            {showSample ? (
              <div className="space-y-3">
                <div className="border rounded-xl p-4 space-y-2 hover:bg-secondary/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-sm">Frontend Engineer Interview</h4>
                    <StatusBadge status="Scheduled" />
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><FiCalendar className="w-3 h-3" />Feb 28, 2026</span>
                    <span className="flex items-center gap-1"><FiClock className="w-3 h-3" />30 min</span>
                  </div>
                  <Button size="sm" className="w-full mt-2" onClick={() => onNavigate('instructions')}>
                    Join Interview <FiArrowRight className="ml-1 w-3 h-3" />
                  </Button>
                </div>
                <div className="border rounded-xl p-4 space-y-2 hover:bg-secondary/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-sm">System Design Round</h4>
                    <StatusBadge status="Scheduled" />
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><FiCalendar className="w-3 h-3" />Mar 3, 2026</span>
                    <span className="flex items-center gap-1"><FiClock className="w-3 h-3" />45 min</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <FiCalendar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No upcoming interviews</p>
                <p className="text-xs text-muted-foreground mt-1">Start a new interview session to get going</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FiBarChart2 className="w-4 h-4" />Mock Interview History</CardTitle>
          </CardHeader>
          <CardContent>
            {showSample ? (
              <div className="space-y-3">
                {SAMPLE_MOCK_SESSIONS.map((s) => (
                  <div key={s.id} className="border rounded-xl p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors">
                    <div>
                      <p className="text-sm font-medium">Mock Session</p>
                      <p className="text-xs text-muted-foreground">{s.date}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className={cn('text-lg font-bold', s.score >= 8 ? 'text-green-600' : s.score >= 6 ? 'text-amber-600' : 'text-red-600')}>
                        {s.score}
                      </div>
                      <StatusBadge status={s.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FiBarChart2 className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No mock sessions yet</p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => onNavigate('mock-dashboard')}>
                  Start Practicing
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ============================================================
// INSTRUCTIONS PAGE
// ============================================================
function InstructionsPage({ onContinue, onBack }: { onContinue: () => void; onBack: () => void }) {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <FiArrowLeft className="w-4 h-4" />Back to Dashboard
      </button>

      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="secondary" className="text-xs">Step 1 of 3</Badge>
          </div>
          <CardTitle className="text-xl">Interview Instructions</CardTitle>
          <CardDescription>Please review the following before your AI interview session</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <FiClock className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <h4 className="font-medium text-sm">Duration</h4>
                <p className="text-sm text-muted-foreground">The interview will last approximately 30 minutes. A timer will be shown on screen.</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <FiMic className="w-4 h-4 text-indigo-600" />
              </div>
              <div>
                <h4 className="font-medium text-sm">Voice Interaction</h4>
                <p className="text-sm text-muted-foreground">You will speak directly with the AI interviewer. Make sure your microphone is working properly.</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <FiVideo className="w-4 h-4 text-purple-600" />
              </div>
              <div>
                <h4 className="font-medium text-sm">Camera</h4>
                <p className="text-sm text-muted-foreground">Your camera will be active during the interview for a realistic experience. You can turn it off if preferred.</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <FiCheckCircle className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <h4 className="font-medium text-sm">After the Interview</h4>
                <p className="text-sm text-muted-foreground">You will receive an AI-powered evaluation with scores, feedback, and improvement suggestions.</p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <HiOutlineClipboardList className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-sm text-blue-800">Quick Tips</h4>
                <ul className="text-sm text-blue-700 mt-1 space-y-1">
                  <li className="flex items-start gap-2"><span className="w-1 h-1 rounded-full bg-blue-400 mt-2 flex-shrink-0" />Find a quiet, well-lit environment</li>
                  <li className="flex items-start gap-2"><span className="w-1 h-1 rounded-full bg-blue-400 mt-2 flex-shrink-0" />Speak clearly and at a moderate pace</li>
                  <li className="flex items-start gap-2"><span className="w-1 h-1 rounded-full bg-blue-400 mt-2 flex-shrink-0" />Take a moment to think before answering</li>
                  <li className="flex items-start gap-2"><span className="w-1 h-1 rounded-full bg-blue-400 mt-2 flex-shrink-0" />Use the STAR method for behavioral questions</li>
                </ul>
              </div>
            </div>
          </div>

          <Button className="w-full" onClick={onContinue}>
            Continue to Device Setup <FiArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// DEVICE SETUP
// ============================================================
function DeviceSetup({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  const [cameraOk, setCameraOk] = useState(false)
  const [micOk, setMicOk] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const [checking, setChecking] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const videoPreviewRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const animRef = useRef<number | null>(null)

  useEffect(() => {
    let audioCtx: AudioContext | null = null

    const checkDevices = async () => {
      setChecking(true)
      setErrorMsg('')
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
        streamRef.current = stream

        if (videoPreviewRef.current) {
          videoPreviewRef.current.srcObject = stream
        }
        setCameraOk(true)

        audioCtx = new AudioContext()
        const src = audioCtx.createMediaStreamSource(stream)
        const analyser = audioCtx.createAnalyser()
        analyser.fftSize = 256
        src.connect(analyser)
        const dataArr = new Uint8Array(analyser.frequencyBinCount)

        const check = () => {
          analyser.getByteFrequencyData(dataArr)
          const avg = dataArr.reduce((a, b) => a + b, 0) / dataArr.length
          setMicLevel(Math.min(100, avg * 2))
          animRef.current = requestAnimationFrame(check)
        }
        check()
        setMicOk(true)
      } catch {
        setErrorMsg('Could not access camera or microphone. Please grant permissions and try again.')
      } finally {
        setChecking(false)
      }
    }

    checkDevices()

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
      }
      if (animRef.current) {
        cancelAnimationFrame(animRef.current)
      }
      if (audioCtx) {
        audioCtx.close()
      }
    }
  }, [])

  const allChecksPass = cameraOk && micOk && !checking

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <FiArrowLeft className="w-4 h-4" />Back to Instructions
      </button>

      <div className="flex items-center gap-3 mb-2">
        <Badge variant="secondary" className="text-xs">Step 2 of 3</Badge>
      </div>

      <h2 className="text-xl font-bold tracking-tight">Device Setup</h2>
      <p className="text-muted-foreground text-sm">Check your camera and microphone before starting the interview.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FiVideo className="w-4 h-4" />Camera Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-video rounded-xl overflow-hidden bg-black mb-4">
              <video ref={videoPreviewRef} autoPlay muted playsInline className="w-full h-full object-cover" />
            </div>
            <div className="flex items-center gap-2">
              {cameraOk ? (
                <><FiCheckCircle className="w-4 h-4 text-green-500" /><span className="text-sm text-green-700">Camera working</span></>
              ) : checking ? (
                <><div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /><span className="text-sm text-muted-foreground">Checking camera...</span></>
              ) : (
                <><FiX className="w-4 h-4 text-red-500" /><span className="text-sm text-red-600">Camera not available</span></>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FiMic className="w-4 h-4" />Microphone & Checks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label className="text-sm">Microphone Level</Label>
              <div className="h-3 rounded-full bg-secondary overflow-hidden">
                <div className="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full transition-all duration-100" style={{ width: `${micLevel}%` }} />
              </div>
              <p className="text-xs text-muted-foreground">Speak to test your microphone</p>
            </div>

            <Separator />

            <div className="space-y-3">
              <h4 className="text-sm font-medium">Pre-flight Checklist</h4>
              <div className="space-y-2">
                {[
                  { label: 'Camera access', ok: cameraOk },
                  { label: 'Microphone access', ok: micOk },
                  { label: 'Internet connection', ok: true },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    {item.ok ? (
                      <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center"><FiCheck className="w-3 h-3 text-green-600" /></div>
                    ) : checking ? (
                      <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center"><FiX className="w-3 h-3 text-red-600" /></div>
                    )}
                    <span className="text-sm">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 flex items-start gap-2">
                <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                {errorMsg}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Button className="w-full" onClick={onStart} disabled={!allChecksPass}>
        {allChecksPass ? (
          <span className="flex items-center gap-2"><FiPlay className="w-4 h-4" />Start Interview</span>
        ) : (
          <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Checking devices...</span>
        )}
      </Button>
    </div>
  )
}

// ============================================================
// THANK YOU PAGE
// ============================================================
function ThankYouPage({ onReturn }: { onReturn: () => void }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <Card className="max-w-md w-full backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-xl text-center">
        <CardContent className="pt-10 pb-8 space-y-5">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
            <FiCheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold">Interview Complete!</h2>
            <p className="text-sm text-muted-foreground">Thank you for completing the interview. Your performance is being evaluated by our AI system.</p>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <p className="text-sm text-blue-700">Your evaluation results will be available shortly on your dashboard.</p>
          </div>
          <Button className="w-full" onClick={onReturn}>
            <FiHome className="mr-2 w-4 h-4" />Return to Dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// MOCK INTERVIEW DASHBOARD
// ============================================================
function MockDashboard({ onStartMock, onBack, showSample }: { onStartMock: () => void; onBack: () => void; showSample: boolean }) {
  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <FiArrowLeft className="w-4 h-4" />Back to Dashboard
      </button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mock Interviews</h1>
        <p className="text-muted-foreground">Practice with AI-powered mock interviews and track your improvement.</p>
      </div>

      <Card className="backdrop-blur-[16px] bg-gradient-to-r from-blue-500/5 to-indigo-500/5 border border-blue-200/50 shadow-md">
        <CardContent className="py-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <FiPlay className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Start a Mock Interview</h3>
              <p className="text-sm text-muted-foreground">Practice with our AI interviewer and get instant feedback</p>
            </div>
          </div>
          <Button size="lg" onClick={onStartMock}>
            Begin Session <FiArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </CardContent>
      </Card>

      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <CardHeader>
          <CardTitle className="text-base">Past Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          {showSample ? (
            <div className="space-y-3">
              {SAMPLE_MOCK_SESSIONS.map((session) => (
                <div key={session.id} className="border rounded-xl p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                      <FiFileText className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Mock Interview Session</p>
                      <p className="text-xs text-muted-foreground">{session.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className={cn('font-bold text-lg', session.score >= 8 ? 'text-green-600' : session.score >= 6 ? 'text-amber-600' : 'text-red-600')}>
                        {session.score}
                      </p>
                      <p className="text-xs text-muted-foreground">/10</p>
                    </div>
                    <FiChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <FiPlay className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No mock sessions yet</p>
              <p className="text-xs text-muted-foreground mt-1">Start your first mock interview to see results here</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// RECRUITER DASHBOARD
// ============================================================
function RecruiterDashboard({ onReview, showSample }: { onReview: (candidate: CandidateEntry) => void; showSample: boolean }) {
  const [tab, setTab] = useState('pipeline')

  const candidates = showSample ? SAMPLE_CANDIDATES : []
  const pipeline = candidates.filter(c => c.status !== 'Completed')
  const scheduled = candidates.filter(c => c.status === 'Scheduled')
  const completed = candidates.filter(c => c.status === 'Completed' || c.status === 'Pending Review')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Recruiter Dashboard</h1>
        <p className="text-muted-foreground">Manage candidates and review interview results.</p>
      </div>

      {showSample && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="pt-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <FiUsers className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{candidates.length}</p>
                <p className="text-xs text-muted-foreground">Total Candidates</p>
              </div>
            </CardContent>
          </Card>
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="pt-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <FiCalendar className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{scheduled.length}</p>
                <p className="text-xs text-muted-foreground">Scheduled</p>
              </div>
            </CardContent>
          </Card>
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="pt-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <FiCheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{completed.length}</p>
                <p className="text-xs text-muted-foreground">Completed</p>
              </div>
            </CardContent>
          </Card>
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="pt-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <FiStar className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">8.2</p>
                <p className="text-xs text-muted-foreground">Avg Score</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <Tabs value={tab} onValueChange={setTab}>
          <CardHeader>
            <TabsList className="bg-secondary/50">
              <TabsTrigger value="pipeline" className="gap-1.5"><FiUsers className="w-3.5 h-3.5" />Pipeline</TabsTrigger>
              <TabsTrigger value="scheduled" className="gap-1.5"><FiCalendar className="w-3.5 h-3.5" />Scheduled</TabsTrigger>
              <TabsTrigger value="completed" className="gap-1.5"><FiCheckCircle className="w-3.5 h-3.5" />Completed</TabsTrigger>
            </TabsList>
          </CardHeader>
          <CardContent>
            <TabsContent value="pipeline" className="mt-0">
              {pipeline.length > 0 ? (
                <div className="space-y-3">
                  {pipeline.map((c) => (
                    <CandidateCard key={c.id} candidate={c} onReview={() => onReview(c)} />
                  ))}
                </div>
              ) : (
                <EmptyState icon={FiUsers} message="No candidates in pipeline" sub={showSample ? '' : 'Toggle sample data to see examples'} />
              )}
            </TabsContent>
            <TabsContent value="scheduled" className="mt-0">
              {scheduled.length > 0 ? (
                <div className="space-y-3">
                  {scheduled.map((c) => (
                    <CandidateCard key={c.id} candidate={c} onReview={() => onReview(c)} />
                  ))}
                </div>
              ) : (
                <EmptyState icon={FiCalendar} message="No scheduled interviews" sub="" />
              )}
            </TabsContent>
            <TabsContent value="completed" className="mt-0">
              {completed.length > 0 ? (
                <div className="space-y-3">
                  {completed.map((c) => (
                    <CandidateCard key={c.id} candidate={c} onReview={() => onReview(c)} showScore />
                  ))}
                </div>
              ) : (
                <EmptyState icon={FiCheckCircle} message="No completed interviews" sub="" />
              )}
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  )
}

function CandidateCard({ candidate, onReview, showScore }: { candidate: CandidateEntry; onReview: () => void; showScore?: boolean }) {
  return (
    <div className="border rounded-xl p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white font-semibold text-sm">
          {candidate.name.charAt(0)}
        </div>
        <div>
          <h4 className="font-medium text-sm">{candidate.name}</h4>
          <p className="text-xs text-muted-foreground">{candidate.role}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {showScore && candidate.score != null && (
          <span className={cn('font-bold text-lg', (candidate.score ?? 0) >= 8 ? 'text-green-600' : (candidate.score ?? 0) >= 6 ? 'text-amber-600' : 'text-red-600')}>
            {candidate.score}
          </span>
        )}
        <StatusBadge status={candidate.status} />
        <span className="text-xs text-muted-foreground hidden md:inline">{candidate.date}</span>
        <Button variant="outline" size="sm" onClick={onReview}>
          {candidate.status === 'Completed' || candidate.status === 'Pending Review' ? 'Review' : 'View'}
        </Button>
      </div>
    </div>
  )
}

function EmptyState({ icon: Icon, message, sub }: { icon: React.ComponentType<{ className?: string }>; message: string; sub: string }) {
  return (
    <div className="text-center py-8">
      <Icon className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
      <p className="text-sm text-muted-foreground">{message}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  )
}

// ============================================================
// AGENT STATUS
// ============================================================
function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: '69a19d8712618822e8a2dd10', name: 'Resume Analysis Agent', purpose: 'Extracts skills, experience, and generates questions from resumes' },
    { id: '69a19d9a649b140a1ca2b638', name: 'AI Interview Agent', purpose: 'Conducts voice-based interview sessions' },
    { id: '69a19dcf78bb4ecc77c12e2e', name: 'Interview Evaluator Agent', purpose: 'Evaluates performance with scores and feedback' },
  ]

  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-sm">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <HiOutlineCog className="w-3.5 h-3.5" />AI Agents
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 pt-0">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {agents.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2">
              <div className={cn('w-2 h-2 rounded-full flex-shrink-0', activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-gray-300')} />
              <div className="min-w-0">
                <p className="text-xs font-medium">{agent.name}</p>
                <p className="text-[10px] text-muted-foreground">{agent.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================
// MAIN PAGE
// ============================================================
export default function Page() {
  const [screen, setScreen] = useState<AppScreen>('auth')
  const [role, setRole] = useState<UserRole>('candidate')
  const [userName, setUserName] = useState('')
  const [showSample, setShowSample] = useState(false)
  const [resumeAnalysis, setResumeAnalysis] = useState<ResumeAnalysis | null>(null)
  const [evaluationData, setEvaluationData] = useState<EvalData | null>(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [interviewTranscript, setInterviewTranscript] = useState<TranscriptEntry[]>([])
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateEntry | null>(null)

  const handleLogin = (r: UserRole, name: string) => {
    setRole(r)
    setUserName(name)
    setScreen(r === 'candidate' ? 'candidate-dashboard' : 'recruiter-dashboard')
  }

  const handleLogout = () => {
    setScreen('auth')
    setRole('candidate')
    setUserName('')
    setResumeAnalysis(null)
    setEvaluationData(null)
    setInterviewTranscript([])
    setShowSample(false)
  }

  const handleInterviewEnd = async (transcript: TranscriptEntry[]) => {
    setInterviewTranscript(transcript)
    setScreen('thank-you')

    setIsEvaluating(true)
    setActiveAgentId(EVALUATOR_AGENT_ID)
    try {
      const transcriptText = transcript.map(t => `${t.role}: ${t.text}`).join('\n')
      const message = `Evaluate the following interview transcript and provide comprehensive feedback with scores:\n\n${transcriptText || 'The candidate completed a 30-minute technical interview covering frontend development, system design, and behavioral questions.'}`

      const result = await callAIAgent(message, EVALUATOR_AGENT_ID)
      if (result.success) {
        setEvaluationData(result?.response?.result as EvalData ?? null)
      }
    } catch {
      // Evaluation failed silently
    } finally {
      setIsEvaluating(false)
      setActiveAgentId(null)
    }
  }

  const handleResumeAnalysisComplete = (data: ResumeAnalysis) => {
    setResumeAnalysis(data)
  }

  const handleRecruiterReview = (candidate: CandidateEntry) => {
    setSelectedCandidate(candidate)
    if (showSample) {
      setEvaluationData(SAMPLE_EVAL)
    }
    setScreen('interview-review')
  }

  const handleToggleSample = () => {
    const newVal = !showSample
    setShowSample(newVal)
    if (newVal && !evaluationData) {
      setEvaluationData(SAMPLE_EVAL)
    }
    if (newVal && !resumeAnalysis) {
      setResumeAnalysis({
        candidate_profile: {
          name: 'Alex Thompson',
          email: 'alex.thompson@email.com',
          summary: 'Full-stack developer with 6 years of experience building scalable web applications using React, Node.js, and cloud services.',
          total_experience_years: 6,
          technical_skills: ['React', 'TypeScript', 'Node.js', 'Python', 'AWS', 'PostgreSQL', 'Docker', 'GraphQL'],
          soft_skills: ['Communication', 'Team Leadership', 'Problem Solving', 'Mentoring'],
          education: [{ degree: 'B.S. Computer Science', institution: 'Stanford University', year: '2020' }],
          work_experience: [
            { title: 'Senior Frontend Engineer', company: 'TechCorp', duration: '2022-Present', highlights: ['Led migration to React 18', 'Improved performance by 40%', 'Mentored 3 junior developers'] },
            { title: 'Full Stack Developer', company: 'StartupXYZ', duration: '2020-2022', highlights: ['Built customer-facing dashboard from scratch', 'Implemented CI/CD pipeline'] },
          ],
          certifications: ['AWS Solutions Architect Associate', 'Google Cloud Professional'],
        },
        question_bank: [
          { question: 'Can you describe your experience with React 18 concurrent features?', category: 'Technical', difficulty: 'Hard', related_resume_section: 'work_experience' },
          { question: 'How did you approach improving performance by 40% at TechCorp?', category: 'Technical', difficulty: 'Medium', related_resume_section: 'work_experience' },
          { question: 'Tell me about a time you mentored a junior developer through a challenge.', category: 'Behavioral', difficulty: 'Medium', related_resume_section: 'soft_skills' },
          { question: 'How would you design a scalable real-time notification system?', category: 'System Design', difficulty: 'Hard', related_resume_section: 'technical_skills' },
          { question: 'Describe your experience with GraphQL and when you would choose it over REST.', category: 'Technical', difficulty: 'Medium', related_resume_section: 'technical_skills' },
        ],
        analysis_summary: 'Strong candidate with solid full-stack experience, particularly in frontend development with React. Good blend of technical depth and leadership skills. Resume shows progressive growth from startup to larger company roles.',
      })
    }
  }

  // Full screen interview room - no sidebar/nav
  if (screen === 'interview-room') {
    return (
      <ErrorBoundary>
        <InterviewRoom
          onEnd={handleInterviewEnd}
          candidateName={userName}
        />
      </ErrorBoundary>
    )
  }

  // Auth page - no sidebar/nav
  if (screen === 'auth') {
    return (
      <ErrorBoundary>
        <AuthPage onLogin={handleLogin} />
      </ErrorBoundary>
    )
  }

  // Main layout with sidebar
  return (
    <ErrorBoundary>
      <div className="min-h-screen flex" style={{ background: 'linear-gradient(135deg, hsl(210 20% 97%) 0%, hsl(220 25% 95%) 35%, hsl(200 20% 96%) 70%, hsl(230 15% 97%) 100%)' }}>
        <AppSidebar
          role={role}
          currentScreen={screen}
          onNavigate={setScreen}
          userName={userName}
        />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <TopNav
            role={role}
            userName={userName}
            showSample={showSample}
            onToggleSample={handleToggleSample}
            onLogout={handleLogout}
          />

          <div className="flex-1 overflow-y-auto">
            <div className="p-6 max-w-6xl mx-auto w-full">
              {screen === 'candidate-dashboard' && (
                <CandidateDashboard onNavigate={setScreen} showSample={showSample} userName={userName} />
              )}

              {screen === 'resume-upload' && (
                <div className="space-y-6">
                  <button onClick={() => setScreen('candidate-dashboard')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                    <FiArrowLeft className="w-4 h-4" />Back to Dashboard
                  </button>
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight">Resume Analysis</h1>
                    <p className="text-muted-foreground">Upload your resume for AI-powered analysis and question generation.</p>
                  </div>
                  <ResumeSection
                    onAnalysisComplete={handleResumeAnalysisComplete}
                    analysisData={resumeAnalysis}
                  />
                </div>
              )}

              {screen === 'instructions' && (
                <InstructionsPage
                  onContinue={() => setScreen('device-setup')}
                  onBack={() => setScreen('candidate-dashboard')}
                />
              )}

              {screen === 'device-setup' && (
                <DeviceSetup
                  onStart={() => setScreen('interview-room')}
                  onBack={() => setScreen('instructions')}
                />
              )}

              {screen === 'thank-you' && (
                <ThankYouPage onReturn={() => setScreen('candidate-dashboard')} />
              )}

              {screen === 'mock-dashboard' && (
                <MockDashboard
                  onStartMock={() => setScreen('instructions')}
                  onBack={() => setScreen('candidate-dashboard')}
                  showSample={showSample}
                />
              )}

              {screen === 'recruiter-dashboard' && (
                <RecruiterDashboard
                  onReview={handleRecruiterReview}
                  showSample={showSample}
                />
              )}

              {screen === 'interview-review' && (
                <div className="space-y-6">
                  <button onClick={() => setScreen('recruiter-dashboard')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                    <FiArrowLeft className="w-4 h-4" />Back to Dashboard
                  </button>
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight">Interview Review</h1>
                    <p className="text-muted-foreground">
                      {selectedCandidate ? `Reviewing ${selectedCandidate.name} - ${selectedCandidate.role}` : 'AI-powered interview evaluation and feedback'}
                    </p>
                  </div>
                  <EvaluationSection
                    data={showSample ? (evaluationData ?? SAMPLE_EVAL) : evaluationData}
                    isLoading={isEvaluating}
                    candidateName={selectedCandidate?.name ?? userName}
                  />
                </div>
              )}

              {/* Agent Status Panel */}
              <div className="mt-8">
                <AgentStatusPanel activeAgentId={activeAgentId} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
