import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import React from 'react';
import { BackButton } from '../../../assets';

const Button = ({
  label,
  color = '#009885',
  textColor = '#ffffffff',
  type,
  icon,
  onPress,
  style,
  disabled,
}) => {
  if (type === 'icon-only') {
    return (
      <TouchableOpacity activeOpacity={0.7} onPress={onPress} disabled={disabled}>
        {icon === 'icon-back' && <BackButton />}
      </TouchableOpacity>
    );
  }
  return (
    <TouchableOpacity
      style={[styles.button(color), style, disabled && { opacity: 0.5 }]}
      activeOpacity={0.5}
      onPress={onPress}
      disabled={disabled}>
      <Text style={styles.text(textColor)}>{label}</Text>
    </TouchableOpacity>
  );
};

export default Button;

const styles = StyleSheet.create({
  button: (color) => ({
    backgroundColor: color,
    padding: 12,
    borderRadius: 100,
  }),
  text: (textColor) => ({
    textAlign: 'center',
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: textColor,
  }),
});