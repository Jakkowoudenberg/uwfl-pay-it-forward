#!/usr/bin/env node
// Official UWFL Floorum posts through the dedicated server-side admin API.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const usage = `Usage:
  node scripts/floorum-post.mjs "Text" [photo1 ...] [--pin]
  node scripts/floorum-post.mjs list
  node scripts/floorum-post.mjs edit <id> ["New text"] [photo1 ...] [--pin|--unpin] [--clear-photos]
  node scripts/floorum-post.mjs pin <id>
  node scripts/floorum-post.mjs unpin <id>
  node scripts/floorum-post.mjs delete <id>
  node scripts/floorum-post.mjs show <postId>
  node scripts/floorum-post.mjs comment <postId> "text"
  node scripts/floorum-post.mjs comment-edit <commentId> "text"
  node scripts/floorum-post.mjs comment-delete <commentId>
  node scripts/floorum-post.mjs strip-links <postId|commentId> [--comment] [--note "text"]
  node scripts/floorum-post.mjs remove <postId> [--note "text"]
  node scripts/floorum-post.mjs remove-comment <commentId> [--note "text"]

Options:
  --text-file <path>   Read the text from a UTF-8 file
  --comment            With strip-links: treat the id as a comment
  --note <text>        Reason recorded in the moderation log
  --dry-run            Compress and check input without publishing
  --local              Use the local test server at http://localhost:8797

Supplying photos when editing replaces all existing photos.
The dedicated credential is read from /home/box/.secrets/uwfl_floorum_admin_token
(or ~/.secrets/uwfl_floorum_admin_token). This script never sends email.`;

const compressor = String.raw`
import sys,io,base64,json
from PIL import Image,ImageOps
im=ImageOps.exif_transpose(Image.open(sys.argv[1]))
scale=min(1,1600/max(im.size))
im=im.resize((max(1,round(im.width*scale)),max(1,round(im.height*scale))),Image.Resampling.LANCZOS)
if im.mode in ('RGBA','LA') or 'transparency' in im.info:
 im=im.convert('RGBA');bg=Image.new('RGB',im.size,'white');bg.paste(im,mask=im.getchannel('A'));im=bg
else: im=im.convert('RGB')
def encode(fmt,q):
 b=io.BytesIO();im.save(b,fmt,quality=q);return 'data:image/'+fmt.lower()+';base64,'+base64.b64encode(b.getvalue()).decode()
data=encode('WEBP',84)
for q in (.74,.64,.54,.44):
 if len(data)<=900000:break
 data=encode('JPEG',int(q*100))
if len(data)>1800000:raise SystemExit('Image too large')
print(json.dumps({'fileData':data,'width':im.width,'height':im.height}))
`;

async function main() {
  const args=process.argv.slice(2);
  if(!args.length||args.includes('--help')||args.includes('-h')){console.log(usage);return;}
  let pin,clear=false,dry=false,local=false,textFile=null,isComment=false,note=null;
  const pos=[];
  for(let i=0;i<args.length;i++){
    const a=args[i];
    if(a==='--pin'||a==='--unpin'){
      if(pin!==undefined)throw Error('Choose either --pin or --unpin');
      pin=a==='--pin';
    }else if(a==='--clear-photos')clear=true;
    else if(a==='--dry-run')dry=true;
    else if(a==='--local')local=true;
    else if(a==='--comment')isComment=true;
    else if(a==='--note'){
      if(args[i+1]===undefined||args[i+1].startsWith('--'))throw Error('--note needs text');
      note=args[++i].trim();
      if(note.length>500)throw Error('Maximum 500 characters for a note');
    }
    else if(a==='--text-file'){
      if(!args[i+1])throw Error('--text-file needs a path');
      textFile=args[++i];
    }else if(a.startsWith('--'))throw Error('Unknown option: '+a);
    else pos.push(a);
  }
  let command='create';
  if(['list','edit','pin','unpin','delete','create','show','comment','comment-edit','comment-delete','strip-links','remove','remove-comment'].includes(pos[0]))command=pos.shift();
  const base=local?'http://localhost:8797':'https://unitedwoodfloorlayers.com';
  let token;
  function credential(){
    if(local&&process.env.UWFL_FLOORUM_LOCAL_TOKEN)return process.env.UWFL_FLOORUM_LOCAL_TOKEN;
    const choices=['/home/box/.secrets/uwfl_floorum_admin_token',path.join(os.homedir(),'.secrets','uwfl_floorum_admin_token')];
    for(const p of choices)if(fs.existsSync(p))return fs.readFileSync(p,'utf8').trim();
    throw Error('Floorum admin credential not found');
  }
  async function call(action,data={}){
    token??=credential();
    const r=await fetch(base+'/.netlify/functions/community',{method:'POST',redirect:'error',
      headers:{'Content-Type':'application/json','X-UWFL-Floorum-Token':token},
      body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(55000)});
    const out=await r.json().catch(()=>({}));
    if(!r.ok||out.ok===false)throw Error((out.error||'request_failed')+' (HTTP '+r.status+')');
    return out;
  }
  if(command==='list'){
    if(pos.length)throw Error(usage);
    const out=await call('admin_official_list');
    for(const p of out.posts)console.log(JSON.stringify({id:p.id,created_at:p.created_at,pinned:p.pinned,hidden:p.hidden,photos:p.photos.length,body:p.body}));
    return;
  }
  let id;
  if(['strip-links','remove','remove-comment'].includes(command)){
    id=pos.shift();
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||''))throw Error('A valid id is required');
    if(pos.length||pin!==undefined||clear||textFile)throw Error(usage);
    if(isComment&&command!=='strip-links')throw Error(usage);
    const data={id};
    if(command==='remove')data.type='post';
    if(command==='remove-comment'||isComment)data.type='comment';
    if(note!==null)data.note=note;
    if(dry){console.log(JSON.stringify({dry_run:true,command,...data}));return;}
    console.log(JSON.stringify(await call(command==='strip-links'?'admin_moderate_strip_links':'admin_moderate_hide',data)));
    return;
  }
  if(isComment||note!==null)throw Error('--comment and --note are only available for moderation commands');
  if(['show','comment','comment-edit','comment-delete'].includes(command)){
    id=pos.shift();
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||''))throw Error('A valid id is required');
    if(pin!==undefined||clear)throw Error(usage);
    if(command==='show'||command==='comment-delete'){
      if(pos.length||textFile)throw Error(usage);
      if(dry){console.log(JSON.stringify({dry_run:true,command,id}));return;}
      const out=command==='show'
        ? await call('admin_official_show',{post_id:id})
        : await call('admin_official_comment_delete',{comment_id:id});
      console.log(JSON.stringify(out,null,command==='show'?2:0));
      return;
    }
    if(textFile&&pos.length)throw Error(usage);
    if(!textFile&&pos.length!==1)throw Error(usage);
    const text=(textFile?fs.readFileSync(textFile,'utf8'):pos[0]).trim();
    if(!text)throw Error('Provide comment text');
    if(text.length>1000)throw Error('Maximum 1000 characters');
    if(dry){console.log(JSON.stringify({dry_run:true,command,id,text}));return;}
    const out=command==='comment'
      ? await call('admin_official_comment',{post_id:id,body:text})
      : await call('admin_official_comment_edit',{comment_id:id,body:text});
    console.log(JSON.stringify(out));
    return;
  }
  if(['edit','pin','unpin','delete'].includes(command)){
    id=pos.shift();
    if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id||''))throw Error('A valid post id is required');
  }
  if(['pin','unpin','delete'].includes(command)){
    if(pos.length||pin!==undefined||clear||textFile)throw Error(usage);
    if(dry){console.log('Dry run:',command,id);return;}
    console.log(JSON.stringify(command==='delete'
      ? await call('admin_official_delete',{post_id:id})
      : await call('admin_official_pin',{post_id:id,pinned:command==='pin'})));
    return;
  }

  let text=textFile?fs.readFileSync(textFile,'utf8').trim():undefined;
  let photos=[];
  if(command==='create'||(!textFile&&pos.length)){
    if(text===undefined&&pos.length)text=pos.shift().trim();
    else if(text!==undefined&&command==='edit'&&pos.length) {
      // With --text-file, all remaining positional arguments are photos.
    }
    photos=pos;
  }
  if(command==='create'&&pin===false)throw Error('--unpin is only available when editing');
  if(clear&&command!=='edit')throw Error('--clear-photos is only available when editing');
  if(clear&&photos.length)throw Error('Choose either new photos or --clear-photos');
  if(photos.length>4)throw Error('Maximum 4 photos');
  if(text!==undefined&&text.length>2000)throw Error('Maximum 2000 characters');
  if(command==='create'&&!text&&!photos.length)throw Error('Provide text or photos');
  if(command==='edit'&&text===undefined&&!photos.length&&!clear&&pin===undefined)throw Error('Nothing to edit');

  const compressed=photos.map(p=>{
    const file=path.resolve(p);
    if(!fs.existsSync(file))throw Error('Photo not found: '+p);
    const r=spawnSync('python3',['-c',compressor,file],{encoding:'utf8',maxBuffer:5*1024*1024});
    if(r.status!==0)throw Error('Could not compress photo: '+p);
    return JSON.parse(r.stdout);
  });
  if(dry){console.log(JSON.stringify({dry_run:true,command,text,pinned:pin,photos:compressed.map(p=>({width:p.width,height:p.height,encoded_bytes:p.fileData.length}))}));return;}

  const data={};
  if(text!==undefined)data.body=text;
  if(pin!==undefined)data.pinned=pin;
  if(command==='edit'&&text!==undefined&&!text&&clear)throw Error('Provide text or photos');
  if(compressed.length||clear){
    // Verify access and an existing edit target before uploading anything.
    const existing=await call('admin_official_list');
    if(id&&!existing.posts.some(p=>p.id===id))throw Error('Official post not found');
    data.photo_ids=[];
    for(const p of compressed)data.photo_ids.push((await call('admin_official_upload',p)).photo_id);
  }
  const out=await call(command==='edit'?'admin_official_edit':'admin_official_post',id?{post_id:id,...data}:data);
  console.log(JSON.stringify(out));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
