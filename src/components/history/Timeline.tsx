import { StyleSheet, View } from 'react-native';
import { TimelineItem } from '@/components/history/TimelineItem';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { milestones } from '@/constants/history';

export function Timeline() {
  return (
    <View style={styles.section}>
      <SectionTitle title="Nossa Trajetória" style={styles.title} />
      <View style={styles.timeline}>
        <View style={styles.rail} />
        {milestones.map((milestone) => (
          <TimelineItem key={milestone.year} {...milestone} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    gap: 14,
  },
  title: {
    marginBottom: 2,
  },
  timeline: {
    position: 'relative',
    gap: 16,
  },
  rail: {
    position: 'absolute',
    top: 12,
    bottom: 12,
    left: 38,
    width: 2,
    backgroundColor: '#f178b64d',
  },
});
