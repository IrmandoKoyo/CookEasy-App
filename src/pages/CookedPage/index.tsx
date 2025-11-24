import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  SafeAreaView,
  Modal,
  TouchableWithoutFeedback,
  RefreshControl,
} from 'react-native';

import { fullRecipes } from '../../data/recipes';

import Star from '../../assets/star.svg';
import Filter from '../../assets/filter.svg';
import LoveRed from '../../assets/lovered.svg';
import LoveOutline from '../../assets/heart-outline.svg';
import UtensilsRed from '../../assets/utensilsred.svg';
import Close from '../../assets/close.svg';

import { Gap, BottomNav } from '../../components';
import { getFirestore, collection, onSnapshot, doc, deleteDoc, setDoc } from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';

const numColumns = 2;

const formatData = (data, columns) => {
  const dataList = [...data];
  const numberOfFullRows = Math.floor(dataList.length / columns);
  let numberOfElementsLastRow = dataList.length - numberOfFullRows * columns;

  while (numberOfElementsLastRow !== columns && numberOfElementsLastRow !== 0) {
    dataList.push({ id: `blank-${numberOfElementsLastRow}`, empty: true });
    numberOfElementsLastRow++;
  }
  return dataList;
};

const CookedPage = ({ navigation }) => {
  const [cookedRecipes, setCookedRecipes] = useState([]);
  const [userName, setUserName] = useState('User');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isFilterVisible, setFilterVisible] = useState(false);
  const [activeFilter, setActiveFilter] = useState('default');

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (user) {
      const db = getFirestore();

      const userDocRef = doc(db, 'users', user.uid);
      const unsubUser = onSnapshot(userDocRef, (doc) => {
        if (doc.exists) {
          const data = doc.data();
          setUserName(data.name || user.displayName || 'User');
        } else {
          setUserName(user.displayName || 'User');
        }
      });

      const cookedColRef = collection(db, 'users', user.uid, 'cooked');
      const unsubCooked = onSnapshot(cookedColRef, (snapshot) => {
        const fetchedCooked = snapshot.docs.map(doc => {
          const data = doc.data();
          let imageSource = null;
          if (data.image === 'local' || !data.image) {
            const localRecipe = fullRecipes.find(r => r.id === data.id);
            if (localRecipe) imageSource = localRecipe.image;
          } else {
            imageSource = data.image;
          }
          return {
            ...data,
            image: imageSource
          };
        });
        setCookedRecipes(fetchedCooked);
      });

      const favColRef = collection(db, 'users', user.uid, 'favorites');
      const unsubFav = onSnapshot(favColRef, (snapshot) => {
        const favIds = snapshot.docs.map(doc => doc.id);
        setFavorites(favIds);
      });

      return () => {
        unsubUser();
        unsubCooked();
        unsubFav();
      };
    }
  }, []);

  const toggleFavorite = async (recipe) => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) return;

    const db = getFirestore();
    const docRef = doc(db, 'users', user.uid, 'favorites', recipe.id);

    if (favorites.includes(recipe.id)) {
      await deleteDoc(docRef);
    } else {
      await setDoc(docRef, {
        id: recipe.id,
        title: recipe.title,
        image: recipe.image ? "local" : null,
        category: recipe.category || '',
        rating: recipe.rating || 4.5
      });
    }
  };

  const toggleCooked = async (recipe) => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) return;

    const db = getFirestore();
    const docRef = doc(db, 'users', user.uid, 'cooked', recipe.id);

    await deleteDoc(docRef);
  };

  const getProcessedRecipes = () => {
    let processed = cookedRecipes;

    processed = processed.filter(item =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (activeFilter === 'az') {
      processed = [...processed].sort((a, b) => a.title.localeCompare(b.title));
    } else if (activeFilter === 'za') {
      processed = [...processed].sort((a, b) => b.title.localeCompare(a.title));
    }

    return processed;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.hello}>Hallo {userName}!!!</Text>
          <Text style={styles.logoText}>CookEasy</Text>
        </View>

        <Gap height={10} />

        <View style={styles.searchContainer}>
          <TextInput
            placeholder="Cari resep anda"
            placeholderTextColor="#0000004c"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Close width={20} height={20} />
          </TouchableOpacity>
        </View>

        <Gap height={15} />

        <View style={styles.titleRow}>
          <Text style={styles.sectionTitle}>Makanan yang sudah dimasak</Text>
          <TouchableOpacity onPress={() => setFilterVisible(true)}>
            <Filter width={17} height={17} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={formatData(getProcessedRecipes(), numColumns)}
          keyExtractor={item => item.id}
          numColumns={numColumns}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.gridContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#009885']} />
          }
          ListFooterComponent={
            <Text style={styles.footerText}>Masak lebih banyak!!</Text>
          }
          renderItem={({ item }) => {
            if (item.empty === true) {
              return <View style={[styles.card, styles.cardEmpty]} />;
            }

            const isFav = favorites.includes(item.id);

            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate('DetailResepPage', { recipe: item })
                }>
                <Image source={item.image} style={styles.foodImage} />

                <View style={styles.topIcons}>
                  <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => toggleFavorite(item)}
                  >
                    {isFav ? (
                      <LoveRed width={26} height={26} />
                    ) : (
                      <LoveOutline width={26} height={26} />
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => toggleCooked(item)}
                  >

                    <UtensilsRed width={26} height={26} />
                  </TouchableOpacity>
                </View>

                <View style={styles.bottomOverlay}>
                  <Text style={styles.foodTitle} numberOfLines={1}>
                    {item.title}
                  </Text>

                  <View style={styles.bottomRow}>
                    <Text style={styles.byUser}>By {item.authorName || 'CookEasy'}</Text>
                    <View style={styles.ratingRow}>
                      <Text style={styles.ratingText}>{item.rating || 4.5}</Text>
                      <Star width={14} height={14} />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      <BottomNav navigation={navigation} />

      <Modal
        animationType="fade"
        transparent={true}
        visible={isFilterVisible}
        onRequestClose={() => setFilterVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setFilterVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Filter & Urutkan</Text>
              <Gap height={15} />

              <TouchableOpacity
                style={styles.filterOption}
                onPress={() => { setActiveFilter('default'); setFilterVisible(false); }}
              >
                <Text style={[styles.filterText, activeFilter === 'default' && styles.activeFilterText]}>Default</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.filterOption}
                onPress={() => { setActiveFilter('az'); setFilterVisible(false); }}
              >
                <Text style={[styles.filterText, activeFilter === 'az' && styles.activeFilterText]}>A - Z (Nama)</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.filterOption}
                onPress={() => { setActiveFilter('za'); setFilterVisible(false); }}
              >
                <Text style={[styles.filterText, activeFilter === 'za' && styles.activeFilterText]}>Z - A (Nama)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

    </SafeAreaView>
  );
};

export default CookedPage;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EEF9F5',
  },
  container: {
    flex: 1,
    backgroundColor: '#EEF9F5',
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  hello: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 16,
    color: '#000',
  },
  logoText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 16,
    color: '#009885',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#22A5974C',
    borderRadius: 18,
    paddingHorizontal: 15,
    height: 45,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#000',
    fontFamily: 'Poppins-Regular',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  sectionTitle: {
    color: '#000',
    fontFamily: 'Poppins-Medium',
    fontSize: 16,
  },
  gridContainer: {
    paddingBottom: 90,
    marginTop: 5,
  },
  card: {
    backgroundColor: '#009885',
    borderRadius: 13,
    margin: 6,
    flex: 1,
    overflow: 'hidden',
    elevation: 9,
    borderWidth: 1,
    borderColor: '#a8a8a8ff',
  },
  cardEmpty: {
    backgroundColor: 'transparent',
    elevation: 0,
    borderWidth: 0,
    borderColor: 'transparent',
  },
  foodImage: {
    width: '100%',
    height: 100,
    resizeMode: 'cover',
  },

  topIcons: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'column',
    gap: 8,
  },
  iconButton: {
    borderRadius: 50,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0)',
  },

  bottomOverlay: {
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  foodTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    color: '#fff',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  byUser: {
    fontSize: 10,
    color: '#fff',
    fontFamily: 'Poppins-Regular',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    color: '#FFD700',
    fontFamily: 'Poppins-SemiBold',
  },

  footerText: {
    textAlign: 'center',
    fontFamily: 'Poppins-Medium',
    fontSize: 16,
    color: '#000000',
    marginTop: 20,
    marginBottom: 10,
  },


  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    width: '80%',
    borderRadius: 20,
    padding: 20,
    elevation: 5,
  },
  modalTitle: {
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: '#009885',
    textAlign: 'center',
    marginBottom: 10,
  },
  filterOption: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  filterText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 16,
    color: '#333',
  },
  activeFilterText: {
    fontFamily: 'Poppins-Bold',
    color: '#009885',
  },
});