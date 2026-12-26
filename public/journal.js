import {REGIONS} from './dive-engine.js';
const KEY='breathequest.journal.v1';
export const totalLife=REGIONS.reduce((sum,r)=>sum+r.life.length,0);
export function validEntry(value){
 if(typeof value!=='string'||!/^\d+:\d+$/.test(value))return false;
 const [r,i]=value.split(':').map(Number);
 return Number.isInteger(r)&&Number.isInteger(i)&&r>=0&&r<REGIONS.length&&i>=0&&i<REGIONS[r].life.length&&value===r+':'+i;
}
export function loadJournal(storage){
 try{const data=JSON.parse(storage.getItem(KEY)||'[]');return new Set(Array.isArray(data)?data.filter(validEntry):[]);}catch{return new Set();}
}
export function saveJournal(storage,journal){
 try{storage.setItem(KEY,JSON.stringify([...journal].filter(validEntry)));return true;}catch{return false;}
}
export function clearJournal(storage){try{storage.removeItem(KEY);return true;}catch{return false;}}
export function foundInRegion(journal,region){return new Set(REGIONS[region].life.map((_,i)=>i).filter(i=>journal.has(region+':'+i)));}

export function regionComplete(journal,region){return foundInRegion(journal,region).size===REGIONS[region].life.length;}
export function unlockedRegion(journal,region){
 return Number.isInteger(region)&&region>=0&&region<REGIONS.length&&REGIONS.slice(0,region).every((_,i)=>regionComplete(journal,i));
}
export function nextRegion(journal,region){
 const next=region+1;
 return unlockedRegion(journal,next)?next:0;
}
