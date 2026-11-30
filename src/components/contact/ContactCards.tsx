import { StyleSheet, View } from 'react-native';
import { InfoCard } from '@/components/contact/InfoCard';
import { contactMethods } from '@/constants/contact';

export function ContactCards() {
  return (
    <View style={styles.cards}>
      {contactMethods.map((method) => (
        <InfoCard key={method.title} {...method} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cards: {
    gap: 10,
    paddingHorizontal: 16,
  },
});
