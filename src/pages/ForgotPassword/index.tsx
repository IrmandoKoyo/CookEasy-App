import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import React from 'react';
import { Button, Gap, TextInput } from '../../components';
import LogoCookEasy from '../../assets/logocookeasy.svg';
import { getAuth, sendPasswordResetEmail } from '@react-native-firebase/auth';
import { Alert } from 'react-native';

const IconMail = require('../../assets/mail.png');

const ForgotPassword = ({ navigation }) => {
  const [email, setEmail] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleResetPassword = async () => {
    if (!email) {
      Alert.alert('Error', 'Mohon isi email anda!');
      return;
    }

    setLoading(true);
    try {
      const auth = getAuth();
      await sendPasswordResetEmail(auth, email);
      Alert.alert('Berhasil', 'Link reset password telah dikirim ke email anda.', [
        { text: 'OK', onPress: () => navigation.navigate('SignIn') },
      ]);
    } catch (error) {
      console.error(error);
      let errorMessage = 'Gagal mengirim email.';
      if (error.code === 'auth/invalid-email') {
        errorMessage = 'Format email salah!';
      } else if (error.code === 'auth/user-not-found') {
        errorMessage = 'Email tidak terdaftar!';
      }
      Alert.alert('Gagal', errorMessage);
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

        <Gap height={70} />

        <View style={styles.headerWrapper}>
          <View style={styles.logoContainer}>
            <LogoCookEasy width={83} height={83} />
          </View>
        </View>

        <Gap height={150} />

        <Text style={styles.title}>Lupa kata sandi anda?</Text>

        <Gap height={20} />


        <TextInput
          placeholder="Masukan email anda"
          icon={IconMail}
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Gap height={24} />

        <Button
          label={loading ? "Mengirim..." : "Kirim"}
          color="#009885"
          textColor="#FFFFFF"
          onPress={handleResetPassword}
          disabled={loading}
        />
        <Gap height={20} />

        <TouchableOpacity onPress={() => navigation.navigate('SignIn')}>
          <Text style={styles.backToLogin}>Kembali ke halaman login</Text>
        </TouchableOpacity>

        <View style={{ flex: 1 }} />

        <Text style={styles.footerText}>CookEasy</Text>
        <Gap height={20} />
      </View>
    </ScrollView>
  );
};

export default ForgotPassword;

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#EEF9F5',
  },
  container: {
    paddingHorizontal: 24,
    flex: 1,
    justifyContent: 'center',
  },
  headerWrapper: {
    alignItems: 'center',
  },
  logoContainer: {
    padding: 1,
    borderRadius: 100,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  title: {
    fontSize: 22,
    fontFamily: 'Poppins-Bold',
    color: '#21A496',
  },
  backToLogin: {
    textAlign: 'center',
    fontSize: 14,
    fontFamily: 'Poppins-SemiBold',
    color: '#009885',
  },
  footerText: {
    fontSize: 22,
    fontFamily: 'Poppins-Bold',
    color: '#21A496',
    textAlign: 'center',
  },
});