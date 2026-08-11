import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import colors from "../config/colors";

export default function PedidoCard({ item, onReady }) {
  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.product}>{item.producto}</Text>
        <Text style={styles.status}>Estado: {item.estado}</Text>
      </View>

      {item.estado !== "listo" && (
        <TouchableOpacity style={styles.button} onPress={onReady}>
          <Text style={styles.buttonText}>Listo</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    padding: 15,
    borderRadius: 18,
    marginBottom: 12,
    elevation: 3,
  },
  product: {
    fontSize: 17,
    fontWeight: "bold",
    color: colors.text,
  },
  status: {
    marginTop: 5,
    color: "#7A5C45",
  },
  button: {
    backgroundColor: colors.primary,
    padding: 10,
    borderRadius: 10,
    marginTop: 12,
    alignItems: "center",
  },
  buttonText: {
    color: colors.white,
    fontWeight: "bold",
  },
});