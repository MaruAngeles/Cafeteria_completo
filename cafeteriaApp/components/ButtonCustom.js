import React from "react";
import { TouchableOpacity, Text, StyleSheet } from "react-native";
import colors from "../config/colors";

export default function ButtonCustom({
    title,
    onPress,
    disabled = false
}){

    return(

        <TouchableOpacity
            style={[styles.button, disabled && styles.disabled]}
            onPress={onPress}
            disabled={disabled}
        >

            <Text style={styles.text}>
                {title}
            </Text>

        </TouchableOpacity>

    );

}

const styles=StyleSheet.create({

button:{

    backgroundColor:colors.primary,

    padding:15,

    borderRadius:12,

    alignItems:"center",

    marginVertical:10

},

disabled:{ opacity:0.6 },

text:{

    color:"white",

    fontWeight:"bold",

    fontSize:16

}

});
