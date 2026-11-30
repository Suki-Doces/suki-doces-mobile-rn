import { StyleSheet, View } from 'react-native';
import { ChipButton } from '@/components/ui/Button';
import { subjectOptions } from '@/constants/contact';
import type { Subject } from '@/types/contact';

interface SubjectSelectorProps {
  value: Subject;
  onChange: (subject: Subject) => void;
}

export function SubjectSelector({ value, onChange }: SubjectSelectorProps) {
  return (
    <View style={styles.options}>
      {subjectOptions.map((option) => (
        <ChipButton
          key={option.value}
          label={option.label}
          active={value === option.value}
          activeVariant="primary"
          size="sm"
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
});
