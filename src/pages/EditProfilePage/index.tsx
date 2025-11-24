import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';

import { Button, Gap, TextInput } from '../../components';
import { getAuth, updatePassword, signOut } from '@react-native-firebase/auth';
import { getFirestore, doc, getDoc, updateDoc } from '@react-native-firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import BackButton from '../../assets/BackButton.svg';
import { launchImageLibrary } from 'react-native-image-picker';
import { getStorage, ref, uploadString, getDownloadURL } from '@react-native-firebase/storage';



const uploadImage = async (base64Data) => {
  setLoading(true);
  console.log('Starting upload with Base64 data (Modular SDK)');

  try {
    const auth = getAuth();
    const currentUser = auth.currentUser;
    if (!currentUser) {
      console.error('No current user');
      return;
    }

    const storage = getStorage();


    console.log('Storage Bucket:', storage.app.options.storageBucket);


    try {
      console.log('Attempting test upload to root...');
      const testRef = ref(storage, 'test_connection.txt');
      await uploadString(testRef, 'Connection test successful', 'raw');
      console.log('Test upload successful!');
    } catch (testError) {
      console.error('Test upload failed:', testError);
      Alert.alert('Diagnostic Error', 'Gagal koneksi ke Storage Bucket: ' + testError.message);

    }

    const filename = `profile_${currentUser.uid}_${Date.now()}.jpg`;
    const storageRef = ref(storage, `users/${currentUser.uid}/${filename}`);
    console.log('Target reference path:', storageRef.fullPath);


    const result = await uploadString(storageRef, base64Data, 'base64', { contentType: 'image/jpeg' });
    console.log('Upload finished, bytes transferred:', result.bytesTransferred);


    let downloadUrl = null;
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts && !downloadUrl) {
      try {
        console.log(`Attempting to get download URL (Attempt ${attempts + 1}/${maxAttempts})...`);
        await new Promise(resolve => setTimeout(resolve, 2000));

        downloadUrl = await getDownloadURL(storageRef);
        console.log('Download URL retrieved successfully:', downloadUrl);
      } catch (err) {
        console.warn(`Attempt ${attempts + 1} failed:`, err.code);
        attempts++;
        if (attempts >= maxAttempts) throw err;
      }
    }

    if (downloadUrl) {
      setPhotoUrl(downloadUrl);
      Alert.alert('Sukses', 'Foto berhasil diupload! Jangan lupa klik Simpan.');
    }
  } catch (error) {
    console.error('Image upload error details:', error);
    if (error.code === 'storage/object-not-found') {
      Alert.alert('Error', 'Gagal mengambil URL foto. Silakan coba lagi.');
    } else {
      Alert.alert('Error', 'Gagal mengupload foto: ' + error.message);
    }
  } finally {
    setLoading(false);
  }
};

const EditProfilePage = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState('https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671142.jpg');
  const [loading, setLoading] = useState(false);
  const [isGoogleUser, setIsGoogleUser] = useState(false);


  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const auth = getAuth();
        const currentUser = auth.currentUser;

        if (currentUser) {

          const isGoogle = currentUser.providerData.some(
            (provider) => provider.providerId === 'google.com'
          );
          setIsGoogleUser(isGoogle);

          const db = getFirestore();
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));

          if (userDoc.exists()) {
            const data = userDoc.data();
            setName(data.name || currentUser.displayName || '');
            setEmail(data.email || currentUser.email || '');
            setPhotoUrl(data.photoUrl || currentUser.photoURL || 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671142.jpg');
          } else {
            setName(currentUser.displayName || '');
            setEmail(currentUser.email || '');
            setPhotoUrl(currentUser.photoURL || 'https://img.freepik.com/free-psd/3d-illustration-human-avatar-profile_23-2150671142.jpg');
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();
  }, []);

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

  const handleSave = async () => {
    if (!name) {
      Alert.alert('Error', 'Nama tidak boleh kosong!');
      return;
    }

    setLoading(true);
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;

      if (currentUser) {
        const db = getFirestore();
        await updateDoc(doc(db, 'users', currentUser.uid), {
          name: name,
          photoUrl: photoUrl,
        });


        if (newPassword) {
          if (newPassword !== confirmPassword) {
            Alert.alert('Error', 'Konfirmasi kata sandi tidak cocok.');
            setLoading(false);
            return;
          }
          if (newPassword.length < 6) {
            Alert.alert('Error', 'Kata sandi minimal 6 karakter.');
            setLoading(false);
            return;
          }

          try {
            await updatePassword(currentUser, newPassword);
            Alert.alert('Sukses', 'Profil dan kata sandi berhasil diperbarui!', [
              { text: 'OK', onPress: () => navigation.goBack() }
            ]);
            return;
          } catch (passError) {
            console.error("Password update error:", passError);
            if (passError.code === 'auth/requires-recent-login') {
              Alert.alert('Gagal', 'Untuk mengganti password, silakan logout dan login kembali, lalu coba lagi.');
            } else {
              Alert.alert('Gagal', 'Gagal memperbarui kata sandi: ' + passError.message);
            }
            setLoading(false);
            return;
          }
        }

        Alert.alert('Sukses', 'Profil berhasil diperbarui!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Gagal', 'Gagal memperbarui profil.');
    } finally {
      setLoading(false);
    }
  };

  const uploadImage = async (base64Data) => {
    setLoading(true);
    console.log('Starting upload to Cloudinary...');

    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      if (!currentUser) {
        console.error('No current user');
        return;
      }


      const cloudName = 'dgh9fdkdb';
      const uploadPreset = 'cookeasy_preset';


      const data = new FormData();
      data.append('file', `data:image/jpeg;base64,${base64Data}`);
      data.append('upload_preset', uploadPreset);
      data.append('cloud_name', cloudName);


      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: data,
      });

      const result = await response.json();
      console.log('Cloudinary response:', result);

      if (result.secure_url) {
        setPhotoUrl(result.secure_url);
        Alert.alert('Sukses', 'Foto berhasil diupload! Jangan lupa klik Simpan.');
      } else {
        throw new Error(result.error?.message || 'Upload failed');
      }

    } catch (error) {
      console.error('Image upload error details:', error);
      Alert.alert('Error', 'Gagal mengupload foto: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoPress = async () => {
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
      const selectedImage = result.assets[0];
      if (selectedImage.base64) {
        uploadImage(selectedImage.base64);
      } else {
        Alert.alert('Error', 'Gagal memproses gambar (Base64 missing).');
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>

          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <BackButton width={24} height={24} />
              </TouchableOpacity>
              <Gap width={16} />
              <Text style={styles.headerTitle}>Edit Profile</Text>
            </View>
            <TouchableOpacity onPress={handleLogout}>
              <Text style={styles.logoutText}>Log out</Text>
            </TouchableOpacity>
          </View>

          <Gap height={30} />

          <View style={styles.avatarContainer}>
            <TouchableOpacity onPress={handlePhotoPress}>
              <Image
                source={{ uri: photoUrl }}
                style={styles.avatar}
              />
            </TouchableOpacity>
          </View>

          <Gap height={30} />

          <TextInput
            label="Nama"
            value={name}
            onChangeText={setName}
            maxLength={13}
          />
          <Gap height={16} />

          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            editable={false}
          />
          <Gap height={16} />


          {isGoogleUser ? (
            <>
              <TextInput
                label="Kata sandi baru"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={true}
                placeholder="Minimal 6 karakter"
                maxLength={32}
              />
              <Gap height={16} />
              <TextInput
                label="Konfirmasi kata sandi"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={true}
                placeholder="Ulangi kata sandi"
                maxLength={32}
              />
              <Gap height={24} />
            </>
          ) : (
            <>
              <TextInput
                label="Kata sandi lama"
                value={oldPassword}
                onChangeText={setOldPassword}
                secureTextEntry={true}
                placeholder="********"
                maxLength={32}
              />
              <Gap height={16} />

              <TextInput
                label="Kata sandi baru"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={true}
                placeholder="********"
                maxLength={32}
              />
              <Gap height={16} />
              <TextInput
                label="Konfirmasi kata sandi baru"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={true}
                placeholder="********"
                maxLength={32}
              />
              <Gap height={24} />
            </>
          )}

          <Button
            label={loading ? "Menyimpan..." : "Simpan perubahan"}
            onPress={handleSave}
            disabled={loading}
          />

          <Gap height={30} />
        </ScrollView>
      </KeyboardAvoidingView >
    </SafeAreaView >
  );
};

export default EditProfilePage;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EEF9F5',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 20,
    color: '#000',
  },
  logoutText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 16,
    color: '#FF0202',
  },

  avatarContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#DDD',
  },
});