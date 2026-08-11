import React from "react";
import { View, Text, StyleSheet } from "react-native";
import colors from "../config/colors";

export default function CardStat({

title,

value

}){

return(

<View style={styles.card}>

<Text style={styles.value}>

{value}

</Text>

<Text style={styles.title}>

{title}

</Text>

</View>

);

}

const styles=StyleSheet.create({

card:{

backgroundColor:"white",

padding:20,

borderRadius:18,

alignItems:"center",

flex:1,

margin:5,

shadowColor:"#000",

shadowOpacity:.1,

shadowRadius:5,

elevation:5

},

value:{

fontSize:28,

fontWeight:"bold",

color:colors.primary

},

title:{

marginTop:5,

color:colors.text

}

});