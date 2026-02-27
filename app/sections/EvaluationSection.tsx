'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { FiAlertTriangle, FiTarget, FiTrendingUp, FiTrendingDown, FiClock, FiCheckCircle } from 'react-icons/fi'
import { HiOutlineLightBulb, HiOutlineSparkles } from 'react-icons/hi'

interface DimensionScore {
  dimension: string
  score: number
  feedback: string
}

interface RedFlag {
  moment: string
  timestamp: string
  severity: string
}

interface NoteworthyMoment {
  moment: string
  timestamp: string
  impact: string
}

interface EvaluationData {
  overall_score?: number
  recommendation?: string
  executive_summary?: string
  dimension_scores?: DimensionScore[]
  red_flags?: RedFlag[]
  noteworthy_moments?: NoteworthyMoment[]
  strengths?: string[]
  improvement_areas?: string[]
}

interface EvaluationSectionProps {
  data: EvaluationData | null
  isLoading: boolean
  candidateName?: string
}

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

export default function EvaluationSection({ data, isLoading, candidateName }: EvaluationSectionProps) {
  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardContent className="py-12">
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
              <div className="text-center space-y-2">
                <p className="font-medium">Evaluating Interview Performance...</p>
                <p className="text-sm text-muted-foreground">The AI is analyzing the interview transcript</p>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* Skeleton cards */}
        {[1, 2, 3].map(i => (
          <Card key={i} className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="py-6">
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-muted rounded w-1/3" />
                <div className="h-3 bg-muted rounded w-full" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (!data) {
    return (
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
        <CardContent className="py-12 text-center">
          <FiTarget className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <p className="text-muted-foreground">No evaluation data available yet.</p>
          <p className="text-sm text-muted-foreground mt-1">Complete an interview to see evaluation results.</p>
        </CardContent>
      </Card>
    )
  }

  const overallScore = data?.overall_score ?? 0
  const recommendation = data?.recommendation ?? 'Pending'
  const executiveSummary = data?.executive_summary ?? ''
  const dimensionScores = Array.isArray(data?.dimension_scores) ? data.dimension_scores : []
  const redFlags = Array.isArray(data?.red_flags) ? data.red_flags : []
  const moments = Array.isArray(data?.noteworthy_moments) ? data.noteworthy_moments : []
  const strengths = Array.isArray(data?.strengths) ? data.strengths : []
  const improvements = Array.isArray(data?.improvement_areas) ? data.improvement_areas : []

  const getRecBadgeClass = (rec: string) => {
    const r = rec.toLowerCase()
    if (r.includes('strong hire')) return 'bg-green-100 text-green-800 border-green-300'
    if (r.includes('hire')) return 'bg-emerald-100 text-emerald-700 border-emerald-300'
    if (r.includes('maybe') || r.includes('consider')) return 'bg-amber-100 text-amber-700 border-amber-300'
    if (r.includes('no')) return 'bg-red-100 text-red-700 border-red-300'
    return 'bg-gray-100 text-gray-700 border-gray-300'
  }

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-600'
    if (score >= 6) return 'text-amber-600'
    return 'text-red-600'
  }

  const getProgressColor = (score: number) => {
    if (score >= 8) return '[&>div]:bg-green-500'
    if (score >= 6) return '[&>div]:bg-amber-500'
    return '[&>div]:bg-red-500'
  }

  const getSeverityClass = (severity: string) => {
    const s = (severity ?? '').toLowerCase()
    if (s === 'high' || s === 'critical') return 'bg-red-100 text-red-700 border-red-300'
    if (s === 'medium') return 'bg-amber-100 text-amber-700 border-amber-300'
    return 'bg-yellow-100 text-yellow-700 border-yellow-300'
  }

  return (
    <div className="space-y-6">
      {/* Overall Score Card */}
      <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md overflow-hidden">
        <div className="bg-gradient-to-r from-blue-500/5 via-indigo-500/5 to-purple-500/5 p-1">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="relative w-32 h-32 flex-shrink-0">
                <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="52" stroke="currentColor" strokeWidth="8" fill="none" className="text-muted/50" />
                  <circle cx="60" cy="60" r="52" stroke="currentColor" strokeWidth="8" fill="none"
                    className={getScoreColor(overallScore)}
                    strokeDasharray={`${(overallScore / 10) * 326.56} 326.56`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-3xl font-bold ${getScoreColor(overallScore)}`}>{overallScore}</span>
                  <span className="text-xs text-muted-foreground">/10</span>
                </div>
              </div>
              <div className="flex-1 text-center md:text-left space-y-3">
                <div className="flex items-center gap-3 justify-center md:justify-start">
                  <h2 className="text-xl font-semibold">{candidateName ?? 'Candidate'}</h2>
                  <Badge className={`border ${getRecBadgeClass(recommendation)}`}>{recommendation}</Badge>
                </div>
                {executiveSummary && (
                  <div className="text-sm text-muted-foreground leading-relaxed">
                    {renderMarkdown(executiveSummary)}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dimension Scores */}
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FiTarget className="w-4 h-4" />
              Performance Dimensions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-80">
              <div className="space-y-4">
                {dimensionScores.length > 0 ? dimensionScores.map((dim, i) => (
                  <div key={i} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{dim?.dimension ?? 'Dimension'}</span>
                      <span className={`text-sm font-semibold ${getScoreColor(dim?.score ?? 0)}`}>{dim?.score ?? 0}/10</span>
                    </div>
                    <Progress value={(dim?.score ?? 0) * 10} className={`h-2 ${getProgressColor(dim?.score ?? 0)}`} />
                    {dim?.feedback && (
                      <p className="text-xs text-muted-foreground">{dim.feedback}</p>
                    )}
                    {i < dimensionScores.length - 1 && <Separator className="mt-2" />}
                  </div>
                )) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No dimension scores available</p>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Strengths & Improvements */}
        <div className="space-y-6">
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FiTrendingUp className="w-4 h-4 text-green-600" />
                Strengths
              </CardTitle>
            </CardHeader>
            <CardContent>
              {strengths.length > 0 ? (
                <ul className="space-y-2">
                  {strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <FiCheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-2">No strengths identified</p>
              )}
            </CardContent>
          </Card>

          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FiTrendingDown className="w-4 h-4 text-amber-600" />
                Areas for Improvement
              </CardTitle>
            </CardHeader>
            <CardContent>
              {improvements.length > 0 ? (
                <ul className="space-y-2">
                  {improvements.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <HiOutlineLightBulb className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-2">No improvement areas identified</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Red Flags & Noteworthy Moments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Red Flags */}
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FiAlertTriangle className="w-4 h-4 text-red-500" />
              Red Flags
              {redFlags.length > 0 && <Badge variant="destructive" className="text-xs ml-2">{redFlags.length}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-64">
              {redFlags.length > 0 ? (
                <div className="space-y-3">
                  {redFlags.map((flag, i) => (
                    <div key={i} className="border rounded-lg p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Badge className={`text-xs border ${getSeverityClass(flag?.severity ?? '')}`}>{flag?.severity ?? 'Unknown'}</Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <FiClock className="w-3 h-3" />{flag?.timestamp ?? ''}
                        </span>
                      </div>
                      <p className="text-sm">{flag?.moment ?? ''}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <FiCheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No red flags detected</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Noteworthy Moments */}
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <HiOutlineSparkles className="w-4 h-4 text-amber-500" />
              Noteworthy Moments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-64">
              {moments.length > 0 ? (
                <div className="space-y-3">
                  {moments.map((m, i) => (
                    <div key={i} className="border rounded-lg p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{m?.impact ?? 'Notable'}</Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <FiClock className="w-3 h-3" />{m?.timestamp ?? ''}
                        </span>
                      </div>
                      <p className="text-sm">{m?.moment ?? ''}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-6">No noteworthy moments recorded</p>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
