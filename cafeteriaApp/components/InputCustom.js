import React from "react";
import { TextInput, StyleSheet } from "react-native";
import colors from "../config/colors";

export default function InputCustom(props){

    return(

        <TextInput

            {...props}

            style={styles.input}

            placeholderTextColor="#999"

        />

    );

}

const styles=StyleSheet.create({

input:{

backgroundColor:"white",

padding:15,

borderRadius:12,

borderWidth:1,

borderColor:colors.border,

marginVertical:8

}

});