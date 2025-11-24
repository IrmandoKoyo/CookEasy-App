import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
} from 'react-native';

import ChevronDown from '../../assets/chevrondown.svg';
import AddCircle from '../../assets/addcircle.svg';
import Photo from '../../assets/photo.svg';
import Close from '../../assets/close.svg';

import { Gap, Button, BottomNav } from '../../components';
import { getFirestore, collection, addDoc, doc, getDoc } from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';
import { launchImageLibrary } from 'react-native-image-picker';

const CATEGORIES = ['Goreng', 'Tumis', 'Cah', 'Rebus'];

const PEEK_LIMIT_INGREDIENTS = 5;
const PEEK_LIMIT_STEPS = 3;

const TagInputItem = ({ text, onRemove }) => (
  <View style={tagStyles.tagContainer}>
    <Text style={tagStyles.tagText}>{text}</Text>
    <TouchableOpacity onPress={onRemove} style={tagStyles.removeButton}>
      <Close width={10} height={10} style={tagStyles.closeIconStyle} />
    </TouchableOpacity >
  </View >
);

const StepItem = ({ text, index, onRemove }) => (
  <View style={tagStyles.stepContainer}>
    <Text style={tagStyles.stepText}>{`${index + 1}. ${text}`}</Text>
    < TouchableOpacity onPress={onRemove} style={tagStyles.removeButton} >
      <Close width={10} height={10} style={tagStyles.closeIconStyle} />
    </TouchableOpacity >
  </View >
);

const AddRecipePage = ({ navigation }) => {
  const [ingredients, setIngredients] = useState([]);
  const [steps, setSteps] = useState([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newIngredient, setNewIngredient] = useState('');
  const [newStep, setNewStep] = useState('');
  const [cookingTime, setCookingTime] = useState('');

  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isIngredientsExpanded, setIsIngredientsExpanded] = useState(false);
  const [isStepsExpanded, setIsStepsExpanded] = useState(false);
  const [userName, setUserName] = useState('User');


  const [imageUri, setImageUri] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserName = async () => {
      const auth = getAuth();
      const user = auth.currentUser;
      if (user) {
        const db = getFirestore();
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setUserName(userDoc.data().name || user.displayName || 'User');
        } else {
          setUserName(user.displayName || 'User');
        }
      }
    };
    fetchUserName();
  }, []);

  const handleAddIngredient = () => {
    if (newIngredient.trim().length > 0) {
      setIngredients([...ingredients, newIngredient.trim()]);
      setNewIngredient('');
    }
  };

  const handleAddStep = () => {
    if (newStep.trim().length > 0) {
      setSteps([...steps, newStep.trim()]);
      setNewStep('');
    }
  };

  const handleImagePick = async () => {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 800,
      maxHeight: 800,
      includeBase64: true,
    };

    const result = await launchImageLibrary(options);

    if (result.didCancel) {
      console.log('User cancelled image picker');
    } else if (result.errorMessage) {
      console.log('ImagePicker Error: ', result.errorMessage);
      Alert.alert('Error', 'Gagal membuka galeri.');
    } else if (result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
      setImageBase64(result.assets[0].base64);
    }
  };

  const handlePublish = async () => {
    if (!title.trim() || !description.trim() || !selectedCategory || ingredients.length === 0 || steps.length === 0 || !cookingTime.trim()) {
      Alert.alert('Error', 'Mohon lengkapi semua data resep!');
      return;
    }

    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user) {
        Alert.alert('Error', 'Anda harus login untuk mempublikasikan resep.');
        setLoading(false);
        return;
      }

      let downloadUrl = null;
      if (imageBase64) {
        console.log('Starting recipe image upload to Cloudinary...');


        const cloudName = 'dgh9fdkdb';
        const uploadPreset = 'cookeasy_preset';

        const data = new FormData();
        data.append('file', `data:image/jpeg;base64,${imageBase64}`);
        data.append('upload_preset', uploadPreset);
        data.append('cloud_name', cloudName);

        const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST',
          body: data,
        });

        const result = await response.json();
        console.log('Cloudinary response:', result);

        if (result.secure_url) {
          downloadUrl = result.secure_url;
        } else {
          throw new Error(result.error?.message || 'Upload failed');
        }
      }

      const db = getFirestore();
      await addDoc(collection(db, 'recipes'), {
        title: title,
        description: description,
        category: selectedCategory,
        ingredients: ingredients,
        steps: steps,
        authorId: user.uid,
        authorName: userName,
        createdAt: new Date(),
        image: downloadUrl,
        time: cookingTime,
        rating: 4.5,
      });

      Alert.alert('Sukses', 'Resep berhasil dipublikasikan!', [
        {
          text: 'OK',
          onPress: () => {

            setTitle('');
            setDescription('');
            setSelectedCategory('');
            setIngredients([]);
            setSteps([]);
            setImageUri(null);
            setImageBase64(null);
            setCookingTime('');
            navigation.navigate('HomePage');
          },
        },
      ]);
    } catch (error) {
      console.error("Error adding document: ", error);
      Alert.alert('Error', 'Gagal mempublikasikan resep. Coba lagi nanti.');
    } finally {
      setLoading(false);
    }
  };

  const displayIngredients =
    isIngredientsExpanded || ingredients.length <= PEEK_LIMIT_INGREDIENTS
      ? ingredients
      : ingredients.slice(0, PEEK_LIMIT_INGREDIENTS);

  const displaySteps =
    isStepsExpanded || steps.length <= PEEK_LIMIT_STEPS
      ? steps
      : steps.slice(0, PEEK_LIMIT_STEPS);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>

          <View style={styles.header}>
            <Text style={styles.hello}>Hallo {userName}!!!</Text>
            <Text style={styles.logo}>CookEasy</Text>
          </View>

          <Gap height={10} />
          <Text style={styles.sectionTitle}>Tambahkan resep makanan Anda!</Text>
          <Gap height={15} />

          <TouchableOpacity onPress={handleImagePick} style={styles.imageInputCard}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={{ width: '100%', height: '100%', borderRadius: 18, resizeMode: 'cover' }} />
            ) : (
              <>
                <Photo width={64} height={64} style={styles.imageIcon} />
                <Text style={styles.imageInputText}>Upload Gambar Makanan Anda</Text>
              </>
            )}
          </TouchableOpacity>

          <Gap height={10} />

          <View style={styles.textInputContainer}>
            <TextInput
              placeholder="Judul resep makanan anda"
              placeholderTextColor="#6e6e6e"
              style={styles.textInput}
              value={title}
              onChangeText={setTitle}
              maxLength={45}
            />
          </View>

          <Gap height={10} />

          <View style={styles.textInputContainer}>
            <TextInput
              placeholder="Deskripsi...."
              placeholderTextColor="#6e6e6e"
              style={styles.textInput}
              value={description}
              onChangeText={setDescription}
              maxLength={200}
            />
          </View>

          <Gap height={10} />

          <View style={styles.categoryWrapper}>
            <TouchableOpacity
              style={styles.categoryInputContainer}
              onPress={() => setIsCategoryOpen(!isCategoryOpen)}
              activeOpacity={0.8}>
              <Text
                style={[
                  styles.categoryInput,
                  selectedCategory
                    ? styles.categorySelected
                    : styles.categoryPlaceholder,
                ]}>
                {selectedCategory || 'Kategori resep makaan anda..'}
              </Text>
              <ChevronDown
                width={24}
                height={24}
                style={[
                  styles.categoryIcon,
                  isCategoryOpen && styles.chevronRotated,
                ]}
              />
            </TouchableOpacity>

            {isCategoryOpen && (
              <View style={styles.dropdownContainer}>
                {CATEGORIES.map((category, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setSelectedCategory(category);
                      setIsCategoryOpen(false);
                    }}>
                    <Text style={styles.dropdownText}>{category}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <Gap height={20} />

          <View style={styles.listCard}>
            <TouchableOpacity
              style={styles.listCardHeader}
              onPress={() => setIsIngredientsExpanded(!isIngredientsExpanded)}
              activeOpacity={0.7}
              disabled={ingredients.length <= PEEK_LIMIT_INGREDIENTS}>
              <Text style={styles.listTitle}>Tambahkan Bahan bahan:</Text>
              <ChevronDown
                width={24}
                height={24}
                style={[
                  styles.listChevron,
                  isIngredientsExpanded && styles.chevronRotated,
                ]}
              />
            </TouchableOpacity>

            <View style={styles.addSection}>
              <TextInput
                placeholder="Tambahkan bahan..."
                placeholderTextColor="#8F8F8F"
                style={styles.addInput}
                value={newIngredient}
                onChangeText={setNewIngredient}
                onSubmitEditing={handleAddIngredient}
                maxLength={40}
              />
              <TouchableOpacity onPress={handleAddIngredient}>
                <AddCircle width={15} height={15} style={styles.addIcon} />
              </TouchableOpacity>
            </View>

            <View style={styles.tagListContainer}>
              {displayIngredients.map((item, index) => (
                <TagInputItem
                  key={index}
                  text={item}
                  onRemove={() =>
                    setIngredients(ingredients.filter((_, i) => i !== index))
                  }
                />
              ))}
            </View>
          </View>

          <Gap height={10} />

          <View style={styles.listCard}>
            <TouchableOpacity
              style={styles.listCardHeader}
              onPress={() => setIsStepsExpanded(!isStepsExpanded)}
              activeOpacity={0.7}
              disabled={steps.length <= PEEK_LIMIT_STEPS}>
              <Text style={styles.listTitle}>Tambahkan cara memasak:</Text>
              <ChevronDown
                width={24}
                height={24}
                style={[
                  styles.listChevron,
                  isStepsExpanded && styles.chevronRotated,
                ]}
              />
            </TouchableOpacity>

            <View style={styles.addSection}>
              <TextInput
                placeholder="Tambahkan langkah..."
                placeholderTextColor="#8F8F8F"
                style={styles.addInput}
                value={newStep}
                onChangeText={setNewStep}
                onSubmitEditing={handleAddStep}
                maxLength={50}
              />
              <TouchableOpacity onPress={handleAddStep}>
                <AddCircle width={15} height={15} style={styles.addIcon} />
              </TouchableOpacity>
            </View>

            <View style={styles.stepListContainer}>
              {displaySteps.map((item, index) => (
                <StepItem
                  key={index}
                  index={index}
                  text={item}
                  onRemove={() => setSteps(steps.filter((_, i) => i !== index))}
                />
              ))}
            </View>
          </View>

          <Gap height={10} />

          <View style={styles.textInputContainer}>
            <TextInput
              placeholder="Waktu memasak (contoh: 30 Menit)"
              placeholderTextColor="#6e6e6e"
              style={styles.textInput}
              value={cookingTime}
              onChangeText={setCookingTime}
              maxLength={20}
            />
          </View>

          <Gap height={20} />

          <Button
            label={loading ? 'MEMPROSES...' : 'PUBLISH SEKARANG'}
            onPress={handlePublish}
            disabled={loading}
          />

          <Gap height={90} />
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomNav navigation={navigation} activePage="AddRecipe" />
    </SafeAreaView>
  );
};

export default AddRecipePage;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EEF9F5',
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 19,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 14,
  },
  hello: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 16,
    color: '#000',
  },
  logo: {
    fontFamily: 'Poppins-Bold',
    fontSize: 16,
    color: '#009885',
  },

  sectionTitle: {
    fontFamily: 'Poppins-Medium',
    fontSize: 16,
    color: '#000',
    marginLeft: 1,
  },

  imageInputCard: {
    backgroundColor: '#FEFFFF',
    borderWidth: 1,
    borderColor: '#22A5974C',
    borderRadius: 18,
    height: 158,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageIcon: {
    color: '#79747E',
  },
  imageInputText: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
    color: '#8D8D8D',
    marginTop: 10,
  },

  textInputContainer: {
    backgroundColor: '#FEFFFF',
    borderWidth: 1,
    borderColor: '#22A5974C',
    borderRadius: 18,
    height: 64,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  textInput: {
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    color: '#000',
  },

  categoryWrapper: {
    zIndex: 10,
  },
  categoryInputContainer: {
    backgroundColor: '#FEFFFF',
    borderWidth: 1,
    borderColor: '#22A5974C',
    borderRadius: 18,
    height: 41,
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  categoryInput: {
    flex: 1,
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
  },
  categoryPlaceholder: {
    color: '#6e6e6e',
  },
  categorySelected: {
    color: '#000',
  },
  categoryIcon: {
    color: '#000',
  },
  chevronRotated: {
    transform: [{ rotate: '180deg' }],
  },
  dropdownContainer: {
    backgroundColor: '#FEFFFF',
    borderWidth: 1,
    borderColor: '#22A5974C',
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF9F5',
  },
  dropdownText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    color: '#000',
  },

  listCard: {
    backgroundColor: '#FEFFFF',
    borderWidth: 1,
    borderColor: '#22A5974C',
    borderRadius: 8,
    padding: 15,
    width: '100%',
    minHeight: 172,
    zIndex: 1,
  },
  listCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  listTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 18,
    color: '#1E1E1E',
  },
  listChevron: {
    position: 'absolute',
    right: 6,
    top: 1,
    color: '#000',
  },

  addSection: {
    backgroundColor: '#F3FCFC',
    borderWidth: 1,
    borderColor: '#22A5974C',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 8,
    marginTop: 10,
    marginBottom: 10,
    height: 32,
  },
  addInput: {
    flex: 1,
    fontFamily: 'Poppins-Medium',
    fontSize: 10,
    color: '#1E1E1E',
    paddingVertical: 0,
    height: 30,
  },
  addIcon: {
    color: '#009885',
    padding: 4,
  },

  tagListContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  stepListContainer: {
    flexDirection: 'column',
    gap: 8,
    marginTop: 10,
  },
});

const tagStyles = StyleSheet.create({
  tagContainer: {
    backgroundColor: '#DADADA',
    borderWidth: 1,
    borderColor: '#22A5974C',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingLeft: 10,
    paddingRight: 4,
    gap: 4,
  },
  tagText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: '#000000',
  },
  stepContainer: {
    backgroundColor: '#DADADA',
    borderWidth: 1,
    borderColor: '#22A5974C',
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 14,
    paddingRight: 4,
    width: '100%',
  },
  stepText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 12,
    color: '#000000',
    flex: 1,
  },
  removeButton: {
    backgroundColor: '#00000023',
    borderRadius: 50,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIconStyle: {
    color: '#FFFFFF',
    width: 10,
    height: 10,
  },
});