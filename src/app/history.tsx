import { HistoryHero } from '@/components/history/HistoryHero';
import { StorySection } from '@/components/history/StorySection';
import { Timeline } from '@/components/history/Timeline';
import { Screen } from '@/components/layout/Screen';

export default function HistoryScreen() {
  return (
    <Screen safeTop={false}>
      <HistoryHero />
      <StorySection />
      <Timeline />
    </Screen>
  );
}
