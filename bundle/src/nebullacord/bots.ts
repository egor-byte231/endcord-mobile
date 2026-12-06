// SPDX-License-Identifier: GPL-3.0-or-later
export type BotProfile={id:string;name:string;avatarUrl?:string;avatarColor:string;avatarSeed?:string;status:"online"|"idle"|"dnd"|"offline";personality:string;language:string;lines:string[]};
export type BotMessage={id:string;channelId:string;authorId:string;author:string;text:string;time:number;simulated:true};
const names=["Alex","Mika","Luna","Max","Niko","Sofia","Raven","Kai","Milo","Nova","Oli","Leo","Iris","Jules","Emma","Noah"];
const colors=["#5865f2","#23a559","#eb459e","#f0b232","#ed4245","#3498db"];
const pick=<T>(a:T[]):T=>a[Math.floor(Math.random()*a.length)]!;
const uid=()=> "local-bot-"+Date.now()+"-"+Math.random().toString(36).slice(2);
const scripts:Record<string,string[]>={uk:["Привіт! Як справи?","А що ви думаєте про це?","Цікаво, розкажи більше.","Я теж так думаю.","Хтось сьогодні грає?","О, непогана ідея!"],en:["Hey, how is everyone?","What do you think?","Tell me more.","Anyone playing today?","Sounds good!"],pl:["Hej, co tam?","Co o tym myślicie?","Brzmi dobrze!"],fr:["Salut, ça va ?","Vous en pensez quoi ?","Bonne idée !"],de:["Hey, wie geht's?","Was denkt ihr?","Gute Idee!"]};
export function generateBots(count:number,language="uk"):BotProfile[]{if(!Number.isSafeInteger(count)||count<1||count>500)throw Error("Choose 1–500 bots");return Array.from({length:count},(_,i)=>({id:uid(),name:pick(names)+"_"+(i+1),avatarColor:pick(colors),avatarSeed:uid(),status:pick(["online","idle","dnd"] as const),personality:pick(["friendly","curious","quiet","humorous"]),language,lines:[...(scripts[language]??scripts.uk)]}));}
export function manualBot(name:string,options:Partial<Omit<BotProfile,"id"|"name">>={}):BotProfile{if(!name.trim()||name.length>80)throw Error("Invalid name");return {...generateBots(1,options.language)[0]!,...options,id:uid(),name:name.trim()};}
export class BotConversation {
 private timer:ReturnType<typeof setTimeout>|undefined;private generation=0;private last="";private previous="";
 stop(){this.generation++;if(this.timer!==undefined)clearTimeout(this.timer);this.timer=undefined;}
 start(options:{channelId:string;bots:()=>BotProfile[];append:(m:BotMessage)=>Promise<void>;minSeconds:number;maxSeconds:number;onError?:(e:unknown)=>void}){
 this.stop();if(!options.channelId.startsWith("local-"))throw Error("Simulation requires a local channel");const {minSeconds,maxSeconds}=options;if(!Number.isFinite(minSeconds)||!Number.isFinite(maxSeconds)||minSeconds<2||maxSeconds<minSeconds||maxSeconds>3600)throw Error("Invalid interval");const run=this.generation;
 const schedule=()=>{if(run!==this.generation)return;this.timer=setTimeout(async()=>{if(run!==this.generation)return;try{const available=options.bots().filter(b=>b.status!=="offline"&&b.lines.length);const others=available.filter(b=>b.id!==this.last);if(available.length){const bot=pick(others.length?others:available);this.last=bot.id;const text=reply(bot,this.previous);this.previous=text;await options.append({id:uid(),channelId:options.channelId,authorId:bot.id,author:bot.name,text,time:Date.now(),simulated:true});}}catch(e){this.stop();options.onError?.(e);return;}schedule();},1000*(minSeconds+Math.random()*(maxSeconds-minSeconds)));};schedule();
 }
}

function reply(bot:BotProfile,previous:string):string {
 const uk=bot.language==="uk",en=bot.language==="en";
 if(!previous||Math.random()<0.3||(!uk&&!en))return pick(bot.lines);
 if(/\?$/.test(previous))return pick(uk?["Мабуть, так.","Я ще не визначився.","Залежить від ситуації.","А ти як думаєш?"]:["Probably!","I haven't decided yet.","It depends.","What do you think?"]);
 if(bot.personality==="curious")return pick(uk?["А чому саме?","Можеш пояснити детальніше?"]:["Why is that?","Can you explain more?"]);
 if(bot.personality==="humorous")return pick(uk?["Ахах, несподівано 😄","Оце поворот!"]:["Haha, unexpected 😄","Plot twist!"]);
 return pick(uk?["Розумію.","Згоден з тобою.","Цікава думка."]:["I see.","I agree.","Interesting point."]);
}

/** Deterministic, offline identicon pixels; render as a 5x5 grid in the local participant UI. */
export function avatarPixels(bot:BotProfile):boolean[][] {
 let h=2166136261;for(const c of bot.avatarSeed??bot.id){h=Math.imul(h^c.charCodeAt(0),16777619);}
 return Array.from({length:5},(_,y)=>{const a=Array.from({length:3},(_,x)=>Boolean((h>>>(y*3+x))&1));return [a[0]!,a[1]!,a[2]!,a[1]!,a[0]!];});
}
