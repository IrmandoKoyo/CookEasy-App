import {
    StyleSheet,
    View,
    Text,
    Image,
    TextInput,
    FlatList,
    TouchableOpacity,
    SafeAreaView,
    Modal,
    TouchableWithoutFeedback,
    RefreshControl,
} from 'react-native';
import React, { useState, useEffect } from 'react';

import { Gap, BottomNav } from '../../components';
import { fullRecipes } from '../../data/recipes';

import Star from '../../assets/star.svg';
import Filter from '../../assets/filter.svg';
import LoveRed from '../../assets/lovered.svg';
import LoveOutline from '../../assets/heart-outline.svg';
import Utensils from '../../assets/utensils.svg';
import UtensilsRed from '../../assets/utensilsred.svg';
import Close from '../../assets/close.svg';

import { getFirestore, collection, onSnapshot, doc, deleteDoc, setDoc } from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';

const numColumns = 2;

const formatData = (data, columns) => {
    const dataList = [...data];
    const fullRows = Math.floor(dataList.length / columns);
    let lastRowCount = dataList.length - fullRows * columns;

    while (lastRowCount !== 0 && lastRowCount !== columns) {
        dataList.push({ id: `blank-${lastRowCount}`, empty: true });
        lastRowCount++;
    }
    return dataList;
};

const FavoritePage = ({ navigation }) => {
    const [favoriteRecipes, setFavoriteRecipes] = useState([]);
    const [userName, setUserName] = useState('User');
    const [searchQuery, setSearchQuery] = useState('');
    const [cooked, setCooked] = useState([]);
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = React.useCallback(() => {
        setRefreshing(true);
        setTimeout(() => {
            setRefreshing(false);
        }, 1000);
    }, []);


    const [isFilterVisible, setFilterVisible] = useState(false);
    const [activeFilter, setActiveFilter] = useState('default');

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


            const favColRef = collection(db, 'users', user.uid, 'favorites');
            const unsubFav = onSnapshot(favColRef, (snapshot) => {
                const fetchedFavs = snapshot.docs.map(doc => {
                    const data = doc.data();

                    let imageSource = null;
                    if (data.image === 'local') {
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
                setFavoriteRecipes(fetchedFavs);
            });


            const cookedColRef = collection(db, 'users', user.uid, 'cooked');
            const unsubCooked = onSnapshot(cookedColRef, (snapshot) => {
                const cookedIds = snapshot.docs.map(doc => doc.id);
                setCooked(cookedIds);
            });

            return () => {
                unsubUser();
                unsubFav();
                unsubCooked();
            };
        }
    }, []);

    const toggleFavorite = async (recipe) => {
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) return;

        const db = getFirestore();
        const docRef = doc(db, 'users', user.uid, 'cooked', recipe.id);

        if (cooked.includes(recipe.id)) {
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

    const getProcessedRecipes = () => {
        let processed = favoriteRecipes;


        if (searchQuery) {
            processed = processed.filter(item =>
                item.title.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }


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
                        placeholderTextColor="#0000004C"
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
                    <Text style={styles.sectionTitle}>Resep yang anda simpan</Text>
                    <TouchableOpacity onPress={() => setFilterVisible(true)}>
                        <Filter width={17} height={17} />
                    </TouchableOpacity>
                </View>
                <Gap height={5} />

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
                        <>
                            <Gap height={20} />
                            <Text style={styles.footerText}>Tambah koleksi resep anda</Text>
                            <Gap height={10} />
                        </>
                    }
                    renderItem={({ item }) => {
                        if (item.empty) {
                            return <View style={[styles.card, styles.cardEmpty]} />;
                        }

                        const isCooked = cooked.includes(item.id);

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

                                        <LoveRed width={26} height={26} />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.iconButton}
                                        onPress={() => toggleCooked(item)}
                                    >
                                        {isCooked ? (
                                            <UtensilsRed width={26} height={26} />
                                        ) : (
                                            <Utensils width={26} height={26} fill="#FFF" />
                                        )}
                                    </TouchableOpacity>

                                </View>

                                <View style={styles.bottomOverlay}>
                                    <Text style={styles.foodTitle} numberOfLines={1}>
                                        {item.title}
                                    </Text>
                                    <Gap height={4} />
                                    <View style={styles.bottomRow}>
                                        <Text style={styles.byUser}>By {item.authorName || 'CookEasy'}</Text>
                                        <View style={styles.ratingRow}>
                                            <Text style={styles.ratingText}>{item.rating || 4.5}</Text>
                                            <Gap width={3} />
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

export default FavoritePage;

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
    },
    sectionTitle: {
        color: '#000',
        fontFamily: 'Poppins-Medium',
        fontSize: 16,
    },
    gridContainer: {
        paddingBottom: 90,
    },
    card: {
        backgroundColor: '#009885',
        borderRadius: 13,
        margin: 6,
        flex: 1,
        overflow: 'hidden',
        elevation: 9,
        borderWidth: 1,
        borderColor: '#a8a8a8',
    },
    cardEmpty: {
        backgroundColor: 'transparent',
        elevation: 0,
        borderWidth: 0,
    },
    foodImage: {
        width: '100%',
        height: 100,
    },
    topIcons: {
        position: 'absolute',
        top: 8,
        left: 8,
    },
    iconButton: {
        width: 32,
        height: 32,
        borderRadius: 50,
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
    },
    byUser: {
        fontSize: 10,
        color: '#fff',
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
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
        color: '#000',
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