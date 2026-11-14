import { View, Text, StyleSheet } from 'react-native';
import appConfig from '../../app.json';

const VERSION = appConfig?.expo?.version || '1.0.0';

const Watermark = () => {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.text}>Prajwal v{VERSION}. Made with ❤️ in Bhubaneswar</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 'auto',
    paddingTop: 24,
    paddingBottom: 16,
  },
  text: {
    fontSize: 12,
    color: '#8A97B5',
    opacity: 0.7,
    letterSpacing: 0.3,
    textAlign: 'center',
  },
});

export default Watermark;
