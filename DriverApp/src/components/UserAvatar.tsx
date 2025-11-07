import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type UserAvatarProps = {
  name?: string;
  size?: number;
  fontSize?: number;
};

const UserAvatar: React.FC<UserAvatarProps> = ({ 
  name = 'Driver', 
  size = 100, 
  fontSize = 36 
}) => {
  const initial = name ? name.charAt(0).toUpperCase() : 'D';
  
  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.text, { fontSize }]}>{initial}</Text>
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

export default UserAvatar;
