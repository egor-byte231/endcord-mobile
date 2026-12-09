(function(vendetta) {
const { React, ReactNative } = vendetta.metro.common;
const { View, Text, Button } = ReactNative;
function Settings() {
 const [original] = React.useState(() => new Date());
 const [h, setH] = React.useState(original.getHours());
 const [m, setM] = React.useState(original.getMinutes());
 const time = String(h % 12 || 12) + ":" + String(m).padStart(2,"0") + (h < 12 ? " AM" : " PM");
 return React.createElement(View,{style:{padding:16,gap:12}},
 React.createElement(Text,{style:{color:"#aaa"}},"Timestamp test preview"),
 React.createElement(Text,{style:{color:"#fff",fontSize:18}},"Sample message — "+time),
 React.createElement(Button,{title:"Hour +",onPress:()=>setH(x=>(x+1)%24)}),
 React.createElement(Button,{title:"Hour -",onPress:()=>setH(x=>(x+23)%24)}),
 React.createElement(Button,{title:"Minute +",onPress:()=>setM(x=>(x+1)%60)}),
 React.createElement(Button,{title:"Minute -",onPress:()=>setM(x=>(x+59)%60)}),
 React.createElement(Button,{title:"Reset",onPress:()=>{setH(original.getHours());setM(original.getMinutes());}}));
}
return {onLoad(){},onUnload(){},settings:Settings};

})