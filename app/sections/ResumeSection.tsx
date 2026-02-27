'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { callAIAgent } from '@/lib/aiAgent'
import { FiUpload, FiUser, FiBriefcase, FiAward, FiList, FiAlertCircle } from 'react-icons/fi'
import { HiOutlineAcademicCap, HiOutlineDocumentText } from 'react-icons/hi'

const RESUME_AGENT_ID = '69a19d8712618822e8a2dd10'
const RAG_ID = '69a19d72f572c99c0ffb7a02'

interface Education {
  degree: string
  institution: string
  year: string
}

interface WorkExperience {
  title: string
  company: string
  duration: string
  highlights: string[]
}

interface QuestionBankItem {
  question: string
  category: string
  difficulty: string
  related_resume_section: string
}

interface CandidateProfile {
  name?: string
  email?: string
  summary?: string
  total_experience_years?: number
  technical_skills?: string[]
  soft_skills?: string[]
  education?: Education[]
  work_experience?: WorkExperience[]
  certifications?: string[]
}

interface ResumeAnalysis {
  candidate_profile?: CandidateProfile
  question_bank?: QuestionBankItem[]
  analysis_summary?: string
}

interface ResumeSectionProps {
  onAnalysisComplete: (data: ResumeAnalysis) => void
  analysisData: ResumeAnalysis | null
}

export default function ResumeSection({ onAnalysisComplete, analysisData }: ResumeSectionProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [uploadComplete, setUploadComplete] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const handleUploadSuccess = () => {
    setUploadComplete(true)
    setStatusMsg('Resume uploaded successfully. Click "Analyze Resume" to begin analysis.')
  }

  const handleAnalyze = async () => {
    setIsAnalyzing(true)
    setErrorMsg('')
    setStatusMsg('Analyzing resume... This may take a moment.')

    try {
      const result = await callAIAgent(
        'Analyze the uploaded resume. Extract the candidate profile including name, email, summary, experience, skills, education, work history, and certifications. Generate a question bank with technical, behavioral, and situational questions based on the resume content. Provide an analysis summary.',
        RESUME_AGENT_ID
      )

      if (result.success) {
        const data = result?.response?.result as ResumeAnalysis
        onAnalysisComplete(data ?? {})
        setStatusMsg('Analysis complete!')
      } else {
        setErrorMsg(result?.error ?? 'Failed to analyze resume. Please try again.')
      }
    } catch (err) {
      setErrorMsg('An error occurred during analysis. Please try again.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const profile = analysisData?.candidate_profile
  const questions = Array.isArray(analysisData?.question_bank) ? analysisData.question_bank : []
  const summary = analysisData?.analysis_summary ?? ''
  const techSkills = Array.isArray(profile?.technical_skills) ? profile.technical_skills : []
  const softSkills = Array.isArray(profile?.soft_skills) ? profile.soft_skills : []
  const education = Array.isArray(profile?.education) ? profile.education : []
  const workExp = Array.isArray(profile?.work_experience) ? profile.work_experience : []
  const certs = Array.isArray(profile?.certifications) ? profile.certifications : []

  const difficultyColor = (d: string) => {
    const dl = (d ?? '').toLowerCase()
    if (dl === 'easy') return 'bg-green-100 text-green-700 border-green-200'
    if (dl === 'medium') return 'bg-amber-100 text-amber-700 border-amber-200'
    if (dl === 'hard') return 'bg-red-100 text-red-700 border-red-200'
    return 'bg-gray-100 text-gray-600 border-gray-200'
  }

  return (
    <div className="space-y-6">
      {/* Upload section */}
      {!analysisData && (
        <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FiUpload className="w-5 h-5" />
              Upload Resume
            </CardTitle>
            <p className="text-sm text-muted-foreground">Upload a PDF resume to begin the analysis. The AI will extract your profile and generate tailored interview questions.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <KnowledgeBaseUpload
              ragId={RAG_ID}
              onUploadSuccess={handleUploadSuccess}
            />

            {statusMsg && (
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-sm text-blue-700">
                {statusMsg}
              </div>
            )}

            {errorMsg && (
              <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 flex items-center gap-2">
                <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                {errorMsg}
              </div>
            )}

            <Button
              onClick={handleAnalyze}
              disabled={!uploadComplete || isAnalyzing}
              className="w-full"
            >
              {isAnalyzing ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Analyzing Resume...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <HiOutlineDocumentText className="w-4 h-4" />
                  Analyze Resume
                </span>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Analysis Results */}
      {analysisData && (
        <div className="space-y-6">
          {/* Profile Card */}
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <FiUser className="w-5 h-5" />
                  Candidate Profile
                </CardTitle>
                {(profile?.total_experience_years ?? 0) > 0 && (
                  <Badge variant="secondary" className="text-sm">{profile?.total_experience_years} years exp.</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                  {profile?.name ? profile.name.charAt(0).toUpperCase() : 'C'}
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{profile?.name ?? 'Candidate'}</h3>
                  <p className="text-sm text-muted-foreground">{profile?.email ?? ''}</p>
                </div>
              </div>

              {summary && (
                <div className="bg-secondary/50 rounded-lg p-4">
                  <h4 className="text-sm font-medium mb-1">Analysis Summary</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{summary}</p>
                </div>
              )}

              {profile?.summary && (
                <div>
                  <h4 className="text-sm font-medium mb-1">Professional Summary</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{profile.summary}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Skills, Education, Experience Tabs */}
          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <Tabs defaultValue="skills">
              <CardHeader>
                <TabsList className="w-full justify-start bg-secondary/50">
                  <TabsTrigger value="skills" className="gap-1.5"><FiAward className="w-3.5 h-3.5" />Skills</TabsTrigger>
                  <TabsTrigger value="experience" className="gap-1.5"><FiBriefcase className="w-3.5 h-3.5" />Experience</TabsTrigger>
                  <TabsTrigger value="education" className="gap-1.5"><HiOutlineAcademicCap className="w-3.5 h-3.5" />Education</TabsTrigger>
                </TabsList>
              </CardHeader>
              <CardContent>
                <TabsContent value="skills" className="space-y-4 mt-0">
                  {techSkills.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2">Technical Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {techSkills.map((skill, i) => (
                          <Badge key={i} variant="secondary" className="bg-blue-50 text-blue-700 border border-blue-200">{skill}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {softSkills.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2">Soft Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {softSkills.map((skill, i) => (
                          <Badge key={i} variant="secondary" className="bg-purple-50 text-purple-700 border border-purple-200">{skill}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {certs.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2">Certifications</h4>
                      <div className="flex flex-wrap gap-2">
                        {certs.map((cert, i) => (
                          <Badge key={i} variant="outline" className="bg-green-50 text-green-700 border-green-200">{cert}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {techSkills.length === 0 && softSkills.length === 0 && certs.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">No skills data available</p>
                  )}
                </TabsContent>

                <TabsContent value="experience" className="space-y-4 mt-0">
                  {workExp.length > 0 ? workExp.map((exp, i) => (
                    <div key={i} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-medium">{exp?.title ?? 'Position'}</h4>
                          <p className="text-sm text-muted-foreground">{exp?.company ?? ''}</p>
                        </div>
                        <Badge variant="outline" className="text-xs">{exp?.duration ?? ''}</Badge>
                      </div>
                      {Array.isArray(exp?.highlights) && exp.highlights.length > 0 && (
                        <ul className="space-y-1 ml-1">
                          {exp.highlights.map((h, j) => (
                            <li key={j} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                              {h}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No work experience data available</p>
                  )}
                </TabsContent>

                <TabsContent value="education" className="space-y-3 mt-0">
                  {education.length > 0 ? education.map((edu, i) => (
                    <div key={i} className="flex items-center gap-4 border rounded-lg p-4">
                      <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <HiOutlineAcademicCap className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-sm">{edu?.degree ?? ''}</h4>
                        <p className="text-sm text-muted-foreground">{edu?.institution ?? ''}</p>
                        <p className="text-xs text-muted-foreground">{edu?.year ?? ''}</p>
                      </div>
                    </div>
                  )) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No education data available</p>
                  )}
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>

          {/* Question Bank */}
          {questions.length > 0 && (
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FiList className="w-5 h-5" />
                  Question Bank
                  <Badge variant="secondary" className="text-xs ml-2">{questions.length} questions</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-96">
                  <div className="space-y-3">
                    {questions.map((q, i) => (
                      <div key={i} className="border rounded-lg p-4 space-y-2 hover:bg-secondary/30 transition-colors">
                        <p className="text-sm font-medium">{q?.question ?? ''}</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="text-xs">{q?.category ?? 'General'}</Badge>
                          <Badge className={`text-xs border ${difficultyColor(q?.difficulty ?? '')}`}>
                            {q?.difficulty ?? 'N/A'}
                          </Badge>
                          <span className="text-xs text-muted-foreground">Related: {q?.related_resume_section ?? 'General'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
