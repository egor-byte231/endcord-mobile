// SPDX-License-Identifier: GPL-3.0-or-later
export type Channel = {id:string;name:string;type:"text"|"voice"|"category"|"thread";parent?:string;messageCount?:number};
export type Server = {server:{name:string;memberCount:number;onlineCount:number;iconUrl?:string;bannerUrl?:string};channels:Channel[];members?:unknown[];roles?:unknown[];messages?:unknown[]};
export interface LocalStorage {read():Promise<string|null>;write(value:string):Promise<void>}
export class Simulation {
 private servers:Record<string,Server>={};
 constructor(private storage:LocalStorage){}
 async load(){const raw=await this.storage.read();if(raw)this.servers=JSON.parse(raw);}
 list(){return Object.entries(this.servers).map(([id,value])=>({id,value:JSON.parse(JSON.stringify(value)) as Server}));}
 async import(id:string,raw:string){const d=normalizeServerCode(raw);if(!id.startsWith("local-")||!d.server||typeof d.server.name!=="string"||!Array.isArray(d.channels))throw Error("Invalid local server");if(!Number.isSafeInteger(d.server.memberCount)||!Number.isSafeInteger(d.server.onlineCount)||d.server.onlineCount<0||d.server.memberCount<d.server.onlineCount)throw Error("Invalid counts");const ids=new Set<string>();for(const c of d.channels){if(typeof c.id!=="string"||typeof c.name!=="string"||ids.has(c.id)||!["text","voice","category","thread"].includes(c.type))throw Error("Invalid channel");ids.add(c.id)}for(const c of d.channels)if(c.parent&&!ids.has(c.parent))throw Error("Invalid parent");const next={...this.servers,[id]:d};await this.storage.write(JSON.stringify(next));this.servers=next;}
 async edit(id:string,change:(server:Server)=>void){const current=this.servers[id];if(!current)throw Error("Unknown local server");const copy=JSON.parse(JSON.stringify(current)) as Server;change(copy);await this.import(id,JSON.stringify(copy));}
 async create(name:string){const id="local-"+Date.now()+"-"+Math.random().toString(36).slice(2);await this.import(id,JSON.stringify({server:{name,memberCount:1,onlineCount:1},channels:[],members:[],roles:[],messages:[]}));return id;}
 async addChannel(id:string,channel:Channel){await this.edit(id,d=>d.channels.push(channel));}
 async renameChannel(id:string,channelId:string,name:string){await this.edit(id,d=>{const c=d.channels.find(c=>c.id===channelId);if(!c)throw Error("Unknown channel");c.name=name;});}
 async deleteChannel(id:string,channelId:string){await this.edit(id,d=>{const removed=new Set([channelId]);let changed=true;while(changed){changed=false;for(const c of d.channels)if(c.parent&&removed.has(c.parent)&&!removed.has(c.id)){removed.add(c.id);changed=true;}}d.channels=d.channels.filter(c=>!removed.has(c.id));});}
 export(id:string){if(!this.servers[id])throw Error("Unknown server");return JSON.stringify(this.servers[id],null,2);}
 async remove(id:string){const next={...this.servers};delete next[id];await this.storage.write(JSON.stringify(next));this.servers=next;}
}

export function normalizeServerCode(raw:string):Server {
 if(raw.length>5*1024*1024)throw Error("JSON exceeds 5 MB");
 const data=JSON.parse(raw);if(!data||typeof data!=="object"||Array.isArray(data))throw Error("Expected JSON object");
 const g=data.server??data.guild??data;
 const server={...g,memberCount:g.memberCount??0,onlineCount:g.onlineCount??0};
 const channels:Channel[]=Array.isArray(data.channels)?data.channels.map((c:any,i:number)=>({...c,id:String(c.id??"local-channel-"+i),type:c.type??"text",parent:c.parent?String(c.parent):undefined})):[];
 if(!Array.isArray(data.channels)){for(const [key,type] of [["channelCount","text"],["voiceCount","voice"],["threadCount","thread"]] as const){const n=g[key]??0;if(!Number.isSafeInteger(n)||n<0||n>500||channels.length+n>500)throw Error("Invalid channel count");for(let i=0;i<n;i++)channels.push({id:"local-"+type+"-"+i,name:type+"-"+(i+1),type});}}
 if(channels.length>500)throw Error("Too many channels");
 for(const [key,max] of [["members",2000],["roles",250],["messages",10000]] as const)if(data[key]!==undefined&&(!Array.isArray(data[key])||data[key].length>max))throw Error("Invalid "+key);
 return {server,channels,members:data.members,roles:data.roles,messages:data.messages};
}
