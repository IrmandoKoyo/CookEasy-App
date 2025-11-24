import React from 'react';
import {
    StyleSheet,
    View,
    Text,
    Image,
    TouchableOpacity,
    TextInput,
    FlatList,
    Modal,
    TouchableWithoutFeedback,
    ScrollView,
    RefreshControl,
} from 'react-native';

import { Gap, BottomNav } from '../../components';
import { getFirestore, collection, getDocs, doc, onSnapshot, setDoc, deleteDoc } from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';

import Utensils from '../../assets/utensils.svg';
import UtensilsRed from '../../assets/utensilsred.svg';
import Star from '../../assets/star.svg';
import Filter from '../../assets/filter.svg';
import LoveOutline from '../../assets/heart-outline.svg';
import LoveRed from '../../assets/lovered.svg';
import Close from '../../assets/close.svg';

import { fullRecipes } from '../../data/recipes';

const HomePage = ({ navigation }) => {
    const [recipes, setRecipes] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [refreshing, setRefreshing] = React.useState(false);
    const [userName, setUserName] = React.useState('User');
    const [favorites, setFavorites] = React.useState([]);
    const [cooked, setCooked] = React.useState([]);
    const [selectedCategory, setSelectedCategory] = React.useState('All');
    const [searchQuery, setSearchQuery] = React.useState('');


    const [isFilterVisible, setFilterVisible] = React.useState(false);
    const [activeFilter, setActiveFilter] = React.useState('default');


    React.useEffect(() => {
        const auth = getAuth();
        const user = auth.currentUser;
        if (user) {
            const db = getFirestore();
            const userDocRef = doc(db, 'users', user.uid);

            const unsubscribe = onSnapshot(userDocRef, (doc) => {
                if (doc.exists) {
                    const data = doc.data();
                    setUserName(data.name || user.displayName || 'User');
                } else {
                    setUserName(user.displayName || 'User');
                }
            });

            return () => unsubscribe();
        }
    }, []);


    const fetchData = async () => {
        try {
            const db = getFirestore();
            const auth = getAuth();
            const user = auth.currentUser;


            const querySnapshot = await getDocs(collection(db, 'recipes'));
            const fetchedRecipes = querySnapshot.docs.map(doc => {
                const data = doc.data();
                const localRecipe = fullRecipes.find(r => r.id === doc.id);
                return {
                    id: doc.id,
                    ...data,
                    image: data.image || (localRecipe ? localRecipe.image : null),
                };
            });
            setRecipes(fetchedRecipes);


            if (user) {
                const favColRef = collection(db, 'users', user.uid, 'favorites');
                const unsubFav = onSnapshot(favColRef, (snapshot) => {
                    const favIds = snapshot.docs.map(doc => doc.id);
                    setFavorites(favIds);
                });


                const cookedColRef = collection(db, 'users', user.uid, 'cooked');
                const unsubCooked = onSnapshot(cookedColRef, (snapshot) => {
                    const cookedIds = snapshot.docs.map(doc => doc.id);
                    setCooked(cookedIds);
                });

                return () => {
                    unsubFav();
                    unsubCooked();
                };
            }

        } catch (error) {
            console.error("Error fetching data: ", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    React.useEffect(() => {
        fetchData();
    }, []);

    const onRefresh = React.useCallback(() => {
        setRefreshing(true);
        fetchData();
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

        if (cooked.includes(recipe.id)) {
            await deleteDoc(docRef);
        } else {
            await setDoc(docRef, {
                id: recipe.id,
                title: recipe.title,

            });
        }
    };

    const getProcessedRecipes = () => {
        let processed = recipes.filter(item => selectedCategory === 'All' || item.category === selectedCategory);


        if (searchQuery) {
            processed = processed.filter(item =>
                item.title.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        if (activeFilter === 'favorites') {
            processed = processed.filter(item => favorites.includes(item.id));
        } else if (activeFilter === 'az') {
            processed = [...processed].sort((a, b) => a.title.localeCompare(b.title));
        } else if (activeFilter === 'za') {
            processed = [...processed].sort((a, b) => b.title.localeCompare(a.title));
        }

        return processed;
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.hello}>Hallo {userName}!!!</Text>
                <Text style={styles.logoText}>CookEasy</Text>
            </View>
            <Gap height={0} />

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
            <Gap height={7} />

            <View>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.categoriesContainer}
                >
                    {['All', 'Goreng', 'Tumis', 'Cah', 'Rebus'].map((item, i) => (
                        <TouchableOpacity
                            key={i}
                            style={[
                                styles.categoryButton,
                                selectedCategory === item && styles.categoryButtonActive
                            ]}
                            onPress={() => setSelectedCategory(item)}
                        >
                            <Text style={[
                                styles.categoryText,
                                selectedCategory === item && styles.categoryTextActive
                            ]}>{item}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>
            <Gap height={9} />

            <View style={styles.titleRow}>
                <Text style={styles.sectionTitle}>Berbagai macam resep...</Text>
                <TouchableOpacity onPress={() => setFilterVisible(true)}>
                    <Filter width={17} height={17} />
                </TouchableOpacity>
            </View>
            <Gap height={9} />

            <FlatList
                data={getProcessedRecipes()}
                keyExtractor={item => item.id}
                numColumns={2}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.gridContainer}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#009885']} />
                }
                renderItem={({ item }) => {
                    const isFav = favorites.includes(item.id);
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
                                <TouchableOpacity onPress={() => toggleFavorite(item)}>
                                    {isFav ? (
                                        <LoveRed width={20} height={20} />
                                    ) : (
                                        <LoveOutline width={20} height={20} fill="#FFF" />
                                    )}
                                </TouchableOpacity>
                                <Gap height={4} />
                                <TouchableOpacity onPress={() => toggleCooked(item)}>
                                    {isCooked ? (
                                        <UtensilsRed width={20} height={20} />
                                    ) : (
                                        <Utensils width={20} height={20} fill="#FFF" />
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
                                        <Text style={styles.ratingText}>4.5</Text>
                                        <Gap width={3} />
                                        <Star width={14} height={14} />
                                    </View>
                                </View>
                            </View>
                        </TouchableOpacity>
                    );
                }}
            />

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

                            <TouchableOpacity
                                style={styles.filterOption}
                                onPress={() => { setActiveFilter('favorites'); setFilterVisible(false); }}
                            >
                                <Text style={[styles.filterText, activeFilter === 'favorites' && styles.activeFilterText]}>Favorit Saya</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>

        </View>
    );
};

export default HomePage;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#EEF9F5',
        paddingHorizontal: 10,
        paddingTop: 10,
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    hello: {
        fontFamily: 'Poppins-SemiBold',
        fontSize: 14,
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
    },

    categoriesContainer: {
        flexDirection: 'row',
        gap: 1,
        paddingRight: 0,
    },
    categoryButton: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#22A5974C',
        borderRadius: 9,
        width: 80,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    categoryButtonActive: {
        backgroundColor: '#009885',
        borderColor: '#009885',
    },
    categoryText: {
        color: '#009885',
        fontSize: 14,
        fontFamily: 'Poppins-Light',
    },
    categoryTextActive: {
        color: '#FFFFFF',
        fontFamily: 'Poppins-Medium',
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
        elevation: 0,
        borderWidth: 1,
        borderColor: '#a8a8a8ff',
    },

    foodImage: {
        width: '100%',
        height: 80,
        resizeMode: 'cover',
    },

    topIcons: {
        position: 'absolute',
        top: 6,
        left: 6,
        zIndex: 1,
    },

    bottomOverlay: {
        paddingHorizontal: 8,
        paddingVertical: 10,
    },

    foodTitle: {
        fontFamily: 'Poppins-SemiBold',
        fontSize: 13,
        color: '#FFF',
    },

    bottomRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    byUser: {
        fontSize: 10,
        color: '#FFF',
    },

    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratingText: {
        fontSize: 11,
        color: '#FFD700',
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