'use strict';
function floorumLinkRanges(text) {
 const value=String(text??'');
 const pattern=/(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
 const out=[];
 let m;
 while((m=pattern.exec(value))!==null){
  const start=m.index;
  const prev=start>0?value[start-1]:'';
  if(prev&&/[\p{L}\p{N}_@./\\:@-]/u.test(prev))continue;
  let raw=m[0];
  while(raw){
   const last=raw[raw.length-1];
   if(/[.,;:!?…。，、！？；：”’»›*_]/u.test(last)){
    if(last==='_'&&!raw.slice(0,-1).includes('_'))break;
    raw=raw.slice(0,-1);continue;
   }
   const pairs={')':'(',']':'[','}':'{'};
   if(pairs[last]){
    const open=pairs[last];
    let opens=0,closes=0;
    for(const ch of raw){if(ch===open)opens++;else if(ch===last)closes++;}
    if(closes>opens){raw=raw.slice(0,-1);continue;}
   }
   break;
  }
  if(!raw)continue;
  const href=/^www\./i.test(raw)?'https://'+raw:raw;
  try{
   const u=new URL(href);
   if(u.protocol!=='http:'&&u.protocol!=='https:')continue;
   if(!u.hostname)continue;
   if(/^www\./i.test(raw)&&!/^www\.[^.\s/\\]+\.[^.\s/\\]+/i.test(raw))continue;
   if(/^https?:\/\/[^/\\]/i.test(href)===false)continue;
   out.push({start,end:start+raw.length,raw,href});
  }catch{}
 }
 return out;
}

const REPLACEMENT = '[link removed by UWFL]';
function extractLinks(text) {
 return [...new Set(floorumLinkRanges(text).map(link => link.href))];
}
function stripLinks(text) {
 const value = String(text ?? '');
 const ranges = floorumLinkRanges(value);
 let result = '', last = 0;
 for (const link of ranges) {
  result += value.slice(last, link.start) + REPLACEMENT;
  last = link.end;
 }
 return { body: result + value.slice(last), removed: ranges.length, links: ranges.map(link => link.href) };
}
module.exports = { floorumLinkRanges, extractLinks, stripLinks };
