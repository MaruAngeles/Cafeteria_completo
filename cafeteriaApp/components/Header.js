import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import colors from "../config/colors";

export default function Header({ title, subtitle }) {
  return (
    <View style={styles.header}>
      <Image source={require("../assets/assets/logo.png")} style={styles.logo} />
      <View>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 35,
  },
  logo: {
    width: 55,
    height: 55,
    resizeMode: "contain",
    marginRight: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.primary,
  },
  subtitle: {
    color: colors.text,
    fontSize: 14,
  },
});