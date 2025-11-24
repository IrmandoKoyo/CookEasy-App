import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { useRoute } from '@react-navigation/native';



import HomeBar from '../../../assets/homebar.svg';
import UtensilsActiveBar from '../../../assets/utensilsactivebar.svg';
import PlusActiveBar from '../../../assets/plusactivebar.svg';
import LoveActiveBar from '../../../assets/loveactivebar.svg';
import UserActiveBar from '../../../assets/useractivebar.svg';


import HomeOffBar from '../../../assets/homeoffbar.svg';
import UtensilsBar from '../../../assets/utensilsbar.svg';
import PlusBar from '../../../assets/plusbar.svg';
import LoveBar from '../../../assets/lovebar.svg';
import UserBar from '../../../assets/userbar.svg';


const BottomNav = ({ navigation }) => {
  const route = useRoute();
  const currentRoute = route.name;

  return (
    <View style={styles.navbar}>
      <TouchableOpacity onPress={() => navigation.navigate('HomePage')}>
        {currentRoute === 'HomePage' ? (
          <HomeBar width={26} height={26} />
        ) : (
          <HomeOffBar width={26} height={26} />
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('CookedPage')}>
        {currentRoute === 'CookedPage' ? (
          <UtensilsActiveBar width={26} height={26} />
        ) : (
          <UtensilsBar width={26} height={26} />
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('AddRecipePage')}>
        {currentRoute === 'AddRecipePage' ? (
          <PlusActiveBar width={26} height={26} />
        ) : (
          <PlusBar width={26} height={26} />
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('FavoritePage')}>
        {currentRoute === 'FavoritePage' ? (
          <LoveActiveBar width={26} height={26} />
        ) : (
          <LoveBar width={26} height={26} />
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('ProfilePage')}>
        {currentRoute === 'ProfilePage' ? (
          <UserActiveBar width={26} height={26} />
        ) : (
          <UserBar width={26} height={26} />
        )}
      </TouchableOpacity>
    </View>
  );
};

export default BottomNav;


const styles = StyleSheet.create({
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    paddingVertical: 5,
    borderTopWidth: 1,
    borderTopColor: '#22A5974C',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    elevation: 20,
    zIndex: 100,
  },
});