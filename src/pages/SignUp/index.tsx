import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Button, Gap, TextInput } from '../../components';
import LogoCookEasy from '../../assets/logocookeasy.svg';
import { getAuth, createUserWithEmailAndPassword, updateProfile, GoogleAuthProvider, signInWithCredential } from '@react-native-firebase/auth';
import { getFirestore, doc, setDoc } from '@react-native-firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

const IconUser = require('../../assets/user.png');
const IconMail = require('../../assets/mail.png');
const IconKey = require('../../assets/key.png');
const IconGoogle = require('../../assets/google.png');

const SignUp = ({ navigation }) => {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    GoogleSignin.configure({
      webClientId: '1029594207578-kmi305uevl86rlcvt7on0e9ht2lrsqi1.apps.googleusercontent.com',
    });
  }, []);

  const handleRegister = async () => {
    if (!name || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Semua kolom harus diisi!');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Kata sandi tidak sama!');
      return;
    }

    setLoading(true);
    try {
      const auth = getAuth();
      const db = getFirestore();


      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;


      await updateProfile(user, {
        displayName: name,
      });


      await setDoc(doc(db, 'users', user.uid), {
        name: name,
        email: email,
        uid: user.uid,
        createdAt: new Date().toISOString(),
      });

      Alert.alert('Berhasil', 'Akun berhasil dibuat! Silakan login.', [
        { text: 'OK', onPress: () => navigation.navigate('SignIn') },
      ]);
    } catch (error) {
      console.error(error);
      let errorMessage = 'Terjadi kesalahan saat mendaftar.';
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'Email sudah terdaftar!';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Format email salah!';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Kata sandi terlalu lemah (min. 6 karakter).';
      }
      Alert.alert('Gagal', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const onGoogleButtonPress = async () => {
    setLoading(true);
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      const idToken = response.data?.idToken;
      if (!idToken) {
        throw new Error('No ID token found');
      }
      const googleCredential = GoogleAuthProvider.credential(idToken);
      const auth = getAuth();
      const userCredential = await signInWithCredential(auth, googleCredential);
      const user = userCredential.user;


      const db = getFirestore();
      await setDoc(doc(db, 'users', user.uid), {
        name: user.displayName,
        email: user.email,
        uid: user.uid,
        photoUrl: user.photoURL,
        createdAt: new Date().toISOString(),
      }, { merge: true });

      navigation.replace('HomePage');
    } catch (error) {
      console.error(error);
      Alert.alert('Gagal Daftar Google', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ flexGrow: 1 }}
      showsVerticalScrollIndicator={false}>
      <View style={styles.container}>

        <Gap height={60} />

        <View style={styles.headerWrapper}>
          <View style={styles.logoContainer}>
            <LogoCookEasy width={83} height={83} />
          </View>
        </View>

        <Gap height={40} />

        <Text style={styles.title}>Daftar untuk memulai</Text>

        <Gap height={20} />

        <TextInput
          placeholder="Masukan nama anda"
          icon={IconUser}
          value={name}
          onChangeText={setName}
        />
        <Gap height={10} />

        <TextInput
          placeholder="Masukan email anda"
          icon={IconMail}
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Gap height={10} />

        <TextInput
          placeholder="Masukan kata sandi anda"
          icon={IconKey}
          secureTextEntry={true}
          value={password}
          onChangeText={setPassword}
        />
        <Gap height={10} />

        <TextInput
          placeholder="Konfirmasi kata sandi anda"
          icon={IconKey}
          secureTextEntry={true}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <Gap height={10} />

        <View style={styles.linkWrapper}>
          <Text style={styles.haveAccountText}>Sudah punya akun?</Text>
          <TouchableOpacity onPress={() => navigation.navigate('SignIn')}>
            <Text style={styles.haveAccountLink}>Masuk</Text>
          </TouchableOpacity>
        </View>

        <Gap height={10} />

        <Button
          label={loading ? "Loading..." : "Mendaftar"}
          color="#009885"
          textColor="#FFFFFF"
          onPress={handleRegister}
          disabled={loading}
        />

        <Gap height={20} />

        <Text style={styles.textOr}>Atau</Text>

        <Gap height={10} />

        <Text style={styles.textSubOr}>Mendaftar dengan</Text>
        <Gap height={20} />

        <View style={styles.socialWrapper}>
          <TouchableOpacity onPress={onGoogleButtonPress}>
            <Image source={IconGoogle} style={styles.iconSocial} />
          </TouchableOpacity>
        </View>

        <Gap height={40} />

        <Text style={styles.footerText}>CookEasy</Text>
        <Gap height={20} />
      </View>
    </ScrollView>
  );
};

export default SignUp;

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#EEF9F5',
  },
  container: {
    paddingHorizontal: 24,
    flex: 1,
  },
  headerWrapper: {
    alignItems: 'center',
  },
  logoContainer: {
    padding: 1,
    borderRadius: 100,
    elevation: 10,
    backgroundColor: 'transparent',
  },
  title: {
    fontSize: 22,
    fontFamily: 'Poppins-Bold',
    color: '#21A496',
  },
  linkWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  haveAccountText: {
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
    color: '#009885',
  },
  haveAccountLink: {
    fontSize: 14,
    fontFamily: 'Poppins-Bold',
    color: '#009885',
  },
  textOr: {
    textAlign: 'center',
    fontSize: 18,
    fontFamily: 'Poppins-Bold',
    color: '#009885',
  },
  textSubOr: {
    textAlign: 'center',
    fontSize: 15,
    fontFamily: 'Poppins-Medium',
    color: '#009885',
  },
  socialWrapper: {
    alignItems: 'center',
  },
  iconSocial: {
    width: 40,
    height: 40,
  },
  footerText: {
    fontSize: 22,
    fontFamily: 'Poppins-Bold',
    color: '#21A496',
    textAlign: 'center',
  },
});