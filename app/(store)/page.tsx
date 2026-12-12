import { Suspense } from 'react'
import { Hero } from '@/components/home/hero'
import { JustIn, JustInSkeleton } from '@/components/home/just-in'
import { Marquee } from '@/components/home/marquee'
import { Steps } from '@/components/home/steps'
import { StoryTeaser } from '@/components/home/story-teaser'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  return (
    <>
      <Hero />
      <Marquee />
      <Suspense fallback={<JustInSkeleton />}>
        <JustIn />
      </Suspense>
      <Steps />
      <StoryTeaser />
    </>
  )
}
