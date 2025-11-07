import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type AppLogoProps = {
  size?: number;
  fontSize?: number;
};

const AppLogo: React.FC<AppLogoProps> = ({ size = 100, fontSize = 24 }) => {
  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.text, { fontSize }]}>DA</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default AppLogo;
