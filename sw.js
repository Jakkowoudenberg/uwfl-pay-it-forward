// uwfl-sw login-tabs-20261231
// Keep installation available and always load current pages from the network.
// Never cache registrations, moderation data, API responses or uploaded photos.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(key=>/uwfl|pay.?it.?forward/i.test(key)).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
  if(event.request.mode==='navigate'&&event.request.method==='GET')event.respondWith(fetch(event.request,{cache:'no-store'}));
});
self.addEventListener('push',event=>{
  let data={};
  try{data=event.data?event.data.json():{};}catch{data={body:event.data?event.data.text():''};}
  const title=data.title||'UWFL Floorum';
  const options={body:data.body||'',icon:'/assets/uwfl-logo.jpg',badge:'/assets/uwfl-logo.jpg',data:{url:data.url||'/#floorum'},tag:data.post_id||'uwfl-floorum'};
  event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=(event.notification.data&&event.notification.data.url)||'/#floorum';
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
    for(const client of clients){
      if(client.url.includes('unitedwoodfloorlayers.com')||client.url.includes('localhost')||client.url.includes('127.0.0.1')){
        if('navigate' in client)return client.navigate(target).then(c=>c&&c.focus());
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  }));
});
