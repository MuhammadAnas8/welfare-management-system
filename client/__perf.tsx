import { Font, pdf } from "@react-pdf/renderer"; import { ReportDocument } from "@/features/reports/pdf/report-document"; import React from "react";
const F="D:/kodark/welfare/client/public/fonts/";
async function main(){
const urdu=process.argv[3]!=="latin";
Font.register({family:"Manrope",fonts:[{src:F+"Manrope-Regular.ttf",fontWeight:400},{src:F+"Manrope-Bold.ttf",fontWeight:700}]});Font.register({family:"Noto Naskh Arabic",src:F+"NotoNaskhArabic-Regular.ttf"});Font.registerHyphenationCallback((w)=>[w]);
const names=urdu?["محمد علی","Ahmed خان","عائشہ بی بی","گلزار احمد چوہدری"]:["Ali Khan","Yousaf"];
for(const n of process.argv[2].split(",").map(Number)){ const t=Date.now();
const z={currency:"PKR",opening:0,donated:5,received:0,spent:0,sent:0,closing:5,on_the_way:0,previous_donated:0,previous_spent:0} as const;
const b=await pdf(<ReportDocument period={{type:"month",year:2026,period:7}} madeBy="A" madeAt={new Date()} report={{period:{from:"2026-07-01",to:"2026-08-01",is_complete:true},head_office:null,currencies:[{...z,rate:null}],branches:[{...z,id:"1",name:"Karachi",is_active:true}],categories:[],months:[]}} records={{total:n,limit:500,is_too_long:false,expenses:[],donations:Array.from({length:n},(_,i)=>({id:String(i),date:"2026-07-05",donor_name:names[i%names.length],branch_name:"x",amount:100+i,currency:"PKR"}))}}/>).toBlob();
console.log(n,Date.now()-t,"ms",b.size);}}
main();
