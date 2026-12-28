'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { hasTierAccess, isTrialExpired, type UserProfile } from '@/lib/access'
import PaywallBanner from '@/components/PaywallBanner'

type Lesson = {
  id: string
  order_index: number
  title: string
  content_markdown: string
  action_checklist: string[]
  playground_prompt?: string | null
  quiz_question?: string | null
  quiz_options?: string[]
  quiz_answer_index?: number
}

type Course = {
  id: string
  title: string
  slug: string
  description: string
  tier_required: string
  difficulty: string
  estimated_minutes: number
  lessons: Lesson[]
}

const STARTER_COURSES: Course[] = [
  {
    id: 'starter-prompt-engineering',
    title: 'Prompt Engineering Mastery (Zero-Video Playbook)',
    slug: 'prompt-engineering-mastery',
    description: 'Master structured prompting frameworks (Role + Context + Constraints + Output Format) in 15 minutes.',
    tier_required: 'basic',
    difficulty: 'beginner',
    estimated_minutes: 15,
    lessons: [
      {
        id: 'starter-l1',
        order_index: 1,
        title: 'Lesson 1: The 4-Part AI Prompt Formula',
        content_markdown:
          'Most people get generic AI answers because they ask generic questions.\n\nUse the **R-C-C-F Framework**:\n1. **Role:** Who should the AI act as? (e.g. "Senior B2B Copywriter")\n2. **Context:** Who is the audience and what is the goal?\n3. **Constraints:** Word count, tone, things to avoid.\n4. **Format:** Bullet points, table, JSON, or email draft.',
        action_checklist: [
          'Define a clear expert role before stating your task',
          'Include 2-3 sentences of target audience context',
          'Specify exact output format (table, bullets, script)',
        ],
        playground_prompt:
          'Act as a [Expert Role]. Help me achieve [Goal] for [Target Audience]. Constraints: keep it under [Word Limit] words and avoid jargon. Format the output as a numbered action plan.',
        quiz_question: 'Which element of R-C-C-F prevents vague, meandering AI responses?',
        quiz_options: ['Adding emojis', 'Setting clear Constraints & Output Format', 'Using all-caps'],
        quiz_answer_index: 1,
      },
      {
        id: 'starter-l2',
        order_index: 2,
        title: 'Lesson 2: Few-Shot Examples & Iteration',
        content_markdown:
          'Instead of describing your style in adjectives, **show 1-2 examples** of what good looks like.\n\nThen iterate with follow-ups like:\n- "Critique your draft from a skeptical buyer perspective."\n- "Rewrite this 40% shorter with stronger verbs."',
        action_checklist: [
          'Paste 1 real example of your writing style',
          'Ask the AI to self-critique before finalizing',
        ],
        playground_prompt:
          'Here is an example of my writing style: "[Sample Text]". Rewrite the following message about [Topic] matching that exact tone and rhythm.',
        quiz_question: 'What is "few-shot prompting"?',
        quiz_options: [
          'Providing 1-3 input/output examples inside the prompt',
          'Running a prompt 3 times',
          'Using a shorter prompt',
        ],
        quiz_answer_index: 0,
      },
    ],
  },
  {
    id: 'starter-ai-workflows',
    title: 'Automated AI Business Workflows',
    slug: 'automated-ai-workflows',
    description: 'Build repeatable AI workflows for research, client outreach, and content repurposing.',
    tier_required: 'pro',
    difficulty: 'intermediate',
    estimated_minutes: 25,
    lessons: [
      {
        id: 'starter-w1',
        order_index: 1,
        title: 'Lesson 1: Turning 1 Idea into 5 Assets',
        content_markdown:
          'High-leverage operators never write from scratch twice.\n\nStart with one core insight, then chain prompts to output: a LinkedIn post, a 3-email sequence, a landing page hook, and a 60-second script.',
        action_checklist: [
          'Pick one customer pain point to anchor your content',
          'Chain 3 output formats from one master brief',
        ],
        playground_prompt:
          'Take this core insight: "[Core Insight]". Turn it into: 1) A LinkedIn post hook, 2) A 3-bullet newsletter summary, 3) A cold outreach opener for [Target Audience].',
        quiz_question: 'Why chain outputs from a single master brief?',
        quiz_options: [
          'It keeps messaging consistent while multiplying output 5x',
          'It uses fewer words',
          'It avoids saving files',
        ],
        quiz_answer_index: 0,
      },
    ],
  },
]

export default function CoursesPage() {
  const router = useRouter()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [activeCourse, setActiveCourse] = useState<Course | null>(null)
  const [activeLessonIdx, setActiveLessonIdx] = useState(0)
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set())
  const [quizChoice, setQuizChoice] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }

      const { data: profile } = await supabase
        .from('users')
        .select('id, email, name, role, tier, trial_until, subscription_status')
        .eq('id', session.user.id)
        .single()
      if (profile) setUser(profile as UserProfile)

      const [{ data: dbCourses }, { data: progressData }] = await Promise.all([
        supabase
          .from('courses')
          .select('id, title, slug, description, tier_required, difficulty, estimated_minutes, course_lessons(*)')
          .eq('is_published', true)
          .order('created_at', { ascending: true }),
        supabase
          .from('user_course_progress')
          .select('lesson_id')
          .eq('user_id', session.user.id),
      ])

      if (progressData) {
        setCompletedLessons(new Set(progressData.map((p: any) => p.lesson_id)))
      }

      if (dbCourses && dbCourses.length > 0) {
        const mapped: Course[] = dbCourses.map((c: any) => ({
          ...c,
          lessons: (c.course_lessons || []).sort((a: any, b: any) => a.order_index - b.order_index),
        }))
        setCourses(mapped)
        setActiveCourse(mapped[0])
      } else {
        setCourses(STARTER_COURSES)
        setActiveCourse(STARTER_COURSES[0])
      }
      setLoading(false)
    }
    load()
  }, [])

  async function toggleLessonComplete(courseId: string, lessonId: string) {
    if (!user) return
    const next = new Set(completedLessons)
    if (next.has(lessonId)) {
      next.delete(lessonId)
      setCompletedLessons(next)
      if (!lessonId.startsWith('starter-')) {
        await supabase.from('user_course_progress').delete().eq('user_id', user.id).eq('lesson_id', lessonId)
      }
    } else {
      next.add(lessonId)
      setCompletedLessons(next)
      if (!lessonId.startsWith('starter-')) {
        await supabase.from('user_course_progress').insert([
          { user_id: user.id, course_id: courseId, lesson_id: lessonId },
        ])
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const lesson = activeCourse?.lessons?.[activeLessonIdx]
  const allowed = activeCourse ? hasTierAccess(user, activeCourse.tier_required) : true
  const expired = isTrialExpired(user)

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">🎓 Interactive Micro-Courses</h1>
          <p className="text-gray-400 text-sm mt-1">
            Zero-fluff, text-based playbooks with checklists, quizzes, and live AI Playground exercises.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Course List */}
          <div className="space-y-4">
            {courses.map((course) => {
              const total = course.lessons.length || 1
              const done = course.lessons.filter((l) => completedLessons.has(l.id)).length
              const pct = Math.round((done / total) * 100)
              const isSelected = activeCourse?.id === course.id
              const unlocked = hasTierAccess(user, course.tier_required)

              return (
                <button
                  key={course.id}
                  onClick={() => {
                    setActiveCourse(course)
                    setActiveLessonIdx(0)
                    setQuizChoice(null)
                  }}
                  className={`w-full text-left p-5 rounded-xl border transition ${
                    isSelected
                      ? 'bg-purple-900/25 border-cyan'
                      : 'bg-white/3 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs uppercase px-2 py-0.5 rounded bg-white/10 text-cyan font-semibold">
                      {unlocked ? course.tier_required : `🔒 ${course.tier_required}`}
                    </span>
                    <span className="text-xs text-gray-400">{course.estimated_minutes} min</span>
                  </div>
                  <h3 className="font-semibold text-base mb-1">{course.title}</h3>
                  <p className="text-xs text-gray-400 line-clamp-2 mb-3">{course.description}</p>
                  <div className="w-full bg-dark rounded-full h-1.5 mb-1">
                    <div className="bg-cyan h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-[11px] text-gray-400">{done}/{total} lessons completed</span>
                </button>
              )
            })}
          </div>

          {/* Active Course Viewer */}
          <div className="lg:col-span-2">
            {activeCourse && !allowed ? (
              <PaywallBanner requiredTier={activeCourse.tier_required} trialExpired={expired} />
            ) : activeCourse && lesson ? (
              <div className="bg-white/3 border border-white/10 rounded-xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
                  {activeCourse.lessons.map((l, idx) => (
                    <button
                      key={l.id}
                      onClick={() => { setActiveLessonIdx(idx); setQuizChoice(null) }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                        idx === activeLessonIdx
                          ? 'bg-cyan text-dark font-bold'
                          : completedLessons.has(l.id)
                          ? 'bg-green-900/40 text-green-300 border border-green-700/40'
                          : 'bg-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      {completedLessons.has(l.id) ? '✓ ' : ''}{l.title}
                    </button>
                  ))}
                </div>

                <div>
                  <h2 className="text-2xl font-bold mb-4">{lesson.title}</h2>
                  <div className="bg-dark/70 border border-white/5 rounded-xl p-5 text-gray-200 whitespace-pre-wrap leading-relaxed text-sm">
                    {lesson.content_markdown}
                  </div>
                </div>

                {lesson.action_checklist?.length > 0 && (
                  <div className="bg-dark/50 border border-purple/20 rounded-xl p-5">
                    <h3 className="text-sm font-semibold text-purple-300 mb-3">Action Checklist</h3>
                    <ul className="space-y-2 text-sm text-gray-300">
                      {lesson.action_checklist.map((step, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-cyan">✓</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {lesson.playground_prompt && (
                  <div className="bg-gradient-to-r from-purple/20 to-cyan/20 border border-cyan/30 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-sm mb-1">⚡ Practice This Lesson Live</h3>
                      <p className="text-xs text-gray-300">Open this lesson&apos;s prompt template in the AI Playground.</p>
                    </div>
                    <Link
                      href={`/playground?prompt=${encodeURIComponent(lesson.playground_prompt)}`}
                      className="bg-cyan hover:bg-cyan-dark text-dark font-bold px-4 py-2 rounded-lg text-xs transition"
                    >
                      Open in Playground →
                    </Link>
                  </div>
                )}

                {lesson.quiz_question && lesson.quiz_options && lesson.quiz_options.length > 0 && (
                  <div className="bg-dark/70 border border-white/10 rounded-xl p-5">
                    <h3 className="text-sm font-semibold mb-3">Quick Check: {lesson.quiz_question}</h3>
                    <div className="space-y-2">
                      {lesson.quiz_options.map((opt, idx) => {
                        const isPicked = quizChoice === idx
                        const isCorrect = idx === lesson.quiz_answer_index
                        return (
                          <button
                            key={idx}
                            onClick={() => setQuizChoice(idx)}
                            className={`w-full text-left px-4 py-2.5 rounded-lg text-sm border transition ${
                              isPicked
                                ? isCorrect
                                  ? 'bg-green-900/40 border-green-500 text-green-200'
                                  : 'bg-red-900/40 border-red-500 text-red-200'
                                : 'bg-white/5 border-white/10 hover:bg-white/10'
                            }`}
                          >
                            {opt}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <button
                    onClick={() => toggleLessonComplete(activeCourse.id, lesson.id)}
                    className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition ${
                      completedLessons.has(lesson.id)
                        ? 'bg-green-700/40 text-green-300 border border-green-600'
                        : 'bg-purple hover:bg-purple-dark text-white'
                    }`}
                  >
                    {completedLessons.has(lesson.id) ? '✓ Completed' : 'Mark Lesson Complete'}
                  </button>

                  {activeLessonIdx < activeCourse.lessons.length - 1 && (
                    <button
                      onClick={() => { setActiveLessonIdx((i) => i + 1); setQuizChoice(null) }}
                      className="text-sm text-cyan hover:text-cyan-dark font-medium"
                    >
                      Next Lesson →
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white/3 border border-white/10 rounded-xl p-12 text-center text-gray-400">
                Select a course to begin learning.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
