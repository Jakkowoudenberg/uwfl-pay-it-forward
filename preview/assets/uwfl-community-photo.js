// Shared photo compression for member and official Floorum posts.
async function compress(file){
 if(!/^image\//.test(file.type)&&!/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name))throw Error('notImage');
 if(/^video\//.test(file.type))throw Error('notImage');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;
  try{await img.decode();}catch{throw Error('notImage');}
  const scale=Math.min(1,1600/img.width,1600/img.height),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  let data=canvas.toDataURL('image/webp',.84);
  if(!data.startsWith('data:image/webp'))data=canvas.toDataURL('image/jpeg',.84);
  for(const q of [0.74,0.64,0.54,0.44]){if(data.length<=900000)break;data=canvas.toDataURL('image/jpeg',q);}
  if(data.length>1800000)throw Error('tooLarge');
  return {data,preview:data,width:canvas.width,height:canvas.height};
 }finally{URL.revokeObjectURL(url);}
}
window.UWFL_COMPRESS_COMMUNITY_PHOTO=compress;
