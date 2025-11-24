import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  Alert,
  RefreshControl,
} from 'react-native';

import { Gap, Button, BottomNav } from '../../components';
import { getAuth, signOut } from '@react-native-firebase/auth';
import { getFirestore, doc, getDoc, onSnapshot, collection, query, where } from '@react-native-firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import Star from '../../assets/star.svg';
import LoveRed from '../../assets/lovered.svg';
import UtensilsRed from '../../assets/utensilsred.svg';
import Mail from '../../assets/mail.png';

import { fullRecipes } from '../../data/recipes';

const ProfilePage = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState({
    name: 'Loading...',
    email: 'Loading...',
    photoUrl: 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671142.jpg',
  });
  const [favCount, setFavCount] = useState(0);
  const [cookedCount, setCookedCount] = useState(0);
  const [myRecipes, setMyRecipes] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchUserData = React.useCallback(async () => {
    const auth = getAuth();
    const currentUser = auth.currentUser;
    const db = getFirestore();

    if (currentUser) {
      try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists) {
          const data = userDoc.data();
          setUserProfile({
            name: data.name || currentUser.displayName || 'No Name',
            email: data.email || currentUser.email || 'No Email',
            photoUrl: data.photoUrl || currentUser.photoURL || 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671142.jpg',
          });
        } else {
          setUserProfile({
            name: currentUser.displayName || 'No Name',
            email: currentUser.email || 'No Email',
            photoUrl: currentUser.photoURL || 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671142.jpg',
          });
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    }
  }, []);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchUserData().then(() => {
      setRefreshing(false);
    });
  }, [fetchUserData]);

  useEffect(() => {
    const auth = getAuth();
    const currentUser = auth.currentUser;
    const db = getFirestore();

    if (currentUser) {
      // 1. Fetch User Profile Data
      fetchUserData();

      // 2. Listen for Favorites Count
      const favUnsub = onSnapshot(collection(db, 'users', currentUser.uid, 'favorites'), (snapshot) => {
        setFavCount(snapshot.size);
      });

      // 3. Listen for Cooked Count
      const cookedUnsub = onSnapshot(collection(db, 'users', currentUser.uid, 'cooked'), (snapshot) => {
        setCookedCount(snapshot.size);
      });

      // 4. Listen for My Created Recipes
      const recipesRef = collection(db, 'recipes');
      const q = query(recipesRef, where('authorId', '==', currentUser.uid));
      const recipesUnsub = onSnapshot(q, (snapshot) => {
        const fetchedRecipes = snapshot.docs.map(doc => {
          const data = doc.data();
          // Try to find local image if available, otherwise use placeholder or remote URL if implemented
          // For now, we'll try to match with fullRecipes for images if ID matches, or use a default
          const localMatch = fullRecipes.find(r => r.id === doc.id);
          return {
            id: doc.id,
            ...data,
            image: localMatch ? localMatch.image : (data.image ? { uri: data.image } : require('../../assets/null-photo.png')), // Fallback image
          };
        });
        setMyRecipes(fetchedRecipes);
      });

      return () => {
        favUnsub();
        cookedUnsub();
        recipesUnsub();
      };
    }
  }, [fetchUserData]);

  const handleLogout = async () => {
    try {
      await GoogleSignin.signOut();
    } catch (error) {
      console.error('Error signing out of Google:', error);
    }
    const auth = getAuth();
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error signing out of Firebase:', error);
    }

    navigation.reset({
      index: 0,
      routes: [{ name: 'SignIn' }],
    });
  };

  const renderProfileHeader = () => {
    return (
      <>
        <View style={styles.headerContainer}>
          <View style={styles.header}>
            <Text style={styles.logoText}>CookEasy</Text>
            <TouchableOpacity onPress={handleLogout}>
              <Text style={styles.logoutText}>Log out</Text>
            </TouchableOpacity>
          </View>

          <Gap height={20} />

          <View style={styles.profileRow}>
            <Image
              source={{
                uri: userProfile.photoUrl,
              }}
              style={styles.avatar}
            />

            <Gap width={20} />

            <View style={styles.infoColumn}>
              <Text style={styles.userName}>{userProfile.name}</Text>
              <Gap height={8} />


              <View style={styles.statRow}>
                <LoveRed width={20} height={20} />
                <Gap width={8} />
                <Text style={styles.statText}>{favCount} Favorit</Text>
              </View>

              <Gap height={8} />

              <View style={styles.statRow}>
                <UtensilsRed width={20} height={20} />
                <Gap width={8} />
                <Text style={styles.statText}>{cookedCount} Dimasak</Text>
              </View>
            </View>
          </View>

          <Gap height={20} />

          <View style={styles.emailRow}>
            <Image source={Mail} style={styles.mailIcon} />
            <Gap width={10} />
            <Text style={styles.emailText}>{userProfile.email}</Text>
          </View>

          <Gap height={20} />

          <Button
            label="Edit Profile"
            onPress={() => navigation.navigate('EditProfilePage')}
            color="#009885"
            textColor="#FFF"
            style={styles.editButton}
          />

          <Gap height={30} />
        </View>

        <Gap height={20} />

        <Text style={styles.sectionTitle}>Dibuat</Text>
        <Gap height={15} />
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <FlatList
          data={myRecipes}
          keyExtractor={item => item.id}
          numColumns={2}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#009885']} />
          }
          ListHeaderComponent={renderProfileHeader}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Belum ada resep yang dibuat.</Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() =>
                navigation.navigate('DetailResepPage', { recipe: item })
              }>
              <Image source={item.image} style={styles.foodImage} />

              <View style={styles.bottomOverlay}>
                <Text style={styles.foodTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Gap height={4} />
                <View style={styles.bottomRow}>
                  <Text style={styles.byUser}>By {item.authorName || 'Me'}</Text>
                  <View style={styles.ratingRow}>
                    <Text style={styles.ratingText}>{item.rating || 4.5}</Text>
                    <Gap width={3} />
                    <Star width={12} height={12} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      </View>

      <BottomNav navigation={navigation} />
    </SafeAreaView>
  );
};

export default ProfilePage;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EEF9F5',
  },
  container: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 100,
  },
  headerContainer: {
    backgroundColor: '#F0F0F0',
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    paddingHorizontal: 24,
    paddingTop: 20,
    elevation: 9.5,
    shadowColor: '#000000ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    overflow: 'visible',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 18,
    color: '#009885',
  },
  logoutText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 16,
    color: '#FF0202',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#DDD',
  },
  infoColumn: {
    justifyContent: 'center',
  },
  userName: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: '#000',
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    color: '#000',
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mailIcon: {
    width: 16,
    height: 12,
    resizeMode: 'contain',
  },
  emailText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: '#000',
  },
  editButton: {
    paddingVertical: 5,
    borderRadius: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 24,
  },
  sectionTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: '#000',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#009885',
    borderRadius: 15,
    margin: 8,
    flex: 1,
    overflow: 'hidden',
    elevation: 6,
  },
  foodImage: {
    width: '100%',
    height: 110,
  },
  bottomOverlay: {
    padding: 10,
  },
  foodTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 12,
    color: '#fff',
    marginBottom: 4,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  byUser: {
    fontSize: 10,
    color: '#fff',
    fontFamily: 'Poppins-Regular',
    flex: 1,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 10,
    color: '#FFD700',
    fontFamily: 'Poppins-SemiBold',
  },
  emptyText: {
    textAlign: 'center',
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    color: '#888',
    marginTop: 20,
  },
});