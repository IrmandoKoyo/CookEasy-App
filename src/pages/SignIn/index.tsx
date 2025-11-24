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
import { getAuth, signInWithEmailAndPassword, GoogleAuthProvider, signInWithCredential } from '@react-native-firebase/auth';
import { getFirestore, doc, setDoc, getDoc } from '@react-native-firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

const IconMail = require('../../assets/mail.png');
const IconKey = require('../../assets/key.png');
const IconGoogle = require('../../assets/google.png');

const SignIn = ({ navigation }) => {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    GoogleSignin.configure({
      webClientId: '1029594207578-kmi305uevl86rlcvt7on0e9ht2lrsqi1.apps.googleusercontent.com',
    });
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Email dan kata sandi harus diisi!');
      return;
    }

    setLoading(true);
    try {
      const auth = getAuth();
      await signInWithEmailAndPassword(auth, email, password);
      navigation.replace('HomePage');
    } catch (error) {
      console.error(error);
      let errorMessage = 'Gagal masuk.';
      if (error.code === 'auth/invalid-email') {
        errorMessage = 'Format email salah!';
      } else if (error.code === 'auth/user-not-found') {
        errorMessage = 'Pengguna tidak ditemukan!';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Kata sandi salah!';
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Email atau kata sandi salah!';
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

      // Save/Update user to Firestore
      const db = getFirestore();
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        await setDoc(userDocRef, {
          name: user.displayName,
          email: user.email,
          uid: user.uid,
          photoUrl: user.photoURL,
          lastLogin: new Date().toISOString(),
        });
      } else {
        await setDoc(userDocRef, {
          lastLogin: new Date().toISOString(),
        }, { merge: true });
      }

      navigation.replace('HomePage');
    } catch (error) {
      console.error(error);
      Alert.alert('Gagal Login Google', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.page}
      showsVerticalScrollIndicator={false}>
      <View style={styles.container}>

        <Gap height={70} />

        <View style={styles.headerWrapper}>
          <View style={styles.logoContainer}>
            <LogoCookEasy width={83} height={83} />
          </View>

          <Gap height={100} />
        </View>

        <Gap height={30} />

        <Text style={styles.title}>Masuk ke akun anda</Text>

        <Gap height={24} />

        <TextInput
          placeholder="Masukan email anda"
          icon={IconMail}
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Gap height={16} />

        <TextInput
          placeholder="Masukan kata sandi anda"
          icon={IconKey}
          secureTextEntry={true}
          value={password}
          onChangeText={setPassword}
        />
        <Gap height={12} />

        <View style={styles.linkWrapper}>
          <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
            <Text style={styles.linkText}>Mendaftar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.linkText}>Lupa kata sandi?</Text>
          </TouchableOpacity>
        </View>

        <Gap height={24} />

        <Button
          label={loading ? "Loading..." : "Masuk"}
          onPress={handleLogin}
          color="#009885"
          textColor="#FFFFFF"
          disabled={loading}
        />

        <Gap height={20} />

        <Text style={styles.textOr}>Atau</Text>
        <Gap height={10} />
        <Text style={styles.textSubOr}>Masuk dengan</Text>
        <Gap height={20} />

        <View style={styles.socialWrapper}>
          <TouchableOpacity onPress={onGoogleButtonPress}>
            <Image source={IconGoogle} style={styles.iconSocial} />
          </TouchableOpacity>
        </View>

        <Gap height={50} />

        <Text style={styles.footerText}>CookEasy</Text>
        <Gap height={20} />
      </View >
    </ScrollView >
  );
};

export default SignIn;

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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  title: {
    fontSize: 22,
    fontFamily: 'Poppins-Bold',
    color: '#21A496',
  },
  linkWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linkText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: '#009885',
  },
  textOr: {
    textAlign: 'center',
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
    color: '#009885',
  },
  textSubOr: {
    textAlign: 'center',
    fontFamily: 'Poppins-Medium',
    fontSize: 15,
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
    textAlign: 'center',
    fontFamily: 'Poppins-Bold',
    fontSize: 22,
    color: '#21A496',
  },
});