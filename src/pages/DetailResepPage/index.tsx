import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    Image,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    SafeAreaView,
    Alert,
} from 'react-native';

import Star from '../../assets/star.svg';
import Heart from '../../assets/heart-outline.svg';
import LoveRed from '../../assets/lovered.svg';
import Clock from '../../assets/clock.svg';
import Check from '../../assets/check.svg';
import ChevronDown from '../../assets/chevrondown.svg';
import LoveOutline from '../../assets/heart-outline.svg';
import Utensils from '../../assets/utensils.svg';
import UtensilsRed from '../../assets/utensilsred.svg';
import CoverImage from '../../assets/coverimage.svg';

import { Gap, BottomNav } from '../../components';
import { getFirestore, doc, onSnapshot, setDoc, deleteDoc, collection } from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';
import { fullRecipes } from '../../data/recipes';

const DetailResepPage = ({ route, navigation }) => {
    const { recipe } = route.params;

    const [isIngredientsExpanded, setIsIngredientsExpanded] = useState(false);
    const [isStepsExpanded, setIsStepsExpanded] = useState(false);
    const [isFav, setIsFav] = useState(false);
    const [isCooked, setIsCooked] = useState(false);
    const [userName, setUserName] = useState('User');
    const [relatedRecipes, setRelatedRecipes] = useState([]);

    const PEEK_LIMIT = 2;


    useEffect(() => {
        const auth = getAuth();
        const user = auth.currentUser;
        if (user) {
            setUserName(user.displayName || 'User');
            const db = getFirestore();
            const userDocRef = doc(db, 'users', user.uid);
            const unsub = onSnapshot(userDocRef, (doc) => {
                if (doc.exists) {
                    setUserName(doc.data().name || user.displayName || 'User');
                }
            });
            return () => unsub();
        }
    }, []);


    useEffect(() => {
        const fetchRelated = async () => {
            try {
                const db = getFirestore();
                const unsub = onSnapshot(collection(db, 'recipes'), (snapshot) => {
                    const fetched = snapshot.docs
                        .map(doc => {
                            const data = doc.data();
                            const localRecipe = fullRecipes.find(r => r.id === doc.id);
                            return {
                                id: doc.id,
                                ...data,
                                image: localRecipe ? localRecipe.image : null,
                            };
                        })
                        .filter(item => item.category === recipe.category && item.id !== recipe.id);

                    setRelatedRecipes(fetched);
                });

                return () => unsub();
            } catch (err) {
                console.error("Error fetching related recipes:", err);
            }
        };

        fetchRelated();
    }, [recipe]);


    useEffect(() => {
        const auth = getAuth();
        const user = auth.currentUser;
        if (user && recipe) {
            const db = getFirestore();
            const favRef = doc(db, 'users', user.uid, 'favorites', recipe.id);
            const cookedRef = doc(db, 'users', user.uid, 'cooked', recipe.id);

            const unsubFav = onSnapshot(favRef, (doc) => {
                setIsFav(doc.exists);
            });
            const unsubCooked = onSnapshot(cookedRef, (doc) => {
                setIsCooked(doc.exists);
            });

            return () => {
                unsubFav();
                unsubCooked();
            };
        }
    }, [recipe]);

    const toggleFavorite = async () => {
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) return;

        const db = getFirestore();
        const docRef = doc(db, 'users', user.uid, 'favorites', recipe.id);

        if (isFav) {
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

    const toggleCooked = async () => {
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) return;

        const db = getFirestore();
        const docRef = doc(db, 'users', user.uid, 'cooked', recipe.id);

        if (isCooked) {
            await deleteDoc(docRef);
        } else {
            await setDoc(docRef, {
                id: recipe.id,
                title: recipe.title,
            });
        }
    };

    const getDisplayItems = (items, isExpanded) => {
        if (isExpanded || items.length <= PEEK_LIMIT) {
            return items;
        }
        return items.slice(0, PEEK_LIMIT);
    };

    const recipeIngredients = recipe.ingredients || [
        '2 piring nasi',
        '2 butir telur',
        '1 sdm kecap manis',
        '50g kacang polong',
    ];
    const recipeSteps = recipe.steps || [
        'Panaskan minyak.',
        'Masukkan telur dan aduk.',
        'Tambahkan nasi, kecap, dan bumbu lainnya.',
        'Masak hingga matang dan sajikan.',
    ];

    const displayIngredients = getDisplayItems(
        recipeIngredients,
        isIngredientsExpanded,
    );
    const displaySteps = getDisplayItems(recipeSteps, isStepsExpanded);

    const isIngredientsPeek =
        recipeIngredients.length > PEEK_LIMIT && !isIngredientsExpanded;
    const isStepsPeek = recipeSteps.length > PEEK_LIMIT && !isStepsExpanded;

    return (
        <SafeAreaView style={styles.safeArea}>
            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <Text style={styles.hello}>Hallo {userName}!!!</Text>
                    <Text style={styles.logo}>CookEasy</Text>
                </View>

                <Gap height={10} />

                <View style={styles.imageWrapper}>
                    <Image source={recipe.image} style={styles.foodImage} />
                    <CoverImage width="100%" height={140} style={styles.gradientOverlay} preserveAspectRatio="none" />

                    <View style={styles.mainIconsWrapper}>
                        <TouchableOpacity style={styles.iconButton} onPress={toggleFavorite}>
                            {isFav ? <LoveRed width={26} height={26} /> : <Heart width={26} height={26} />}
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.iconButton} onPress={toggleCooked}>
                            {isCooked ? <UtensilsRed width={26} height={26} /> : <Utensils width={26} height={26} />}
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity onPress={() => Alert.alert('Deskripsi', recipe.description)}>
                        <Text style={styles.resepTitle} numberOfLines={2}>
                            {recipe.title}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.detailInfoRow}>
                        <View style={styles.infoItem}>
                            <Star width={16} height={16} />
                            <Text style={styles.infoText}>4.5</Text>
                        </View>

                        <View style={styles.infoItem}>
                            <Clock width={16} height={16} />
                            <Text style={styles.infoText}>{recipe.time || '30 Menit'}</Text>
                        </View>

                        <View style={styles.infoItem}>
                            <Text style={styles.infoText}>By {recipe.authorName || 'CookEasy'}</Text>
                        </View>
                    </View>
                </View>

                <Gap height={15} />

                <View style={styles.card}>
                    <TouchableOpacity
                        style={styles.cardHeader}
                        onPress={() => setIsIngredientsExpanded(!isIngredientsExpanded)}
                        activeOpacity={0.7}>
                        <Text style={styles.cardTitle}>Bahan bahan:</Text>
                        <ChevronDown
                            width={26}
                            height={26}
                            style={{
                                transform: [
                                    { rotate: isIngredientsExpanded ? '0deg' : '-90deg' },
                                ],
                            }}
                        />
                    </TouchableOpacity>

                    <View style={isIngredientsPeek ? styles.peekDivider : styles.divider}>
                        {displayIngredients.map((item, index) => (
                            <View key={index} style={styles.checkboxRow}>
                                <Check width={20} height={20} />
                                <Text style={styles.listText}>{item}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                <Gap height={15} />

                <View style={styles.card}>
                    <TouchableOpacity
                        style={styles.cardHeader}
                        onPress={() => setIsStepsExpanded(!isStepsExpanded)}
                        activeOpacity={0.7}>
                        <Text style={styles.cardTitle}>Cara memasak:</Text>
                        <ChevronDown
                            width={26}
                            height={26}
                            style={{
                                transform: [{ rotate: isStepsExpanded ? '0deg' : '-90deg' }],
                            }}
                        />
                    </TouchableOpacity>

                    <View style={isStepsPeek ? styles.peekDivider : styles.divider}>
                        {displaySteps.map((step, index) => (
                            <Text key={index} style={styles.instructions}>
                                {index + 1}. {step}
                            </Text>
                        ))}
                    </View>
                </View>

                <Gap height={20} />

                <Text style={styles.relatedTitle}>Resep terkait:</Text>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.relatedScrollContainer}>
                    {relatedRecipes.map(item => (
                        <TouchableOpacity
                            key={item.id}
                            style={styles.relatedCard}
                            activeOpacity={0.85}
                            onPress={() =>

                                navigation.replace('DetailResepPage', { recipe: item })
                            }>
                            <Image source={item.image} style={styles.relatedImg} />

                            <View style={styles.topIcons}>
                                <LoveOutline width={20} height={20} />
                                <Utensils width={20} height={20} />
                            </View>

                            <View style={styles.relatedBottom}>
                                <Text style={styles.relatedFoodTitle} numberOfLines={2}>
                                    {item.title}
                                </Text>

                                <View style={styles.relatedBottomRow}>
                                    <Text style={styles.relatedByUser}>By {item.authorName || 'CookEasy'}</Text>

                                    <View style={styles.relatedRatingRow}>
                                        <Text style={styles.relatedRatingText}>4.5</Text>
                                        <Star width={12} height={12} />
                                    </View>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                <Gap height={100} />
            </ScrollView>

            <BottomNav navigation={navigation} />
        </SafeAreaView >
    );
};

export default DetailResepPage;

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#EEF9F5',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingTop: 10,
    },
    hello: {
        fontFamily: 'Poppins-SemiBold',
        fontSize: 16,
        color: '#000',
    },
    logo: {
        fontFamily: 'Poppins-Bold',
        fontSize: 18,
        color: '#009885',
    },
    imageWrapper: {
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        marginHorizontal: 15,
    },
    foodImage: {
        width: '100%',
        height: 260,
    },
    gradientOverlay: {
        position: 'absolute',
        bottom: 0,
        height: 140,
        width: '100%',
    },

    mainIconsWrapper: {
        position: 'absolute',
        top: 12,
        right: 12,
        flexDirection: 'column',
        gap: 10,
        zIndex: 10,
    },
    iconButton: {
        backgroundColor: 'rgba(255,255,255,0.3)',
        padding: 8,
        borderRadius: 40,
    },

    resepTitle: {
        position: 'absolute',
        bottom: 85,
        left: 20,
        right: 20,
        fontFamily: 'Poppins-Bold',
        fontSize: 24,
        color: '#fff',
        lineHeight: 30,
    },
    detailInfoRow: {
        position: 'absolute',
        bottom: 25,
        left: 20,
        right: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    infoText: {
        color: '#fff',
        fontFamily: 'Poppins-SemiBold',
        fontSize: 14,
    },
    card: {
        backgroundColor: '#CDEBE2',
        marginHorizontal: 15,
        paddingHorizontal: 15,
        paddingTop: 15,
        paddingBottom: 5,
        borderRadius: 14,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 15,
    },
    cardTitle: {
        fontFamily: 'Poppins-SemiBold',
        fontSize: 18,
        color: '#27705B',
    },
    divider: {
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: 'rgba(39, 112, 91, 0.3)',
        paddingBottom: 15,
    },
    peekDivider: {
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: 'rgba(39, 112, 91, 0.3)',
        paddingBottom: 15,
    },
    checkboxRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 12,
        gap: 10,
        paddingRight: 10,
    },
    listText: {
        fontFamily: 'Poppins-Regular',
        fontSize: 16,
        color: '#333',
        flex: 1,
    },
    instructions: {
        marginTop: 12,
        fontFamily: 'Poppins-Regular',
        fontSize: 15,
        color: '#333',
        lineHeight: 26,
        paddingRight: 10,
    },
    relatedTitle: {
        marginLeft: 15,
        fontFamily: 'Poppins-SemiBold',
        fontSize: 18,
        color: '#333',
    },
    relatedScrollContainer: {
        paddingRight: 15,
        paddingLeft: 0,
    },
    relatedCard: {
        marginLeft: 15,
        marginTop: 10,
        width: 150,
        backgroundColor: '#009885',
        borderRadius: 13,
        overflow: 'hidden',
    },
    relatedImg: {
        width: '100%',
        height: 90,
        resizeMode: 'cover',
    },
    topIcons: {
        position: 'absolute',
        top: 6,
        left: 6,
        flexDirection: 'column',
        gap: 5,
        borderRadius: 5,
    },
    relatedBottom: {
        paddingHorizontal: 8,
        paddingVertical: 10,
    },
    relatedFoodTitle: {
        fontFamily: 'Poppins-SemiBold',
        fontSize: 13,
        color: '#fff',
        width: '100%',
    },
    relatedBottomRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    relatedByUser: {
        fontSize: 10,
        color: '#fff',
        flex: 1,
    },
    relatedRatingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    relatedRatingText: {
        fontSize: 11,
        color: '#FFD700',
        fontFamily: 'Poppins-SemiBold',
    },
});