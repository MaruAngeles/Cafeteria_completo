import React, { useState } from "react";
import {
  Alert, Image, StyleSheet, Text,
  KeyboardAvoidingView, ScrollView, Platform,
  TouchableWithoutFeedback, Keyboard
} from "react-native";
import InputCustom from "../components/InputCustom";
import ButtonCustom from "../components/ButtonCustom";
import colors from "../config/colors";
import { apiFetch } from "../config/api";

const ROUTES_BY_ROLE = { 
  admin: "Dashboard", 
  Administrador: "Dashboard", 
  cocina: "Cocina", 
  Cocina: "Cocina", 
  caja: "Caja", 
  Caja: "Caja", 
  mesero: "Mesero", 
  Mesero: "Mesero" 
};

export default function LoginScreen({ navigation }) {
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);

  async function iniciarSesion() {
    if (!usuario.trim() || !password) {
      Alert.alert("Campos vacíos", "Completa usuario y contraseña.");
      return;
    }
    try {
      setCargando(true);
      const data = await apiFetch("/api/auth/login", null, {
        method: "POST",
        body: JSON.stringify({ username: usuario.trim(), password }),
      });
      const destino = ROUTES_BY_ROLE[data.user.rol];
      if (!destino) throw new Error("El usuario no tiene un rol válido.");
      navigation.replace(destino, { token: data.token, usuario: data.user });
    } catch (error) {
      Alert.alert("No fue posible iniciar sesión", error.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
        >
          <Image source={require("../assets/assets/logo.png")} style={styles.logo} />
          <Text style={styles.title}>Aroma Café</Text>
          <InputCustom placeholder="Usuario" value={usuario} onChangeText={setUsuario} autoCapitalize="none" />
          <InputCustom placeholder="Contraseña" secureTextEntry value={password} onChangeText={setPassword} />
          <ButtonCustom title={cargando ? "Validando..." : "Iniciar sesión"} onPress={iniciarSesion} disabled={cargando} />
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1 },
  contentContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 25,
  },
  logo: { width: 140, height: 140, alignSelf: "center", resizeMode: "contain", marginBottom: 15 },
  title: { fontSize: 28, fontWeight: "bold", textAlign: "center", color: colors.primary, marginBottom: 25 },
});
